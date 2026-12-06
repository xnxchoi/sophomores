import type { Endpoint, PayloadRequest } from 'payload'
import { z } from 'zod'
import { assertCommerceBrowserMutation } from '../access'
import { hasConfiguredRequestAuthority } from '../../phone-verification/server/local-request'
import { providerPaymentId } from './payment-id'
import { adapterConfig, attemptReadStop, canStartNativePayment, paymentRequest, paymentReturnOrigin, providerPayment, readOwnedPaymentTransaction, readPaymentTransaction, type AdapterDependencies } from './adapter'
import { assertPaymentRiskReviewed, assertPurchaseWithoutPaidReview, failedEvidence, PaymentReviewRequired, retireFailedPayment } from './review'
import { createPendingEndpoint } from './pending'
import { createResultEndpoint } from './result'
import { ReconciliationCompletionUnknown, runReconciliation, settleIfProviderPaid } from './admission'
import { admitProviderRoutingRead, cancellationGeneration, hasAppliedPartialReversal, withPaidReviewDecision, withSignedRiskEvidence, NotificationCapacityUnavailable } from './accounting'
import { getTossPayment, tossWebhookSchema } from '../toss/api'
import { orderIdFromPaymentId, providerPaymentId as paymentIdSchema } from './payment-id'
import { classifyPaymentRisk, validatePaidPayment, verifiesPartialCancellation } from './proof'
import { createHash } from 'node:crypto'
import { refundTermsSchema } from '../refund-policy'
import { currentRefundTerms, sameRefundTerms } from './refund-terms'
import { acceptsProviderAttempt, canRecordTestCard, tossKeyMismatch } from './native-live'
import { allowsLiveCheckout } from './cutover-access'

const verifiedWebhooks = new WeakMap<PayloadRequest, { id: string; type: string }>()
const notificationRequests = new WeakSet<PayloadRequest>()
export const isProviderNotification = (req: PayloadRequest): boolean => notificationRequests.has(req)
let pendingNotifications = 0
const maxPendingNotifications = 2
/** A capability held for one verified native request dispatch, never req.context/body. */
export const isVerifiedCommerceWebhook = (req: PayloadRequest): boolean => verifiedWebhooks.has(req)
export const verifiedCommerceEvent = (req: PayloadRequest) => verifiedWebhooks.get(req)
const resumeSchema = z.strictObject({ transactionID: z.uuid(), paymentID: providerPaymentId, cartID: z.string().optional() })
// Resume also carries the refund terms the page showed beside it (Review-B r3); retire never needs them.
const resumeRequestSchema = resumeSchema.extend({ refundTerms: refundTermsSchema.optional() })

// Existing legacy signed-body reader is private. Streaming is necessary here:
// neither Payload's generic parser nor req.json preserves bounded signed bytes.
async function boundedText(req: PayloadRequest, limit: number): Promise<string> {
  if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json' || !req.body) throw new Error('Invalid body')
  const declared = req.headers.get('content-length')
  if (declared && (!/^\d+$/.test(declared) || Number(declared) > limit)) throw new Error('Invalid body size')
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let bytes = 0
  let timedOut = false
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => undefined) }, 5000)
  try {
    while (true) {
      const part = await reader.read()
      if (timedOut) throw new Error('Body deadline exceeded')
      if (part.done) break
      bytes += part.value.byteLength
      if (bytes > limit) throw new Error('Body too large')
      chunks.push(part.value)
    }
    if (!bytes) throw new Error('Missing body')
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
  } finally { clearTimeout(timer); await reader.cancel().catch(() => undefined); reader.releaseLock() }
}

const response = (status: number, data: unknown) => Response.json(data, { status,
  headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } })
const unavailable = () => response(409, { message: 'Payment could not be confirmed' })
const notificationBusy = () => response(503, { outcome: 'rate-stop' })

