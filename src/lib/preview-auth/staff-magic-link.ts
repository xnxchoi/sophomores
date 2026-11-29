import { createHmac } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { cmsAdminCallbackPath } from "@/lib/auth/cms-login";
import { MEMBER_ACCOUNT_CONTINUATION_PATH, MEMBER_ACCOUNT_PATH } from "@/lib/member-auth/paths";
import type { PreviewAuthConfig } from "./session";

export const STAFF_MAGIC_LINK_PATH = "/api/auth/magic-link/verify";
export const STAFF_SIGN_IN_PATH = "/vault/sign-in";
export const STAFF_LINK_COOKIE = "__Host-sophomores-staff-link";
const maxAge = 300;
const callbackKeys = ["callbackURL", "newUserCallbackURL", "errorCallbackURL"];
const validToken = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{20,512}$/.test(value);

export function isMagicLinkVerifyPath(pathname: string): boolean {
  try {
    return decodeURIComponent(pathname).replace(/\/+$/, "") === STAFF_MAGIC_LINK_PATH;
  } catch {
    return false;
  }
}

/** null is a different flow; false is a malformed preview staff link. */
export function staffLinkToken(url: URL, origin: string): string | null | false {
  if (url.pathname !== STAFF_MAGIC_LINK_PATH) return null;
  const query = url.searchParams;
  const isStaffCallback = (value: string | null) =>
    value === cmsAdminCallbackPath || value === origin + cmsAdminCallbackPath;
  if (!callbackKeys.some(key => query.getAll(key).some(isStaffCallback))) return null;
  if (url.search.length > 2048) return false;
  const keys = [...query.keys()];
  const token = query.get("token");
  if (!validToken(token) || !isStaffCallback(query.get("callbackURL")) || new Set(keys).size !== keys.length) return false;
  for (const key of keys) {
    if (key === "token") continue;
    if (!callbackKeys.includes(key) || !isStaffCallback(query.get(key))) return false;
  }
  return token;
}

/** In preview, only the existing member-account callbacks can take the SDK path. */
export function isMemberMagicLink(url: URL, origin: string): boolean {
  const query = url.searchParams;
  const keys = [...query.keys()];
  if (url.search.length > 2048 || !validToken(query.get("token")) ||
      !query.has("callbackURL") || new Set(keys).size !== keys.length) return false;
  return keys.every(key => {
    if (key === "token") return true;
    if (!callbackKeys.includes(key)) return false;
    const paths = key === "errorCallbackURL" ? [MEMBER_ACCOUNT_PATH] : [MEMBER_ACCOUNT_PATH, MEMBER_ACCOUNT_CONTINUATION_PATH];
    return paths.some(path => query.get(key) === path || query.get(key) === origin + path);
  });
}

export function isStaffLinkNavigation(request: Request): boolean {
  const headers = request.headers;
  return request.method === "GET" &&
    !["rsc", "next-router-prefetch", "next-router-segment-prefetch", "x-middleware-prefetch"].some(name => headers.has(name)) &&
    ![headers.get("purpose"), headers.get("sec-purpose")].some(value => /prefetch|prerender/i.test(value ?? "")) &&
    (headers.get("sec-fetch-mode") === "navigate" ||
      (!headers.has("sec-fetch-mode") && (headers.get("accept") ?? "").includes("text/html")));
}

// Separate the encryption key from the HMAC key used for preview sessions.
function handoffKey(config: PreviewAuthConfig) {
  return createHmac("sha256", Buffer.from(config.signingSecret, "hex")).update(STAFF_LINK_COOKIE).digest();
}

export function sealStaffLink(token: string, config: PreviewAuthConfig): Promise<string> {
  return new EncryptJWT({ token }).setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setExpirationTime(`${maxAge}s`).encrypt(handoffKey(config));
}

export async function openStaffLink(value: string | null, config: PreviewAuthConfig): Promise<string | null> {
  if (!value || value.length > 1024) return null;
  try {
    const { payload } = await jwtDecrypt(value, handoffKey(config), {
      requiredClaims: ["exp"], keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"]
    });
    return validToken(payload.token) ? payload.token : null;
  } catch {
    // Invalid or expired handoffs require a fresh link, not a verification attempt.
    return null;
  }
}

export function staffLinkCookie(value: string): string {
  return `${STAFF_LINK_COOKIE}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${value ? maxAge : 0}`;
}

export function staffLinkVerification(request: Request, token: string): Request {
  // This request is passed directly to the existing auth handler, not sent over HTTP.
  const url = new URL(request.url);
  url.searchParams.set("token", token);
  url.searchParams.set("callbackURL", cmsAdminCallbackPath);
  const headers = new Headers(request.headers);
  headers.delete("referer");
  return new Request(url, { headers });
}
