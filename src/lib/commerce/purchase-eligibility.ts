import type { Pool } from "pg";
import { z } from "zod";
import type { MemberPrincipal } from "../member-auth/contracts";
import { recognisedPhonePolicies } from "../member-auth/phone-policies";

/** Checkout only. A purchase neither verifies a phone nor establishes Guest sponsorship. */
export async function purchaseEligible(principal: MemberPrincipal | null, pool: Pick<Pool, "query">,
  env: Readonly<Record<string, string | undefined>> = process.env): Promise<boolean> {
  if (!principal?.emailVerified || !z.email().safeParse(principal.email).success || !principal.sessionId) return false;
  const mode = env.PURCHASE_REQUIRES_PHONE;
  if (mode !== undefined && mode !== "false" && mode !== "true") return false;
  const phoneRequired = mode === "true";
  const policies = phoneRequired ? recognisedPhonePolicies(env) : [];
  if (phoneRequired && !policies.length) return false;
  // Recheck both the canonical account and this session, not stale browser/Payload user fields.
  const result = await pool.query(`SELECT 1 FROM public.users u
    JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=$1 AND s.id=$2 AND s.expires_at > now()
      AND u.email_verified AND u.email=$3 AND u.membership_status <> 'suspended'
      AND (NOT $4::boolean OR EXISTS (SELECT FROM canonical_member.phone_bindings b
        WHERE b.user_id=u.id AND b.policy_version=ANY($5::text[])))`,
    [principal.userId, principal.sessionId, principal.email, phoneRequired, policies]);
  return result.rows.length === 1;
}
