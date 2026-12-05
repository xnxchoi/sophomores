import { z } from 'zod'
import type { TossConfig } from './config'

/*
 * Toss Payments core API v1 (docs.tosspayments.com/reference), server side only: Basic auth with the secret key and a
 * colon, a deadline, no redirects, no cache. Nothing here logs a key, a paymentKey or a response body. Every POST
 * carries an Idempotency-Key (Toss replays the first response for 15 days for the same key).
 *
 * Provider evidence is normalized into the ledger's provider-neutral shape (payments/proof.ts):
 *   { id: our payment ID (Toss orderId), status, customer.id (from metadata), currency, amount, disputes, paymentKey }
 * so settlement, risk review and reconciliation keep one contract.
 */
const BASE = 'https://api.tosspayments.com'

/** A definite provider answer the caller can't use; not a transport loss (the ledger's ownership isn't poisoned). */
export class CompletedProviderResponse extends Error {
  constructor() { super('Completed provider response rejected') }
}

const authorization = (config: TossConfig) => 'Basic ' + Buffer.from(config.secretKey + ':').toString('base64')
const errorSchema = z.object({ code: z.string().min(1).max(100) })

async function request(config: TossConfig, path: string, init: { method: 'GET' } | { method: 'POST'; body: unknown; idempotencyKey: string }) {
  const headers: Record<string, string> = { Authorization: authorization(config) }
  if (init.method === 'POST') {
    headers['Content-Type'] = 'application/json'
    headers['Idempotency-Key'] = init.idempotencyKey
  }
  const response = await fetch(BASE + path, { method: init.method, headers, redirect: 'error', cache: 'no-store',
    signal: AbortSignal.timeout(init.method === 'GET' ? 5_000 : 10_000),
    ...(init.method === 'POST' ? { body: JSON.stringify(init.body) } : {}) })
  const text = await response.text()
  let body: unknown
  try { body = JSON.parse(text) } catch { body = undefined }
  return { status: response.status, ok: response.ok, body }
}

