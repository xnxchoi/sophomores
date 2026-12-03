import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTossConfig } from '../../../src/lib/commerce/toss/config'
import { acceptsProviderAttempt, canSettleTestCard, nativeProductionCheckoutState } from '../../../src/lib/commerce/payments/native-live'

const origin = 'https://sophomores.co'
const env = { NODE_ENV: 'production', PREVIEW_AUTH_MODE: 'public', NEXT_PUBLIC_SERVER_URL: origin,
  TOSS_ORIGIN: origin, TOSS_PAYMENT_MODE: 'live',
  TOSS_CLIENT_KEY: 'live_gck_FAKEONLY001', TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002' }

test('only the reviewed live widget identity opens public live checkout', () => {
  const channel = loadTossConfig(env)!
  assert.equal(nativeProductionCheckoutState(channel, env, () => origin), 'live')
  assert.equal(nativeProductionCheckoutState(channel, { ...env, TOSS_CLIENT_KEY: 'live_gck_DIFFERENT' }, () => origin), 'disabled')
  assert.equal(acceptsProviderAttempt(channel, { checkoutMethod: 'card', toss: { clientKey: channel.clientKey, paymentMode: 'test' } }), false)
})

test('sandbox TEST checkout requires matching origin and TEST keys, not a second key pin or readiness attestation', () => {
  const preview = 'https://preview.sophomores.co'
  const sandbox = { ...env, NEXT_PUBLIC_SERVER_URL: preview, TOSS_ORIGIN: preview,
    PREVIEW_AUTH_MODE: 'protected', PREVIEW_RUNTIME: 'sandbox', TOSS_PAYMENT_MODE: 'test',
    TOSS_CLIENT_KEY: 'test_gck_FAKEONLY001', TOSS_SECRET_KEY: 'test_gsk_FAKEONLY002',
    TOSS_SANDBOX_TEST_CLIENT_KEY: 'test_gck_FAKEONLY001' }
  const channel = loadTossConfig(sandbox)
  assert.equal(nativeProductionCheckoutState(channel, sandbox, () => preview), 'test')
  for (const changes of [{ NODE_ENV: 'development' }, { PREVIEW_AUTH_MODE: 'public' }, { TOSS_SANDBOX_TEST_CLIENT_KEY: undefined }]) {
    assert.equal(nativeProductionCheckoutState(channel, { ...sandbox, ...changes }, () => preview), 'test')
  }
  for (const changes of [{ PREVIEW_RUNTIME: undefined }, { REVIEW_OWNER_EMAIL: 'reviewer@fixture.invalid' }]) {
    assert.equal(nativeProductionCheckoutState(channel, { ...sandbox, ...changes }, () => preview), 'disabled')
  }
  assert.equal(nativeProductionCheckoutState(channel, sandbox, () => origin), 'disabled')
})

test('sandbox TEST settlement denies production request and configured hosts independently', () => {
  const preview = 'https://preview.sophomores.co'
  const settings = { PREVIEW_RUNTIME: 'sandbox', NEXT_PUBLIC_SERVER_URL: preview, TOSS_ORIGIN: preview,
    TOSS_PAYMENT_MODE: 'test', TOSS_CLIENT_KEY: 'test_gck_FAKEONLY001', TOSS_SECRET_KEY: 'test_gsk_FAKEONLY002' }
  const channel = loadTossConfig(settings)!
  assert.equal(canSettleTestCard(channel, settings, new Request(preview)), true)
  assert.equal(canSettleTestCard(channel, settings, new Request('http://localhost:3000')), true)
  for (const host of ['sophomores.co', 'www.sophomores.co', 'shop.sophomores.co']) {
    const production = `https://${host}`
    const configured = { ...settings, NEXT_PUBLIC_SERVER_URL: production, TOSS_ORIGIN: production, MEMBER_AUTH_ORIGIN: production }
    assert.equal(nativeProductionCheckoutState(loadTossConfig(configured), configured, () => production), 'disabled')
    assert.equal(canSettleTestCard(channel, settings, new Request(production)), false)
    assert.equal(canSettleTestCard(channel, settings, new Request(preview, { headers: { host: `${host}:443` } })), false)
    assert.equal(canSettleTestCard(channel, settings, new Request(preview, { headers: { 'x-forwarded-host': `preview.sophomores.co, ${host}.` } })), false)
    assert.equal(canSettleTestCard(channel, { ...settings, SHOP_HOST: host }, new Request(preview)), false)
  }
})
