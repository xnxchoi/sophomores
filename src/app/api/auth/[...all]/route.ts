import { betterAuthOptions } from "@/lib/auth/options";
import { limitNormalizedEmailCodeSend, MEMBER_EMAIL_CODE_SEND_PATH, normalizeMemberEmailEntryRequest } from "@/lib/member-auth/email-entry";
import { authHandlerFailed, authUnavailable, memberJson, memberSafeAuthRedirect } from "@/lib/member-auth/http";
import { getPayload } from "@/payload";
import { withEmailCodeDelivery } from "@/lib/member-auth/email-code-delivery.server";
import { clearAppleProfile, restoreAppleProfile, stashAppleProfile } from "@/lib/member-auth/apple-profile.server";
import { authMode, getPreviewConfig, isPreviewHost } from "@/lib/preview-auth/runtime";
import { cookieToken, verifySession } from "@/lib/preview-auth/session";
import {
  isMagicLinkVerifyPath, isMemberMagicLink, isStaffLinkNavigation, openStaffLink, staffLinkCookie, staffLinkVerification, STAFF_LINK_COOKIE,
  STAFF_MAGIC_LINK_PATH, STAFF_SIGN_IN_PATH
} from "@/lib/preview-auth/staff-magic-link";
import { isSandboxRuntime } from "@/lib/auth/review-editor-policy";
import { ensureStaffAuthUser, sendEmail } from "@/lib/auth/staff-bootstrap.server";
import { logAuthFailure } from "@/lib/auth/failure-log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handle(request: Request): Promise<Response> {
  const normalized = await normalizeMemberEmailEntryRequest(request, 5000, betterAuthOptions.baseURL);
  if (normalized instanceof Response) return normalized;
  // A GET that brought Apple's stashed name clears it on every path, private and no-store (apple-profile.server.ts).
  return clearAppleProfile(normalized, await answer(normalized, normalized !== request, request));
}

async function answer(normalized: Request, discovery: boolean, request: Request): Promise<Response> {
  try {
    const payload = await getPayload();
    if (payload.betterAuth?.handler) {
      // Apple's first-time name travels in a sealed cookie, never a URL: restored for Better Auth on the GET, stashed
      // from the POST hop. Then a provider failure's redirect leaves without the provider's own text
      // (memberSafeAuthRedirect). Without a configured secret nothing is stashed, so the name is simply dropped.
      const secret = betterAuthOptions.secret;
      const answered = await payload.betterAuth.handler(secret ? await restoreAppleProfile(normalized, secret) : normalized);
      const handled = secret ? await stashAppleProfile(normalized, answered, secret) : answered;
      const response = memberSafeAuthRedirect(handled, betterAuthOptions.baseURL ?? new URL(request.url).origin);
      if (!discovery) return response;
      const headers = new Headers(response.headers);
      for (const [name, value] of memberJson(200, {}).headers) headers.set(name, value);
      return new Response(response.body, { status: response.status, headers });
    }
  } catch (error) {
    // A fixed label and a correlation ID only: no property value of the thrown error is logged (src/lib/auth/failure-log.ts).
    return authHandlerFailed(discovery, error);
  }
  return authUnavailable(discovery);
}

async function protectedMagicLink(request: Request, url: URL): Promise<Response | undefined> {
  try {
    if (authMode() === "public" && !isPreviewHost(request)) return;
    const config = getPreviewConfig();
    const cookies = request.headers.get("cookie");
    if (!verifySession(config, cookieToken(cookies), Math.floor(Date.now() / 1000))) {
      return finishStaffLink(new Response(null, { status: 401 }));
    }
    if (request.method !== "GET" || url.pathname !== STAFF_MAGIC_LINK_PATH) {
      return finishStaffLink(new Response(null, { status: 404 }));
    }
    if (url.search) {
      // No direct staff verification from an external query, even after gate entry.
      if (isSandboxRuntime() && isMemberMagicLink(url, config.origin)) return handle(request);
      return finishStaffLink(new Response(null, { status: 400 }));
    }
    if (!isStaffLinkNavigation(request)) return finishStaffLink(new Response(null, { status: 400 }));
    const token = await openStaffLink(cookieToken(cookies, STAFF_LINK_COOKIE), config);
    return finishStaffLink(token ? await handle(staffLinkVerification(request, token))
      : new Response(null, { status: 303, headers: { Location: STAFF_SIGN_IN_PATH } }));
  } catch (error) {
    const failure = authHandlerFailed(false, error);
    return finishStaffLink(request.method === "HEAD" ? new Response(null, failure) : failure);
  }
}

function finishStaffLink(result: Response): Response {
  const headers = new Headers(result.headers);
  headers.append("Set-Cookie", staffLinkCookie(""));
  headers.set("Cache-Control", "private, no-store");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(result.body, { status: result.status, statusText: result.statusText, headers });
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  return (isMagicLinkVerifyPath(url.pathname) ? await protectedMagicLink(request, url) : undefined) ?? handle(request);
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (isMagicLinkVerifyPath(url.pathname)) {
    const result = await protectedMagicLink(request, url);
    if (result) return result;
  }
  // The send result now reflects account/transport state. Use the same bounded
  // origin and non-spoofable SDK rate-limit ingress as account discovery.
  const send = await normalizeMemberEmailEntryRequest(request, 5000, betterAuthOptions.baseURL, MEMBER_EMAIL_CODE_SEND_PATH);
  if (send instanceof Response) return send;
  if (send === request) {
    if (url.pathname === "/api/auth/sign-in/magic-link") await bootstrapStaff(request);
    return handle(request);
  }
  const limited = limitNormalizedEmailCodeSend(send);
  if (limited) return limited;
  await bootstrapStaff(send);
  return withEmailCodeDelivery(() => handle(send));
}

/** A staff address with no user yet gets one before its code or link is sent (src/lib/auth/staff-bootstrap.server.ts). */
async function bootstrapStaff(request: Request): Promise<void> {
  try {
    const payload = await getPayload();
    const context = await payload.betterAuth?.$context;
    if (!context) return;
    const { internalAdapter } = context;
    await ensureStaffAuthUser({
      findUserByEmail: (email) => internalAdapter.findUserByEmail(email),
      createUser: (user) => internalAdapter.createUser(user, { method: "staff-bootstrap" } as never)
    }, await sendEmail(request));
  } catch (error) {
    // The send itself still runs and answers as before (409 when no code goes out).
    logAuthFailure("Staff sign-in bootstrap failed.", error);
  }
}
