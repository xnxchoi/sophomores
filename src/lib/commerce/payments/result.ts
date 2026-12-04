import { APIError, type CollectionSlug, type Endpoint, type PayloadRequest, type Where } from 'payload'
import { z } from 'zod'
import { assertCommerceBrowserRead } from '../access'
import { nativeEditionQuantity, shippingAddressSchema } from '../contracts'
import { optionalRelationshipID, purchaseAllowance, purchaseSnapshotSchema } from '../purchase-snapshot'
import { sameTicketTarget } from '../event-tickets'
import { commerceSnapshotHash } from '../snapshot-hash'
import { counter, relationshipID } from '../_shared/transaction'
import { paymentIdFromOrderId, providerPaymentId } from './payment-id'
import { AttemptPrincipalChanged, AttemptUnavailable, readOwnedLocalPayment, type LocalPaymentTransaction } from './adapter'
import { hasPaidReviewCase, hasPendingPaidFence, hasRetainedSettlementRisk, isClosedByVerifiedCancellation } from './accounting'
import type { LocalPaymentResult } from './outcome'
import { isFundedPayment, isSettledTestCardPayment } from '../payment-funding'
import { expireOwnedTransferHold } from '../bank-transfer'
import { isRetiredInspectionAttempt } from './inspection-retirement'

type Row = Record<string, unknown> & { id: string }
const tupleSchema = z.strictObject({ transactionID: z.uuid(), paymentID: providerPaymentId, cartID: z.uuid() })
const relation = z.union([z.string().min(1), z.object({ id: z.string().min(1) })]).transform(relationshipID)
// Plugin defaultAddressFields persists these fields, but not recipientName or
// deliveryInstructions. Those remain protected by the immutable commerceSnapshot.
const orderAddressSchema = shippingAddressSchema.omit({ recipientName: true, deliveryInstructions: true })
  .extend({ addressLine2: shippingAddressSchema.shape.addressLine2.nullish() }).strip()
const orderSchema = z.object({ id: z.uuid(), customer: relation, commerceVersion: z.literal('commerce-v1'),
  commerceAttemptID: z.uuid(), commerceSnapshot: purchaseSnapshotSchema, transactions: z.array(relation).length(1),
  amount: z.int().positive(), currency: z.literal('KRW'), status: z.enum(['awaiting-transfer', 'processing', 'completed', 'cancelled', 'refunded', 'held']),
  items: z.array(z.object({ product: relation, quantity: nativeEditionQuantity, variant: relation.nullish() })).length(1),
  shippingAddress: orderAddressSchema })
const response = (status: number, result: LocalPaymentResult) => Response.json(result, { status, headers: {
  'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
} })

// findCommerce reads only the first match and cannot prove cardinality. These
// bounded feature-local reads must also detect an unexpected duplicate/tail.
async function rows(req: PayloadRequest, collection: string, where: Where, limit = 2): Promise<Row[]> {
  const found = await req.payload.find({ collection: collection as CollectionSlug, where, limit, depth: 0, overrideAccess: true, req })
  if (found.totalDocs !== found.docs.length || found.docs.length > limit) throw new Error('Result cardinality')
  return found.docs as unknown as Row[]
}
async function one(req: PayloadRequest, collection: string, where: Where): Promise<Row> {
  const found = await rows(req, collection, where)
  if (found.length !== 1) throw new Error('Result cardinality')
  return found[0]
}

