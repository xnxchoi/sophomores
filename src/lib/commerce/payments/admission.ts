import { APIError, type PayloadRequest } from 'payload'
import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { inCommerceTransaction, lockCommerce, readCommerce, relationshipID, paymentTransactionOutcome } from '../_shared/transaction'
import { adapterConfig, assertPrincipalUnchanged, assertReservedCardCanSettle, hasOrderBacklink, providerPayment, readOwnedPaymentTransaction, readPaymentTransaction, readSettlementProof, takeRolledBackConfirmationCapacityStop, type AdapterDependencies } from './adapter'
import { admitReconciliation, endReconciliation, hasReconciliationOwner, recordReconciliationEvent, readReconciliationStart, recordPaidReviewCase, hasPaidReviewCase, isPaidReplayBeforeCancellation, isClosedByVerifiedCancellation, type ReconciliationKind } from './accounting'
import { isProviderNotification, isVerifiedCommerceWebhook, verifiedCommerceEvent } from './endpoints'
import { assertPaymentRiskReviewed, flushDeferredPaymentRisk, PaymentReviewRequired } from './review'
import { projectLocalResult } from './result'
import { reconciliationPolicy } from './policy'
import { optionalRelationshipID } from '../purchase-snapshot'
import { acceptsProviderAttempt, canSettleTestCard, tossKeyMismatch } from './native-live'
import { allowsLiveCheckout } from './cutover-access'
import { accountedProviderGet, assertReconciliationFence, hasPendingPaidFence, hasRetainedSettlementRisk, paidReviewCustomerLock, NotificationCapacityUnavailable } from './accounting'
import { confirmTossPayment } from '../toss/api'
import { tossPaymentKey } from '../toss/browser'
import { z } from 'zod'

/** The financial outcome may have committed but its completion is unrecorded: Toss must redeliver (503, never 409). */
export class ReconciliationCompletionUnknown extends APIError {
  constructor() { super('Reconciliation completion unknown', 503) }
}
const reply = (outcome: string, status = 202, extra = {}) => Response.json({ outcome, ...extra }, { status,
  headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } })

type ReconciliationInput = { transactionID: string; paymentID: string; cartID?: string }
const identityFor = (row: Awaited<ReturnType<typeof readPaymentTransaction>>) => ({
  transactionID: row.id, paymentID: row.toss.paymentID, customerID: row.toss.snapshot.customerID,
  cartID: row.toss.snapshot.cartID, snapshotHash: row.toss.snapshotHash,
})
type ReconciliationOptions = {
  boundedRecheck?: boolean
  widgetApproval?: boolean
  scheduled?: boolean
  /** Only the provider dispatcher sets this after validating authenticated card evidence. */
  exactPaid?: boolean
  /** The member authorized at a browser entry point. Every read, the work and every reply stay pinned to it. */
  principal?: string
}

/** Admission surrounds the existing finalizer/review owners; it is not a finalizer. */
export async function runReconciliation(req: PayloadRequest, input: ReconciliationInput, kind: ReconciliationKind,
  work: () => Promise<Response>, deps: AdapterDependencies = {}, options: ReconciliationOptions = {}): Promise<Response> {
  const { principal } = options
  if (principal === undefined) return reconcile(req, input, kind, work, deps, options)
  const response = await reconcile(req, input, kind, async () => {
    assertPrincipalUnchanged(req, principal)
    return work()
  }, deps, options)
  // Early replies (review-required, local-read-required, terminal, admission stops) included.
  assertPrincipalUnchanged(req, principal)
  return response
}

