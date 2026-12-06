import english from "../../../../messages/en.json";
import { createHash, randomUUID } from 'node:crypto'
import { APIError, type PayloadRequest, type GroupField, type CollectionSlug } from 'payload'
import type { PaymentAdapter } from '@payloadcms/plugin-ecommerce/types'
import { z } from 'zod'
import { guestCheckoutQuoteSchema, nativeCheckoutQuoteSchema, nativeEditionQuantity, shippingAddressSchema } from '../contracts'
import { nativeCheckoutQuote, sameNativeCheckoutQuote } from '../native-checkout-quote'
import { acceptsProviderAttempt, canRecordTestCard, canSettleTestCard, nativeProductionCheckoutState } from './native-live'
import { allowsLiveCheckout } from './cutover-access'
import { placeAwaitingTransfer } from '../bank-transfer'
import { readBankTransferSettings } from '../../../payload/globals/bank-transfer-settings'
import { lockGlobal } from '../../../payload/globals/singleton-lock'
import { optionalRelationshipID, purchaseSnapshotSchema } from '../purchase-snapshot'
import { commerceSnapshotHash } from '../snapshot-hash'
import { buildCommerceSnapshot } from '../catalogue'
import { commerceServerField, withCommerceWrite } from '../access'
import { configuredRequestOrigin } from '../../phone-verification/server/local-request'
import { serverChosenIDContext } from '../../../payload/server-chosen-ids'
import { lockReservationContext, reservePurchase } from '../reservations'
import { matchesFrozenEventTicket } from '../event-tickets'
import { assertPaymentRollback, counter, lockCommerce, paymentTransactionOutcome, paymentTransactionToken, relationshipID, requirePaymentTransaction } from '../_shared/transaction'
import { loadTossConfig, tossKeyFingerprint, type TossConfig } from '../toss/config'
import { isReviewCopyRequest } from '../../auth/review-editor-policy'
import { confirmTossPayment, getTossPayment, type ConfirmResult } from '../toss/api'
import { orderIdFromPaymentId, paymentIdFromOrderId, providerPaymentId } from './payment-id'
import { classifyReconciliationPayment, minimalPaymentRiskProof } from './proof'
import { createAdapterEndpoints } from './endpoints'
import { accountedProviderGet, assertReconciliationFence, appendSettlementObservation, assertOrdinaryReconciliation, retainReconciliationRisk, readUnresolvedSettlementProof, paidReviewCustomerLock, NotificationCapacityUnavailable } from './accounting'
import { assertPurchaseWithoutPaidReview, deferPaymentRisk, hasUnresolvedPaidReview, PaymentReviewRequired } from './review'
import { isRetiredInspectionAttempt } from './inspection-retirement'
import { currentRefundTerms, noteRefundTermsChange, sameRefundTerms } from './refund-terms'
import { RefundTermsChanged } from '../refund-policy'
export { isVerifiedCommerceWebhook } from './endpoints'

// The official handler translates adapter exceptions to a generic response.
const confirmationCapacityStops = new WeakMap<PayloadRequest, string>()
export function takeRolledBackConfirmationCapacityStop(req: PayloadRequest): boolean {
  const token = confirmationCapacityStops.get(req)
  confirmationCapacityStops.delete(req)
  if (!token || paymentTransactionOutcome(req) !== 'rolled-back') return false
  assertPaymentRollback(req, token)
  return true
}

