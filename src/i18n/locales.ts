export const locales = ["ko", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ko";

/** The site's NEXT_LOCALE cookie from a Cookie header, for mail sent on that visitor's own request. */
export function localeFromCookieHeader(header: string | null | undefined): Locale | null {
  const match = /(?:^|;\s*)NEXT_LOCALE=(ko|en)(?:;|$)/.exec(header ?? "");
  return match ? (match[1] as Locale) : null;
}

export const asLocale = (value: unknown): Locale => locales.includes(value as Locale) ? value as Locale : defaultLocale;
