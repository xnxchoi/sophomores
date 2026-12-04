import { NextResponse, type NextRequest } from "next/server";
import { authMode, getPreviewConfig, isPreviewHost } from "@/lib/preview-auth/runtime";
import { cookieToken, renewedSessionCookie, verifySession } from "@/lib/preview-auth/session";
import { GATE_PATH, safeNextPath } from "@/lib/preview-auth/gate-path";
import { nfcProxy } from "@/lib/nfc/page-request";
import { isCommercePath, requestHost, shopHost, shopOrigin } from "@/lib/site-host/shop-host";
import { bookRedirect } from "@/lib/site-host/book-gate";
import { APPLE_CALLBACK_PATH } from "@/lib/auth/social-providers";
import { isNoStorePagePath, privatePageCacheControl } from "@/lib/member-auth/private-pages";
import {
  isStaffLinkNavigation, sealStaffLink, staffLinkCookie, staffLinkToken, STAFF_MAGIC_LINK_PATH
} from "@/lib/preview-auth/staff-magic-link";

const authPageCsp =
  "default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";

function privateResponse(
  response: NextResponse,
  authPage = false
): NextResponse {
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("X-Content-Type-Options", "nosniff");
  // Native form submissions need their same-origin Origin header for strict
  // CSRF validation; no-referrer can turn it into an opaque "null" origin.
  response.headers.set(
    "Referrer-Policy",
    authPage ? "same-origin" : "no-referrer"
  );
  if (authPage) response.headers.set("Content-Security-Policy", authPageCsp);
  return response;
}

function isRsc(request: NextRequest): boolean {
  return (
    request.headers.has("rsc") ||
    request.nextUrl.searchParams.has("_rsc") ||
    (request.headers.get("accept") ?? "").includes("text/x-component")
  );
}

function isAuthEndpoint(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  if (isRsc(request)) return false;
  if (request.method === "GET" || request.method === "HEAD") {
    return [GATE_PATH, "/logout", "/api/session/verify"].includes(pathname);
  }
  return (
    request.method === "POST" &&
    ["/api/session", "/api/session/logout"].includes(pathname)
  );
}

function isCompiledStylesheet(request: NextRequest): boolean {
  return (
    ["GET", "HEAD"].includes(request.method) &&
    !isRsc(request) &&
    /^\/_next\/static\/(?:chunks|css)\/[A-Za-z0-9_-]+\.css$/.test(
      request.nextUrl.pathname
    )
  );
}

/**
 * A page navigation: GET or HEAD for a document, by the browser's own Sec-Fetch-Mode or an HTML Accept. Anything else
 * (fetch, RSC, assets, API) keeps the plain 401. Owner, 29 Nov: every navigation without the gate goes to the gate.
 */
function isDocument(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;
  return (
    ["GET", "HEAD"].includes(request.method) &&
    !isRsc(request) &&
    !/^\/(?:_next|api)(?:\/|$)/.test(pathname) &&
    !/\.[^/]+$/.test(pathname) &&
    (request.headers.get("sec-fetch-mode") === "navigate" || (request.headers.get("accept") ?? "").includes("text/html"))
  );
}

/**
 * Apple's sign-in return (`APPLE_CALLBACK_PATH`): Apple answers with a cross-site form POST, and the preview cookie is
 * SameSite=Lax, so the browser leaves it off and the gate would answer 401. Exactly this POST is let through, with no
 * query, no other method and no prefix. Better Auth's handler only turns it into a same-site GET of the same path
 * (better-auth api/routes/callback: POST merges body and query, then redirects), and that GET carries the cookie and
 * stays behind the gate; it is there that the state and Apple's id_token are checked.
 */
function isAppleCallback(request: NextRequest): boolean {
  return (
    request.method === "POST" &&
    request.nextUrl.pathname === APPLE_CALLBACK_PATH &&
    !request.nextUrl.search &&
    !isRsc(request)
  );
}

/**
 * The Toss server-to-server webhook has no preview cookie. Only the exact POST can reach the handler,
 * which uses the notification as a hint and reads the payment with the server key before any disposition.
 */
function isTossWebhook(request: NextRequest): boolean {
  return (
    request.method === "POST" &&
    request.nextUrl.pathname === "/api/payments/toss/webhooks" &&
    !request.nextUrl.search &&
    !isRsc(request)
  );
}

