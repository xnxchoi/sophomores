import { createHash } from "node:crypto";
import { normalizeIP } from "@better-auth/core/utils/ip";
import type { Pool } from "pg";
import { memberSocialProviders } from "./contracts";

/** Consume before reading the member. This key namespace is not used by Better Auth. */
export async function lookupMemberEmail(pool: Pick<Pool, "query">, ip: string, email: string, now = Date.now()) {
  const key = "member-lookup:" + createHash("sha256").update(normalizeIP(ip)).digest("hex");
  const { rows: [window] } = await pool.query<{ allowed: boolean; seconds: number }>(`
    INSERT INTO public.rate_limit AS previous (key, count, last_request)
      VALUES ($1, 1, $2)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN previous.last_request <= $2 - 60000 THEN 1 ELSE least(previous.count + 1, 11) END,
      last_request = CASE WHEN previous.last_request <= $2 - 60000 THEN $2 ELSE previous.last_request END,
      updated_at = now()
    RETURNING count <= 10 AS allowed, ceil((last_request + 60000 - $2) / 1000)::integer AS seconds`, [key, now]);
  if (!window) throw new Error("Member lookup limit unavailable.");
  if (!window.allowed) return { retryAfter: Math.max(1, window.seconds) } as const;
  const { rows: [found] } = await pool.query<{ providers: string[] }>(`
    SELECT ARRAY(SELECT provider_id FROM public.accounts WHERE user_id = u.id) AS providers
    FROM public.users u WHERE u.email = $1`, [email.toLowerCase()]);
  return { account: found ? "existing" : "new", providers: memberSocialProviders.filter(p => found?.providers.includes(p)) } as const;
}
