import { isReviewEditorProfile, isSandboxRuntime, reviewEditorOrigin, staffAuthOrigin } from '../../auth/review-editor-policy'
import { getPayloadMemberRuntime } from '../../member-auth/payload-runtime'
import { productionOrigin } from '../../phone-verification/server/config'
import { isPinnedSandboxClient, keyMode, loadTossConfig, tossKeyFingerprint, type TossConfig } from '../toss/config'

type Environment = Readonly<Record<string, string | undefined>>

// For the private operator preflight only: failures name fields, never their values or parser errors.
export function nativeLiveChannelDiagnostic(env: Environment): string {
  const missing = ['TOSS_PAYMENT_MODE', 'TOSS_ORIGIN', 'TOSS_CLIENT_KEY', 'TOSS_SECRET_KEY'].filter(key => !env[key]?.trim())
  if (missing.length) return 'Missing server settings: ' + missing.join(', ')
  if (env.TOSS_PAYMENT_MODE !== 'live') return 'TOSS_PAYMENT_MODE is not live.'
  try {
    const channel = loadTossConfig(env)
    if (!channel || productionOrigin(channel.origin) !== channel.origin || keyMode(channel.clientKey) !== 'live' ||
      isPinnedSandboxClient(channel, env)) return 'Toss origin or keys are not eligible for live checkout.'
    return 'Live Toss server settings are structurally valid.'
  } catch { return 'Invalid Toss server settings; check the configured origin and key formats.' }
}

const productionHosts = new Set(['sophomores.co', 'www.sophomores.co', 'shop.sophomores.co'])
function isProductionHost(value?: string | null): boolean {
  const authority = value?.trim()
  if (!authority) return false
  try {
    const url = new URL(authority.includes('://') ? authority : `https://${authority}`)
    return productionHosts.has(url.hostname.replace(/\.$/, ''))
  } catch { return false }
}

/** A sandbox flag never authorizes TEST order writes for a production request or configuration. */
export function allowsTestSettlementOrigin(env: Environment, origin?: string, req?: { url?: string; headers?: Headers }): boolean {
  return ![origin, env.TOSS_ORIGIN, staffAuthOrigin(env), env.MEMBER_AUTH_ORIGIN, env.SHOP_HOST, req?.url, req?.headers?.get('origin'),
    req?.headers?.get('host'), ...(req?.headers?.get('x-forwarded-host')?.split(',') ?? [])].some(isProductionHost)
}

/** TEST payments in the sandbox exercise order settlement, never real funding. */
export function canSettleTestCard(channel: TossConfig, env: Environment = process.env,
  req?: Parameters<typeof allowsTestSettlementOrigin>[2]): boolean {
  return isSandboxRuntime(env) && channel.mode === 'test' &&
    channel.clientKey.startsWith('test_gck_') && channel.secretKey.startsWith('test_gsk_') &&
    allowsTestSettlementOrigin(env, channel.origin, req)
}

/** Both production states require the active public origin AND the same configured member origin. */
export function nativeProductionCheckoutState(
  channel: TossConfig | null,
  env: Environment = process.env,
  memberOrigin = () => getPayloadMemberRuntime()?.config.origin,
): 'disabled' | 'inspection' | 'test' | 'live' {
  try {
    if (channel && canSettleTestCard(channel, env)) {
      const current = loadTossConfig(env)
      return current?.clientKey === channel.clientKey && current.secretKey === channel.secretKey && current.origin === channel.origin &&
        channel.origin === staffAuthOrigin(env) && channel.origin === memberOrigin() ? 'test' : 'disabled'
    }
    if (!channel || channel.mode !== env.TOSS_PAYMENT_MODE ||
      env.NODE_ENV !== 'production' || env.PREVIEW_AUTH_MODE !== 'public' || env.PREVIEW_RUNTIME !== undefined ||
      isReviewEditorProfile(channel.origin, env) || channel.localTestCheckout) return 'disabled'
    const current = loadTossConfig(env)
    if (current?.mode !== channel.mode || current.origin !== channel.origin || current.clientKey !== channel.clientKey ||
      productionOrigin(channel.origin) !== channel.origin ||
      channel.origin !== staffAuthOrigin(env) || channel.origin !== memberOrigin()) return 'disabled'
    if (current.mode === 'live') return 'live'
    return current.origin === 'https://sophomores.co' && isPinnedSandboxClient(current, env) ? 'inspection' : 'disabled'
  } catch { return 'disabled' }
}

export function nativeLiveCheckoutReady(...args: Parameters<typeof nativeProductionCheckoutState>): boolean {
  return nativeProductionCheckoutState(...args) === 'live'
}

/** The sandbox and the loopback test checkout were approved for guest/legacy tickets, not native-edition sales. */
export function canRecordTestCard(config: TossConfig, nativeEdition: boolean, env: Environment = process.env,
  memberOrigin = () => getPayloadMemberRuntime()?.config.origin): boolean {
  if (config.mode !== 'test') return false
  const state = nativeProductionCheckoutState(config, env, memberOrigin)
  if (state === 'inspection' || state === 'test') return true
  if (nativeEdition || config.origin !== staffAuthOrigin(env) || config.origin !== memberOrigin()) return false
  const active = loadTossConfig(env)
  if (!active || active.mode !== 'test' || active.clientKey !== config.clientKey || active.origin !== config.origin) return false
  return active.localTestCheckout || (config.origin === reviewEditorOrigin && isSandboxRuntime(env))
}

export const tossKeyMismatch = 'Toss payment key pair does not match the prepared attempt'

/** A bank order and an attempt made with other keys never enter provider reconciliation. */
export function acceptsProviderAttempt(config: TossConfig, row: {
  checkoutMethod?: string | null
  toss: { clientKey: string; paymentMode?: string | null; keyFingerprint?: string | null }
}): boolean {
  return row.checkoutMethod !== 'bank-transfer' && row.toss.clientKey === config.clientKey &&
    row.toss.paymentMode === config.mode && row.toss.keyFingerprint === tossKeyFingerprint(config)
}
