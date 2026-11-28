import type { Pool } from "pg";
import { z } from "zod";
import type { MemberPrincipal } from "../member-auth/contracts";
import { recognisedPhonePolicies } from "../member-auth/phone-policies";

/** Checkout only. A purchase neither verifies a phone nor establishes Guest sponsorship. */
export async function purchaseDecision(principal: MemberPrincipal | null, pool: Pick<Pool, "query">,
  env: Readonly<Record<string, string | undefined>> = process.env): Promise<"eligible" | "phone-required" | "unavailable"> {
  if (!principal?.emailVerified || !z.email().safeParse(principal.email).success || !principal.sessionId) return "unavailable";
  const mode = env.PURCHASE_REQUIRES_PHONE;
  if (mode !== undefined && mode !== "false" && mode !== "true") return "unavailable";
  const phoneRequired = mode === "true";
  const policies = phoneRequired ? recognisedPhonePolicies(env) : [];
  // Recheck both the canonical account and this session, not stale browser/Payload user fields.
  const result = await pool.query<{ eligible: boolean }>(`SELECT (NOT $4::boolean OR EXISTS
    (SELECT FROM canonical_member.phone_bindings b WHERE b.user_id=u.id AND b.policy_version=ANY($5::text[]))) AS eligible
    FROM public.users u
    JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=$1 AND s.id=$2 AND s.expires_at > now()
      AND u.email_verified AND u.email=$3 AND u.membership_status <> 'suspended'`,
    [principal.userId, principal.sessionId, principal.email, phoneRequired, policies]);
  if (result.rows.length !== 1) return "unavailable";
  if (result.rows[0].eligible) return "eligible";
  return policies.length ? "phone-required" : "unavailable";
}

export async function purchaseEligible(...args: Parameters<typeof purchaseDecision>): Promise<boolean> {
  return await purchaseDecision(...args) === "eligible";
}

/**
 * The account behind this session, for keeping a cart (Wave 1, 29 Nov): the same canonical session, verified email and
 * not-suspended recheck as a purchase, without the phone requirement. Buying still goes through purchaseDecision.
 */
export async function activeAccountSession(principal: MemberPrincipal | null, pool: Pick<Pool, "query">): Promise<boolean> {
  return await purchaseDecision(principal, pool, { PURCHASE_REQUIRES_PHONE: "false" }) === "eligible";
}