async function reconcile(req: PayloadRequest, input: ReconciliationInput, kind: ReconciliationKind,
  work: () => Promise<Response>, deps: AdapterDependencies, options: ReconciliationOptions): Promise<Response> {
  // A verified webhook dispatch reenters secureEndpoint on the same native req.
  if (hasReconciliationOwner(req)) {
    if (!isVerifiedCommerceWebhook(req)) throw new Error('Nested reconciliation rejected')
    return work()
  }
  const config = adapterConfig(deps, req)
  // Browser entry: owner access before parsing, so foreign and missing attempts look the same.
  // The verified webhook resolves its attempt as SYSTEM after signature and store checks.
  const row = isVerifiedCommerceWebhook(req) ? await readPaymentTransaction(req, input.paymentID)
    : await readOwnedPaymentTransaction(req, input.paymentID, options.principal)
  const snapshot = row.toss.snapshot
  const tuple = identityFor(row)
  if (row.id !== input.transactionID || input.cartID && input.cartID !== snapshot.cartID
    || req.user?.collection !== 'users' || String(req.user.id) !== snapshot.customerID) throw new Error('Attempt mismatch')
  if (!acceptsProviderAttempt(config, row)) {
    if (row.checkoutMethod === 'card') req.payload.logger.warn(tossKeyMismatch)
    throw new Error(tossKeyMismatch)
  }
  // The bank ledger alone owns a wire, even when a TEST card opened the order.
  if (row.order && config.mode === 'test' && await isLinkedTestTransfer(req, row.order)) {
    return replayTestOrder(req, row, Boolean(verifiedCommerceEvent(req)))
  }
  if (!isVerifiedCommerceWebhook(req)) {
    if ((kind === 'resume' || kind === 'retire') && row.status !== 'succeeded' &&
        (await hasPaidReviewCase(req, tuple) || await hasPendingPaidFence(req, tuple))) return reply('review-required', 409)
    if (row.commerceReviewHold || row.commerceResolutionConflict) return reply('review-required', 409)
    if (row.status === 'succeeded') return kind === 'confirm' ? replaySettlement(req, row, false) : reply('local-read-required')
    if (['failed', 'cancelled', 'refunded'].includes(row.status)) return reply('local-terminal', 409)
  }
  const event = verifiedCommerceEvent(req)
  const paid = event?.type === 'Transaction.Paid'
  // A redelivered Paid that predates the verified full cancellation is stale and
  // cannot reopen the closed case. A Paid with a new event id is still reviewed.
  if (paid && await isPaidReplayBeforeCancellation(req, tuple, event.id)) return reply('already-cancelled', 200)
  // Preserve the signed signal before any reservation check can fail or provider read can run.
  const paidIdentity = paid ? { ...tuple, startedAt: await readReconciliationStart(req, row.id) } : undefined
  // Record exact Paid ingress immediately, but don't open an immutable review
  // case on the ordinary notification path before its capacity checks.
  const deferPaidCase = isProviderNotification(req) && options.exactPaid && row.status === 'pending' && !row.order
  if (paidIdentity && event) await recordReconciliationEvent(req, paidIdentity, event,
    (config.mode === 'live' || canSettleTestCard(config, process.env, req)) && row.status !== 'succeeded'
      ? deferPaidCase ? 'pending' : 'review' : undefined)
  const reservation = await (async () => {
    const reservations = await req.payload.find({ collection: 'commerce-reservations', req, overrideAccess: true, depth: 0,
      limit: 2, where: { attemptID: { equals: row.id } } })
    if (reservations.docs.length !== 1) throw new Error('Reservation integrity')
    const reserved = reservations.docs[0]
    if (reserved.attemptID !== row.id || reserved.snapshotHash !== row.toss.snapshotHash
      || relationshipID(reserved.customer) !== snapshot.customerID || relationshipID(reserved.product) !== snapshot.productID
      || optionalRelationshipID(reserved.event) !== snapshot.eventID || reserved.releaseID !== snapshot.releaseID || reserved.quantity !== snapshot.quantity
      || (!isVerifiedCommerceWebhook(req) && (reserved.state !== 'reserved' || reserved.order || row.order))) throw new Error('Reservation integrity')
    return reserved
  })().catch(async error => {
    if (deferPaidCase && paidIdentity && event) await recordPaidReviewCase(req, paidIdentity, event.id, 'review-required')
    throw error
  })
  const identity = paidIdentity ?? { ...tuple, startedAt: await readReconciliationStart(req, row.id) }
  if (event && !paid && event.type !== 'Transaction.Failed' && event.type !== 'Transaction.ExpiredAbsent') {
    await recordReconciliationEvent(req, identity, event)
  }
  // A redelivered cancellation of an attempt already closed by a verified full cancellation changes nothing.
  if (await cancellationVerified(req, input.paymentID, tuple, event)) return reply('already-cancelled', 200)
  if (paid) {
    const terminal = ['failed', 'cancelled', 'refunded'].includes(row.status) || reservation.state === 'released'
    if (row.commerceResolutionConflict || (row.commerceReviewHold && !terminal)) return reply('payment-quarantined', 200)
    if (row.status === 'succeeded') {
      const response = await replaySettlement(req, row, true)
      if (!response.ok) await recordPaidReviewCase(req, identity, event.id, 'review-required')
      return response
    }
  }
  const unavailableForSettlement = row.status !== 'pending' || row.order != null || reservation.state !== 'reserved' || reservation.order != null
  const decision = await admitReconciliation(req, identity, kind, req.payload, {
    automatic: Boolean(event && !paid), boundedRecheck: options.boundedRecheck, widgetApproval: options.widgetApproval,
    quarantineOnly: paid && unavailableForSettlement, exactPaid: options.exactPaid, scheduled: options.scheduled,
  })
  if (decision.decision !== 'started') {
    const reason = decision.decision
    if (paid && (reason === 'budget-stop' || reason === 'lifetime-stop' || reason === 'ownership-unknown' || reason === 'review-required')) {
      await recordPaidReviewCase(req, identity, event.id, reason)
    }
    return reply(decision.decision, event ? 409 : decision.decision === 'rate-stop' ? 429 : decision.decision === 'review-required' ? 409 : 202,
      { generation: decision.generation, nextCheckAt: decision.nextCheckAt, foregroundWaitMs: reconciliationPolicy.foregroundWaitMs })
  }
  let response: Response
  let disposition: 'completed' | 'review' = 'completed'
  try {
    // Another native owner may have settled between the first read and admission.
    const current = await readPaymentTransaction(req, input.paymentID)
    if (current.order && config.mode === 'test' && await isLinkedTestTransfer(req, current.order)) {
      response = await replayTestOrder(req, current, Boolean(event))
    } else if (current.status === 'succeeded' && kind !== 'risk') {
      response = kind === 'confirm' ? await replaySettlement(req, current, Boolean(event)) : reply('local-read-required', event ? 409 : 202)
    } else if (paid && (decision.bucket === 'risk' || unavailableForSettlement || current.status !== 'pending' || current.order)) {
      try {
        await assertPaymentRiskReviewed(req, input, undefined, deps, true)
      } catch (error) {
        if (!(error instanceof PaymentReviewRequired)) throw error
      }
      const reviewed = await readPaymentTransaction(req, input.paymentID)
      if (reviewed.status === 'succeeded') response = await replaySettlement(req, reviewed, true)
      else if (reviewed.commerceReviewHold || reviewed.commerceResolutionConflict) {
        disposition = 'review'
        response = reply('late-paid-quarantined', 200)
      } else throw new Error('Late Paid review did not persist a hold')
    } else {
      response = await work()
      if (takeRolledBackConfirmationCapacityStop(req) && !response.ok) throw new NotificationCapacityUnavailable()
    }
  } catch (error) {
    if (kind === 'confirm' && error instanceof PaymentReviewRequired) {
      disposition = 'review'
      response = reply('review-required', paid ? 200 : 409)
    } else {
      const outcome = paymentTransactionOutcome(req) === 'unknown' ? 'unknown'
        : error instanceof PaymentReviewRequired ? 'review' : 'completed'
      let completionUnknown = outcome === 'unknown'
      try { completionUnknown = await endReconciliation(req, outcome) === 'unknown' }
      catch { completionUnknown = true }
      if (paid && (completionUnknown || !(error instanceof NotificationCapacityUnavailable))) {
        await recordPaidReviewCase(req, identity, event.id, completionUnknown ? 'ownership-unknown' : 'review-required')
      }
      if (completionUnknown) throw new ReconciliationCompletionUnknown()
      if (error instanceof PaymentReviewRequired && await cancellationVerified(req, input.paymentID, tuple, event)) return reply('cancellation-verified', 200)
      throw error
    }
  }
  let completionUnknown
  try {
    completionUnknown = await endReconciliation(req, paymentTransactionOutcome(req) === 'unknown' ? 'unknown' : disposition) === 'unknown'
  } catch {
    // An acknowledged financial commit is never turned into a failed checkout.
    // The durable active ledger remains fenced for catch-up/escalation.
    req.payload.logger?.error({ msg: 'Reconciliation completion requires escalation', cause: 'ledger-completion-unconfirmed' })
    completionUnknown = true
  }
  if (completionUnknown && !(response.ok && paymentTransactionOutcome(req) === 'committed')) {
    if (paid) await recordPaidReviewCase(req, identity, event.id, 'ownership-unknown')
    return reply('ownership-unknown', 503)
  }
  if (paid && !response.ok) await recordPaidReviewCase(req, identity, event.id, 'review-required')
  return response
}

