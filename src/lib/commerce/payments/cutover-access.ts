import { existsSync } from 'node:fs'

type Environment = Readonly<Record<string, string | undefined>>

/** This file lives in a fresh directory mounted read-only by the cutover installer. */
const cutoverAcceptance = '/run/sophomores-toss-cutover/accepted'

export function liveCheckoutRestricted(env: Environment = process.env): boolean {
  return env.TOSS_LIVE_CUTOVER_MEMBER_IDS !== undefined && !existsSync(cutoverAcceptance)
}

export function allowsLiveCheckout(mode: 'test' | 'live', memberID?: string, env: Environment = process.env): boolean {
  if (mode !== 'live' || !liveCheckoutRestricted(env)) return true
  return memberID !== undefined && (env.TOSS_LIVE_CUTOVER_MEMBER_IDS?.split(',').includes(memberID) ?? false)
}