export function createAdapterEndpoints(deps: AdapterDependencies,
  authorizeMutation = assertCommerceBrowserMutation): Endpoint[] {
  return [createPendingEndpoint(), createResultEndpoint(), { path: '/retire', method: 'post', handler: async (req) => {
    let principal: string | undefined
    try {
      principal = await authorizeMutation(req)
      const input = resumeSchema.parse(req.data ?? JSON.parse(await boundedText(req, 2048)))
      const row = await readOwnedPaymentTransaction(req, input.paymentID, principal)
      if (input.cartID && input.cartID !== row.toss.snapshot.cartID) throw new Error('Attempt mismatch')
      return await runReconciliation(req, input, 'retire', async () => {
        await retireFailedPayment(req, input, deps)
        return response(200, { outcome: 'retired', transactionID: row.id, paymentID: input.paymentID })
      }, deps, { principal })
    } catch (error) {
      const stop = attemptReadStop(req, principal, error)
      if (stop) return response(stop.status, { outcome: stop.outcome })
      if (error instanceof PaymentReviewRequired) return response(409, { outcome: 'review-required' })
      return unavailable()
    }
  } }, { path: '/resume', method: 'post', handler: async (req) => {
    let principal: string | undefined
    try {
      principal = await authorizeMutation(req)
      const config = adapterConfig(deps, req)
      const input = resumeRequestSchema.parse(req.data ?? JSON.parse(await boundedText(req, 2048)))
      const row = await readOwnedPaymentTransaction(req, input.paymentID, principal)
      if (row.id !== input.transactionID || row.toss.snapshot.customerID !== String(req.user?.id)
        || input.cartID && input.cartID !== row.toss.snapshot.cartID) throw new Error('Attempt mismatch')
      if (!acceptsProviderAttempt(config, row)) {
        if (row.checkoutMethod === 'card') req.payload.logger.warn(tossKeyMismatch)
        throw new Error(tossKeyMismatch)
      }
      const statusOnly = () => response(200, { message: 'Payment status only', outcome: 'status-only',
        transactionID: row.id, paymentID: input.paymentID, status: row.status })
      if (!allowsLiveCheckout(config.mode, principal)) return statusOnly()
      if (config.mode === 'test' && !deps.config && !canRecordTestCard(config, row.toss.snapshot.version === 2)) return statusOnly()
      return await runReconciliation(req, input, 'resume', async () => {
        if (row.status !== 'pending') return statusOnly()
        // Held native attempts retain status; only the live checkout authority may reopen the SDK.
        if (row.toss.snapshot.version === 2 && !canStartNativePayment(deps, config)) return statusOnly()
        // The terms shown beside Resume must still apply, re-derived now (Review-B r3). If not, nothing opens and Toss
        // isn't asked: the page shows the new terms and waits for a new press.
        const terms = await currentRefundTerms(req, row.toss.snapshot)
        if (!sameRefundTerms(input.refundTerms, terms)) return response(200, { message: 'Refund terms changed', outcome: 'terms-changed',
          transactionID: row.id, paymentID: input.paymentID, refundTerms: terms })
        const evidence = await providerPayment(config, deps, input.paymentID, req)
        return withPaidReviewDecision(req, row.toss.snapshot.customerID, async local => {
          const current = await readPaymentTransaction(local, input.paymentID)
          try { await assertPurchaseWithoutPaidReview(local, row.toss.snapshot) }
          catch (error) {
            if (error instanceof PaymentReviewRequired) return response(409, { outcome: 'review-required' })
            throw error
          }
          if (current.status !== 'pending' || current.commerceReviewHold || current.commerceResolutionConflict || current.toss.snapshotHash !== row.toss.snapshotHash) return statusOnly()
          const missing = z.strictObject({ type: z.literal('PAYMENT_NOT_FOUND') }).safeParse(evidence).success
          if (!missing) {
            const failed = z.object({ id: providerPaymentId, status: z.literal('FAILED'), customer: z.object({ id: z.string() }),
              currency: z.literal('KRW'), amount: z.object({ total: z.int().positive(), paid: z.literal(0), cancelled: z.literal(0) }),
              disputes: z.array(z.unknown()).length(0).optional() }).safeParse(evidence)
            if (!failed.success) return statusOnly() // READY/PENDING/unknown never reopen the SDK.
            const payment = failed.data
            if (payment.id !== input.paymentID
              || payment.customer.id !== row.toss.snapshot.customerID || payment.amount.total !== row.amount) throw new Error('Provider mismatch')
            return response(200, { message: 'Failed payment may be retired', outcome: 'retirable', transactionID: row.id,
              paymentID: input.paymentID, status: 'failed' })
          }
          // Again at the decision to reopen (Review-B r4): the event as read now and a clock sampled after the provider
          // read. A late change opens nothing.
          const late = await currentRefundTerms(local, row.toss.snapshot)
          if (!sameRefundTerms(input.refundTerms, late)) return response(200, { message: 'Refund terms changed', outcome: 'terms-changed',
            transactionID: row.id, paymentID: input.paymentID, refundTerms: late })
          if (row.toss.snapshot.version === 2 && !canStartNativePayment(deps, config)) return statusOnly()
          return response(200, { message: 'Same payment may be resumed', outcome: 'resumable', transactionID: row.id,
            paymentID: input.paymentID, paymentRequest: paymentRequest(config, row, { email: req.user!.email, name: req.user!.name },
              paymentReturnOrigin(config, req)) })
        })
      }, deps, { principal })
    } catch (error) {
      const stop = attemptReadStop(req, principal, error)
      return stop ? response(stop.status, { outcome: stop.outcome }) : unavailable()
    }
  } }, { path: '/webhooks', method: 'post', handler: async (req) => {
    try {
      const config = adapterConfig(deps, req)
      const url = new URL(req.url ?? '')
      const authority = hasConfiguredRequestAuthority(req as Request, config.origin)
      if (!authority || url.search || req.headers.has('rsc')) throw new Error('Request rejected')
      if (pendingNotifications >= maxPendingNotifications) return notificationBusy()
      pendingNotifications++
      notificationRequests.add(req)
      try {
        // Notification fields can acknowledge an exact committed replay; fresh evidence always comes from Toss GET.
        const event = tossWebhookSchema.extend({ data: tossWebhookSchema.shape.data.extend({
          status: z.string().max(40).optional(), lastTransactionKey: z.string().min(1).max(200).nullish(),
        }) }).parse(JSON.parse(await boundedText(req, 16384)))
        const paymentID = paymentIdSchema.parse(event.data.orderId)
        const partialReplay = event.data.status === 'PARTIAL_CANCELED' ? event.data.lastTransactionKey ?? undefined : undefined
        return await reconcileProviderPayment(req, paymentID, deps, partialReplay)
      } finally {
        notificationRequests.delete(req)
        pendingNotifications--
      }
    } catch (error) {
      if (error instanceof NotificationCapacityUnavailable) return notificationBusy()
      // Unknown completion stays a 503 so Toss redelivers; every other failure is the generic 409.
      return error instanceof ReconciliationCompletionUnknown ? response(503, { message: 'Payment outcome is being confirmed' }) : unavailable()
    }
  } }]
}

