import { APIError, type PayloadRequest } from 'payload'
import { z } from 'zod'
import { isCmsSuperAdmin } from '../../auth/access'
import { withCommerceWrite } from '../access'
import { assertOrderRequestAllowsRefund, hasActiveOrderRefund, ledgerAvailable, recordOrderRequestDispatch, releaseOrderRequestDispatch } from '../order-requests'
import { refundableOrderStatuses } from '../order-refund'
import { refundCutoff, refundPolicy } from '../refund-policy'
export { REFUND_CUTOFF_DAYS, refundCutoff } from '../refund-policy'
import { createCommerce, findCommerce, inPaymentTransaction, lockCommerce, paymentTransactionOutcome, readCommerce, relationshipID } from '../_shared/transaction'
import { adapterConfig, readPaymentTransaction, type AdapterDependencies } from './adapter'
import type { TossConfig } from '../toss/config'
import { cancelTossPayment, getTossPayment, type CancelResult } from '../toss/api'
import { acceptsProviderAttempt, tossKeyMismatch } from './native-live'
import { isSettledTestCardPayment } from '../payment-funding'

/**
 * Staff full refund (refunds S2, ADR-0047). The owner starts it from the admin; Toss does the money. This module only:
 * 1. records the request ahead of the call (a create-only ledger row, committed before Toss is asked), and
 * 2. asks Toss for a full cancel, with the request's own Idempotency-Key, so asking again cancels once.
 * The order becomes refunded only when an authenticated read of the payment shows the cancellation
 * (reconcileProviderPayment, payments/endpoints.ts: run right after Toss accepts, and again by Toss's webhook), which
 * then records the source as `admin` because this row exists. That is what cancels the dependent key once (ADR-0009).
 */
export const refundRequestScope = (transactionID: string) => `reconciliation-refund-request:${transactionID}`
export const refundRequestSchema = z.strictObject({
  orderID: z.string().min(1).max(128), transactionID: z.uuid(), paymentID: z.string().min(1).max(128),
  orderRequestID: z.uuid().optional(),
  amount: z.int().positive(), reason: z.string().min(1).max(200), requestedBy: z.string().min(1).max(128), requestedAt: z.iso.datetime(),
})

export type RefundOutcome =
  | { outcome: 'requested' | 'already-cancelled' | 'refunded' | 'unknown' }
  | { outcome: 'record-unconfirmed' }
  | { outcome: 'closed'; cutoffAt: string | null }
  | { outcome: 'refused'; providerType: string; definitive?: true; fenceRelease?: 'unconfirmed' }
  | { outcome: 'refused'; reason: RefusalReason }

type RefusalReason = 'personalised-edition' | 'not-refundable-product' | 'other-payment-channel'
type RefundRequest = z.infer<typeof refundRequestSchema>
type Recorded = null | { closed: string | null } | { refused: RefusalReason } | { request: RefundRequest; cutoff: number | null }
const cutoffAt = (cutoff: number | null) => cutoff === null ? null : new Date(cutoff).toISOString()

/** Toss's cancel request: the transport only, so a test passes a stand-in. */
export type ProviderCancel = (input: { paymentId: string; reason: string; amount: number; idempotencyKey: string })
  => Promise<CancelResult>

export type RefundDependencies = AdapterDependencies & { cancelPayment?: ProviderCancel; now?: () => number;
  /** The authenticated read-back after an accepted cancel (reconcileProviderPayment); replaced by tests. */
  reconcile?: (req: PayloadRequest, paymentID: string) => Promise<unknown> }

/**
 * Toss cancels by paymentKey, which only Toss holds: read the payment by our payment ID (its orderId) with the secret
 * key, check it is this payment and the whole amount is still refundable, then request that exact amount.
 */
class RefundDispatchStopped extends Error {
  constructor(readonly outcome: 'closed' | 'record-unconfirmed') { super('Refund not dispatched') }
}

function tossCancel(config: TossConfig, beforeDispatch: () => Promise<void>): ProviderCancel {
  return async ({ paymentId, reason, amount, idempotencyKey }) => {
    const payment = await getTossPayment(config, paymentId)
    if ('type' in payment) return { ok: false, type: 'NOT_FOUND_PAYMENT' }
    if (payment.id !== paymentId || payment.amount.total !== amount) throw new Error('Provider cancel result unknown')
    if (payment.status === 'CANCELLED') return { ok: false, type: 'ALREADY_CANCELED_PAYMENT' }
    if (payment.status !== 'PAID' || payment.amount.cancelled !== 0 || payment.balanceAmount !== amount || payment.currency !== 'KRW')
      return { ok: false, type: 'PAYMENT_NOT_FULLY_REFUNDABLE' }
    await beforeDispatch()
    return cancelTossPayment(config, { paymentKey: payment.paymentKey, reason, cancelAmount: amount }, idempotencyKey)
  }
}