const uuid = z.uuid()
const relation = z.union([z.string().min(1), z.number(), z.object({ id: z.union([z.string().min(1), z.number()]) })])
const relationID = (value: z.infer<typeof relation>) => String(typeof value === 'object' ? value.id : value)
const transactionBase = z.object({
  id: uuid, checkoutMethod: z.enum(['card', 'bank-transfer']).nullish().transform(v => v ?? 'card'), status: z.enum(['pending', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded']),
  order: relation.nullish(), commerceReviewHold: z.boolean().optional().default(false),
  commerceResolutionConflict: z.boolean().optional().default(false),
  customer: relation, cart: relation, amount: z.int().positive(), currency: z.literal('KRW'),
  items: z.array(z.object({ product: relation, quantity: nativeEditionQuantity, variant: relation.nullish() })).length(1),
})
const savedAttempt = z.object({ paymentID: providerPaymentId, prepareKey: z.string().regex(/^[a-f0-9]{64}$/),
  paymentMode: z.enum(['test','live','manual']).nullish(), snapshot: purchaseSnapshotSchema, snapshotHash: z.string().regex(/^[a-f0-9]{64}$/) })
const transactionSchema = transactionBase.extend({
  paymentMethod: z.literal('toss'), toss: savedAttempt.extend({ clientKey: z.string(), keyFingerprint: z.string().regex(/^[a-f0-9]{64}$/).nullish() }),
})
const historicalTransactionSchema = transactionBase.extend({
  paymentMethod: z.literal('portone'), portone: savedAttempt.extend({ storeID: z.string().min(1), channelKey: z.string().min(1) }),
})
export type PaymentTransaction = z.infer<typeof transactionSchema>
export type HistoricalPaymentTransaction = z.infer<typeof historicalTransactionSchema>
export type LocalPaymentTransaction = PaymentTransaction | HistoricalPaymentTransaction
type ProviderGet = (input: { paymentId: string }) => Promise<unknown>
export type AdapterDependencies = {
  config?: TossConfig | null
  /** Explicitly set by the isolated native settlement proof; not request or environment data. */
  allowNativeEditions?: boolean
  getPayment?: ProviderGet
  /** Toss's confirm call (toss/api.ts), replaced by tests. */
  confirmPayment?: (input: { paymentKey: string; orderId: string; amount: number }, idempotencyKey: string) => Promise<ConfirmResult>
}

export function adapterConfig(deps: AdapterDependencies, req?: PayloadRequest): TossConfig {
  const config = deps.config === undefined ? loadTossConfig() : deps.config
  // The env-configured channel of the validated mode is authoritative; disabled throws.
  if (!config || (config.mode !== 'test' && config.mode !== 'live')) throw new Error('Payment channel unavailable')
  if ((deps.config === undefined && isReviewCopyRequest()) ||
      (process.env.PREVIEW_RUNTIME !== undefined && !canSettleTestCard(config, process.env, req))) {
    throw new Error('Payment channel unavailable')
  }
  return config
}

// Injected configurations are private test seams, never derived from a request.
export function canStartNativePayment(deps: AdapterDependencies, config: TossConfig): boolean {
  return deps.config !== undefined ? deps.allowNativeEditions === true : nativeProductionCheckoutState(config) !== 'disabled'
}

export async function providerPayment(config: TossConfig, deps: AdapterDependencies, paymentID: string, req: PayloadRequest): Promise<unknown> {
  // GET /v1/payments/orders/{orderId} with the secret key (toss/api.ts): the authoritative read.
  const get: ProviderGet = deps.getPayment ?? ((input) => getTossPayment(config, input.paymentId))
  return accountedProviderGet(req, paymentID, () => get({ paymentId: paymentID }))
}

/** Read exact proof or a retained review obligation; effects happen only outside this reader. */
export async function readSettlementProof(req: PayloadRequest, paymentID: string, deps: AdapterDependencies = {}) {
  assertOrdinaryReconciliation(req)
  const config = adapterConfig(deps, req)
  const row = await readPaymentTransaction(req, paymentID)
  const snapshot = row.toss.snapshot
  if (!acceptsProviderAttempt(config, row) ||
      req.user?.collection !== 'users' || String(req.user.id) !== snapshot.customerID) throw new Error('Payment owner mismatch')
  const retained = await readUnresolvedSettlementProof(req)
  if (retained) {
    deferPaymentRisk(req, { transactionID: row.id, paymentID }, retained, deps, true)
    return 'review-required' as const
  }
  let evidence: unknown
  try { evidence = await providerPayment(config, deps, paymentID, req) }
  catch (error) {
    if (error instanceof NotificationCapacityUnavailable) throw error
    // If there was no acknowledged debit or the fence is lost, refuse the
    // journal write instead of inventing an observation about the provider.
    await appendSettlementObservation(req, 'completion-unknown')
    throw error
  }
  const expected = { paymentID, customerID: snapshot.customerID, totalAmount: snapshot.totalAmount, currency: snapshot.currency }
  let observation = classifyReconciliationPayment(evidence, expected, 'unresolved').kind
  const backlink = observation === 'provider-paid' && row.status === 'pending' && await hasOrderBacklink(req, row.id)
  if (backlink) observation = 'review-required'
  switch (observation) {
    case 'provider-paid': case 'verified-failure': case 'provider-ready': case 'provider-not-found':
    case 'provider-unsupported': case 'review-required': case 'integrity-stop':
      if (observation === 'review-required') {
        const proof = minimalRiskForSettlement(evidence)
        // Exact partial/disputed evidence may have a financial effect. Plain
        // non-PAID first reads remain observation-only; none can release capacity.
        if (proof && (backlink || proof.status === 'PARTIAL_CANCELLED' || proof.disputes?.length || await req.transactionID)) {
          await retainReconciliationRisk(req, proof, true)
          deferPaymentRisk(req, { transactionID: row.id, paymentID }, proof, deps, true)
        }
      }
      await appendSettlementObservation(req, observation)
      return observation
    default:
      throw new Error('Unexpected settlement observation')
  }
}

function minimalRiskForSettlement(value: unknown) {
  try { return minimalPaymentRiskProof(value) }
  catch (error) { if (error instanceof z.ZodError) return null; throw error }
}

// Match the installed finalizer's unversioned backlink query. This is
// deliberately different from the commerce-v1-only local receipt read.
export async function hasOrderBacklink(req: PayloadRequest, transactionID: string): Promise<boolean> {
  const found = await req.payload.find({ collection: 'orders', req, overrideAccess: true, depth: 0,
    limit: 1, pagination: false, where: { transactions: { equals: transactionID } } })
  return found.docs.length > 0 || found.totalDocs > 0
}

/** Recheck the existing reservation and admission target, without allocating or writing anything. */
export async function assertReservedCardCanSettle(req: PayloadRequest, row: PaymentTransaction, config: TossConfig, transactionsSlug = 'transactions') {
  await assertReconciliationFence(req)
  const context = await lockReservationContext(req, row.id)
  const current = await readPaymentTransaction(req, row.toss.paymentID, transactionsSlug)
  const snapshot = current.toss.snapshot
  if (current.commerceReviewHold || current.commerceResolutionConflict || current.toss.snapshotHash !== row.toss.snapshotHash ||
      !acceptsProviderAttempt(config, current) || !['pending', 'succeeded'].includes(current.status) ||
      context.reservation.state === 'released' ||
      (current.status === 'pending' && (current.order || context.reservation.order))) throw new Error('Reserved payment requires review')
  await reservePurchase({ req, attemptID: row.id, customerID: snapshot.customerID, releaseID: snapshot.releaseID,
    productID: snapshot.productID, eventID: snapshot.eventID, quantity: snapshot.quantity,
    accountLimit: snapshot.version === 2 ? snapshot.maximumQuantity : snapshot.accountLimit,
    snapshotHash: row.toss.snapshotHash, ...(snapshot.version === 2 ? { variantID: snapshot.variantID } : {}),
    ...(snapshot.version === 3 ? { ticketTarget: snapshot.ticketTarget } : snapshot.version === 2 ? { memberTicketTarget: snapshot.memberTicketTarget } : {}) })
  if (current.status !== 'pending') return current
  const ticket = snapshot.version === 3 ? snapshot.ticketTarget : snapshot.version === 2 ? snapshot.memberTicketTarget : undefined
  if (ticket && (!context.event || !matchesFrozenEventTicket(context.event, snapshot.version === 3 ? 'guest' : 'member', snapshot.productID, ticket))) {
    throw new Error('Reserved admission target requires review')
  }
  const stock = snapshot.version === 2
    ? await req.payload.findByID({ collection: 'variants', id: snapshot.variantID, depth: 0, overrideAccess: true, req })
    : context.product
  if (snapshot.version === 2 && optionalRelationshipID(Reflect.get(stock, 'product')) !== snapshot.productID) throw new Error('Reserved SKU changed')
  if (counter(stock.inventory) < snapshot.quantity) throw new Error('Reserved inventory requires review')
  return current
}

/** Recover only the owned, exact retired intent before the plugin checks sale inventory. */
export async function wasRetiredCheckoutIntent(req: PayloadRequest, attemptID: string, cartID: string): Promise<boolean> {
  if (req.user?.collection !== 'users') return false
  const customerID = String(req.user.id)
  const prepareKey = createHash('sha256').update(attemptID).digest('hex')
  const found = await req.payload.find({ collection: 'transactions', req, depth: 0, limit: 2, pagination: false,
    overrideAccess: false, where: { and: [{ customer: { equals: customerID } }, { cart: { equals: cartID } },
      { status: { equals: 'cancelled' } }, { or: [{ 'toss.prepareKey': { equals: prepareKey } },
        { 'portone.prepareKey': { equals: prepareKey } }] }] } })
  if (found.docs.length !== 1) return false
  const row = await readOwnedLocalPayment(req, paymentIdFromOrderId(found.docs[0].id), customerID)
  const source = row.paymentMethod === 'portone' ? row.portone : row.toss
  return source.prepareKey === prepareKey && source.snapshot.cartID === cartID && await isRetiredInspectionAttempt(req, row)
}

/**
 * The response a member entry point gives when its owned read stops: 403 when the
 * signed-in principal is no longer the one authorized at entry, 404 when no readable
 * attempt exists. Anything else is the caller's own failure (null).
 */
export function attemptReadStop(req: PayloadRequest, authorized: string | undefined, error: unknown): { status: 403 | 404; outcome: 'authentication-required' | 'unavailable' } | null {
  const changed = authorized !== undefined && (req.user?.collection !== 'users' || String(req.user.id) !== authorized)
  if (changed || error instanceof AttemptPrincipalChanged) return { status: 403, outcome: 'authentication-required' }
  return error instanceof AttemptUnavailable ? { status: 404, outcome: 'unavailable' } : null
}

/**
 * Throw an authentication stop when the signed-in principal is no longer the one
 * authorized at entry. Entry points call it before their work and on every response,
 * including early non-throwing ones, so no reply is produced for a different member.
 */
export function assertPrincipalUnchanged(req: PayloadRequest, authorized: string | undefined): void {
  if (authorized !== undefined && (req.user?.collection !== 'users' || String(req.user.id) !== authorized)) throw new AttemptPrincipalChanged()
}

/** A browser entry point found no attempt it may read. Foreign and missing are identical. */
export class AttemptUnavailable extends APIError {
  constructor() { super('Payment attempt unavailable', 404) }
}

/**
 * The signed-in principal changed while the attempt was being read. This is an
 * authentication stop, not object visibility: the attempt may well belong to the
 * member authorized at entry, so it must never be reported as missing.
 */
export class AttemptPrincipalChanged extends APIError {
  constructor() { super('Authentication required', 403) }
}

/**
 * Member entry points: read the signed-in member's own attempt with transaction-owner
 * access before any private parsing, so a foreign row and a missing row look the same.
 * Pass the principal authorized at entry when the caller reads more than once, so a
 * change between reads is an authentication stop rather than a foreign (missing) row.
 */
async function readOwnedPaymentDocument(req: PayloadRequest, paymentID: string, authorized?: string) {
  const id = orderIdFromPaymentId(providerPaymentId.parse(paymentID))
  if (req.user?.collection !== 'users') throw authorized === undefined ? new AttemptUnavailable() : new AttemptPrincipalChanged()
  const principal = String(req.user.id)
  if (authorized !== undefined && principal !== authorized) throw new AttemptPrincipalChanged()
  const document = await req.payload.findByID({ collection: 'transactions' as CollectionSlug, id, req,
    overrideAccess: false, depth: 0, disableErrors: true, showHiddenFields: true })
  if (req.user?.collection !== 'users' || String(req.user.id) !== principal) throw new AttemptPrincipalChanged()
  // Access already filters by owner; the second check keeps a misconfigured rule from widening it.
  if (!document || relationshipID((document as { customer?: unknown }).customer) !== principal) throw new AttemptUnavailable()
  return document
}

export async function readOwnedPaymentTransaction(req: PayloadRequest, paymentID: string, authorized?: string): Promise<PaymentTransaction> {
  return parsePaymentTransaction(await readOwnedPaymentDocument(req, paymentID, authorized), paymentID)
}

/** Local-only projection. Transport entrypoints must keep using the Toss-only reader. */
export async function readOwnedLocalPayment(req: PayloadRequest, paymentID: string, authorized: string): Promise<LocalPaymentTransaction> {
  const document = await readOwnedPaymentDocument(req, paymentID, authorized)
  return 'paymentMethod' in document && document.paymentMethod === 'portone'
    ? parseHistoricalPaymentTransaction(document, paymentID) : parsePaymentTransaction(document, paymentID)
}

/**
 * SYSTEM reader: the signed webhook after verification, settlement, review and
 * invariant work. Member entry points use readOwnedPaymentTransaction first.
 */
export async function readPaymentTransaction(req: PayloadRequest, paymentID: string, transactionsSlug = 'transactions'): Promise<PaymentTransaction> {
  const id = orderIdFromPaymentId(providerPaymentId.parse(paymentID))
  return parsePaymentTransaction(await req.payload.findByID({ collection: transactionsSlug as CollectionSlug, id,
    req, overrideAccess: true, depth: 0, showHiddenFields: true }), paymentID)
}

export function parsePaymentTransaction(document: unknown, paymentID: string): PaymentTransaction {
  const row = transactionSchema.parse(document)
  assertAttemptIdentity(row, row.toss, paymentID)
  return row
}

/** Only for local reconciliation history; this shape cannot enter a Toss transport. */
export function parseHistoricalPaymentTransaction(document: unknown, paymentID: string): HistoricalPaymentTransaction {
  const row = historicalTransactionSchema.parse(document)
  assertAttemptIdentity(row, row.portone, paymentID)
  return row
}

function assertAttemptIdentity(row: z.infer<typeof transactionBase>, source: z.infer<typeof savedAttempt>, paymentID: string) {
  const snapshot = source.snapshot
  if (row.id !== orderIdFromPaymentId(paymentID) || source.paymentID !== paymentID || relationID(row.customer) !== snapshot.customerID
    || relationID(row.cart) !== snapshot.cartID || row.amount !== snapshot.totalAmount || row.currency !== snapshot.currency
    || source.snapshotHash !== commerceSnapshotHash(snapshot) || relationID(row.items[0].product) !== snapshot.productID
    || row.items[0].quantity !== snapshot.quantity
    || optionalRelationshipID(row.items[0].variant) !== (snapshot.version === 2 ? snapshot.variantID : null)) throw new Error('Payment transaction mismatch')
}

/**
 * Where Toss sends the browser back: the host this payment request reached, TOSS_ORIGIN or the shop host
 * (SHOP_HOST), else TOSS_ORIGIN. The payment page refuses a return to any origin other than its own.
 */
export function paymentReturnOrigin(config: TossConfig, req: { url?: string; headers: Headers }): string {
  return req.url ? configuredRequestOrigin(new Request(req.url, { headers: req.headers }), config.origin) ?? config.origin
    : config.origin
}

/**
 * The Toss V2 widget window request. The orderId is our payment ID, so
 * a resumed attempt reuses it. The metadata carries the customer and the attempt, so the authenticated read can check
 * whose payment it is. Toss sends the browser to successUrl with paymentKey, orderId and amount; nothing is charged
 * until the server confirms with the amount recorded here.
 */
export function paymentRequest(config: TossConfig, row: PaymentTransaction, customer: { email?: string; name?: string | null },
  returnOrigin = config.origin) {
  const snapshot = row.toss.snapshot
  const customerKey = createHash('sha256').update(`toss-widget:${snapshot.customerID}`).digest('base64url')
  return { clientKey: config.clientKey, customerKey, orderId: row.toss.paymentID,
    orderName: snapshot.orderName.slice(0, 100),
    amount: { currency: snapshot.currency, value: snapshot.totalAmount },
    successUrl: `${returnOrigin}/shop/payment?result=success`, failUrl: `${returnOrigin}/shop/payment?result=fail`,
    customerEmail: z.email().parse(customer.email), ...(customer.name ? { customerName: customer.name.slice(0, 100) } : {}),
    metadata: { customerID: snapshot.customerID, transactionID: row.id } }
}

const financialFieldAccess = { create: commerceServerField, update: commerceServerField }
const group: GroupField = {
  name: 'toss', type: 'group', access: financialFieldAccess,
  fields: [
    { name: 'paymentID', type: 'text', unique: true, index: true },
    { name: 'prepareKey', type: 'text', unique: true, index: true },
    { name: 'snapshot', type: 'json' }, { name: 'snapshotHash', type: 'text' },
    { name: 'paymentMode', type: 'select', options: ['test', 'live', 'manual'] },
    { name: 'clientKey', type: 'text' },
    { name: 'keyFingerprint', type: 'text', hidden: true },
  ],
}

export function createTossAdapter(deps: AdapterDependencies = {}): PaymentAdapter {
  // Endpoint modules also consume this adapter's transaction reader. Register
  // lazily so a direct endpoint import cannot observe a half-initialized cycle.
  let endpoints: PaymentAdapter['endpoints']
  return { name: 'toss', label: english.Staff.schema.cardPayment, group,
    get endpoints() { return endpoints ??= createAdapterEndpoints(deps) },
    initiatePayment: async ({ data, req, transactionsSlug }) => {
      const checkoutMethod = z.enum(['card', 'bank-transfer']).optional().parse(req.data?.checkoutMethod) ?? 'card'
      const direct = checkoutMethod === 'bank-transfer'
      const config = adapterConfig(deps, req)
      if (req.user?.collection !== 'users') throw new Error('Customer mismatch')
      if (!allowsLiveCheckout(config.mode, String(req.user.id))) throw new APIError('Purchasing is not open', 409)
      if (direct && nativeProductionCheckoutState(config) === 'disabled') throw new Error('Bank checkout unavailable')
      const channel = !direct ? { clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) }
        : { clientKey: 'bank-transfer', paymentMode: 'manual', keyFingerprint: null }
      const attemptID = uuid.parse(req.data?.attemptID)
      await requirePaymentTransaction(req)
        await lockCommerce(req, []) // A real adapter session, not a truthy invented transactionID.
        return await withCommerceWrite(req, async () => {
          const prepareKey = createHash('sha256').update(attemptID).digest('hex')
          await lockCommerce(req, [paidReviewCustomerLock(String(req.user!.id))])
          await lockCommerce(req, [`payment-prepare:${prepareKey}`, `cart:${data.cart.id}`])
          // The generated handler selects a cart projection without customer or
          // purchasedAt. Reload the actual access-controlled cart under our lock.
          const cart = await req.payload.findByID({ collection: 'carts' as CollectionSlug, id: data.cart.id,
            req, overrideAccess: false, depth: 0 })
          const shippingAddress = shippingAddressSchema.parse(data.shippingAddress)
          const found = await req.payload.find({ collection: transactionsSlug as CollectionSlug, req, overrideAccess: true,
            pagination: false, depth: 0, limit: 2, showHiddenFields: true, where: { or: [
              { 'toss.prepareKey': { equals: prepareKey } }, { 'portone.prepareKey': { equals: prepareKey } },
            ] } })
          if (found.docs.length > 1) throw new Error('Ambiguous payment preparation')
          if (found.docs.length === 1) {
            const doc = found.docs[0]
            const row = 'paymentMethod' in doc && doc.paymentMethod === 'portone'
              ? parseHistoricalPaymentTransaction(doc, paymentIdFromOrderId(String(doc.id)))
              : await readPaymentTransaction(req, transactionSchema.parse(doc).toss.paymentID, transactionsSlug)
            const source = row.paymentMethod === 'portone' ? row.portone : row.toss
            const saved = source.snapshot
            const currentCart = z.object({ id: relation, customer: relation, items: z.array(z.object({ product: relation, variant: relation.nullish(), quantity: z.int() })).length(1) }).parse(cart)
            if (saved.customerID !== String(req.user!.id) || saved.cartID !== relationID(currentCart.id)
              || saved.customerID !== relationID(currentCart.customer)) throw new Error('Payment attempt cannot be rebound')
            const statusOnly = { message: 'Existing payment attempt', transactionID: row.id, paymentID: source.paymentID, outcome: 'status-only' }
            // A lost prepare response retained only the browser attempt ID. A durable local
            // retirement is authoritative for this same attempt, never a new charge or SDK request.
            if (await isRetiredInspectionAttempt(req, row)) return { message: 'Inspection attempt retired', outcome: 'inspection-retired' }
            if (row.paymentMethod === 'portone') throw new PaymentReviewRequired()
            if (saved.productID !== relationID(currentCart.items[0].product)
              || saved.quantity !== currentCart.items[0].quantity || JSON.stringify(saved.shippingAddress) !== JSON.stringify(shippingAddress)
              || optionalRelationshipID(currentCart.items[0].variant) !== (saved.version === 2 ? saved.variantID : null)
              || row.checkoutMethod !== checkoutMethod || row.toss.paymentMode !== channel.paymentMode
              || row.toss.clientKey !== channel.clientKey || (row.toss.keyFingerprint ?? null) !== channel.keyFingerprint) throw new Error('Payment attempt cannot be rebound')
            if (direct && row.order && row.status === 'processing') return { message: 'Awaiting transfer', outcome: 'awaiting-transfer', orderID: relationshipID(row.order), transactionID: row.id }
            return statusOnly
          }
          if (direct) await lockGlobal(req, 'bank-transfer-settings')
          const bank = direct ? await readBankTransferSettings(req.payload, req) : undefined
          if (direct && !bank?.enabled) return { message: 'Bank transfer unavailable', outcome: 'bank-transfer-unavailable' }
          const snapshot = await buildCommerceSnapshot({ req, cart, shippingAddress, allowNativeEditions: canStartNativePayment(deps, config) })
          if (!direct && config.mode === 'test' && deps.config === undefined && !canRecordTestCard(config, snapshot.version === 2)) throw new Error('Test checkout unavailable')
          const expected = guestCheckoutQuoteSchema.optional().parse(req.data?.guestQuote)
          const expectedNative = nativeCheckoutQuoteSchema.optional().parse(req.data?.nativeQuote)
          // A fresh Guest charge needs the reviewed quote. Do not return a payment request or
          // write an attempt/reservation on mismatch; replay above still uses its saved attempt.
          if (snapshot.version === 3
            ? !expected || expected.productID !== snapshot.productID || expected.quantity !== snapshot.quantity || expected.totalAmount !== snapshot.totalAmount
            : expected) return { message: 'Guest quote changed', outcome: 'guest-quote-changed' }
          if (snapshot.version === 2) {
            const current = z.object({ status: z.literal('active') }).safeParse(cart).success
              ? nativeCheckoutQuote(snapshot, await currentRefundTerms(req, snapshot)) : null
            if (!expectedNative || !current || !sameNativeCheckoutQuote(expectedNative, current)) return { message: 'Native quote changed', outcome: 'native-quote-changed' }
          } else if (expectedNative) return { message: 'Native quote changed', outcome: 'native-quote-changed' }
          // The refund terms beside Pay must still be the ones that apply: re-derived now, against the event's current
          // start (Review-B r3). A change (the cutoff passed, the start moved) opens nothing; the page shows the new
          // terms and waits for a new press.
          if (snapshot.version === 3) {
            const terms = await currentRefundTerms(req, snapshot)
            if (!sameRefundTerms(expected?.refundTerms, terms)) return { message: 'Guest quote changed', outcome: 'guest-quote-changed', refundTerms: terms }
          }
          const variant = snapshot.version === 2 ? { variantID: snapshot.variantID,
            productVersion: snapshot.productVersion, variantVersion: snapshot.variantVersion } : undefined
          if (snapshot.customerID !== String(req.user!.id) || snapshot.cartID !== String(data.cart.id)) throw new Error('Snapshot owner mismatch')
          await assertPurchaseWithoutPaidReview(req, snapshot, transactionsSlug)
          // Pending discovery alone is not authorization. A previous-provider hold
          // must also block a direct prepare call with a different cart.
          const historical = await req.payload.find({ collection: transactionsSlug as CollectionSlug, req,
            overrideAccess: true, pagination: false, depth: 0, limit: 101,
            where: { and: [{ customer: { equals: snapshot.customerID } }, { paymentMethod: { equals: 'portone' } },
              { or: [{ status: { in: ['pending', 'processing'] } }, { commerceResolutionConflict: { equals: true } },
                { and: [{ commerceReviewHold: { equals: true } }, { status: { not_in: ['failed', 'cancelled', 'refunded'] } }] }] }] } })
          if (historical.docs.length > 100) throw new PaymentReviewRequired()
          for (const document of historical.docs) {
            const old = parseHistoricalPaymentTransaction(document, paymentIdFromOrderId(String(document.id)))
            if (await hasUnresolvedPaidReview(req, old)) throw new PaymentReviewRequired()
          }
          const active = await req.payload.find({ collection: transactionsSlug as CollectionSlug, req, overrideAccess: true,
            depth: 0, limit: 1, where: { and: [{ cart: { equals: snapshot.cartID } }, { status: { in: ['pending', 'processing', 'succeeded'] } }] } })
          if (active.docs.length) throw new Error('Cart already has an unresolved payment attempt')
          const id = randomUUID()
          const paymentID = paymentIdFromOrderId(id)
          // The payment ID derives from this id, so the row must keep it (explicit opt-in).
          // MEMBER (S0c #52): the member's own attempt, created through commerceAttemptCreate.
          await req.payload.create({ collection: transactionsSlug as CollectionSlug, req, overrideAccess: false, depth: 0, context: serverChosenIDContext(id),
            data: { id, customer: snapshot.customerID, customerEmail: z.email().parse(req.user!.email), cart: snapshot.cartID,
              amount: snapshot.totalAmount, currency: snapshot.currency, status: 'pending', paymentMethod: 'toss', checkoutMethod,
              items: [{ product: snapshot.productID, quantity: snapshot.quantity, ...(variant ? { variant: variant.variantID } : {}) }], toss: { paymentID, prepareKey,
                snapshot, snapshotHash: commerceSnapshotHash(snapshot), ...channel } } as never })
          try {
          await reservePurchase({ req, attemptID: id, customerID: snapshot.customerID, releaseID: snapshot.releaseID,
            ...(snapshot.version === 3 ? { refundTerms: expected?.refundTerms } : {}),
            productID: snapshot.productID, eventID: snapshot.eventID, quantity: snapshot.quantity,
            accountLimit: snapshot.version === 2 ? snapshot.maximumQuantity : snapshot.accountLimit,
            ...(snapshot.version === 3 ? { ticketTarget: snapshot.ticketTarget } : snapshot.version === 2 ? { memberTicketTarget: snapshot.memberTicketTarget } : {}),
            snapshotHash: commerceSnapshotHash(snapshot), ...variant })
          } catch (error) {
            // Changed under the event lock: note the new terms and throw, so nothing written here survives.
            if (error instanceof RefundTermsChanged) noteRefundTermsChange(req, error.terms)
            throw error
          }
          const row = await readPaymentTransaction(req, paymentID, transactionsSlug)
          if (direct) return placeAwaitingTransfer(req, row, bank)
          if (snapshot.version === 2 && !canStartNativePayment(deps, config)) throw new Error('Native checkout unavailable')
          const request = paymentRequest(config, row, { email: req.user!.email, name: req.user!.name }, paymentReturnOrigin(config, req))
          return { message: 'Payment prepared', transactionID: id, paymentID, paymentRequest: request, outcome: 'prepared' }
        }).catch(() => {
          // The plugin logs the exception it catches; a persistence exception may contain address or bank bind values.
          // Return no error cause. The outer payment owner still rolls back the plugin's rejected response.
          throw new Error('Payment preparation could not complete')
        })
    },
    confirmOrder: async ({ data, req, transactionsSlug, finalizeOrder }) => {
      await requirePaymentTransaction(req)
      assertOrdinaryReconciliation(req)
      const config = adapterConfig(deps, req)
      await lockCommerce(req, [])
      if (config.mode === 'test' && !canSettleTestCard(config, process.env, req)) throw new Error('Test settlement requires the sandbox')
      const transactionID = uuid.parse(data.transactionID)
      const row = await readPaymentTransaction(req, providerPaymentId.parse(data.paymentID), transactionsSlug)
      const snapshot = row.toss.snapshot
      if (!req.user || req.user.collection !== 'users' || String(req.user.id) !== snapshot.customerID || transactionID !== row.id || data.cartID !== snapshot.cartID
        || !acceptsProviderAttempt(config, row)
        || row.commerceReviewHold || row.commerceResolutionConflict || !['pending', 'succeeded'].includes(row.status)) throw new Error('Payment confirmation rejected')
      const proof = await readSettlementProof(req, row.toss.paymentID, deps).catch(error => {
        const token = paymentTransactionToken(req)
        if (error instanceof NotificationCapacityUnavailable && token) confirmationCapacityStops.set(req, token)
        throw error
      })
      if (proof !== 'provider-paid') {
        throw new Error('Payment not confirmed by the provider')
      }
      await assertReservedCardCanSettle(req, row, config, transactionsSlug)
      await assertReconciliationFence(req)
      const order = await withCommerceWrite(req, () => finalizeOrder({ transactionID: row.id, orderData: {
        commerceVersion: 'commerce-v1', commerceSnapshot: snapshot, commerceAttemptID: row.id,
        paymentProvider: 'toss', paymentMethod: 'card', paymentMode: config.mode, paymentChannel: config.clientKey,
        customer: snapshot.customerID, amount: snapshot.totalAmount, currency: snapshot.currency,
        items: row.items, status: 'processing', shippingAddress: snapshot.shippingAddress,
      } })).catch(() => { throw new Error('Order finalization could not complete') })
      const orderID = z.string().min(1).parse(order.id)
      return { message: 'Order confirmed', orderID, transactionID: row.id }
    },
  }
}

// The ecommerce plugin's finalizeOrder always consumes stock and marks the transaction succeeded.
// A verified TEST authorization therefore enters the awaiting-transfer ledger instead of calling it.
export async function confirmTestCardTransfer(req: PayloadRequest, input: { transactionID: string; paymentID: string; cartID: string }, config: TossConfig) {
  await requirePaymentTransaction(req)
  assertOrdinaryReconciliation(req)
  const row = await readPaymentTransaction(req, input.paymentID)
  if (!canRecordTestCard(config, row.toss.snapshot.version === 2)) throw new Error('Test confirmation disabled')
  if (row.id !== input.transactionID || row.toss.snapshot.cartID !== input.cartID || !acceptsProviderAttempt(config, row)
    || row.toss.paymentMode !== 'test' || row.checkoutMethod !== 'card' || row.status !== 'pending' || row.order ||
    row.commerceReviewHold || row.commerceResolutionConflict) throw new Error('Inspection confirmation rejected')
  if (await readSettlementProof(req, input.paymentID) !== 'provider-paid') throw new Error('Test payment not confirmed')
  await assertReconciliationFence(req)
  await lockCommerce(req, [`cart:${input.cartID}`])
  await lockReservationContext(req, row.id)
  const current = await readPaymentTransaction(req, input.paymentID)
  if (JSON.stringify(current) !== JSON.stringify(row)) throw new Error('Payment changed during confirmation')
  await assertReconciliationFence(req)
  const response = await placeAwaitingTransfer(req, current)
  await assertReconciliationFence(req)
  return Response.json(response, { headers: { 'Cache-Control': 'private, no-store' } })
}

// Registration is inert: configuration and transport are resolved only per call.
export const tossPaymentAdapter: PaymentAdapter = createTossAdapter()
