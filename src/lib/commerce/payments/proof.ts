import { z } from 'zod'
import { providerPaymentId } from './payment-id'
import type { PaymentObservation } from './outcome'

/*
 * Provider evidence in the ledger's neutral shape (toss/api.ts normalizeTossPayment). The provider read is authenticated
 * with the secret key of the configured mode, so the environment (test or live) is the key's own; identity is checked
 * by our payment ID (Toss orderId), the customer recorded in the payment's metadata, the exact total and the currency.
 */
const amount = z.int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const identity = z.string().trim().min(1).max(128)
const riskPaymentSchema = z.object({
  id: providerPaymentId, status: z.enum(['PAID', 'CANCELLED', 'PARTIAL_CANCELLED']),
  customer: z.object({ id: identity }), currency: z.literal('KRW'),
  amount: z.object({ total: amount.positive(), paid: amount, cancelled: amount }),
  // Retained proof records only absence/emptiness/risk, never dispute payloads.
  disputes: z.unknown().optional().transform((value) => value === undefined ? undefined
    : Array.isArray(value) && value.length === 0 ? [] : [true]),
})
const paymentSchema = riskPaymentSchema.extend({ status: z.literal('PAID'),
  method: z.enum(['CARD', '카드']),
  amount: z.object({ total: amount.positive(), paid: amount.positive(), cancelled: z.literal(0) }),
  disputes: z.array(z.unknown()).length(0) })
export type ExpectedPayment = { paymentID: string; customerID: string; totalAmount: number; currency: 'KRW' }

/** Zod's nested object projection strips the paymentKey, card data and every extra field. */
export const minimalPaymentRiskProof = (value: unknown) => riskPaymentSchema.parse(value)

// This order is the predecessor's JSON hash contract, not the PostgreSQL JSONB key order.
const legacyRiskSchema = z.object({
  id: riskPaymentSchema.shape.id, storeId: identity, status: riskPaymentSchema.shape.status,
  channel: z.object({ key: identity, type: z.enum(['TEST', 'LIVE']) }),
  customer: riskPaymentSchema.shape.customer, currency: riskPaymentSchema.shape.currency,
  amount: riskPaymentSchema.shape.amount, disputes: riskPaymentSchema.shape.disputes,
})
export function retainedPaymentRiskProof(value: unknown) {
  return typeof value === 'object' && value !== null && ('storeId' in value || 'channel' in value)
    ? legacyRiskSchema.parse(value) : minimalPaymentRiskProof(value)
}

const sameIdentity = (payment: { id: string; customer: { id: string }; amount: { total: number }; currency: string }, expected: ExpectedPayment) =>
  payment.id === expected.paymentID && payment.customer.id === expected.customerID &&
  payment.amount.total === expected.totalAmount && payment.currency === expected.currency

/** Provider evidence only; browser redirect and webhook bodies are not payment proof. */
export function validatePaidPayment(value: unknown, expected: ExpectedPayment): void {
  const payment = paymentSchema.parse(value)
  if (!sameIdentity(payment, expected) || payment.amount.paid !== expected.totalAmount) throw new Error('Payment could not be confirmed')
}

/** Only exact provider identity/total proof may cause any local quarantine write. */
export function classifyPaymentRisk(value: unknown, expected: ExpectedPayment): 'clear' | 'hold' | 'full-cancel' {
  const payment = minimalPaymentRiskProof(value)
  if (!sameIdentity(payment, expected)) throw new Error('Payment identity mismatch')
  const noDisputes = Array.isArray(payment.disputes) && payment.disputes.length === 0
  if (payment.status === 'CANCELLED' && payment.amount.cancelled === expected.totalAmount && payment.amount.paid <= expected.totalAmount
    && (payment.disputes === undefined || noDisputes)) return 'full-cancel'
  if (payment.status === 'PAID' && payment.amount.paid === expected.totalAmount && payment.amount.cancelled === 0 && noDisputes) return 'clear'
  return 'hold'
}

export function verifiesPartialCancellation(value: unknown, expected: ExpectedPayment): boolean {
  const parsed = riskPaymentSchema.safeParse(value)
  if (!parsed.success) return false
  const payment = parsed.data
  return sameIdentity(payment, expected) && payment.status === 'PARTIAL_CANCELLED' &&
    payment.amount.paid === expected.totalAmount && payment.amount.cancelled > 0 &&
    payment.amount.cancelled < expected.totalAmount
}

const observationSchema = riskPaymentSchema.extend({ status: z.string().min(1).max(80) })
const missingSchema = z.strictObject({ type: z.literal('PAYMENT_NOT_FOUND') })

/** Exact authoritative GET evidence only, never redirects or events. A generic
 * provider 404 must be supplied explicitly by its transport, not inferred from a
 * payment-shaped body; it is not typed PAYMENT_NOT_FOUND or proof of no charge.
 * Does not settle, retire, clear a hold or grant eligibility.
 */
export function classifyReconciliationPayment(value: unknown, expected: ExpectedPayment,
  local: 'unresolved' | 'succeeded' | 'terminal' | 'held',
  transport?: { kind: 'provider-not-found-generic' }): PaymentObservation {
  if (transport?.kind === 'provider-not-found-generic') return { kind: 'provider-not-found-generic' }
  if (missingSchema.safeParse(value).success) return { kind: local === 'unresolved' ? 'provider-not-found' : 'review-required' }
  const parsed = observationSchema.safeParse(value)
  if (!parsed.success) return { kind: 'integrity-stop' }
  const payment = parsed.data
  if (!sameIdentity(payment, expected)) return { kind: 'integrity-stop' }
  if (local === 'held' || local === 'terminal' || payment.status === 'CANCELLED' || payment.status === 'PARTIAL_CANCELLED'
    || payment.amount.cancelled > 0 || payment.disputes?.length) return { kind: 'review-required' }
  if (payment.status === 'PAID') {
    try { validatePaidPayment(value, expected); return { kind: 'provider-paid' } }
    catch { return { kind: 'integrity-stop' } }
  }
  if (payment.status === 'FAILED') {
    if (local === 'succeeded') return { kind: 'review-required' }
    return { kind: payment.amount.paid === 0 ? 'verified-failure' : 'integrity-stop' }
  }
  if (local === 'succeeded') return { kind: 'review-required' }
  if (payment.status === 'READY') return { kind: 'provider-ready' }
  return { kind: 'provider-unsupported', status: payment.status }
}