function validateReservation(reservation: Row, row: LocalPaymentTransaction): void {
  z.enum(['reserved', 'settled', 'released']).parse(reservation.state)
  z.union([z.uuid(), z.object({ id: z.uuid() })]).nullish().parse(reservation.order)
  const source = row.paymentMethod === 'portone' ? row.portone : row.toss
  const snapshot = source.snapshot
  if (reservation.attemptID !== row.id || relationshipID(reservation.customer) !== snapshot.customerID
    || relationshipID(reservation.product) !== snapshot.productID || optionalRelationshipID(reservation.event) !== snapshot.eventID
    || reservation.releaseID !== snapshot.releaseID || reservation.quantity !== snapshot.quantity
    || reservation.snapshotHash !== source.snapshotHash
    || (snapshot.version === 3 ? !sameTicketTarget(reservation.ticketTarget, snapshot.ticketTarget) : reservation.ticketTarget != null)) throw new Error('Reservation integrity')
}
function validateOrder(raw: Row, row: LocalPaymentTransaction) {
  const order = orderSchema.parse(raw)
  const source = row.paymentMethod === 'portone' ? row.portone : row.toss
  const snapshot = source.snapshot
  const address = order.shippingAddress, expected = snapshot.shippingAddress
  const saved = order.commerceSnapshot.shippingAddress
  if ((row.order && order.id !== relationshipID(row.order)) || order.customer !== snapshot.customerID || order.commerceAttemptID !== row.id
    || order.transactions[0] !== row.id || commerceSnapshotHash(order.commerceSnapshot) !== source.snapshotHash
    || order.amount !== row.amount || order.currency !== row.currency || order.items[0].product !== snapshot.productID
    || (order.items[0].variant ?? null) !== (snapshot.version === 2 ? snapshot.variantID : null)
    || order.items[0].quantity !== snapshot.quantity || address.country !== expected.country
    || address.phone !== expected.phone || address.postalCode !== expected.postalCode
    || address.addressLine1 !== expected.addressLine1 || (address.addressLine2 ?? '') !== (expected.addressLine2 ?? '')
    || saved.recipientName !== expected.recipientName || (saved.deliveryInstructions ?? '') !== (expected.deliveryInstructions ?? '')) {
    throw new Error('Order integrity')
  }
  return order
}

async function settlementEvidence(req: PayloadRequest, row: LocalPaymentTransaction, orderID: string): Promise<boolean> {
  const source = row.paymentMethod === 'portone' ? row.portone : row.toss
  const snapshot = source.snapshot
  const count = snapshot.eventID === null ? 0 : snapshot.quantity
  const admissions = await rows(req, 'commerce-admissions', { order: { equals: orderID } }, count + 1)
  if (admissions.length !== count || new Set(admissions.map(a => a.unit)).size !== count) throw new Error('Grant cardinality')
  for (const admission of admissions) {
    if (snapshot.version === 3 && (admission.ticketTier !== 'guest' || admission.claimedAccount != null ||
      !sameTicketTarget(admission.ticketTarget, snapshot.ticketTarget))) throw new Error('Guest grant integrity')
    if (snapshot.version === 2 && snapshot.memberTicketTarget && (admission.ticketTier !== 'member' ||
      !sameTicketTarget(admission.ticketTarget, snapshot.memberTicketTarget))) throw new Error('Member Ticket grant integrity')
    const unit = counter(admission.unit)
    if (unit < 1 || unit > snapshot.quantity || admission.orderUnitKey !== `${orderID}:${unit}`
      || relationshipID(admission.order) !== orderID || relationshipID(admission.transaction) !== row.id
      || relationshipID(admission.event) !== snapshot.eventID || relationshipID(admission.buyer) !== snapshot.customerID
      || !['available', 'claimed', 'checked-in', 'revoked'].includes(String(admission.status))) throw new Error('Grant integrity')
  }
  // Holds and benefit consumption remain history. This reader never repairs or
  // infers physical stock disposition from a cancellation/return.
  if (admissions.some(a => a.benefitReview === true || a.status === 'revoked')) return true
  // The account cap is enforced when a purchase is reserved. A receipt is checked
  // against its own frozen snapshot only, so a later rule change never turns a
  // valid order into an integrity stop.
  const namespace = purchaseAllowance(snapshot)
  const allowance = await one(req, 'commerce-allowances', { and: [{ customer: { equals: snapshot.customerID } }, { releaseID: { equals: namespace } }] })
  const event = snapshot.eventID === null ? null : await one(req, 'commerce-events', { id: { equals: snapshot.eventID } })
  const product = await one(req, 'products', { id: { equals: snapshot.productID } })
  const cart = await one(req, 'carts', { id: { equals: snapshot.cartID } })
  if (relationshipID(allowance.customer) !== snapshot.customerID || allowance.releaseID !== namespace
    || counter(allowance.paidQuantity) < snapshot.quantity
    || (event && (event.id !== snapshot.eventID || counter(event.committedQuantity) < snapshot.quantity
      || counter(event.committedQuantity) + counter(event.reservedQuantity) > counter(event.capacity)))
    || product.id !== snapshot.productID || (snapshot.version === 1 && counter(product.inventory) < counter(product.reservedQuantity))
    || cart.id !== snapshot.cartID || relationshipID(cart.customer) !== snapshot.customerID
    || typeof cart.purchasedAt !== 'string' || !Number.isFinite(Date.parse(cart.purchasedAt))) throw new Error('Settlement integrity')
  return false
}

