import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadTossConfig, isPinnedSandboxClient } from '../../../src/lib/commerce/toss/config'
import { readTossReturn, openTossWindow, type TossWidget, type TossWindowRequest } from '../../../src/lib/commerce/toss/browser'

const orderId = '91b6495b479b430698f183b729807aea'
const clientKey = 'test_gck_FAKEONLY001'
const secretKey = 'test_gsk_FAKEONLY002'
const env = { TOSS_PAYMENT_MODE: 'test', TOSS_ORIGIN: 'http://localhost:3000',
  TOSS_CLIENT_KEY: clientKey, TOSS_SECRET_KEY: secretKey, TOSS_SANDBOX_TEST_CLIENT_KEY: clientKey }

test('live cannot activate absent a distinct historical payment disposition', () => {
  const live = { TOSS_PAYMENT_MODE: 'live', TOSS_ORIGIN: 'https://fixture.example.invalid',
    TOSS_CLIENT_KEY: 'live_gck_FAKEONLY001', TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002' }
  assert.throws(() => loadTossConfig(live))
  assert.throws(() => loadTossConfig({ ...live, TOSS_LEGACY_CUTOVER: 'pending' }))
  assert.equal(loadTossConfig({ ...live, TOSS_LEGACY_CUTOVER: 'reviewed' })?.mode, 'live')
})

test('only matched widget key families open Quick Open; sandbox pins a test widget client', () => {
  const config = loadTossConfig(env)!
  assert.equal(config.clientKey, clientKey)
  assert.equal(isPinnedSandboxClient(config, env), true)
  assert.throws(() => loadTossConfig({ ...env, TOSS_CLIENT_KEY: 'test_ck_LEGACY001' }))
  assert.throws(() => loadTossConfig({ ...env, TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002' }))
  assert.equal(isPinnedSandboxClient(config, { ...env, TOSS_SANDBOX_TEST_CLIENT_KEY: 'test_gck_DIFFERENT' }), false)
})

test('only one canonical amount, key and order matching the saved order may become a confirm request', () => {
  const search = '?result=success&orderId=' + orderId + '&amount=45000&paymentKey=opaque_key'
  assert.deepEqual(readTossReturn(search, orderId), { paymentKey: 'opaque_key', amount: 45000 })
  for (const invalid of [search + '&amount=45000', search + '&orderId=' + orderId,
    search.replace('45000', '4.5e4'), search.replace('45000', '9007199254740992'),
    search.replace('success', 'fail'), search.replace('opaque_key', 'opaque%20key')]) {
    assert.equal(readTossReturn(invalid, orderId), null)
  }
  assert.equal(readTossReturn(search, 'another-order'), null)
})

test('widget renders with the frozen KRW amount; only the first explicit card event can request payment', async () => {
  const calls: unknown[] = []
  let resolveReady: () => void
  const ready = new Promise<void>((resolve) => { resolveReady = resolve })
  let card: ((event: { paymentMethod: { method: string } }) => void) | undefined
  const widget: TossWidget = {
    setAmount: async (value) => { calls.push(['amount', value]) },
    renderPaymentWindow: async (value) => {
      calls.push(['render', value])
      return {
        on: (name, handler) => { if (name === 'paymentRequest') { card = handler; resolveReady() } },
        destroy: async () => { calls.push('destroy') },
      }
    },
    requestPayment: async (value) => { calls.push(['request', value]) },
  }
  const request: TossWindowRequest = { orderId, orderName: 'Fixture edition', amount: { currency: 'KRW', value: 45000 },
    successUrl: 'http://localhost:3000/shop/payment?result=success',
    failUrl: 'http://localhost:3000/shop/payment?result=fail',
    clientKey, customerKey: 'fixture-customer-key', metadata: { customerID: 'member-fixture', transactionID: '36bc4bea-5f1c-4e99-8d74-5b08406b6f48' } }
  const signal = new AbortController().signal
  const opened = openTossWindow(widget, request, signal)
  await ready
  assert.deepEqual(calls, [['amount', request.amount], ['render', { orderName: request.orderName }]])
  card!({ paymentMethod: { method: 'CARD' } })
  card!({ paymentMethod: { method: 'CARD' } })
  assert.equal(await opened, 'requested')
  assert.equal(calls.filter((call) => Array.isArray(call) && call[0] === 'request').length, 1)
  const args = (calls[2] as [string, Record<string, unknown>])[1]
  assert.equal(args.orderId, orderId)
  assert.equal(args.clientKey, undefined)
  assert.equal(args.amount, undefined)
  assert.equal(calls.at(-1), 'destroy')
})
