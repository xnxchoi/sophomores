/**
 * Which host shows the shop. Owner, 30 Nov: the e-commerce UI lives on its own host (SHOP_HOST, for example
 * shop.sophomores.co); the main host shows none of it ("when we're not in the subdomain, we should not be showing the
 * cart button") and no footer, while the shop host shows the footer on every page ("the main site does not need the
 * footer now; we should display the footer everywhere on the shop subdomain"). One sign-in covers both hosts (owner: "Yeah, it would"), which is
 * the auth lane's cookie work, not this file's.
 *
 * SHOP_HOST unset (local, preview, today's production): one host shows everything, as before the split.
 * Plain module, no React: the site layout (server) and the proxy (edge) both read it.
 */
export function shopHost(): string | null {
  const value = process.env.SHOP_HOST?.trim().toLowerCase().replace(/\.$/, "");
  return value ? value : null;
}

/** The shop's origin for links from the main host; null while one host shows everything. */
export function shopOrigin(): string | null {
  const host = shopHost();
  return host ? `https://${host}` : null;
}

/** The request's own host, without a port (the Host header; the ingress sets it). */
export function requestHost(headers: Headers): string | null {
  return headers.get("host")?.split(":")[0]?.trim().toLowerCase().replace(/\.$/, "") || null;
}

/** Whether this request's host shows the shop's interface (cart button, shop links, commerce footer rules). */
export function showsCommerce(headers: Headers): boolean {
  const host = shopHost();
  return host === null || requestHost(headers) === host;
}

/** The purchase journey includes post-purchase orders and saved shipping addresses. */
export function isCommercePath(pathname: string): boolean {
  return /^\/(?:shop|tickets|me\/orders)(?:\/|$)/.test(pathname)
    || /^\/(?:account\/continue|me\/settings\/addresses)\/?$/.test(pathname);
}

/** Existing policy links are useful on both the brand website and the shop. */
export function isSharedShopPath(pathname: string): boolean {
  return /^\/(?:terms|privacy|refund|help(?:\/shipping)?)\/?$/.test(pathname);
}

/** An HTML page path, not an API endpoint, a framework internal route or a file. */
export function isSitePagePath(pathname: string): boolean {
  return !/^\/(?:_next|api)(?:\/|$)/.test(pathname) && !/\.[^/]+$/.test(pathname);
}
