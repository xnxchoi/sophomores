export const locales = ["ko", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ko";

/** The site's NEXT_LOCALE cookie from a Cookie header, for mail sent on that visitor's own request. */
export function localeFromCookieHeader(header: string | null | undefined): Locale | null {
  const match = /(?:^|;\s*)NEXT_LOCALE=(ko|en)(?:;|$)/.exec(header ?? "");
  return match ? (match[1] as Locale) : null;
}

export const asLocale = (value: unknown): Locale => locales.includes(value as Locale) ? value as Locale : defaultLocale;

/**
 * Browser only: saves the visitor's language for the main host and the shop host together (Domain = the main host, so
 * shop.<host> sends it too), and drops an older host-only copy that would otherwise be sent first. Used by the footer
 * switch and Settings › General; the caller then refreshes the route so the server renders in the new language.
 * Found on preview, 4 Dec: the footer's server action left the shop host's language unchanged.
 */
export function writeLocaleCookie(locale: Locale): void {
  const host = window.location.hostname;
  const local = host === "localhost" || /^[\d.]+$/.test(host) || host.endsWith(".localhost");
  const domain = local ? "" : `; domain=${host.startsWith("shop.") ? host.slice("shop.".length) : host}`;
  document.cookie = "NEXT_LOCALE=; path=/; max-age=0; SameSite=Lax";
  document.cookie = `NEXT_LOCALE=${locale}; path=/; max-age=31536000; SameSite=Lax${domain}`;
}