/** The ledger row, written once per payment inside its own committed transaction; a repeat request reuses it. */
async function recordRefundRequest(req: PayloadRequest, orderID: string, reason: string, config: TossConfig, clock: () => number, orderRequestID?: string): Promise<Recorded> {
  return inPaymentTransaction(req, () => withCommerceWrite(req, async (): Promise<Recorded> => {
    await lockCommerce(req, [`order-benefits:${orderID}`])
    const order = await readCommerce(req, 'orders', orderID)
    if (order.commerceVersion !== 'commerce-v1') throw new APIError('Historical orders cannot be refunded here', 409, undefined, true)
    if (order.status === 'refunded') return null
    const inspectedDefectReturn = await assertOrderRequestAllowsRefund(req, orderID, orderRequestID)
    if (!refundableOrderStatuses.includes(String(order.status))) throw new APIError('This order cannot be refunded', 409, undefined, true)
    if (!Array.isArray(order.transactions) || order.transactions.length !== 1) throw new APIError('Order payment unavailable', 409, undefined, true)
    const transactionID = relationshipID(order.transactions[0])
    const document = await readCommerce(req, 'transactions', transactionID)
    if (document.paymentMethod === 'portone') return { refused: 'other-payment-channel' }
    const paymentID = z.object({ toss: z.object({ paymentID: z.string() }) }).parse(document).toss.paymentID
    const transaction = await readPaymentTransaction(req, paymentID)
    if (transaction.id !== transactionID || transaction.status !== 'succeeded' || transaction.order == null || relationshipID(transaction.order) !== orderID) {
      throw new APIError('Only a settled payment can be refunded', 409, undefined, true)
    }
    // The cancel goes to the Toss keys configured now; they may only be the ones this payment was taken with.
    if (order.transferConfirmedAt || order.paymentMethod === 'bank-transfer') return { refused: 'other-payment-channel' }
    if (!acceptsProviderAttempt(config, transaction)) {
      req.payload.logger.warn(tossKeyMismatch)
      return { refused: 'other-payment-channel' }
    }
    if (config.mode === 'test' && !isSettledTestCardPayment(order, transaction)) return { refused: 'other-payment-channel' }
    // What may be refunded, then the cutoff, both before anything is written or sent.
    const policy = refundPolicy(transaction.toss.snapshot)
    if (!policy.refundable && !(policy.reason === 'personalised-edition' && inspectedDefectReturn)) return { refused: policy.reason }
    let cutoff: number | null = null
    if (policy.refundable && policy.cutoff === 'event') {
      const eventID = transaction.toss.snapshot.eventID
      if (eventID == null) throw new APIError('Event unavailable', 409, undefined, true)
      cutoff = refundCutoff((await readCommerce(req, 'commerce-events', eventID)).partIStartsAt)
      if (cutoff === null) return { closed: null }
    }
    const scope = refundRequestScope(transactionID)
    const existing = await findCommerce(req, 'commerce-reconciliations', 'scope', scope)
    // The clock is read once, after every lock and lookup and just before the write, so a row is never written at or
    // past the cutoff (Review-A, 25 Nov). The same reading is the request's time.
    const at = clock()
    if (cutoff !== null && at >= cutoff) return { closed: cutoffAt(cutoff) }
    if (existing) {
      const request = refundRequestSchema.parse(existing.state)
      if ((!orderRequestID && request.orderRequestID) || (orderRequestID && !await ledgerAvailable(req, request, orderRequestID))) {
        throw new APIError('Refund belongs to an after-sale decision', 409, undefined, true)
      }
      return { request, cutoff }
    }
    const state = refundRequestSchema.parse({ orderID, transactionID, paymentID, orderRequestID, amount: transaction.amount, reason,
      requestedBy: String(req.user?.id), requestedAt: new Date(at).toISOString() })
    await createCommerce(req, 'commerce-reconciliations', { scope, state })
    return { request: state, cutoff }
  }))
}

/** Whether staff asked for this payment's refund (the source S1 records). */
export async function findRefundRequest(req: PayloadRequest, transactionID: string) {
  const row = await findCommerce(req, 'commerce-reconciliations', 'scope', refundRequestScope(transactionID))
  return row ? refundRequestSchema.parse(row.state) : undefined
}

export async function hasRefundRequest(req: PayloadRequest, transactionID: string): Promise<boolean> {
  const ledger = await findCommerce(req, 'commerce-reconciliations', 'scope', refundRequestScope(transactionID))
  if (!ledger) return false
  const parsed = refundRequestSchema.safeParse(ledger.state)
  return !parsed.success || !await ledgerAvailable(req, parsed.data) || await hasActiveOrderRefund(req, parsed.data.orderID)
}

