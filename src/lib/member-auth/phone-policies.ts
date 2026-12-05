import { isSandboxRuntime } from "@/lib/auth/review-editor-policy";
import { isProductionPhoneProfile, PRODUCTION_PHONE_ORIGIN, PRODUCTION_PHONE_POLICY } from "../phone-verification/server/config";

const LOCAL_PILOT = "local-skt-zoho-arc-v1";
const PREVIEW_TRIAL = "preview-trial-zoho-arc-v1";
const PREVIEW_ORIGIN = "https://preview.sophomores.co";
type Environment = Readonly<Record<string, string | undefined>>;

/** The preview carrier trial's authority: main's sandbox runtime, production phone mode, exactly the preview origin. */
function previewTrialAuthority(env: Environment): boolean {
  return isSandboxRuntime(env) && env.PHONE_VERIFICATION_MODE === "production"
    && env.PHONE_VERIFICATION_ORIGIN === PREVIEW_ORIGIN && env.MEMBER_AUTH_ORIGIN === PREVIEW_ORIGIN;
}
function localPilot(env: Environment): boolean {
  return env.PHONE_VERIFICATION_MODE === "local" && env.MEMBER_AUTH_MODE === "local";
}

/**
 * Proofs a NEW binding may consume. The SKT pilot only in local mode; the preview carrier trial (owner, 24 Nov) only
 * under the preview trial authority. The public site consumes only its own policy.
 */
export function bindablePhonePolicies(env: Environment = process.env): readonly string[] {
  if (localPilot(env)) return [LOCAL_PILOT];
  if (previewTrialAuthority(env)) return [PREVIEW_TRIAL];
  return isProductionPhoneProfile(env) && env.MEMBER_AUTH_MODE === "production"
    && env.MEMBER_AUTH_ORIGIN === PRODUCTION_PHONE_ORIGIN ? [PRODUCTION_PHONE_POLICY] : [];
}

/**
 * Bindings that count as membership, by the same authority: SKT pilot bindings in local mode (the owner's 9 Nov
 * binding lives in the local database and stays a historical record there); trial bindings under the preview trial
 * authority. Production recognises its own proofs, never pilot or trial proofs.
 */
export function recognisedPhonePolicies(env: Environment = process.env): readonly string[] {
  return bindablePhonePolicies(env);
}

/** The public policy is for account bindings, not the separate pre-launch signup flow. */
export function preLaunchPhonePolicies(env: Environment = process.env): readonly string[] {
  return bindablePhonePolicies(env).filter(policy => policy !== PRODUCTION_PHONE_POLICY);
}
