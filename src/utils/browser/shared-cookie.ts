/**
 * Browser only: writes a first-party cookie for the main host and the shop host together, so both read the same value.
 * Domain is the main host (the shop host minus "shop."), so shop.<host> sends it too; on localhost or an IP it stays
 * host-only. An older host-only copy is dropped first, because the browser would send it ahead of the shared one.
 * Used by three different settings: the visitor's language (i18n/locales), their theme pick (lib/content/theme) and
 * the entry gate's "entered" mark (components/shell/entry-gate). `null` removes the cookie on both scopes.
 */
export function writeSharedCookie(name: string, value: string | null, maxAgeSeconds = 31536000): void {
  const host = window.location.hostname;
  const local = host === "localhost" || /^[\d.]+$/.test(host) || host.endsWith(".localhost");
  const domain = local ? "" : `; domain=${host.startsWith("shop.") ? host.slice("shop.".length) : host}`;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  if (value === null) {
    if (domain) document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax${domain}`;
    return;
  }
  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${domain}`;
}
