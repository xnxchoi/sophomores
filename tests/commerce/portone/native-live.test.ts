import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPortOneConfig, reviewedTestChannel } from '../../../src/lib/tickets/portone/config'
import { acceptsPortOneAttempt, nativeLiveCheckoutReady, nativeProductionCheckoutState } from '../../../src/lib/commerce/portone/native-live'

const origin = 'https://shop.example.invalid'
const env = {
  NODE_ENV: 'production', PREVIEW_AUTH_MODE: 'public', PORTONE_PAYMENT_MODE: 'live',
  PORTONE_ORIGIN: origin, NEXT_PUBLIC_SERVER_URL: origin, PORTONE_STORE_ID: 'store-synthetic',
  PORTONE_CHANNEL_KEY: 'synthetic-channel', PORTONE_API_SECRET: 'unused-test-only',
  PORTONE_WEBHOOK_SECRET: Buffer.alloc(32, 7).toString('base64'),
}
const channel = loadPortOneConfig(env)

test('native checkout accepts the configured live channel and rejects a stale mounted channel', () => {
  assert.equal(nativeLiveCheckoutReady(channel, env, () => origin), true)
  assert.equal(nativeLiveCheckoutReady(channel, { ...env, PORTONE_CHANNEL_KEY: 'another' }, () => origin), false)
})

test('inspection accepts only a pinned test identity at the public production origin and cannot cross the live switch', () => {
  const origin = 'https://sophomores.co'
  const inspection = { ...env, PORTONE_ORIGIN: origin, NEXT_PUBLIC_SERVER_URL: origin,
    PORTONE_PAYMENT_MODE: 'test', PORTONE_STORE_ID: reviewedTestChannel!.storeId, PORTONE_CHANNEL_KEY: reviewedTestChannel!.channelKey }
  const testChannel = loadPortOneConfig(inspection)!
  assert.equal(nativeProductionCheckoutState(testChannel, inspection, () => origin), 'inspection')
  for (const changes of [{ NODE_ENV: 'development' }, { PREVIEW_AUTH_MODE: 'private' }, { PREVIEW_RUNTIME: 'sandbox' },
    { PORTONE_CHANNEL_KEY: 'unreviewed' }, { PORTONE_ORIGIN: env.PORTONE_ORIGIN, NEXT_PUBLIC_SERVER_URL: env.PORTONE_ORIGIN }]) {
    const runtime = { ...inspection, ...changes }
    assert.equal(nativeProductionCheckoutState(loadPortOneConfig(runtime), runtime, () => runtime.PORTONE_ORIGIN), 'disabled')
  }
  assert.throws(() => loadPortOneConfig({ ...inspection, PORTONE_PAYMENT_MODE: 'live' }))
  assert.equal(acceptsPortOneAttempt(channel!, { checkoutMethod: 'card', portone: {
    storeID: testChannel.storeId, channelKey: testChannel.channelKey, paymentMode: 'test' } }), false)
})
