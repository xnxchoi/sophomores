import { isReviewEditorProfile, isSandboxRuntime, reviewEditorOrigin, staffAuthOrigin } from '../../auth/review-editor-policy'
import { getPayloadMemberRuntime } from '../../member-auth/payload-runtime'
import { productionOrigin } from '../../phone-verification/server/config'
import { isPinnedSandboxChannel, loadPortOneConfig, reviewedTestChannel, type PortOneConfig } from '../../tickets/portone/config'

type Environment = Readonly<Record<string, string | undefined>>

// For the private operator preflight only: failures name fields, never their values or parser errors.
export function nativeLiveChannelDiagnostic(env: Environment): string {
  const missing = ['PORTONE_PAYMENT_MODE', 'PORTONE_ORIGIN', 'PORTONE_STORE_ID', 'PORTONE_CHANNEL_KEY',
    'PORTONE_API_SECRET', 'PORTONE_WEBHOOK_SECRET'].filter(key => !env[key]?.trim())
  if (missing.length) return 'Missing server settings: ' + missing.join(', ')
  if (env.PORTONE_PAYMENT_MODE !== 'live') return 'PORTONE_PAYMENT_MODE is not live.'
  try {
    const channel = loadPortOneConfig(env)
    if (!channel || productionOrigin(channel.origin) !== channel.origin || reviewedTestChannel?.channelKey === channel.channelKey ||
      isPinnedSandboxChannel(channel, env)) return 'PortOne origin or channel is not eligible for live checkout.'
    return 'Live PortOne server settings are structurally valid.'
  } catch { return 'Invalid PortOne server settings; check the configured origin, channel and credential formats.' }
}

/**
 * The protected preview's TEST checkout (owner, 29 Nov: "we can't test purchasing"): inspection only when every one
 * of these holds: a production build; the preview origin as the channel, staff and member origin; the password gate
 * on (PREVIEW_AUTH_MODE protected); the sandbox runtime; TEST mode in both the channel and the environment; and the
 * pinned sandbox channel as the active configuration. Live mode never qualifies here.
 */
function previewTestInspection(channel: PortOneConfig, env: Environment, memberOrigin: () => string | null | undefined): boolean {
  if (env.NODE_ENV !== 'production' || env.PORTONE_PAYMENT_MODE !== 'test' || channel.mode !== 'test' ||
    channel.localKpnTestCheckout || env.PREVIEW_AUTH_MODE !== 'protected' || !isSandboxRuntime(env)) return false
  if (channel.origin !== reviewEditorOrigin || staffAuthOrigin(env) !== reviewEditorOrigin ||
    memberOrigin() !== reviewEditorOrigin) return false
  const current = loadPortOneConfig(env)
  return current?.mode === 'test' && current.origin === channel.origin && current.storeId === channel.storeId &&
    current.channelKey === channel.channelKey && isPinnedSandboxChannel(current, env)
}

/** Both production states require the active public origin AND the same configured member origin. */
export function nativeProductionCheckoutState(
  channel: PortOneConfig | null,
  env: Environment = process.env,
  memberOrigin = () => getPayloadMemberRuntime()?.config.origin,
): 'disabled' | 'inspection' | 'live' {
  try {
    if (channel && previewTestInspection(channel, env, memberOrigin)) return 'inspection'
    if (!channel || channel.mode !== env.PORTONE_PAYMENT_MODE ||
      env.NODE_ENV !== 'production' || env.PREVIEW_AUTH_MODE !== 'public' || env.PREVIEW_RUNTIME !== undefined ||
      isReviewEditorProfile(channel.origin, env) || channel.localKpnTestCheckout) return 'disabled'
    const current = loadPortOneConfig(env)
    if (current?.mode !== channel.mode || current.origin !== channel.origin || current.storeId !== channel.storeId ||
      current.channelKey !== channel.channelKey || productionOrigin(channel.origin) !== channel.origin ||
      channel.origin !== staffAuthOrigin(env) || channel.origin !== memberOrigin()) return 'disabled'
    if (current.mode === 'live') return 'live'
    const reviewed = current.storeId === reviewedTestChannel?.storeId && current.channelKey === reviewedTestChannel.channelKey
    return current.origin === 'https://sophomores.co' && (reviewed || isPinnedSandboxChannel(current, env)) ? 'inspection' : 'disabled'
  } catch { return 'disabled' }
}

export function nativeLiveCheckoutReady(...args: Parameters<typeof nativeProductionCheckoutState>): boolean {
  return nativeProductionCheckoutState(...args) === 'live'
}

/** The sandbox and loopback KPN tooling were approved for guest/legacy tickets, not native-edition sales. */
export function canRecordTestCard(config: PortOneConfig, nativeEdition: boolean, env: Environment = process.env,
  memberOrigin = () => getPayloadMemberRuntime()?.config.origin): boolean {
  if (config.mode !== 'test') return false
  if (nativeProductionCheckoutState(config, env, memberOrigin) === 'inspection') return true
  if (nativeEdition || config.origin !== staffAuthOrigin(env) || config.origin !== memberOrigin()) return false
  const active = loadPortOneConfig(env)
  if (!active || active.mode !== 'test' || active.storeId !== config.storeId || active.channelKey !== config.channelKey ||
    active.origin !== config.origin) return false
  return active.localKpnTestCheckout || (config.origin === reviewEditorOrigin && isSandboxRuntime(env))
}

/** A bank order and a superseded card channel never enter provider reconciliation. */
export function acceptsPortOneAttempt(config: PortOneConfig, row: {
  checkoutMethod?: string | null
  portone: { storeID: string; channelKey: string; paymentMode?: string | null }
}): boolean {
  return row.checkoutMethod !== 'bank-transfer' && row.portone.storeID === config.storeId &&
    row.portone.channelKey === config.channelKey && (row.portone.paymentMode == null || row.portone.paymentMode === config.mode)
}