const riskTypes: Record<string, string> = { CANCELLED: 'Transaction.Cancelled', PARTIAL_CANCELLED: 'Transaction.PartialCancelled' }

/**
 * SYSTEM: act on what Toss reports for one payment, read back by GET with the secret key (the webhook, and the admin
 * refund right after Toss accepts the cancel). A paid payment settles through the official confirm handler, exactly
 * as the browser's confirmation does; a cancellation is authenticated risk evidence for the review path. The member is
 * the payment's own customer, loaded here, never from the request.
 */
export async function reconcileProviderPayment(req: PayloadRequest, paymentID: string, deps: AdapterDependencies = {},
  partialReplay?: string, scheduled = false): Promise<Response> {
  const candidate = await req.payload.findByID({ collection: 'transactions', id: orderIdFromPaymentId(paymentID),
    overrideAccess: true, disableErrors: true, depth: 0, req, select: { paymentMethod: true } })
  if (candidate?.paymentMethod !== 'toss') return response(200, { outcome: 'ignored' })
  const config = adapterConfig(deps, req)
  const row = await readPaymentTransaction(req, paymentID)
  if (!acceptsProviderAttempt(config, row)) {
    if (row.checkoutMethod === 'card') req.payload.logger.warn(tossKeyMismatch)
    throw new Error(tossKeyMismatch)
  }
  const snapshot = row.toss.snapshot
  const identity = { transactionID: row.id, paymentID, cartID: snapshot.cartID,
    customerID: snapshot.customerID, snapshotHash: row.toss.snapshotHash }
  if (partialReplay && await hasAppliedPartialReversal(req, identity, partialReplay)) {
    return response(200, { outcome: 'already-reviewed' })
  }
  const customer = await req.payload.findByID({ collection: 'users', id: row.toss.snapshot.customerID,
    overrideAccess: true, depth: 0, req })
  if (String(customer.id) !== row.toss.snapshot.customerID) throw new Error('Customer mismatch')
  const previousUser = req.user
  const previousData = req.data
  const previousText = req.text
  const data = { cartID: row.toss.snapshot.cartID, transactionID: row.id, paymentID }
  try {
    req.user = { ...customer, collection: 'users' } as PayloadRequest['user']
    req.data = data
    req.text = async () => JSON.stringify(data)
    if (!await admitProviderRoutingRead(req, isProviderNotification(req) ? 'notification' : 'internal')) return notificationBusy()
    // Transport admission is not evidence. Only the authenticated response below can start reconciliation.
    const routed = await (deps.getPayment ? deps.getPayment({ paymentId: paymentID }) : getTossPayment(config, paymentID))
    const observed = z.object({ status: z.string().max(40), lastTransactionKey: z.string().min(1).max(200).nullish(),
      amount: z.object({ cancelled: z.int().nonnegative() }).optional() }).safeParse(routed)
    const status = observed.success ? observed.data.status : 'unknown'
    if (scheduled && (status === 'FAILED' || z.strictObject({ type: z.literal('PAYMENT_NOT_FOUND') }).safeParse(routed).success)) {
      if (row.order || !['pending', 'processing'].includes(row.status)) return response(200, { outcome: 'ignored' })
      if (status === 'FAILED') {
        const proof = failedEvidence.parse(routed)
        if (proof.id !== paymentID || proof.customer.id !== snapshot.customerID || proof.amount.total !== snapshot.totalAmount) return unavailable()
      }
      verifiedWebhooks.set(req, { id: paymentID, type: status === 'FAILED' ? 'Transaction.Failed' : 'Transaction.ExpiredAbsent' })
      return await runReconciliation(req, data, 'retire', async () => {
        await retireFailedPayment(req, data, deps)
        return response(200, { outcome: 'retired' })
      }, deps, { scheduled })
    }
    const expected = { paymentID, customerID: snapshot.customerID,
      totalAmount: snapshot.totalAmount, currency: snapshot.currency }
    let exactPaid = false
    if (status === 'PAID' || status === 'CANCELLED' || status === 'PARTIAL_CANCELLED') {
      const risk = classifyPaymentRisk(routed, expected)
      if (status === 'CANCELLED' && risk !== 'full-cancel') return unavailable()
      if (status === 'PARTIAL_CANCELLED' && !verifiesPartialCancellation(routed, expected)) return unavailable()
      if (status === 'PAID' && risk === 'clear') {
        try { validatePaidPayment(routed, expected); exactPaid = true }
        catch { /* Existing Paid review stays available; no recovery capability. */ }
      }
    }
    // Read after transport so a cancellation that committed during the GET
    // cannot make its freshly observed Paid state look like a prior replay.
    const generation = status === 'PAID'
      ? await cancellationGeneration(req, { ...data, customerID: snapshot.customerID, snapshotHash: row.toss.snapshotHash }) : null
    const eventID = 'toss:' + createHash('sha256').update(JSON.stringify([paymentID, status,
      observed.success ? observed.data.lastTransactionKey : null,
      observed.success ? observed.data.amount?.cancelled ?? 0 : 0, status === 'PAID' ? generation : null])).digest('hex')
    verifiedWebhooks.set(req, { id: eventID, type: status === 'PAID' ? 'Transaction.Paid' : riskTypes[status] ?? 'Transaction.Unknown' })
    if (status === 'PAID') return await runReconciliation(req, data, 'confirm', async () => {
      const handler = req.payload.config.endpoints?.find(endpoint => endpoint.method === 'post' && endpoint.path === '/payments/toss/confirm-order')?.handler
      if (!handler) throw new Error('Plugin confirmation unavailable')
      return settleIfProviderPaid(req, data.paymentID, async () => handler(req), deps, true)
    }, deps, { exactPaid, scheduled })
    const type = riskTypes[status]
    if (!type) return response(200, { outcome: 'observed', status })
    const partialKey = status === 'PARTIAL_CANCELLED' && observed.success ? observed.data.lastTransactionKey : undefined
    if (partialKey && await hasAppliedPartialReversal(req, identity, partialKey)) return response(200, { outcome: 'already-reviewed' })
    return await withSignedRiskEvidence(req, { id: eventID, type }, () => runReconciliation(req, data, 'risk', async () => {
      await assertPaymentRiskReviewed(req, data, eventID, deps)
      return response(200, { outcome: 'risk-reviewed' })
    }, deps))
  } finally {
    verifiedWebhooks.delete(req)
    req.user = previousUser
    req.data = previousData
    req.text = previousText
  }
}
