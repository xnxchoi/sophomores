import { after } from "next/server";
import { normalizeIP } from "@better-auth/core/utils/ip";
import config from "@payload-config";
import { getPayload } from "payload";
import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { readPreLaunchQuestions } from "@/lib/pre-launch/questions.server";
import { preLaunchPhoneProofs } from "@/lib/pre-launch/phone-proof.server";
import { noteConfirmationMailFailure, sendPreLaunchMessageConfirmation } from "@/lib/pre-launch/message-confirmation.server";
import { recordSignup, signupInput } from "@/lib/pre-launch/signup.server";
import { trustedClientAddress } from "@/lib/phone-verification/server/local-request";
import { hitWindow, windowTable } from "@/utils/server/fixed-window";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };
const reply = (status: number, body: Record<string, unknown>, extra: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });
const attempts = windowTable("pre-launch-signup|address");
const MAX_BODY = 16 * 1024;

/**
 * POST /api/pre-launch/signup: the Teaser's sign-up. Same-origin JSON only, size-limited, a few tries per address, and
 * the same answer whether or not the email was already on the list.
 */
export async function POST(request: Request) {
  const origin = staffAuthOrigin();
  if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") return reply(403, { error: "origin" });
  if (!/^application\/json(?:;|$)/i.test(request.headers.get("content-type") ?? "")) return reply(415, { error: "type" });
  const address = trustedClientAddress(request, origin);
  if (!address) {
    console.error("Pre-launch sign-up socket unavailable.");
    return reply(503, { error: "unavailable" });
  }
  const wait = hitWindow(attempts, normalizeIP(address), { max: 10, windowMs: 10 * 60 * 1000, maxKeys: 4096, now: Date.now() });
  if (wait !== null) return reply(429, { error: "rate" }, { "Retry-After": String(wait) });
  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, { error: "size" });
  let parsed: ReturnType<typeof signupInput.safeParse>;
  try { parsed = signupInput.safeParse(JSON.parse(raw)); } catch { return reply(400, { error: "invalid" }); }
  if (!parsed.success) return reply(400, { error: "invalid" });
  try {
    const payload = await getPayload({ config });
    const questions = await readPreLaunchQuestions(payload, parsed.data.locale);
    // A phone is kept only with a token from /api/phone-verification/pre-launch for that same number, used once.
    const proofs = preLaunchPhoneProofs();
    const result = await recordSignup(payload, parsed.data, questions, {
      sendConfirmation: async (input) => {
        after(async () => {
          try { await sendPreLaunchMessageConfirmation(origin)(input); }
          catch {
            console.error("Pre-launch message confirmation could not be sent.");
            try { await noteConfirmationMailFailure(payload.db, input.token); }
            catch { console.error("Pre-launch confirmation retry could not be recorded."); }
          }
        });
      },
      checkPhone: async (proof, phone) => (proofs ? proofs.consume(proof, phone) : false)
    });
    return result === "recorded" ? reply(200, { ok: true }) : reply(400, { error: "invalid" });
  } catch {
    console.error("Pre-launch sign-up could not be saved.");
    return reply(503, { error: "unavailable" });
  }
}
