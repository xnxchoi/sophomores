import { isIP } from "node:net";
import { normalizeIP } from "@better-auth/core/utils/ip";
import { authShopOrigin } from "../../auth/shop-host";
import { socketPeer } from "./socket-peer";

/**
 * Next dev can normalize Request.url to its loopback bind address while retaining
 * the browser's canonical Host. Native URL parses these authorities but cannot
 * decide this local enrollment trust policy; no equivalent repo helper exists.
 * Keep it with local verification, not broad shared utilities or proxy handling.
 */
export function hasLocalRequestAuthority(request: Request, origin: string): boolean {
  const expected = new URL(origin);
  const actual = new URL(request.url);
  const local = ["localhost", "127.0.0.1", "[::1]"];
  if (expected.protocol !== "http:" || !local.includes(expected.hostname)
    || actual.protocol !== expected.protocol || !local.includes(actual.hostname)
    || actual.port !== expected.port || actual.username || actual.password) return false;
  const host = request.headers.get("host");
  // A missing Host is supported for direct Request callers only when their URL
  // already carries the exact canonical authority. Forwarded headers are ignored.
  return host === null ? actual.origin === expected.origin : host === expected.host;
}

/** The addresses a standalone `next start` listener binds (deployment/Dockerfile sets HOSTNAME=0.0.0.0). */
const LISTENER_HOSTS = ["0.0.0.0", "localhost", "127.0.0.1", "[::]", "[::1]"];
type Env = Readonly<Record<string, string | undefined>>;

/**
 * The trusted-proxy opt-in (Review-B, 26 Nov: off by default, exact listener only, never inferred from forwarded
 * headers). TRUSTED_PROXY_LISTENER_ORIGIN names the origin Next builds a route's request.url from behind the proxy,
 * `${X-Forwarded-Proto}://${HOSTNAME}:${PORT}` (next-server.js attachRequestMeta), e.g. https://0.0.0.0:3000. Set it
 * only where that proxy is the one way to the listener. Anything but an exact https listener origin with a port is off.
 */
export function trustedProxyListener(env: Env): string | null {
  const value = env.TRUSTED_PROXY_LISTENER_ORIGIN;
  if (!value) return null;
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  return url.protocol === "https:" && url.port !== "" && LISTENER_HOSTS.includes(url.hostname) && url.origin === value
    ? value : null;
}

/**
 * Request authority for the configured auth origin. A loopback `http:` origin keeps the
 * exact local rules above. An `https:` production origin matches `request.url` exactly and,
 * when a Host header is present, its host. Behind the proxy, request.url is the listener's own
 * address (preview, 26 Nov: every member status call was refused for that reason). With the
 * trusted-proxy opt-in only, that exact listener origin is accepted when the proxy's Host, and
 * any X-Forwarded-Host, name the configured host. Forwarded headers alone never grant trust.
 */
export function hasConfiguredRequestAuthority(request: Request, origin: string, env: Env = process.env): boolean {
  const expected = new URL(origin);
  if (expected.protocol === "http:") return hasLocalRequestAuthority(request, origin);
  if (expected.protocol !== "https:") return false;
  const actual = new URL(request.url);
  if (actual.username || actual.password) return false;
  const host = request.headers.get("host");
  if (actual.origin === expected.origin) return host === null || host === expected.host;
  const listener = trustedProxyListener(env);
  const forwardedHost = request.headers.get("x-forwarded-host");
  return listener !== null && actual.origin === listener && host === expected.host
    && (forwardedHost === null || forwardedHost === expected.host);
}

/**
 * Which of the site's own origins this request is addressed to, by the same authority rules: the configured origin, else
 * the shop origin when SHOP_HOST is set (src/lib/auth/shop-host.ts), else null. A caller that also checks the Origin
 * header compares it with this result, so a request to one host never passes with the other host's Origin. With
 * SHOP_HOST unset this is exactly `hasConfiguredRequestAuthority(request, origin) ? origin : null`.
 */
export function configuredRequestOrigin(request: Request, origin: string, env: Env = process.env): string | null {
  if (hasConfiguredRequestAuthority(request, origin, env)) return origin;
  const shop = authShopOrigin(origin, env);
  return shop !== null && hasConfiguredRequestAuthority(request, shop, env) ? shop : null;
}

/**
 * The caller's address, trusted by the member email entry boundary (src/lib/member-auth/email-entry.ts):
 * X-Real-IP, and only when the request reached the configured trusted-proxy listener for this origin. Otherwise null,
 * so a forged header never buys a fresh rate-limit bucket.
 */
export function trustedClientAddress(request: Request, origin: string, env: Env = process.env): string | null {
  const normalize = (value: string | null | undefined) => value && !value.includes("%") && isIP(value)
    ? normalizeIP(value, { ipv6Subnet: 128 }) : null;
  const peer = normalize(socketPeer());
  const proxy = normalize(env.TRUSTED_PROXY_PEER_ADDRESS);
  if (!peer || peer !== proxy) return peer;
  const ip = request.headers.get("x-real-ip");
  const listener = trustedProxyListener(env);
  return listener !== null && new URL(request.url).origin === listener && hasConfiguredRequestAuthority(request, origin, env)
    ? normalize(ip) ?? peer : peer;
}