const amount = z.int().nonnegative().max(Number.MAX_SAFE_INTEGER)
const tossPaymentSchema = z.object({
  orderId: z.string().min(6).max(64), paymentKey: z.string().min(1).max(200), status: z.string().min(1).max(40),
  currency: z.string().max(8), totalAmount: amount, balanceAmount: amount.optional(), method: z.string().max(40).nullish(),
  lastTransactionKey: z.string().min(1).max(200).nullish(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
  cancels: z.array(z.object({ cancelAmount: amount, cancelStatus: z.string().max(40).nullish() })).nullish(),
})
export type TossPayment = z.infer<typeof tossPaymentSchema>

const statusMap: Record<string, string> = {
  DONE: 'PAID', CANCELED: 'CANCELLED', PARTIAL_CANCELED: 'PARTIAL_CANCELLED', ABORTED: 'FAILED', EXPIRED: 'FAILED',
  READY: 'READY', IN_PROGRESS: 'IN_PROGRESS', WAITING_FOR_DEPOSIT: 'WAITING_FOR_DEPOSIT',
}

/** Toss's Payment object in the ledger's evidence shape; an unknown status passes through as itself (unsupported). */
export function normalizeTossPayment(value: unknown) {
  const payment = tossPaymentSchema.parse(value)
  const status = Object.hasOwn(statusMap, payment.status) ? statusMap[payment.status] : 'UNSUPPORTED'
  const captured = status === 'PAID' || status === 'CANCELLED' || status === 'PARTIAL_CANCELLED'
  const cancelled = (payment.cancels ?? []).filter((cancel) => cancel.cancelStatus == null || cancel.cancelStatus === 'DONE')
    .reduce((sum, cancel) => sum + cancel.cancelAmount, 0)
  if (captured && (cancelled > payment.totalAmount || payment.balanceAmount !== payment.totalAmount - cancelled ||
    (status === 'PAID' && cancelled !== 0) || (status === 'CANCELLED' && cancelled !== payment.totalAmount) ||
    (status === 'PARTIAL_CANCELLED' && (cancelled === 0 || cancelled === payment.totalAmount)))) {
    throw new CompletedProviderResponse()
  }
  const customer = typeof payment.metadata?.customerID === 'string' ? payment.metadata.customerID : ''
  return {
    id: payment.orderId, paymentKey: payment.paymentKey, status, customer: { id: customer }, currency: payment.currency,
    method: payment.method,
    lastTransactionKey: payment.lastTransactionKey,
    amount: { total: payment.totalAmount, paid: captured ? payment.totalAmount : 0, cancelled },
    balanceAmount: payment.balanceAmount, disputes: [] as unknown[],
  }
}
export type TossEvidence = ReturnType<typeof normalizeTossPayment>

/** GET /v1/payments/orders/{orderId}: the authoritative read. 404 NOT_FOUND_PAYMENT is typed absence. */
export async function getTossPayment(config: TossConfig, orderId: string): Promise<TossEvidence | { type: 'PAYMENT_NOT_FOUND' }> {
  const { status, ok, body } = await request(config, `/v1/payments/orders/${encodeURIComponent(orderId)}`, { method: 'GET' })
  const error = errorSchema.safeParse(body)
  if (status === 404 && error.success && error.data.code === 'NOT_FOUND_PAYMENT') return { type: 'PAYMENT_NOT_FOUND' }
  if (!ok) throw new CompletedProviderResponse()
  try { return normalizeTossPayment(body) } catch { throw new CompletedProviderResponse() }
}

export type ConfirmResult = { outcome: 'confirmed'; evidence: TossEvidence } | { outcome: 'refused'; code: string }

/**
 * POST /v1/payments/confirm with the exact amount the server recorded. Toss charges only here. A typed 4xx is a
 * definite refusal (the caller still reads the payment back by GET); a 5xx, an untyped answer or a lost response
 * throws, and the caller treats the outcome as unknown.
 */
export async function confirmTossPayment(config: TossConfig, input: { paymentKey: string; orderId: string; amount: number },
  idempotencyKey: string): Promise<ConfirmResult> {
  const { status, ok, body } = await request(config, '/v1/payments/confirm', { method: 'POST', idempotencyKey,
    body: { paymentKey: input.paymentKey, orderId: input.orderId, amount: input.amount } })
  if (ok) return { outcome: 'confirmed', evidence: normalizeTossPayment(body) }
  const error = errorSchema.safeParse(body)
  if (status >= 500 || !error.success) throw new Error('Provider confirm result unknown')
  return { outcome: 'refused', code: error.data.code }
}

export type CancelResult = { ok: true } | { ok: false; type: string; status?: number }

/** POST /v1/payments/{paymentKey}/cancel, full amount unless cancelAmount is given. */
export async function cancelTossPayment(config: TossConfig, input: { paymentKey: string; reason: string; cancelAmount?: number },
  idempotencyKey: string): Promise<CancelResult> {
  const { status, ok, body } = await request(config, `/v1/payments/${encodeURIComponent(input.paymentKey)}/cancel`, {
    method: 'POST', idempotencyKey,
    body: { cancelReason: input.reason.slice(0, 200), ...(input.cancelAmount !== undefined ? { cancelAmount: input.cancelAmount } : {}) } })
  if (ok) return { ok: true }
  const error = errorSchema.safeParse(body)
  if (status >= 500 || !error.success) throw new Error('Provider cancel result unknown')
  return { ok: false, type: error.data.code, status }
}

/**
 * A webhook body names a payment; it proves nothing. Toss's PAYMENT_STATUS_CHANGED carries the Payment object as data;
 * only its orderId is taken, and the handler reads the payment back by GET with the secret key before acting.
 */
export const tossWebhookSchema = z.object({ eventType: z.literal('PAYMENT_STATUS_CHANGED'),
  data: z.object({ orderId: z.string().min(6).max(64) }) })
