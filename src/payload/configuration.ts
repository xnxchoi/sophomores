import { z } from "zod";
import { parseStaffExtraEmails } from "@/lib/auth/staff-email";
import { isReviewEditorProfile, reviewEditorOrigin, staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { authShopOrigin } from "@/lib/auth/shop-host";
import { isPinnedSandboxClient, loadPaymentMode, loadTossConfig } from "@/lib/commerce/toss/config";

// Configuration belongs to Payload; use installed Zod validation directly, not
// a parallel environment parser or a shared utility with unrelated consumers.
// Loose so boot validation can see Toss settings.
export const payloadEnvironmentSchema = z.looseObject({
  DATABASE_URI: z.url({ protocol: /^postgres(?:ql)?$/ }),
  PAYLOAD_SECRET: z.string().min(32),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
}).superRefine((environment, context) => {
  if (!parseStaffExtraEmails(environment.STAFF_EXTRA_EMAILS)) {
    context.addIssue({ code: "custom", path: ["STAFF_EXTRA_EMAILS"], message: "Staff email list must contain only exact email addresses." });
  }
  // Payments fail fast at boot when configured Toss settings are incomplete.
  const env = environment as Record<string, string | undefined>;
  const origin = staffAuthOrigin(env);
  // The shop host shares the sign-in cookie, so it must sit under the app host on https (src/lib/auth/shop-host.ts).
  try { authShopOrigin(origin, env); } catch (error) {
    context.addIssue({ code: "custom", path: ["SHOP_HOST"], message: error instanceof Error ? error.message : "Invalid SHOP_HOST" });
  }
  if (isReviewEditorProfile(origin, env)) {
    for (const key of ["NEXT_PUBLIC_SERVER_URL", "BETTER_AUTH_URL", "NEXT_PUBLIC_BETTER_AUTH_URL"]) {
      if ((key === "NEXT_PUBLIC_SERVER_URL" || env[key] !== undefined) && env[key] !== reviewEditorOrigin) {
        context.addIssue({ code: "custom", path: [key], message: "Review copy requires the exact HTTPS origin" });
      }
    }
    for (const key of ["MEMBER_AUTH_MODE", "PHONE_VERIFICATION_MODE", "TOSS_PAYMENT_MODE"]) {
      if (env[key] !== undefined && env[key] !== "disabled") {
        context.addIssue({ code: "custom", path: [key], message: "Review copy cannot enable customer providers" });
      }
    }
  }
  // The sandbox runtime (preview host, real customer flows) fails closed: the exact value, no review
  // owner and a complete Toss test configuration, never live payments.
  if (env.PREVIEW_RUNTIME !== undefined) {
    if (env.PREVIEW_RUNTIME !== "sandbox") {
      context.addIssue({ code: "custom", path: ["PREVIEW_RUNTIME"], message: "PREVIEW_RUNTIME accepts only sandbox" });
    } else {
      if (env.REVIEW_OWNER_EMAIL !== undefined) {
        context.addIssue({ code: "custom", path: ["REVIEW_OWNER_EMAIL"], message: "The sandbox runtime cannot have a review owner" });
      }
      // Admin access on the preview host comes from a separately approved grant, never the bootstrap address.
      if (env.PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL !== undefined) {
        context.addIssue({ code: "custom", path: ["PAYLOAD_BOOTSTRAP_SUPERADMIN_EMAIL"], message: "The sandbox runtime never bootstraps a super admin" });
      }
      let testMode = false;
      try {
        testMode = loadPaymentMode(env) === "test" && loadTossConfig(env) !== null;
      } catch { /* reported below */ }
      if (!testMode) {
        context.addIssue({ code: "custom", path: ["TOSS_PAYMENT_MODE"], message: "The sandbox runtime requires a complete Toss test configuration" });
      }
      if (!isPinnedSandboxClient({ clientKey: env.TOSS_CLIENT_KEY }, env)) {
        context.addIssue({ code: "custom", path: ["TOSS_SANDBOX_TEST_CLIENT_KEY"],
          message: "The sandbox runtime requires the client key to equal the pinned TEST widget key" });
      }
    }
  }
  try {
    loadTossConfig(env);
  } catch {
    context.addIssue({ code: "custom", path: ["TOSS_PAYMENT_MODE"], message: "Toss payment configuration is incomplete" });
  }
});
