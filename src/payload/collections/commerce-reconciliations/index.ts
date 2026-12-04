import { ledgerCollection } from '@/lib/commerce/_shared/collection'
import { commerceServerWrite } from '@/lib/commerce/access'
import { attemptAccountingSchema, gateSchema, reconciliationEventSchema, reconciliationCatchupSchema, settlementObservationSchema, reconciliationEventScope, paidReviewCaseSchema, paidReviewScope, paidDispositionSchema, paidDispositionScope, paymentContradictionSchema, paymentContradictionScope } from '@/lib/commerce/payments/accounting'
import { isAppliedPartialReversal, isVerifiedPaymentCancellation } from '@/lib/commerce/payments/review'
import { partialReceiptSchema, partialReceiptScope } from '@/lib/commerce/payments/accounting'
import { pendingPaidSchema, pendingPaidScope, providerNotificationIngressScope, providerNotificationScope } from '@/lib/commerce/payments/accounting'
import { refundRequestSchema, refundRequestScope } from '@/lib/commerce/payments/refund'
import { seatSweepSchema, seatSweepScope } from '@/lib/commerce/seat-release'
import { isTransferDispositionDecision, isTransferReceiptDecision, transferDispositionSchema, transferDispositionScope, transferReceiptSchema, transferReceiptScope } from '@/lib/commerce/bank-transfer'
import { assertCommerceMailState } from '@/lib/commerce/mail/ledger'
import { ticketEmailSweepScope, ticketEmailSweepState } from "@/lib/commerce/keys/grant-catch-up"
import { paymentRecheckScope, paymentRecheckState } from '@/lib/commerce/payments/recheck'
import type { CollectionConfig } from 'payload'

