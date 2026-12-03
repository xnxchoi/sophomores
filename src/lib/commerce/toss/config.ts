import { createHmac } from 'node:crypto'
import { z } from 'zod'

/*
 * Toss Payments directly (ADR-0047). Widget client keys (test_gck_ / live_gck_) are public;
 * widget secret keys (test_gsk_ / live_gsk_) are server-only. The key prefix is the
 * environment: Toss runs test keys against its test environment and never charges them, so the mode is derived from
 * the keys and must equal TOSS_PAYMENT_MODE. The legacy individual-integration key family is not accepted.
 */
type Environment = Readonly<Record<string, string | undefined>>
export type PaymentMode = 'test' | 'live'
export type TossConfig = Readonly<{
  mode: PaymentMode
  /** The site origin the payment window returns to (successUrl / failUrl). */
  origin: string
  clientKey: string
  secretKey: string
  /** A loopback-only test checkout (TOSS_LOCAL_TEST=enabled, test keys, an http loopback origin): local builds. */
  localTestCheckout: boolean
}>

// Toss's published test widget keys carry an underscore (test_gck_docs_…); until the shop is reviewed they are the only
// test keys a merchant has (owner, 4 Dec). Letters, digits and underscores only, so the value is still one plain token.
const key = (kind: 'gck' | 'gsk') => z.string().regex(new RegExp(`^(test|live)_${kind}_[A-Za-z0-9_]{8,120}$`))
export const keyMode = (value: string): PaymentMode => value.startsWith('live_') ? 'live' : 'test'

/** Stable server-only identity of the credentials used to prepare an attempt. */
export function tossKeyFingerprint({ mode, clientKey, secretKey }: TossConfig): string {
  return createHmac('sha256', secretKey).update(JSON.stringify(['sphmrs-toss-v1', mode, clientKey])).digest('hex')
}

/** Unset/`disabled` is off. Unknown values throw. */
export function loadPaymentMode(env: Environment = process.env): PaymentMode | null {
  const value = env.TOSS_PAYMENT_MODE
  if (!value || value === 'disabled') return null
  if (value === 'test' || value === 'live') return value
  throw new Error('Toss configuration unavailable.')
}

/**
 * The sandbox runtime (PREVIEW_RUNTIME set) pays only with the TEST client key pinned separately in
 * TOSS_SANDBOX_TEST_CLIENT_KEY: the configured key must equal it, and be a test key.
 */
export function isPinnedSandboxClient(config: { clientKey?: string }, env: Environment = process.env): boolean {
  const pinned = env.TOSS_SANDBOX_TEST_CLIENT_KEY
  return pinned?.startsWith('test_gck_') === true && config.clientKey === pinned
}

const loopback = ['localhost', '127.0.0.1', '[::1]']

export function loadTossConfig(env: Environment = process.env): TossConfig | null {
  try {
    if (env.TOSS_LOCAL_TEST !== undefined && env.TOSS_LOCAL_TEST !== 'disabled' && env.TOSS_LOCAL_TEST !== 'enabled') throw new Error()
    const localTestCheckout = env.TOSS_LOCAL_TEST === 'enabled'
    const mode = loadPaymentMode(env)
    if (!localTestCheckout && !mode) return null
    if (!mode || (localTestCheckout && mode !== 'test')) throw new Error()
    if (env.PREVIEW_RUNTIME !== undefined && mode !== 'test') throw new Error()
    const origin = new URL(env.TOSS_ORIGIN ?? '')
    if (origin.origin !== env.TOSS_ORIGIN || origin.username || origin.password
      || (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && loopback.includes(origin.hostname)))) throw new Error()
    const values = z.strictObject({ clientKey: key('gck'), secretKey: key('gsk') })
      .parse({ clientKey: env.TOSS_CLIENT_KEY, secretKey: env.TOSS_SECRET_KEY })
    // Prefixes prove the mode, not that Toss issued these two credentials together.
    if (keyMode(values.clientKey) !== mode || keyMode(values.secretKey) !== mode) throw new Error()
    if (localTestCheckout && (origin.protocol !== 'http:' || !loopback.includes(origin.hostname))) throw new Error()
    return Object.freeze({ mode, origin: origin.origin, ...values, localTestCheckout })
  } catch { throw new Error('Toss configuration unavailable.') }
}

let reportedUnavailable = false

/** Boot diagnostics are independent of the Payload environment schema and never include keys. */
export function reportTossConfiguration(env: Environment = process.env, log = console.error): void {
  try {
    if (loadTossConfig(env) || (env.TOSS_PAYMENT_MODE === 'disabled' && env.PREVIEW_RUNTIME === undefined)) return
  } catch { /* Invalid configuration is rejected by payment entrypoints, not by app boot. */ }
  if (!reportedUnavailable) {
    reportedUnavailable = true
    log('Toss payments unavailable: check payment configuration.')
  }
}
