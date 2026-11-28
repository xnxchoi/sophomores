import { isReviewCopyRequest, isSandboxRuntime, staffAuthOrigin } from "../../auth/review-editor-policy";
import { adapterConfig } from "./adapter";

/** Advisory only. Initiation re-reads its configuration. Never pass keys or provider errors to the client. */
export function guestPayReady(): boolean {
  try {
    if (isReviewCopyRequest() || (process.env.PREVIEW_RUNTIME !== undefined && !isSandboxRuntime())) return false;
    const config = adapterConfig({});
    if (config.origin !== staffAuthOrigin()) return false;
    const origin = new URL(config.origin);
    if (["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)) return config.mode === "test" && config.localKpnTestCheckout;
    return origin.protocol === "https:";
  } catch { return false; }
}
