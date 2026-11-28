import { isReviewCopyRequest, isSandboxRuntime, staffAuthOrigin } from "../../auth/review-editor-policy";
import { getPayloadMemberRuntime } from "../../member-auth/payload-runtime";
import type { PortOneConfig } from "../../tickets/portone/config";
import { adapterConfig } from "./adapter";

/** The parts of the server a readiness answer reads; tests stand them in, production uses the defaults. */
export type GuestPayReadinessSources = {
  /** The mounted adapter's own configuration read: throws when payments are disabled, a preview isn't the pinned sandbox, or it is invalid. */
  config?: () => PortOneConfig;
  /** The origin browser commerce mutations are checked against (assertCommerceBrowserMutation). */
  memberOrigin?: () => string | null | undefined;
  siteOrigin?: () => string;
  reviewCopy?: () => boolean;
  previewRuntime?: () => string | undefined;
  sandbox?: () => boolean;
};

/**
 * Whether a Guest purchase can start a fresh payment now: the same configuration the mounted PortOne adapter reads at
 * initiation, served from the origin that commerce mutations are held to. Fails closed: any read that throws, a
 * disabled or invalid configuration, a preview that isn't the pinned sandbox, the review copy, or an origin that isn't
 * both the member and the site origin. Advisory only: initiation re-reads all of it. Never pass keys or provider errors on.
 */
/**
 * ready: a fresh Guest payment can start. closed: fresh sales are off but the adapter is configured, so an existing
 * attempt can still be checked, resumed or retired. unavailable: the adapter's own configuration can't be read
 * (disabled, invalid, or a preview that isn't the pinned sandbox), so recovery would be refused too (Review-B, 29 Nov).
 */
export type GuestPayState = "ready" | "closed" | "unavailable";

export function guestPayState(sources: GuestPayReadinessSources = {}): GuestPayState {
  let read: () => PortOneConfig = () => adapterConfig({});
  if (sources.config) read = sources.config;
  try { read(); } catch { return "unavailable"; }
  return guestPayReady(sources) ? "ready" : "closed";
}

export function guestPayReady(sources: GuestPayReadinessSources = {}): boolean {
  const {
    config = () => adapterConfig({}),
    memberOrigin = () => getPayloadMemberRuntime()?.config.origin,
    siteOrigin = staffAuthOrigin,
    reviewCopy = () => isReviewCopyRequest(),
    previewRuntime = () => process.env.PREVIEW_RUNTIME,
    sandbox = () => isSandboxRuntime()
  } = sources;
  try {
    if (reviewCopy() || (previewRuntime() !== undefined && !sandbox())) return false;
    const current = config();
    if (current.origin !== siteOrigin() || current.origin !== memberOrigin()) return false;
    const origin = new URL(current.origin);
    if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) return current.mode === "test" && current.localKpnTestCheckout;
    return origin.protocol === "https:";
  } catch { return false; }
}
