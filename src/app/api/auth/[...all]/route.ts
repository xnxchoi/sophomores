import { vaultEmailHeader } from "@/lib/auth/cms-login";
import { betterAuthOptions } from "@/lib/auth/options";
import { limitNormalizedEmailCodeSend, MEMBER_EMAIL_CODE_SEND_PATH, MEMBER_MAGIC_LINK_SEND_PATH, normalizeMemberEmailEntryRequest } from "@/lib/member-auth/email-entry";
import { authHandlerFailed, authUnavailable, memberJson, memberSafeAuthRedirect } from "@/lib/member-auth/http";
import { getPayload } from "@/payload";
import { withEmailCodeDelivery, withVaultEmailDelivery } from "@/lib/member-auth/email-code-delivery.server";
import { clearAppleProfile, restoreAppleProfile, stashAppleProfile } from "@/lib/member-auth/apple-profile.server";
import { authMode, getPreviewConfig, isPreviewHost } from "@/lib/preview-auth/runtime";
import { cookieToken, verifySession } from "@/lib/preview-auth/session";
import {
  isMagicLinkVerifyPath, isMemberMagicLink, isStaffLinkNavigation, openStaffLink, staffLinkCookie, staffLinkVerification, STAFF_LINK_COOKIE,
  STAFF_MAGIC_LINK_PATH, STAFF_SIGN_IN_PATH
} from "@/lib/preview-auth/staff-magic-link";
import { isSandboxRuntime } from "@/lib/auth/review-editor-policy";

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
  // Non-disclosure here is specific to Vault. The owner-approved member flow
  // keeps its separate OTP delivery and account-discovery outcomes.
  // The marker grants no authority; the running policy still checks origin and staff eligibility.
  const vault = request.headers.get(vaultEmailHeader) === "1" &&
    (url.pathname === `/api/auth${MEMBER_EMAIL_CODE_SEND_PATH}` || url.pathname === `/api/auth${MEMBER_MAGIC_LINK_SEND_PATH}`);
  const send = async () => {
    const normalized = await normalizeMemberEmailEntryRequest(request, 5000, betterAuthOptions.baseURL, MEMBER_EMAIL_CODE_SEND_PATH);
    if (normalized instanceof Response) return normalized;
    if (normalized === request) {
      const link = await normalizeMemberEmailEntryRequest(request, 5000, betterAuthOptions.baseURL, MEMBER_MAGIC_LINK_SEND_PATH);
      return link instanceof Response ? link : handle(link);
    }
    const limited = limitNormalizedEmailCodeSend(normalized);
    if (limited) return limited;
    return vault ? handle(normalized) : withEmailCodeDelivery(() => handle(normalized));
  };
  return vault ? withVaultEmailDelivery(send) : send();
}
