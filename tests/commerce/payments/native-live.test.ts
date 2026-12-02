import assert from 'node:assert/strict'
import test from 'node:test'
import { loadTossConfig } from '../../../src/lib/commerce/toss/config'
import { acceptsProviderAttempt, nativeProductionCheckoutState } from '../../../src/lib/commerce/payments/native-live'

const origin = 'https://sophomores.co'
const env = { NODE_ENV: 'production', PREVIEW_AUTH_MODE: 'public', NEXT_PUBLIC_SERVER_URL: origin,
  TOSS_ORIGIN: origin, TOSS_PAYMENT_MODE: 'live', TOSS_LEGACY_CUTOVER: 'reviewed',
  TOSS_CLIENT_KEY: 'live_gck_FAKEONLY001', TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002' }

test('only the reviewed live widget identity opens public live checkout', () => {
  const channel = loadTossConfig(env)!
  assert.equal(nativeProductionCheckoutState(channel, env, () => origin), 'live')
  assert.equal(nativeProductionCheckoutState(channel, { ...env, TOSS_LEGACY_CUTOVER: undefined }, () => origin), 'disabled')
  assert.equal(nativeProductionCheckoutState(channel, { ...env, TOSS_CLIENT_KEY: 'live_gck_DIFFERENT' }, () => origin), 'disabled')
  assert.equal(acceptsProviderAttempt(channel, { checkoutMethod: 'card', toss: { clientKey: channel.clientKey, paymentMode: 'test' } }), false)
})

test('only a pinned widget opens protected TEST preview, never the public preview', () => {
  const preview = 'https://preview.sophomores.co'
  const sandbox = { ...env, NEXT_PUBLIC_SERVER_URL: preview, TOSS_ORIGIN: preview,
    PREVIEW_AUTH_MODE: 'protected', PREVIEW_RUNTIME: 'sandbox', TOSS_PAYMENT_MODE: 'test',
    TOSS_CLIENT_KEY: 'test_gck_FAKEONLY001', TOSS_SECRET_KEY: 'test_gsk_FAKEONLY002',
    TOSS_SANDBOX_TEST_CLIENT_KEY: 'test_gck_FAKEONLY001' }
  const channel = loadTossConfig(sandbox)
  assert.equal(nativeProductionCheckoutState(channel, sandbox, () => preview), 'inspection')
  for (const changes of [{ NODE_ENV: 'development' }, { PREVIEW_AUTH_MODE: 'public' }, { PREVIEW_RUNTIME: undefined },
    { TOSS_SANDBOX_TEST_CLIENT_KEY: undefined }, { REVIEW_OWNER_EMAIL: 'reviewer@fixture.invalid' }]) {
    assert.equal(nativeProductionCheckoutState(channel, { ...sandbox, ...changes }, () => preview), 'disabled')
  }
  assert.equal(nativeProductionCheckoutState(channel, sandbox, () => origin), 'disabled')
})