/** Independent of plugin settlement, so pre-dispatch debits survive its rollback. */
export const CommerceReconciliations: CollectionConfig = {
  ...ledgerCollection('commerce-reconciliations', [
    { name: 'scope', type: 'text', required: true, unique: true },
    { name: 'state', type: 'json', required: true },
  ]),
  lockDocuments: false,
  hooks: { beforeChange: [({ req, data, originalDoc, operation }) => {
    if (!commerceServerWrite(req)) throw new Error('Reconciliation ledger is server-owned')
    if (operation === 'update' && data.scope !== undefined && data.scope !== originalDoc.scope) throw new Error('Reconciliation scope is immutable')
    const scope = String(data.scope ?? originalDoc?.scope)
    if (scope.startsWith('reconciliation-attempt:')) attemptAccountingSchema.parse(data.state)
    else if (/^reconciliation-event:[a-f0-9-]{36}:[a-f0-9]{64}$/.test(scope)) {
      if (operation !== 'create') throw new Error('Ingress evidence is immutable')
      const event = reconciliationEventSchema.parse(data.state)
      if (scope !== reconciliationEventScope(event.identity.transactionID, event.event.id)) throw new Error('Ingress evidence scope mismatch')
    }
    else if (/^reconciliation-(?:completion:[a-f0-9-]{36}:[a-f0-9-]{36}|risk:[a-f0-9-]{36}:[a-f0-9-]{36}:[a-f0-9]{64})$/.test(scope)) {
      if (operation !== 'create') throw new Error('Catch-up evidence is immutable')
      const marker = reconciliationCatchupSchema.parse(data.state)
      const expected = marker.risk ? `reconciliation-risk:${marker.identity.transactionID}:${marker.token}:${marker.risk.hash}`
        : `reconciliation-completion:${marker.identity.transactionID}:${marker.token}`
      if (scope !== expected || Boolean(marker.risk) === Boolean(marker.outcome)) throw new Error('Invalid catch-up evidence')
    }
    else if (scope.startsWith('reconciliation-observation:')) {
      if (operation !== 'create') throw new Error('Provider observation is immutable')
      const evidence = settlementObservationSchema.parse(data.state)
      if (scope !== `reconciliation-observation:${evidence.identity.transactionID}:${evidence.token}:${evidence.sequence}`) {
        throw new Error('Provider observation scope mismatch')
      }
    }
    else if (scope.startsWith('reconciliation-paid-pending:')) {
      if (operation !== 'create') throw new Error('Pending Paid evidence is immutable')
      const evidence = pendingPaidSchema.parse(data.state)
      if (scope !== pendingPaidScope(evidence.identity.transactionID)) throw new Error('Pending Paid scope mismatch')
    }
    else if (scope.startsWith('reconciliation-paid-review:')) {
      if (operation !== 'create') throw new Error('Paid review evidence is immutable')
      const evidence = paidReviewCaseSchema.parse(data.state)
      if (scope !== paidReviewScope(evidence.identity.transactionID)) throw new Error('Paid review scope mismatch')
    }
    else if (scope.startsWith('reconciliation-paid-disposition:')) {
      if (operation !== 'create') throw new Error('Payment disposition is immutable')
      const disposition = paidDispositionSchema.parse(data.state)
      if (scope !== paidDispositionScope(disposition.identity.transactionID, disposition.sequence)) throw new Error('Payment disposition scope mismatch')
      // Only the verified-cancellation write itself may record its disposition.
      if (!isVerifiedPaymentCancellation(req, disposition.identity.transactionID)) throw new Error('Verified cancellation required')
    }
    else if (scope.startsWith('reconciliation-partial-receipt:')) {
      const receipt = partialReceiptSchema.parse(data.state)
      if (operation !== 'create' || scope !== partialReceiptScope(receipt.identity, receipt.transactionKey) ||
        !isAppliedPartialReversal(req, receipt.identity.transactionID, receipt.transactionKey)) {
        throw new Error('Verified partial cancellation required')
      }
    }
    else if (scope.startsWith('reconciliation-paid-contradiction:')) {
      if (operation !== 'create') throw new Error('Payment contradiction is immutable')
      const contradiction = paymentContradictionSchema.parse(data.state)
      if (scope !== paymentContradictionScope(contradiction.identity.transactionID, contradiction.sequence)) throw new Error('Payment contradiction scope mismatch')
    }
    else if (scope === ticketEmailSweepScope) ticketEmailSweepState.parse(data.state)
    else if (scope === seatSweepScope) seatSweepSchema.parse(data.state)
    else if (scope === paymentRecheckScope) paymentRecheckState.parse(data.state)
    else if (scope.startsWith('reconciliation-refund-request:')) {
      // Staff refund (payments/refund.ts): written once, before Toss is asked to cancel.
      if (operation !== 'create') throw new Error('Refund request is immutable')
      const request = refundRequestSchema.parse(data.state)
      if (scope !== refundRequestScope(request.transactionID)) throw new Error('Refund request scope mismatch')
    }
    else if (scope.startsWith('bank-transfer-receipt:')) {
      const receipt = transferReceiptSchema.parse(data.state)
      if (operation !== 'create' || scope !== transferReceiptScope(receipt.orderID) ||
        !isTransferReceiptDecision(req, receipt)) throw new Error('Authorized transfer receipt required')
    }
    else if (scope.startsWith('bank-transfer-disposition:')) {
      const disposition = transferDispositionSchema.parse(data.state)
      if (operation !== 'create' || scope !== transferDispositionScope(disposition.orderID) ||
        !isTransferDispositionDecision(req, disposition)) throw new Error('Authorized transfer disposition required')
    }
    else if (scope.startsWith('mail-delivery:')) {
      // Customer email claims (src/lib/commerce/mail): created claimed, then sent or failed once.
      assertCommerceMailState(scope, operation, data.state ?? originalDoc?.state, originalDoc?.state)
    }
    else if (scope === 'reconciliation-provider-global' || scope === providerNotificationScope ||
      scope === providerNotificationIngressScope) gateSchema.parse(data.state)
    else throw new Error('Invalid reconciliation scope')
    return data
  }],
  beforeDelete: [() => { throw new Error('Reconciliation records cannot be deleted') }] },
}
