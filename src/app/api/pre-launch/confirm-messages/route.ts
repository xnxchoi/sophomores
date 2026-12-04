import { z } from "zod";
import { getPayload } from "@/payload";
import { correlateUnavailable } from "@/lib/auth/failure-log";
import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { memberJson, memberRequestFailure, readMemberBody } from "@/lib/member-auth/http";
import { confirmationToken, confirmPreLaunchMessages } from "@/lib/pre-launch/message-confirmation.server";

export const runtime = "nodejs";
const input = z.strictObject({ token: z.string().regex(confirmationToken) });

export async function POST(request: Request): Promise<Response> {
  if (request.headers.get("origin") !== staffAuthOrigin() || new URL(request.url).search ||
      request.headers.has("rsc") || request.headers.get("sec-fetch-site") === "cross-site") {
    return memberJson(403, { ok: false });
  }
  try {
    const body = input.safeParse(await readMemberBody(request, 5000));
    if (!body.success) return memberJson(400, { ok: false });
    const payload = await getPayload();
    const confirmed = await confirmPreLaunchMessages(payload.db, body.data.token);
    return memberJson(confirmed ? 200 : 400, { ok: confirmed });
  } catch (error) {
    return correlateUnavailable(memberRequestFailure(error), "Pre-launch message confirmation unavailable.", error);
  }
}