/** A checkout trigger may stop before the financial transaction opens. */
/**
 * The browser's return from the payment window (successUrl: paymentKey and amount). Held per request, never in
 * req.context or the body the plugin re-reads. Only the confirm-order entry sets it.
 */
const browserReturns = new WeakMap<PayloadRequest, { paymentKey: string; amount: number }>()
export function withBrowserReturn<T>(req: PayloadRequest, value: { paymentKey: string; amount: number }, work: () => Promise<T>): Promise<T> {
  browserReturns.set(req, value)
  return work().finally(() => browserReturns.delete(req))
}

/**
 * Toss charges only when the server confirms (POST /v1/payments/confirm). The amount the browser reports must equal the
 * amount recorded at preparation, and the confirm sends the recorded amount, never the browser's. The Idempotency-Key is
 * the attempt's own, so a settlement reported twice confirms once (Toss replays the first answer for 15 days). A typed
 * refusal (already confirmed, session expired) falls through to the authenticated GET, which decides.
 */
const recoverableAuthorization = z.object({
  status: z.literal('IN_PROGRESS'),
  id: z.string(),
  paymentKey: tossPaymentKey,
  customer: z.object({ id: z.string() }),
  amount: z.object({ total: z.int().positive(), paid: z.literal(0), cancelled: z.literal(0) }),
  currency: z.literal('KRW'),
  method: z.enum(['카드', 'CARD']),
})