/**
 * SYSTEM entry for the admin's "Refund in full". Super admin only; it runs outside any caller transaction so the
 * request row commits before Toss is asked. Replays reuse the same key, and a completed cancellation needs only read-back.
 */
export async function requestOrderRefund({ req, orderID, reason, orderRequestID, deps = {} }: {
  req: PayloadRequest; orderID: string; reason: string; orderRequestID?: string; deps?: RefundDependencies
}): Promise<RefundOutcome> {
  if (!isCmsSuperAdmin(req.user)) throw new APIError('Refunds are started by an administrator', 403, undefined, true)
  if (await req.transactionID) throw new Error('A refund request cannot run inside a caller transaction')
  const config = adapterConfig(deps, req)
  const clock = deps.now ?? Date.now
  const recorded = await recordRefundRequest(req, orderID, reason, config, clock, orderRequestID).catch((error: unknown) => {
    if (paymentTransactionOutcome(req) !== 'unknown') throw error
    req.payload.logger.warn({ msg: 'Refund request record unconfirmed; provider dispatch skipped' })
    return 'record-unconfirmed' as const
  })
  if (recorded === 'record-unconfirmed') return { outcome: recorded }
  if (!recorded) return { outcome: 'refunded' }
  if ('closed' in recorded) return { outcome: 'closed', cutoffAt: recorded.closed }
  if ('refused' in recorded) return { outcome: 'refused', reason: recorded.refused }
  const { request, cutoff } = recorded
  // Checked again just before Toss is asked: the write may have waited on locks across the cutoff.
  const beforeCutoff = () => cutoff === null || clock() < cutoff
  if (!beforeCutoff()) return { outcome: 'closed', cutoffAt: cutoffAt(cutoff) }
  let reserved = false
  const releaseOwnDispatch = async () => {
    if (!reserved || !orderRequestID) return
    reserved = false
    await releaseOrderRequestDispatch(req, orderID, orderRequestID)
  }
  const beforeDispatch = async () => {
    if (orderRequestID) {
      const ready = await recordOrderRequestDispatch(req, orderID, orderRequestID, beforeCutoff).catch((error: unknown) => {
        if (paymentTransactionOutcome(req) !== 'unknown') throw error
        return 'record-unconfirmed' as const
      })
      if (ready === 'record-unconfirmed') throw new RefundDispatchStopped(ready)
      if (!ready) throw new RefundDispatchStopped('closed')
      reserved = true
    }
    if (!beforeCutoff()) {
      await releaseOwnDispatch()
      throw new RefundDispatchStopped('closed')
    }
  }
  const cancel = deps.cancelPayment ?? tossCancel(config, beforeDispatch)
  let result: Awaited<ReturnType<ProviderCancel>>
  try {
    if (deps.cancelPayment) await beforeDispatch()
    result = await cancel({ paymentId: request.paymentID, reason: request.reason, amount: request.amount,
      idempotencyKey: `refund:${request.transactionID}` })
  } catch (error) {
    if (error instanceof RefundDispatchStopped) return error.outcome === 'closed'
      ? { outcome: 'closed', cutoffAt: cutoffAt(cutoff) } : { outcome: 'record-unconfirmed' }
    req.payload.logger.warn({ msg: 'Toss refund result unknown', orderID })
    return { outcome: 'unknown' }
  }
  if (!result.ok && result.type !== 'ALREADY_CANCELED_PAYMENT') {
    req.payload.logger.warn({ msg: 'Toss refused the refund', orderID, providerType: result.type })
    const refusal = { outcome: 'refused', providerType: result.type } as const
    if (result.status !== 403 || result.type !== 'NOT_CANCELABLE_PAYMENT') return refusal
    // Only this dispatch is proven to have had no effect. Do not retry a release whose commit is unknown.
    try {
      await releaseOwnDispatch()
      return { ...refusal, definitive: true }
    } catch {
      req.payload.logger.warn({ msg: 'Toss refund refusal confirmed; local fence release unconfirmed', orderID })
      return { ...refusal, definitive: true, fenceRelease: 'unconfirmed' }
    }
  }
  // Read the cancellation back now rather than wait for the webhook: it marks the order refunded and cancels its key
  // once. A failure here changes nothing; the webhook or a later refund press reads it again.
  try {
    await (deps.reconcile ?? ((local, paymentID) => import('./endpoints').then(({ reconcileProviderPayment }) =>
      reconcileProviderPayment(local, paymentID, deps))))(req, request.paymentID)
    if ((await readCommerce(req, 'orders', orderID)).status === 'refunded') return { outcome: 'refunded' }
  } catch {
    req.payload.logger.warn({ msg: 'Toss refund recorded; its confirmation is pending', orderID })
  }
  return { outcome: result.ok ? 'requested' : 'already-cancelled' }
}
