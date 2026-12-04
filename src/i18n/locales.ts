import { writeSharedCookie } from "@/utils/browser/shared-cookie";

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
 * Browser only: saves the visitor's language for the main host and the shop host together (writeSharedCookie). Used
 * by the footer switch, the header toggle, the entry gate and Settings › General; the caller then refreshes the route
 * so the server renders in the new language. Found on preview, 4 Dec: a host-only write left the shop host unchanged.
 */
export function writeLocaleCookie(locale: Locale): void {
  writeSharedCookie("NEXT_LOCALE", locale);
}
