/**
 * The site notices as the bell shows them (shell/site-notices.tsx), shared by the collection (its link validation and
 * storage), the layout's server read and the bell's re-reads in the browser. Pure: no Payload or React imports, so the
 * browser bundle stays small.
 */
export type SiteNotice = Readonly<{ id: string; title: string; text: string; href: string | null; publishedAt: string }>;

/** The newest few: the stack is a handful of cards, not a feed. */
export const SITE_NOTICES_LIMIT = 5;

/** Only parsing tells a path from a host ("/\\evil" and "//evil" both leave the site), so a placeholder origin judges. */
const SITE = "https://site.invalid";

/**
 * The one link policy (Review-B HOLD on 506958145): a link stays only as a path on this site, or as an https address
 * with no credentials, and comes back in its parsed, canonical form. Whitespace or control characters anywhere,
 * credentials, any other scheme, or a "path" that parses to another host are refused (null).
 */
export function normalizeNoticeHref(value: string): string | null {
  // eslint-disable-next-line no-control-regex
  if (value === "" || /[\s\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    if (value.startsWith("/")) {
      const url = new URL(value, SITE);
      return url.origin === SITE && !url.username && !url.password ? `${url.pathname}${url.search}${url.hash}` : null;
    }
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname !== "" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

/** Rows from the Local API or the bell's endpoint into notices; a row missing its title, text or time is left out. */
export function toSiteNotices(docs: readonly unknown[]): SiteNotice[] {
  return docs.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const doc = row as Record<string, unknown>;
    const title = typeof doc.title === "string" ? doc.title.trim() : "";
    const text = typeof doc.text === "string" ? doc.text.trim() : "";
    const href = typeof doc.href === "string" ? normalizeNoticeHref(doc.href) : null;
    const publishedAt = typeof doc.publishedAt === "string" ? doc.publishedAt : "";
    const id = typeof doc.id === "string" || typeof doc.id === "number" ? String(doc.id) : "";
    return id && title && text && publishedAt ? [{ id, title, text, href, publishedAt }] : [];
  });
}

/** The bell's re-read: the collection's live-only endpoint (site-notices `/live`), the same visitor read as the layout. */
export function siteNoticesURL(locale: "en" | "ko"): string {
  return `/api/site-notices/live?${new URLSearchParams({ locale })}`;
}