class ApprovalPreflightRefused extends Error {}
const approvalPreflightMs = 5_000

async function confirmBrowserReturn(req: PayloadRequest, paymentID: string, deps: AdapterDependencies, webhook: boolean): Promise<'mismatch' | 'sent' | 'review'> {
  if (webhook) return 'sent'
  const browser = browserReturns.get(req)
  browserReturns.delete(req)
  const config = adapterConfig(deps, req)
  const row = await readPaymentTransaction(req, paymentID)
  if (!allowsLiveCheckout(config.mode, row.toss.snapshot.customerID)) return 'review'
  if (browser && (browser.amount !== row.amount || browser.amount !== row.toss.snapshot.totalAmount)) return 'mismatch'
  // A redirect is not proof of the method, key or buyer. The same authenticated lookup also recovers a lost redirect.
  if (!acceptsProviderAttempt(config, row)) throw new Error(tossKeyMismatch)
  const observed = await providerPayment(config, deps, paymentID, req)
  const authorization = recoverableAuthorization.safeParse(observed)
  if (!authorization.success) return 'sent'
  const proof = authorization.data
  if (proof.id !== paymentID || proof.amount.total !== row.amount || proof.customer.id !== row.toss.snapshot.customerID ||
    (browser && browser.paymentKey !== proof.paymentKey)) return 'mismatch'
  const identity = { transactionID: row.id, paymentID, snapshotHash: row.toss.snapshotHash,
    customerID: row.toss.snapshot.customerID, cartID: row.toss.snapshot.cartID }
  const confirm = deps.confirmPayment ?? ((input, key) => confirmTossPayment(config, input, key))
  const input = { paymentKey: proof.paymentKey, orderId: paymentID, amount: row.amount }
  const preflightDeadline = performance.now() + approvalPreflightMs
  try {
    await accountedProviderGet(req, paymentID, () => confirm(input, `confirm:${row.id}`), dispatch =>
      inCommerceTransaction(req, async () => {
        // Match review's lock order. Keep the preflight locks through the bounded
        // POST, but never over the authoritative read-back or local finalization.
        try {
          const db = req.payload.db as unknown as PostgresAdapter
          const tx = db.sessions[String(await req.transactionID)]?.db
          if (!tx || performance.now() >= preflightDeadline) throw new Error('Approval preflight unavailable')
          // Bound SQL waits on this connection without changing the pool or the finalizer.
          await tx.execute(sql`SET LOCAL lock_timeout = '1s'`)
          await tx.execute(sql`SET LOCAL statement_timeout = '2s'`)
          await lockCommerce(req, [paidReviewCustomerLock(identity.customerID)])
          const current = await assertReservedCardCanSettle(req, row, config)
          if (current.status !== 'pending' || current.amount !== input.amount ||
            await hasRetainedSettlementRisk(req, identity) || await hasPaidReviewCase(req, identity) || await hasPendingPaidFence(req, identity) ||
            await hasOrderBacklink(req, row.id)) throw new Error('Approval preflight refused')
          await assertReconciliationFence(req)
        } catch { throw new ApprovalPreflightRefused() }
        if (performance.now() >= preflightDeadline) throw new ApprovalPreflightRefused()
        return dispatch()
      }))
  } catch (error) {
    if (error instanceof ApprovalPreflightRefused) return 'review'
    throw error
  }
  return 'sent'
}