export async function projectLocalResult(req: PayloadRequest, row: LocalPaymentTransaction): Promise<LocalPaymentResult> {
  const source = row.paymentMethod === 'portone' ? row.portone : row.toss
  const snapshot = source.snapshot
  const channel = row.paymentMethod === 'portone' ? row.portone.channelKey : row.toss.clientKey
  const terminalStatus = row.status === 'failed' || row.status === 'cancelled' || row.status === 'refunded' ? row.status : undefined
  const orders = await rows(req, 'orders', { and: [{ commerceVersion: { equals: 'commerce-v1' } },
    { or: [{ commerceAttemptID: { equals: row.id } }, { transactions: { equals: row.id } },
      ...(row.order ? [{ id: { equals: relationshipID(row.order) } }] : [])] }] })
  if (orders.length > 1 || (row.order && !orders.length) || (!terminalStatus && Boolean(row.order) !== Boolean(orders.length))) throw new Error('Order linkage')
  const order = orders.length ? validateOrder(orders[0], row) : undefined
  // A terminal attempt closed by its latest verified full cancellation is final, even though its
  // review hold (and a conflict that cancellation settled) can never be reset.
  if (terminalStatus && await isClosedByVerifiedCancellation(req, { transactionID: row.id, paymentID: source.paymentID,
    customerID: snapshot.customerID, cartID: snapshot.cartID, snapshotHash: source.snapshotHash },
  row.commerceResolutionConflict === true)) return { outcome: 'local-terminal', status: terminalStatus }
  if (!order && await isRetiredInspectionAttempt(req, row)) return { outcome: 'local-terminal', status: 'cancelled' }
  if (row.commerceReviewHold || row.commerceResolutionConflict) return { outcome: 'review-required', ...(order ? { orderID: order.id } : {}) }
  const reservation = await one(req, 'commerce-reservations', { attemptID: { equals: row.id } })
  validateReservation(reservation, row)
  const identity = { transactionID: row.id, paymentID: source.paymentID,
    customerID: snapshot.customerID, cartID: snapshot.cartID, snapshotHash: source.snapshotHash }
  if (await hasRetainedSettlementRisk(req, identity)) {
    return { outcome: 'review-required', ...(order ? { orderID: order.id } : {}) }
  }
  // Transfer orders have a separate local disposition from settled sandbox card orders.
  const raw = orders[0]
  if (order && (order.status === 'awaiting-transfer' || order.status === 'cancelled') &&
      (raw.paymentMode === 'test' || raw.paymentMode === 'manual') && raw.transferConfirmedAt == null && raw.transferConfirmedBy == null) {
    const expectedProvider = row.checkoutMethod === 'bank-transfer' ? 'bank-transfer' : row.paymentMethod
    if (!row.order || relationshipID(reservation.order) !== order.id || raw.paymentChannel !== channel ||
        (raw.paymentProvider !== expectedProvider && (row.paymentMethod === 'portone' || raw.paymentProvider != null)) ||
        raw.paymentMode !== source.paymentMode || raw.paymentMethod !== row.checkoutMethod ||
        (raw.paymentMode === 'manual' ? raw.paymentMethod !== 'bank-transfer' : raw.paymentMethod !== 'card')) throw new Error('Transfer linkage')
    const admissions = await rows(req, 'commerce-admissions', { transaction: { equals: row.id } }, snapshot.eventID === null ? 1 : snapshot.quantity + 1)
    if (!admissions.length && order.status === 'awaiting-transfer' && row.status === 'processing' && reservation.state === 'reserved') {
      return { outcome: 'awaiting-transfer', transactionID: row.id, paymentID: source.paymentID, cartID: snapshot.cartID, orderID: order.id }
    }
    if (!admissions.length && order.status === 'cancelled' && row.status === 'cancelled' && reservation.state === 'released') {
      return { outcome: 'local-terminal', status: 'cancelled' }
    }
    return { outcome: 'review-required', orderID: order.id }
  }
  if (row.status !== 'succeeded' && await hasPaidReviewCase(req, identity)) return { outcome: 'review-required', ...(order ? { orderID: order.id } : {}) }
  if (row.status !== 'succeeded' && await hasPendingPaidFence(req, identity)) {
    return { outcome: 'paid-pending', transactionID: row.id, paymentID: source.paymentID, cartID: snapshot.cartID }
  }
  if (terminalStatus) {
    if (order || reservation.state === 'settled' || reservation.order) return { outcome: 'review-required', ...(order ? { orderID: order.id } : {}) }
    const admissions = await rows(req, 'commerce-admissions', { transaction: { equals: row.id } }, 1)
    if (admissions.length) return { outcome: 'review-required' }
    return { outcome: 'local-terminal', status: terminalStatus }
  }
  if (row.status !== 'succeeded') {
    if (order || reservation.state !== 'reserved' || reservation.order) throw new Error('Unresolved linkage')
    return { outcome: 'local-unresolved' }
  }
  if (!order) throw new Error('Missing canonical order')
  if (order.status === 'cancelled' || order.status === 'refunded') return { outcome: 'review-required', orderID: order.id }
  if (!isFundedPayment(raw, row) && !isSettledTestCardPayment(raw, row)) return { outcome: 'review-required', orderID: order.id }
  if (reservation.state !== 'settled' || relationshipID(reservation.order) !== order.id) throw new Error('Unsettled order')
  if (await settlementEvidence(req, row, order.id)) return { outcome: 'review-required', orderID: order.id }
  // Independent visible local consistency, not a claim of DB crash durability.
  return { outcome: 'confirmed', transactionID: row.id, paymentID: source.paymentID, cartID: snapshot.cartID,
    orderID: order.id, snapshot, assurance: 'local-consistency' }
}

