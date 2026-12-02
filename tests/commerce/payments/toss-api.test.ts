import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cancelTossPayment, confirmTossPayment, getTossPayment, normalizeTossPayment } from '../../../src/lib/commerce/toss/api'

test('captured card evidence rejects balances that contradict the captured or cancelled amount', () => {
  const paid = { orderId: '91b6495b479b430698f183b729807aea', paymentKey: 'fixture-key',
    status: 'DONE', method: 'CARD', currency: 'KRW', totalAmount: 45000, balanceAmount: 45000 }
  assert.equal(normalizeTossPayment(paid).status, 'PAID')
  assert.throws(() => normalizeTossPayment({ ...paid, balanceAmount: 44000 }))
  assert.throws(() => normalizeTossPayment({ ...paid, balanceAmount: undefined }))
  assert.throws(() => normalizeTossPayment({ ...paid, status: 'CANCELED', balanceAmount: 45000 }))
})

test('wire statuses cannot alias internal financial outcomes', () => {
  for (const status of ['PAID', 'CANCELLED', 'PARTIAL_CANCELLED', 'FAILED', 'constructor']) {
    const normalized = normalizeTossPayment({ orderId: '91b6495b479b430698f183b729807aea', paymentKey: 'fixture-key',
      status, method: 'CARD', currency: 'KRW', totalAmount: 45000, balanceAmount: 45000 })
    assert.equal(normalized.status, 'UNSUPPORTED')
    assert.equal(normalized.amount.paid, 0)
  }
})

const config = { mode: 'test' as const, origin: 'http://localhost:3000', localTestCheckout: true,
  clientKey: 'test_gck_FAKEONLY001', secretKey: 'test_gsk_FAKEONLY002' }

test('Toss transport sends the exact amount and idempotency keys; only read-back proves a full refund', async (t) => {
  const orderId = '91b6495b479b430698f183b729807aea'
  const paymentKey = 'opaque-pay-key'
  const amount = 45000
  const original = { orderId, paymentKey, totalAmount: amount, balanceAmount: amount, currency: 'KRW',
    status: 'DONE', method: 'CARD', metadata: { customerID: 'fixture-member' } }
  const cancelled = { ...original, status: 'CANCELED', balanceAmount: 0,
    cancels: [{ cancelAmount: amount, cancelStatus: 'DONE' }] }
  const calls: Array<{ target: string; method?: string; key: string | null; body: unknown }> = []
  t.mock.method(globalThis, 'fetch', async (target: string, init: RequestInit) => {
    const headers = new Headers(init.headers)
    assert.equal(headers.get('authorization'), 'Basic ' + Buffer.from(config.secretKey + ':').toString('base64'))
    assert.equal(init.redirect, 'error')
    calls.push({ target, method: init.method, key: headers.get('idempotency-key'),
      body: typeof init.body === 'string' ? JSON.parse(init.body) : null })
    return Response.json(calls.length === 1 ? original : cancelled)
  })

  assert.equal((await confirmTossPayment(config, { orderId, paymentKey, amount }, 'confirm:fixture')).outcome, 'confirmed')
  assert.deepEqual(await cancelTossPayment(config, { paymentKey, reason: 'Fixture refund', cancelAmount: amount }, 'refund:fixture'), { ok: true })
  const proof = await getTossPayment(config, orderId)
  assert.equal('status' in proof && proof.status, 'CANCELLED')
  assert.equal('amount' in proof && proof.amount.cancelled, amount)
  assert.deepEqual(calls, [
    { target: 'https://api.tosspayments.com/v1/payments/confirm', method: 'POST', key: 'confirm:fixture', body: { orderId, paymentKey, amount } },
    { target: 'https://api.tosspayments.com/v1/payments/opaque-pay-key/cancel', method: 'POST', key: 'refund:fixture',
      body: { cancelReason: 'Fixture refund', cancelAmount: amount } },
    { target: 'https://api.tosspayments.com/v1/payments/orders/' + orderId, method: 'GET', key: null, body: null },
  ])
})
