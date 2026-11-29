import "server-only";
import { createHash } from "node:crypto";
import { Pool } from "pg";
import { isSandboxRuntime, reviewEditorOrigin, staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { createOtp } from "./otp-core";
import { createPgOtpStore } from "./otp-store.server";
import { readSensConfig, sendSensSms } from "./sens";

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Which phone step the sign-up offers: live SMS through NCP SENS when its four settings are present; the preview's
 * test mode (fixed code 000000, nothing sent) only behind the protected preview gate on the sandbox runtime, the same
 * fence as the preview's test checkout; otherwise unavailable, and the step says so and can be skipped.
 */
export function otpMode(env: Env = process.env): "live" | "test" | "unavailable" {
  if (env.PRELAUNCH_OTP_MODE === "test") {
    return env.NODE_ENV === "production" && env.PREVIEW_AUTH_MODE === "protected" && isSandboxRuntime(env) &&
      staffAuthOrigin(env) === reviewEditorOrigin ? "test" : "unavailable";
  }
  return readSensConfig(env) && env.DATABASE_URI && env.PAYLOAD_SECRET ? "live" : "unavailable";
}

let service: ReturnType<typeof createOtp> | null = null;

/** The configured OTP service, or null when the phone step is unavailable here. */
export function preLaunchOtp(env: Env = process.env) {
  const mode = otpMode(env);
  if (mode === "unavailable" || !env.DATABASE_URI || !env.PAYLOAD_SECRET) return null;
  if (service) return service;
  const pool = new Pool({ connectionString: env.DATABASE_URI, max: 2, connectionTimeoutMillis: 2000, idleTimeoutMillis: 30_000 });
  const sens = readSensConfig(env);
  service = createOtp({
    store: createPgOtpStore(pool),
    // A key of its own, derived from the server secret, so these hashes mean nothing elsewhere.
    secret: createHash("sha256").update(`pre-launch-otp|${env.PAYLOAD_SECRET}`).digest("hex"),
    testCode: mode === "test" ? "000000" : undefined,
    // The text comes from the catalogue (PreLaunch.smsText) through the send route.
    deliver: async (phone, text) => {
      if (mode === "test" || !sens) return;
      try {
        await sendSensSms(sens, phone, text);
      } catch (error) {
        // One fixed line with the provider's HTTP status at most: no number, text or code (the first live send is
        // otherwise undiagnosable, since the route answers only "failed").
        const status = error instanceof Error && /\b\d{3}\b/.exec(error.message)?.[0];
        console.error(`Pre-launch SMS send failed${status ? ` (HTTP ${status})` : ""}.`);
        throw error;
      }
    }
  });
  return service;
}