/**
 * The VPS swap's probes (deployment/ops/deploy-swap.sh): a GET or HEAD of exactly `/api/health` (liveness) or
 * `/api/health/ready` (readiness: database and shipped migrations), with no query and no prefix, so a deploy can check
 * the candidate behind the preview gate. Both routes return only {ok, release}.
 */
const HEALTH_PROBES = new Set(["/api/health", "/api/health/ready"]);
function isHealthProbe(request: NextRequest): boolean {
  return (
    (request.method === "GET" || request.method === "HEAD") &&
    HEALTH_PROBES.has(request.nextUrl.pathname) &&
    !request.nextUrl.search &&
    !isRsc(request)
  );
}

/**
 * The email images (src/components/mail): mail apps fetch them with no preview session, so the gate would break every
 * email sent from the preview. Exactly these two public files, GET or HEAD, no query.
 */
const MAIL_IMAGES = new Set(["/mail/wordmark@2x.png", "/mail/crests@2x.png"]);
function isMailImage(request: NextRequest): boolean {
  return (request.method === "GET" || request.method === "HEAD") && MAIL_IMAGES.has(request.nextUrl.pathname) &&
    !request.nextUrl.search && !isRsc(request);
}

// A member's own pages, and public pages that vary by session (src/lib/member-auth/private-pages.ts), are never stored by a browser or shared cache, as
// documents or as RSC payloads. Only Cache-Control: these pages keep their referrer for the payment provider.
function privatePageResponse(request: NextRequest, response: Response): Response {
  if (isNoStorePagePath(request.nextUrl.pathname)) response.headers.set("Cache-Control", privatePageCacheControl);
  return response;
}

/**
 * The shop split (owner, 30 Nov): once SHOP_HOST is set, a page visit to a shop page on the main host is sent to the same
 * address on the shop host (owner, 1 Dec: "I think we should redirect to shop.sophomores.co", replacing the 30 Nov
 * not-found answer), and the shop host's front door is the shop. Page visits only; the API, sign-in, the CMS and NFC
 * answer on both hosts. Both redirects always go to the configured origin, never the request's Host.
 */
function shopHostRedirect(request: NextRequest): NextResponse | null {
  const host = shopHost();
  const origin = shopOrigin();
  if (!host || !origin || !isDocument(request)) return null;
  const pathname = request.nextUrl.pathname;
  if (requestHost(request.headers) === host) return pathname === "/" ? NextResponse.redirect(new URL("/shop", origin), 307) : null;
  // The main host has no shop (owner, 30 Nov); its shop addresses go to the same path and query on the shop host (owner,
  // 1 Dec). Temporary (307) until the split is final. The target is the configured origin, never the request's Host.
  return isCommercePath(pathname) ? NextResponse.redirect(new URL(pathname + request.nextUrl.search, origin), 307) : null;
}

/**
 * A page load of a book that can't be shown goes to the book list, decided before any page renders (lib/site-host/book-gate.ts).
 * Without a shop host the redirect goes to `fallbackOrigin`: the gate's configured origin behind the preview gate, the
 * request's own origin on the public path.
 */
async function bookPageRedirect(request: NextRequest, fallbackOrigin: string): Promise<NextResponse | null> {
  return isDocument(request) ? bookRedirect(request.nextUrl.pathname, request.headers.get("cookie"), fallbackOrigin) : null;
}

// Browser-only caching for static files. `private` keeps shared caches out of the gated files, and the browser's own
// cache serves repeat loads (owner, via Shelly: "silky smooth"). The nginx map $sophomores_preview_asset_cache in
// deployment/ops/sophomores-preview.conf sets the same values on successful responses; keep the two paths in step.
const hashedAssetCache = "private, max-age=31536000, immutable";
const publicAssetCache = "private, max-age=86400, stale-while-revalidate=604800";
// A font release folder carries its version in the path (public/fonts/pretendard-gov-<version>/), so it is immutable.
const VERSIONED_FONT_PATH = /^\/fonts\/pretendard-gov-[0-9.]+\//;
const PUBLIC_ASSET_PATH =
  /^\/(?:fonts|assets|teaser|masks|auth-providers|wallet-pass)\/|^\/[^/]+\.(?:css|js|woff2?|ttf|otf|eot|png|jpe?g|webp|avif|gif|svg|ico|webmanifest|txt|xml|mp4|webm)$/;
