import { digest } from "../phone-verification/server/crypto";
import { phoneVerificationResponse } from "../phone-verification/server/runtime";
import { denyReviewCustomerOperation } from "../auth/review-editor-policy";
import { correlateUnavailable } from "../auth/failure-log";
import { MemberError, type MemberPrincipal } from "./contracts";
import { acceptMemberRequest, createMemberHandlers, memberRequestFailure } from "./http";
import { getPayloadMemberRuntime } from "./payload-runtime";
import { bindablePhonePolicies } from "./phone-policies";
import { FRESH_SESSION_MS } from "./service";

/** Replacement challenges belong to the canonical login session, not the anonymous trial cookie. */
export function phoneReplacementToken(secret: string, principal: MemberPrincipal, now = Date.now()): string {
  if (!principal.sessionId) throw new MemberError("UNAUTHENTICATED");
  if (!principal.emailVerified) throw new MemberError("EMAIL_REQUIRED");
  const age = now - principal.sessionCreatedAt.getTime();
  if (!Number.isFinite(age) || age < 0 || age > FRESH_SESSION_MS) throw new MemberError("FRESH_AUTH_REQUIRED");
  return Buffer.from(digest(secret, "member-phone-replacement", principal.sessionId), "hex").toString("base64url");
}

export async function phoneReplacementResponse(
  operation: "issue" | "status" | "cancel" | "replace", request: Request, id = "",
): Promise<Response> {
  const label = "Phone replacement unavailable.";
  try {
    const denied = denyReviewCustomerOperation(request);
    if (denied) return denied;
    const active = getPayloadMemberRuntime();
    const secret = active?.config.verificationSecret;
    if (!active || !secret || !bindablePhonePolicies().length) throw new MemberError("UNAVAILABLE");
    const method = operation === "status" ? "GET" : operation === "cancel" ? "DELETE" : "POST";
    acceptMemberRequest(request, active.config.origin, method);
    const principal = await active.toMemberPrincipal(request);
    if (!principal) throw new MemberError("UNAUTHENTICATED");
    const token = phoneReplacementToken(secret, principal);
    const response = operation === "replace"
      ? await createMemberHandlers({
        origin: active.config.origin, production: active.config.origin.startsWith("https:"),
        service: active.service, capabilities: active.capabilities, resolvePrincipal: async () => principal,
      }).bind(request, token)
      : await phoneVerificationResponse(operation, request, id, token);
    return correlateUnavailable(response, label);
  } catch (error) { return correlateUnavailable(memberRequestFailure(error), label, error); }
}