/** Exact local GET: only an overdue, owned transfer may change. Never contacts a provider. */
export function createResultEndpoint(authorize: (req: PayloadRequest) => Promise<string | null> = assertCommerceBrowserRead): Endpoint {
  return { path: '/result', method: 'get', handler: async (req) => {
    let authorized = false
    let customerID: string | null = null
    try {
      if (req.method !== 'GET') return response(405, { outcome: 'authority-stop' })
      if (!req.url) return response(400, { outcome: 'invalid-request' })
      customerID = await authorize(req)
      if (!customerID || req.user?.collection !== 'users' || String(req.user.id) !== customerID) return response(403, { outcome: 'authentication-required' })
      authorized = true
      const url = new URL(req.url)
      const entries = [...url.searchParams]
      const tuple = tupleSchema.safeParse(Object.fromEntries(entries))
      if (url.hash || new Set(entries.map(([key]) => key)).size !== entries.length || !tuple.success
        || paymentIdFromOrderId(tuple.data.transactionID) !== tuple.data.paymentID) return response(400, { outcome: 'integrity-stop' })
      if (await req.transactionID) return response(503, { outcome: 'completion-unknown' })
      // Owner access before parsing private shape: foreign and missing are identical.
      let row: LocalPaymentTransaction
      try { row = await readOwnedLocalPayment(req, tuple.data.paymentID, customerID) }
      catch (error) {
        if (error instanceof AttemptPrincipalChanged) return response(403, { outcome: 'authentication-required' })
        if (error instanceof AttemptUnavailable) return response(404, { outcome: 'unavailable' })
        throw error
      }
      const source = row.paymentMethod === 'portone' ? row.portone : row.toss
      if (row.id !== tuple.data.transactionID || source.snapshot.customerID !== customerID || source.snapshot.cartID !== tuple.data.cartID) throw new Error('Attempt mismatch')
      if (row.status === 'processing' && row.order) {
        await expireOwnedTransferHold(req, relationshipID(row.order))
        row = await readOwnedLocalPayment(req, tuple.data.paymentID, customerID)
      }
      const result = await projectLocalResult(req, row)
      // Do not publish an earlier clear read after a later hold/terminal transition.
      // This is a fail-closed reread, not an atomic DB snapshot or I0DB proof.
      let current: LocalPaymentTransaction
      try { current = await readOwnedLocalPayment(req, tuple.data.paymentID, customerID) }
      catch (error) {
        if (error instanceof AttemptPrincipalChanged) return response(403, { outcome: 'authentication-required' })
        if (error instanceof AttemptUnavailable) return response(409, { outcome: 'integrity-stop' })
        throw error
      }
      if (JSON.stringify(current) !== JSON.stringify(row)) return response(409, { outcome: 'integrity-stop' })
      if (req.user?.collection !== 'users' || String(req.user.id) !== customerID) return response(403, { outcome: 'authentication-required' })
      return response(200, result)
    } catch (error) {
      if (customerID && (req.user?.collection !== 'users' || String(req.user.id) !== customerID)) return response(403, { outcome: 'authentication-required' })
      if (error instanceof APIError && (error.status === 401 || error.status === 403)) return response(403, { outcome: 'authentication-required' })
      if (error instanceof APIError && error.status === 429) return response(429, { outcome: 'rate-stop' })
      return response(503, { outcome: authorized ? 'integrity-stop' : 'authority-stop' })
    }
  } }
}
