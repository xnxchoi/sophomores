/**
 * The auth side of the shop host split (owner, 30 Nov: commerce moves to SHOP_HOST, for example shop.sophomores.co, and
 * one sign-in covers both hosts). The page side reads the same variable in src/lib/site-host/shop-host.ts and
 * normalises it the same way. With SHOP_HOST unset everything here is null and nothing changes.
 *
 * Plain module: no Payload, no React; the environment is passed in, so boot validation and tests can use it directly.
 */
type Env = Readonly<Record<string, string | undefined>>;

/** SHOP_HOST as the page side reads it (trimmed, lower case, no trailing dot), or null when unset or empty. */
export function shopHostSetting(env: Env = process.env): string | null {
  const value = env.SHOP_HOST?.trim().toLowerCase().replace(/\.$/, "");
  return value ? value : null;
}

/**
 * The shop's https origin for this app origin, or null when SHOP_HOST is unset. Refuses (throws) unless the app origin
 * is https and SHOP_HOST is a bare host strictly under the app's own host (shop.preview.sophomores.co under
 * preview.sophomores.co, shop.sophomores.co under sophomores.co): only then can one parent-domain cookie cover both.
 */
export function authShopOrigin(appOrigin: string, env: Env = process.env): string | null {
  const host = shopHostSetting(env);
  if (host === null) return null;
  const app = new URL(appOrigin);
  if (app.protocol !== "https:" || app.port) throw new Error("SHOP_HOST needs an https app origin without a port.");
  let shop: URL;
  try { shop = new URL(`https://${host}`); } catch { throw new Error("SHOP_HOST must be a bare host name."); }
  if (shop.hostname !== host || shop.port || !/^[a-z0-9.-]+$/.test(host) || host.includes("..")
    || !host.endsWith(`.${app.hostname}`)) {
    throw new Error("SHOP_HOST must be a subdomain of the app host.");
  }
  return shop.origin;
}

/** The cookie Domain shared by the app host and the shop host (the app host itself), or null when SHOP_HOST is unset. */
export function sharedCookieDomain(appOrigin: string, env: Env = process.env): string | null {
  return authShopOrigin(appOrigin, env) === null ? null : new URL(appOrigin).hostname;
}

/** The origins this site answers browsers on: the app origin, then the shop origin when SHOP_HOST is set. */
export function siteOrigins(appOrigin: string, env: Env = process.env): string[] {
  const shop = authShopOrigin(appOrigin, env);
  return shop === null ? [appOrigin] : [appOrigin, shop];
}

/**
 * Better Auth's cookie settings for the shared sign-in. Domain is the app host, and the prefix names that domain, so
 * production cookies (Domain=sophomores.co, also sent to preview hosts) and preview cookies (Domain=preview.sophomores.co)
 * never share a name. Empty when SHOP_HOST is unset: Better Auth's defaults stay exactly as they were.
 */
export function sharedAuthCookieOptions(appOrigin: string, env: Env = process.env) {
  const domain = sharedCookieDomain(appOrigin, env);
  return domain === null ? {} : {
    crossSubDomainCookies: { enabled: true, domain },
    cookiePrefix: `better-auth-${domain.replaceAll(".", "-")}`
  };
}
