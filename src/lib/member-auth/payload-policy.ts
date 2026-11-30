import { z } from "zod";
import { cmsAdminCallbackPath } from "@/lib/auth/cms-login";
import type { MemberSocialProvider } from "./contracts";
import { assertReviewEditorRecipient, assertReviewEditorRequest, isConfiguredStaffEmail, isReviewEditorProfile, isReviewHostRequest } from "../auth/review-editor-policy";
import type { PasskeyOptions } from "@better-auth/passkey";
import { normalizeLoginEmail } from "../passwordless-login";
import { APIError, addOAuthServerContext, createAuthMiddleware, getOAuthState, getAuthoritativeSessionFromCtx } from "better-auth/api";
import { identifierCookieToken } from "./identifier";
import { accountTrayPasskeyContext, acknowledgeAccountTrayPasskey, assertPasskeyUserVerification, memberAuthPath, passkeyAccountPaths, phoneIdentifierFlowHeaders } from "./server";
import { MEMBER_ACCOUNT_PATH, MEMBER_ACCOUNT_CONTINUATION_PATH, memberSocialReturn } from "./paths";
import { configuredRequestOrigin } from "../phone-verification/server/local-request";

const allowedPaths = new Set([
  "/member-email-entry/check", "/get-session", "/sign-out", "/sign-in/social", "/callback/google", "/callback/apple", "/callback/kakao", "/link-social", "/list-accounts",
  "/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify",
  "/passkey/generate-register-options", "/passkey/verify-registration", "/passkey/list-user-passkeys",
  "/passkey/generate-authenticate-options", "/passkey/verify-authentication", "/update-user",
  "/multi-session/list-device-sessions", "/multi-session/set-active", "/multi-session/revoke",
]);
const activePaths = new Set(["/link-social", "/list-accounts"]);
const forbidden = () => new APIError("FORBIDDEN", { message: "This authentication request is unavailable." });

/** Pure validation is shared with tests; providers cannot widen scopes or identity. */
export function assertPayloadAuthRequest(origin: string, path: string, body?: Record<string, unknown>, query?: URLSearchParams,
  providers: readonly MemberSocialProvider[] = ["google"]): void {
  if (!allowedPaths.has(path) || (path.startsWith("/callback/") && !providers.some(id => path === `/callback/${id}`))) throw forbidden();
  const socialProvider = providers.some(id => id === body?.provider);
  if (path === "/member-email-entry/check" && (!body || Object.keys(body).some((key) => key !== "email")
    || typeof body.email !== "string" || !normalizeLoginEmail(body.email) || (query?.size ?? 0) > 0)) throw forbidden();
  if (body && ["scopes", "additionalParams", "additionalData", "serverContext", "metadata", "idToken", "emailVerified",
    "phoneNumber", "phoneNumberVerified", "phone", "member", "role", "membershipStatus", "ticketTier", "verified", "userId", "image"]
    .some((key) => Object.hasOwn(body, key))) throw forbidden();
  if (body?.name !== undefined && (typeof body.name !== "string" || body.name.length > 80 || /[\x00-\x1f\x7f]/.test(body.name))) throw forbidden();
  if (path === "/update-user" && Object.keys(body ?? {}).some((key) => !["name", "localePreference"].includes(key))) throw forbidden();
  const socialReturn = path === "/sign-in/social" && socialProvider ? memberSocialReturn(origin, body?.callbackURL) : undefined;
  for (const key of ["callbackURL", "errorCallbackURL", "newUserCallbackURL"]) {
    const destinations = socialReturn ? [socialReturn] : key === "errorCallbackURL" ? [MEMBER_ACCOUNT_PATH, cmsAdminCallbackPath]
      : [MEMBER_ACCOUNT_PATH, MEMBER_ACCOUNT_CONTINUATION_PATH, cmsAdminCallbackPath];
    if ((query?.getAll(key).length ?? 0) > 1) throw forbidden();
    for (const value of [body?.[key], query?.get(key) ?? undefined]) {
      if (value !== undefined && !destinations.some((destination) => value === destination || value === `${origin}${destination}`)) throw forbidden();
    }
  }
  if (["/sign-in/social", "/link-social"].includes(path) && (!socialProvider || body?.callbackURL === undefined)) throw forbidden();
  if (path === "/email-otp/send-verification-otp" && body?.type !== "sign-in") throw forbidden();
  if (path === "/sign-in/email-otp" && (typeof body?.otp !== "string" || !/^[A-Za-z0-9]{6}$/.test(body.otp))) throw forbidden();
  if (path === "/sign-in/magic-link" && body?.callbackURL === undefined) throw forbidden();
}

async function requireActiveMember(userId: string): Promise<void> {
  const { isPayloadActiveMember } = await import("./payload-runtime");
  if (!(await isPayloadActiveMember(userId))) throw forbidden();
}

export function assertPayloadUserCreation(origin: string, user: { email: string; emailVerified?: boolean },
  ctx?: { path?: string; params?: Record<string, unknown> } | null): void {
  const path = memberAuthPath(ctx?.path, ctx?.params);
  if (isReviewEditorProfile(origin)) assertReviewEditorRecipient(origin, user.email);
  else if (path === "/magic-link/verify" || path === "/sign-in/email-otp") {
    throw new APIError("FORBIDDEN", { code: "new_user_signup_disabled", message: "Email sign-in requires an existing account." });
  }
  if (path.startsWith("/callback/") && user.emailVerified !== true) {
    throw new APIError("FORBIDDEN", { code: "email_not_verified", message: "The provider has not verified this email address." });
  }
}

