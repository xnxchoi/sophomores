import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPortOneConfig } from '../../../src/lib/tickets/portone/config'
import { nativeLiveCheckoutReady } from '../../../src/lib/commerce/portone/native-live'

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