/** The Cache-Control for a static GET or HEAD, or null for every other request (pages, API, RSC, media, mail). */
function assetCacheControl(request: NextRequest): string | null {
  if (!["GET", "HEAD"].includes(request.method) || isRsc(request)) return null;
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next/static/") || VERSIONED_FONT_PATH.test(pathname)) return hashedAssetCache;
  return PUBLIC_ASSET_PATH.test(pathname) ? publicAssetCache : null;
}

// No matcher exclusion: every request passes here. Gated responses stay `private, no-store` except the static files
// above, and the compiled CSS exception (served without a session) also takes the hashed-asset policy.
export async function proxy(request: NextRequest): Promise<Response> {
  try {
    if (authMode() === "public" && !isPreviewHost(request))
      return privatePageResponse(request, nfcProxy(request) ?? shopHostRedirect(request) ?? (await bookPageRedirect(request, request.nextUrl.origin)) ?? NextResponse.next());
    const config = getPreviewConfig();
    if (isAuthEndpoint(request)) {
      return privateResponse(
        NextResponse.next(),
        [GATE_PATH, "/logout"].includes(request.nextUrl.pathname)
      );
    }
    if (isCompiledStylesheet(request)) {
      const stylesheet = privateResponse(NextResponse.next());
      stylesheet.headers.set("Cache-Control", hashedAssetCache);
      return stylesheet;
    }
    if (isTossWebhook(request)) return privateResponse(NextResponse.next());
    if (isAppleCallback(request)) return privateResponse(NextResponse.next());
    if (isHealthProbe(request)) return privateResponse(NextResponse.next());
    if (isMailImage(request)) return NextResponse.next();
    const token = cookieToken(request.headers.get("cookie"));
    const now = Math.floor(Date.now() / 1000);
    const admitted = verifySession(config, token, now);
    const staffToken = staffLinkToken(request.nextUrl, config.origin);
    if (staffToken === false) return privateResponse(new NextResponse(null, { status: 400 }));
    if (staffToken) {
      // Never verify a preview staff link directly from a query-bearing HTTP request.
      if (isRsc(request) || !isStaffLinkNavigation(request)) return privateResponse(new NextResponse(null, { status: 401 }));
      const destination = new URL(admitted ? STAFF_MAGIC_LINK_PATH : GATE_PATH, config.origin);
      if (!admitted) destination.searchParams.set("next", STAFF_MAGIC_LINK_PATH);
      const response = privateResponse(NextResponse.redirect(destination, 303));
      response.headers.append("Set-Cookie", staffLinkCookie(await sealStaffLink(staffToken, config)));
      return response;
    }
    if (admitted) {
      const asset = assetCacheControl(request);
      if (asset) {
        const response = privateResponse(NextResponse.next());
        response.headers.set("Cache-Control", asset);
        return response;
      }
      // The shop split holds behind the preview gate too: the main host never serves the shop's pages.
      const response = nfcProxy(request) ?? privateResponse(shopHostRedirect(request) ?? (await bookPageRedirect(request, config.origin)) ?? NextResponse.next());
      const renewed = isDocument(request) ? renewedSessionCookie(config, token, now) : null;
      // A response with immutable headers (Response.redirect) keeps the current cookie; the next navigation renews it.
      if (renewed) try { response.headers.append("Set-Cookie", renewed); } catch {}
      return response;
    }
    if (isDocument(request)) {
      // Next's proxy adapter requires an absolute Location. Only the validated
      // configured origin may supply it, never a client-controlled Host header.
      const gate = new URL(GATE_PATH, config.origin);
      const next = safeNextPath(`${request.nextUrl.pathname}${request.nextUrl.search}`);
      if (next && next !== "/") gate.searchParams.set("next", next);
      return privateResponse(NextResponse.redirect(gate, 307));
    }
    return privateResponse(
      new NextResponse(
        request.method === "HEAD" ? null : "Authentication required.",
        { status: 401 }
      )
    );
  } catch {
    return privateResponse(
      new NextResponse(
        request.method === "HEAD" ? null : "Preview authentication is unavailable.",
        { status: 503 }
      )
    );
  }
}
