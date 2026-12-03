import { isReviewCopyRequest, isSandboxRuntime, staffAuthOrigin } from "../../auth/review-editor-policy";
import { getPayloadMemberRuntime } from "../../member-auth/payload-runtime";
import type { TossConfig } from "../toss/config";
import { adapterConfig } from "./adapter";
import { canRecordTestCard } from "./native-live";

/** The parts of the server a readiness answer reads; tests stand them in, production uses the defaults. */
export type GuestPayReadinessSources = {
  /** The mounted adapter's own configuration read: unavailable payment modes fail closed. */
  config?: () => TossConfig;
  /** The origin browser commerce mutations are checked against (assertCommerceBrowserMutation). */
  memberOrigin?: () => string | null | undefined;
  siteOrigin?: () => string;
  reviewCopy?: () => boolean;
  previewRuntime?: () => string | undefined;
  sandbox?: () => boolean;
  /** Whether a TEST channel may record a guest card attempt here (native-live canRecordTestCard). */
  testCard?: (channel: TossConfig) => boolean;
};

/** A new Guest payment must have a valid completion path. Sandbox TEST exercises settlement without real funds.
 * Closed blocks a new sale; unavailable also blocks resuming a provider flow on an untrusted origin. */
export type GuestPayState = "ready" | "closed" | "unavailable";

export function guestPayState(sources: GuestPayReadinessSources = {}): GuestPayState {
  const {
    config = () => adapterConfig({}),
    memberOrigin = () => getPayloadMemberRuntime()?.config.origin,
    siteOrigin = staffAuthOrigin,
    reviewCopy = () => isReviewCopyRequest(),
    previewRuntime = () => process.env.PREVIEW_RUNTIME,
    sandbox = () => isSandboxRuntime(),
    testCard = (channel) => canRecordTestCard(channel, false)
  } = sources;
  try {
    const preview = previewRuntime() !== undefined;
    if (reviewCopy() || (preview && !sandbox())) return "unavailable";
    const channel = config();
    const adapter = channel.origin;
    const site = siteOrigin();
    const authority = memberOrigin();
    if (!authority || authority !== site || adapter !== site) return "unavailable";
    if (preview && channel.mode !== "test" || channel.mode === "test" && !testCard(channel)) return "unavailable";
    if (preview) return "ready";
    const origin = new URL(adapter);
    if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) return channel.mode === "test" && channel.localTestCheckout ? "ready" : "closed";
    return origin.protocol === "https:" ? "ready" : "closed";
  } catch { return "unavailable"; }
}

export function guestPayReady(sources: GuestPayReadinessSources = {}): boolean {
  return guestPayState(sources) === "ready";
}
