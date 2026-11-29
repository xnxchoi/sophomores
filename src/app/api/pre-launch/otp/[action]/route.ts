import { isIP } from "node:net";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { hasConfiguredRequestAuthority, trustedProxyListener } from "@/lib/phone-verification/server/local-request";
import { preLaunchOtp } from "@/lib/pre-launch/otp.server";
import { koreanMobileE164 } from "@/lib/pre-launch/signup.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };
const reply = (status: number, body: Record<string, unknown>, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });
const MAX_BODY = 1024;
const sendInput = z.object({ phone: z.string().trim().max(32), locale: z.enum(["ko", "en"]).default("ko") }).strict();
const verifyInput = z.object({ phone: z.string().trim().max(32), code: z.string().trim().max(12) }).strict();

/**
 * POST /api/pre-launch/otp/send {phone} and /api/pre-launch/otp/verify {phone, code}: the Teaser sign-up's phone code.
 * Same-origin JSON only; limits per number and per address live in the store (src/lib/pre-launch/otp-core.ts). The
 * answer names a state only (sent, cooldown, wrong, expired, too-many, rate), never the code, and a verified code
 * returns a single-use proof that the sign-up hands back with the same number.
 */
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "send" && action !== "verify") return reply(404, { error: "not-found" });
  if (request.headers.get("origin") !== staffAuthOrigin() || request.headers.get("sec-fetch-site") === "cross-site") return reply(403, { error: "origin" });
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type") ?? "")) return reply(415, { error: "type" });
  const otp = preLaunchOtp();
  if (!otp) return reply(503, { error: "unavailable" });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, { error: "size" });
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return reply(400, { error: "invalid" }); }
  const address = clientAddress(request);
  try {
    if (action === "send") {
      const parsed = sendInput.safeParse(body);
      const phone = parsed.success ? koreanMobileE164(parsed.data.phone) : null;
      if (!phone) return reply(400, { error: "phone" });
      const t = await getTranslations({ locale: parsed.success ? parsed.data.locale : "ko", namespace: "PreLaunch" });
      const result = await otp.send(phone, address, new Date(), (code) => t("smsText", { code }));
      if (result.status === "failed") return reply(502, { status: "failed" });
      return reply(result.status === "sent" ? 200 : 429, result, result.status === "sent" ? {} : { "Retry-After": String(result.retryAfter) });
    }
    const parsed = verifyInput.safeParse(body);
    const phone = parsed.success ? koreanMobileE164(parsed.data.phone) : null;
    if (!parsed.success || !phone) return reply(400, { error: "phone" });
    const result = await otp.verify(phone, parsed.data.code, address);
    return reply(result.status === "verified" ? 200 : result.status === "rate" ? 429 : 400, result);
  } catch {
    // A fixed line only: no number, code or provider text is logged.
    console.error("Pre-launch phone code failed.");
    return reply(503, { error: "unavailable" });
  }
}

/**
 * The caller's address for the per-address limits, trusted only as the member email-code send trusts it
 * (src/lib/member-auth/email-entry.ts): X-Real-IP from the configured proxy listener. Anything else shares one bucket,
 * so a forged header can never buy a fresh limit (each send costs an SMS).
 */
function clientAddress(request: Request): string {
  const ip = request.headers.get("x-real-ip");
  const trusted = hasConfiguredRequestAuthority(request, staffAuthOrigin()) && new URL(request.url).origin === trustedProxyListener(process.env);
  return trusted && ip && !ip.includes("%") && isIP(ip) ? ip : "unverified";
}
