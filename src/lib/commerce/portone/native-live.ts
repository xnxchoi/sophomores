import { isReviewEditorProfile, staffAuthOrigin } from '../../auth/review-editor-policy'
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

// A browser flag, a valid TEST channel, or an HTTPS preview is not live sales authority.
export function nativeLiveCheckoutReady(
  channel: PortOneConfig | null,
  env: Environment = process.env,
  memberOrigin = () => getPayloadMemberRuntime()?.config.origin,
): boolean {
  try {
    if (!channel || channel.mode !== 'live' || env.PORTONE_PAYMENT_MODE !== 'live' ||
      env.NODE_ENV !== 'production' || env.PREVIEW_AUTH_MODE !== 'public' || env.PREVIEW_RUNTIME !== undefined ||
      isReviewEditorProfile(channel.origin, env) || channel.localKpnTestCheckout ||
      reviewedTestChannel?.channelKey === channel.channelKey || isPinnedSandboxChannel(channel, env)) return false
    const current = loadPortOneConfig(env)
    return current?.mode === 'live' && current.origin === channel.origin && current.storeId === channel.storeId &&
      current.channelKey === channel.channelKey && productionOrigin(channel.origin) === channel.origin &&
      channel.origin === staffAuthOrigin(env) && channel.origin === memberOrigin()
  } catch { return false }
}
