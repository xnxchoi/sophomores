import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadTossConfig, reportTossConfiguration, tossKeyFingerprint } from '../../../src/lib/commerce/toss/config'
import { adapterConfig } from '../../../src/lib/commerce/payments/adapter'
import { acceptsProviderAttempt } from '../../../src/lib/commerce/payments/native-live'
import { payloadEnvironmentSchema } from '../../../src/payload/configuration'

// Deliberately unusable synthetic keys.
const testEnv = { TOSS_PAYMENT_MODE: 'test', TOSS_ORIGIN: 'http://localhost:3000',
  TOSS_CLIENT_KEY: 'test_gck_FAKEONLY001', TOSS_SECRET_KEY: 'test_gsk_FAKEONLY002', TOSS_LOCAL_TEST: 'enabled' }
const liveEnv = { TOSS_PAYMENT_MODE: 'live', TOSS_ORIGIN: 'https://shop.example.test',
  TOSS_CLIENT_KEY: 'live_gck_FAKEONLY001', TOSS_SECRET_KEY: 'live_gsk_FAKEONLY002' }
const base = { DATABASE_URI: 'postgres://fixture@localhost:4141/sopho', PAYLOAD_SECRET: 'a'.repeat(64) }

test('the widget key pair and attempt must match the configured mode', () => {
  for (const env of [testEnv, liveEnv]) {
    const config = loadTossConfig(env)!
    assert.equal(config.mode, env.TOSS_PAYMENT_MODE)
    assert.equal(config.clientKey, env.TOSS_CLIENT_KEY)
    assert.equal(adapterConfig({ config }), config)
    const toss = { clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) }
    assert.equal(acceptsProviderAttempt(config, { toss }), true)
    assert.equal(acceptsProviderAttempt(config, { toss: { ...toss, paymentMode: config.mode === 'test' ? 'live' : 'test' } }), false)
    assert.equal(acceptsProviderAttempt(config, { toss: { ...toss, clientKey: 'other-fixture' } }), false)
    assert.equal(acceptsProviderAttempt({ ...config, secretKey: config.secretKey + '_rotated' }, { toss }), false)
    assert.equal(acceptsProviderAttempt(config, { toss: { ...toss, keyFingerprint: null } }), false)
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

test('missing, invalid and live sandbox settings do not stop Payload boot, but cannot enable payments', (t) => {
  const preview = { ...base, NEXT_PUBLIC_SERVER_URL: 'https://preview.sophomores.co', PREVIEW_RUNTIME: 'sandbox' }
  const valid = { ...preview, ...testEnv, TOSS_ORIGIN: preview.NEXT_PUBLIC_SERVER_URL, TOSS_LOCAL_TEST: undefined,
    TOSS_CLIENT_KEY: 'test_gck_docs_FAKEONLY01', TOSS_SECRET_KEY: 'test_gsk_docs_FAKEONLY02' }
  const log = t.mock.fn()
  reportTossConfiguration(valid, log)
  assert.equal(log.mock.callCount(), 0)
  assert.equal(loadTossConfig(valid)?.mode, 'test')
  for (const env of [preview, { ...valid, TOSS_SECRET_KEY: 'bad-secret-not-for-output' }, { ...preview, ...liveEnv }]) {
    assert.equal(payloadEnvironmentSchema.safeParse(env).success, true)
    assert.throws(() => adapterConfig({ config: loadTossConfig(env) }))
    reportTossConfiguration(env, log)
  }
  assert.deepEqual(log.mock.calls.map(call => call.arguments), [['Toss payments unavailable: check payment configuration.']])
  assert.equal(payloadEnvironmentSchema.safeParse({ ...base, ...liveEnv }).success, true)
  assert.equal(payloadEnvironmentSchema.safeParse({ ...preview, REVIEW_OWNER_EMAIL: 'owner@fixture.invalid' }).success, false)
})