export function createPayloadAuthBefore(origin: string,
  providers: readonly MemberSocialProvider[] | (() => Promise<MemberSocialProvider[]>) = ["google"]) {
  return createAuthMiddleware(async (context) => {
    const path = memberAuthPath(context.path, context.params);
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(context.query ?? {})) {
      if (["callbackURL", "errorCallbackURL", "newUserCallbackURL"].includes(key) && Array.isArray(value)) throw forbidden();
      if (typeof value === "string") query.set(key, value);
    }
    const review = isReviewEditorProfile(origin) || isReviewHostRequest(context.request);
    if (review) {
      assertReviewEditorRequest(origin, path, context.body, query, context.request);
      if (path === "/get-session") {
        if (context.request) throw forbidden(); // Only the server-side staff bridge reads review sessions.
        const session = await getAuthoritativeSessionFromCtx(context);
        if (session && (session.user.emailVerified !== true || !isConfiguredStaffEmail(origin, session.user.email))) throw forbidden();
      }
    }
    // The host this request addressed: the app origin, or the shop host (SHOP_HOST). Callback URLs are checked against it,
    // and a social sign-in started on the shop host returns there (the provider callback itself stays on the app origin).
    const site = !review && context.request ? configuredRequestOrigin(context.request, origin) ?? origin : origin;
    const social = path === "/sign-in/social" || path === "/link-social" || path.startsWith("/callback/");
    assertPayloadAuthRequest(site, path, context.body, query,
      social && !review ? (typeof providers === "function" ? await providers() : providers) : []);
    const socialReturn = path === "/sign-in/social" ? memberSocialReturn(site, context.body?.callbackURL) : undefined;
    if (path === "/multi-session/set-active" && identifierCookieToken(new Headers(context.headers))) throw forbidden();
    if (path === "/sign-in/social" || path === "/link-social") {
      const token = identifierCookieToken(new Headers(context.headers));
      if (token) await addOAuthServerContext({ memberPhoneIdentifier: token });
    }
    if (activePaths.has(path) || passkeyAccountPaths.has(path)) {
      const session = await getAuthoritativeSessionFromCtx(context);
      if (!session || session.user.emailVerified !== true) throw forbidden();
      if (activePaths.has(path)) await requireActiveMember(session.user.id);
      if (path === "/passkey/generate-register-options") {
        const query = accountTrayPasskeyContext(context.query?.context, session.session.id, context.headers);
        if (query) return { context: { query: { ...context.query, ...query } } };
      }
      if (path === "/link-social" && Date.now() - session.session.createdAt.getTime() > 900_000) throw forbidden();
    }
    const memberCode = path === "/email-otp/send-verification-otp";
    if (!review && (path === "/sign-in/magic-link" || memberCode)) {
      const email = z.email().safeParse(context.body?.email);
      // Match the installed verifier's normalization before any token is stored.
      if (email.success && !(await context.context.internalAdapter.findUserByEmail(email.data.toLowerCase()))) return memberCode ? { success: true } : { status: true };
    }
    if (path === "/sign-in/email-otp" && typeof context.body?.otp === "string") {
      return { context: { body: { ...context.body, otp: context.body.otp.toUpperCase() } } };
    }
    if (["/sign-in/social", "/link-social", "/sign-in/magic-link"].includes(path)
      && context.body?.callbackURL !== cmsAdminCallbackPath && context.body?.callbackURL !== `${origin}${cmsAdminCallbackPath}`) {
      // Absolute only for a social flow from the shop host; the magic link's own verify keeps the relative path.
      const back = `${site !== origin && path !== "/sign-in/magic-link" ? site : ""}${socialReturn ?? MEMBER_ACCOUNT_PATH}`;
      return { context: { body: { ...context.body, callbackURL: back, errorCallbackURL: back, newUserCallbackURL: back } } };
    }
  });
}

export async function beforePayloadSessionCreate<T extends { userId: string }>(session: T,
  context: { path?: string; params?: Record<string, unknown>; headers?: HeadersInit } | null | undefined) {
  const state = memberAuthPath(context?.path, context?.params).startsWith("/callback/") ? await getOAuthState() : null;
  const headers = phoneIdentifierFlowHeaders(new Headers(context?.headers), state?.serverContext?.memberPhoneIdentifier);
  const { assertPayloadPhoneIdentifier } = await import("./payload-runtime");
  await assertPayloadPhoneIdentifier(headers, session.userId);
  return { data: session };
}

export function createPayloadPasskeyPolicy() {
  return {
    registration: {
      requireSession: true,
      async afterVerification({ verification, ctx, context }) {
        assertPasskeyUserVerification(verification, "registration");
        acknowledgeAccountTrayPasskey(context, ctx);
      }
    } satisfies NonNullable<PasskeyOptions["registration"]>,
    authentication: { async afterVerification({ verification, clientData, ctx }: {
      verification: unknown; clientData: { id: string }; ctx: { headers?: HeadersInit };
    }) {
      assertPasskeyUserVerification(verification, "authentication");
      const { payloadPasskeyUser, isPayloadVerifiedAccount, assertPayloadPhoneIdentifier } = await import("./payload-runtime");
      const userId = await payloadPasskeyUser(clientData.id);
      if (!userId || !(await isPayloadVerifiedAccount(userId))) throw forbidden();
      await assertPayloadPhoneIdentifier(new Headers(ctx.headers), userId);
    } },
  };
}
