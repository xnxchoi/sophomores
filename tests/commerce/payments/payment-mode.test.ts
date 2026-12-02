import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadTossConfig } from '../../../src/lib/commerce/toss/config'
import { adapterConfig } from '../../../src/lib/commerce/payments/adapter'
import { acceptsProviderAttempt } from '../../../src/lib/commerce/payments/native-live'
import { payloadEnvironmentSchema } from '../../../src/payload/configuration'

// Deliberately unusable synthetic keys.
const testEnv = { TOSS_PAYMENT_MODE: 'test', TOSS_ORIGIN: 'http://localhost:3000',
  TOSS_CLIENT_KEY: 'test_gck_FAKEONLY001', TOSS_SECRET_KEY: 'test_gsk_FAKEONLY002', TOSS_LOCAL_TEST: 'enabled' }
const liveEnv = { TOSS_PAYMENT_MODE: 'live', TOSS_ORIGIN: 'https://shop.example.test',
  TOSS_CLIENT_KEY: 'live_gck_FAKEONLY001', TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002', TOSS_LEGACY_CUTOVER: 'reviewed' }
const base = { DATABASE_URI: 'postgres://fixture@localhost:4141/sopho', PAYLOAD_SECRET: 'a'.repeat(64) }

test('the widget key pair and attempt must match the configured mode', () => {
  for (const env of [testEnv, liveEnv]) {
    const config = loadTossConfig(env)!
    assert.equal(config.mode, env.TOSS_PAYMENT_MODE)
    assert.equal(config.clientKey, env.TOSS_CLIENT_KEY)
    assert.equal(adapterConfig({ config }), config)
    assert.equal(acceptsProviderAttempt(config, { toss: { clientKey: config.clientKey, paymentMode: config.mode } }), true)
    assert.equal(acceptsProviderAttempt(config, { toss: { clientKey: config.clientKey, paymentMode: config.mode === 'test' ? 'live' : 'test' } }), false)
    assert.equal(acceptsProviderAttempt(config, { toss: { clientKey: 'other-fixture', paymentMode: config.mode } }), false)
  }
  assert.throws(() => loadTossConfig({ ...liveEnv, TOSS_SECRET_KEY: testEnv.TOSS_SECRET_KEY }))
  assert.throws(() => loadTossConfig({ ...testEnv, TOSS_ORIGIN: 'https://shop.example.test' }))
})

test('disabled stays the default and unknown modes are rejected', () => {
  assert.equal(loadTossConfig({}), null)
  assert.equal(loadTossConfig({ TOSS_PAYMENT_MODE: 'disabled' }), null)
  assert.throws(() => loadTossConfig({ ...testEnv, TOSS_PAYMENT_MODE: 'production' }), /Toss configuration unavailable/)
  assert.throws(() => adapterConfig({ config: null }))
})

test('incomplete live configuration fails the boot environment schema', () => {
  assert.equal(payloadEnvironmentSchema.safeParse(base).success, true)
  assert.equal(payloadEnvironmentSchema.safeParse({ ...base, ...testEnv }).success, true)
  assert.equal(payloadEnvironmentSchema.safeParse({ ...base, ...liveEnv }).success, true)
  for (const missing of ['TOSS_CLIENT_KEY', 'TOSS_SECRET_KEY', 'TOSS_ORIGIN', 'TOSS_LEGACY_CUTOVER']) {
    const result = payloadEnvironmentSchema.safeParse({ ...base, ...liveEnv, [missing]: undefined })
    assert.equal(result.success, false, missing)
    assert.equal(result.error?.issues[0]?.path.join('.'), 'TOSS_PAYMENT_MODE')
  }
})