export async function settleIfProviderPaid(req: PayloadRequest, paymentID: string, settle: () => Promise<Response>,
  deps: AdapterDependencies = {}, webhook = false): Promise<Response> {
  // An amount that differs from the recorded one is refused before Toss is asked: nothing is confirmed or charged.
  const approval = await confirmBrowserReturn(req, paymentID, deps, webhook)
  if (approval === 'mismatch') return reply('amount-mismatch', 409)
  if (approval === 'review') return reply('review-required', 409)
  const observation = await readSettlementProof(req, paymentID, deps)
  if (observation === 'provider-paid') {
    // The official handler can return a rejection or throw; only an acknowledged
    // rollback lets the separate review transaction consume second-read proof.
    try { return await settle() }
    finally { await flushDeferredPaymentRisk(req) }
  }
  await flushDeferredPaymentRisk(req)
  if (webhook) return reply('local-unresolved', 409) // Toss should redeliver.
  if (observation === 'review-required' || observation === 'integrity-stop') return reply(observation, 409)
  return reply('local-unresolved')
}

async function replaySettlement(req: PayloadRequest, row: Awaited<ReturnType<typeof readPaymentTransaction>>, webhook: boolean) {
  try {
    const local = await projectLocalResult(req, row)
    const current = await readPaymentTransaction(req, row.toss.paymentID)
    if (local.outcome === 'confirmed' && JSON.stringify(current) === JSON.stringify(row)
      && req.user?.collection === 'users' && String(req.user.id) === row.toss.snapshot.customerID) {
      return webhook ? reply('already-confirmed', 200) : reply('already-confirmed', 200, {
        orderID: local.orderID, transactionID: local.transactionID,
      })
    }
  } catch { /* Incomplete or inconsistent linkage is not a replay receipt. */ }
  return reply('review-required', 409)
}

async function replayTestOrder(req: PayloadRequest, row: Awaited<ReturnType<typeof readPaymentTransaction>>, webhook: boolean) {
  const local = await projectLocalResult(req, row)
  if (JSON.stringify(await readPaymentTransaction(req, row.toss.paymentID)) !== JSON.stringify(row) ||
      req.user?.collection !== 'users' || String(req.user.id) !== row.toss.snapshot.customerID) return reply('local-read-required', 409)
  if (local.outcome === 'awaiting-transfer' || local.outcome === 'confirmed') return webhook
    ? reply('already-recorded', 200)
    : reply(local.outcome, 200, { orderID: local.orderID, transactionID: row.id })
  return reply(local.outcome, local.outcome === 'local-terminal' && webhook ? 200 : 409)
}

async function isLinkedTestTransfer(req: PayloadRequest, order: NonNullable<Awaited<ReturnType<typeof readPaymentTransaction>>['order']>) {
  const stored = await readCommerce(req, 'orders', relationshipID(order))
  return stored.status === 'awaiting-transfer' || stored.transferReference != null ||
    stored.transferConfirmedAt != null || stored.transferConfirmedBy != null
}

/**
 * A verified full cancellation is terminal, so Toss is answered 200 for it and for its redeliveries: retrying cannot
 * change it (coordinator, 24 Nov). Unverified, partial or ambiguous cancellations keep their non-2xx answer.
 */
async function cancellationVerified(req: PayloadRequest, paymentID: string, tuple: Parameters<typeof isClosedByVerifiedCancellation>[1],
  event: ReturnType<typeof verifiedCommerceEvent>): Promise<boolean> {
  if (event?.type !== 'Transaction.Cancelled') return false
  const current = await readPaymentTransaction(req, paymentID)
  return ['cancelled', 'failed'].includes(current.status) && await isClosedByVerifiedCancellation(req, tuple, current.commerceResolutionConflict)
}
