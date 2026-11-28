/**
 * The site notices as the bell shows them (shell/site-notices.tsx), shared by the layout's server read
 * (payload/collections/site-notices) and the bell's re-reads in the browser through Payload's own REST route.
 * Pure: no Payload or React imports, so the browser bundle stays small.
 */
export type SiteNotice = Readonly<{ id: string; title: string; text: string; href: string | null; publishedAt: string }>;

/** The newest few: the stack is a handful of cards, not a feed. */
export const SITE_NOTICES_LIMIT = 5;

/** A site path ("/shop", never "//host") or an https address. Nothing else reaches an href. */
export function isNoticeHref(value: string): boolean {
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Rows from the Local API or REST into notices; a row missing its title, text or time is left out. */
export function toSiteNotices(docs: readonly unknown[]): SiteNotice[] {
  return docs.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const doc = row as Record<string, unknown>;
    const title = typeof doc.title === "string" ? doc.title.trim() : "";
    const text = typeof doc.text === "string" ? doc.text.trim() : "";
    const link = typeof doc.href === "string" ? doc.href.trim() : "";
    const publishedAt = typeof doc.publishedAt === "string" ? doc.publishedAt : "";
    const id = typeof doc.id === "string" || typeof doc.id === "number" ? String(doc.id) : "";
    return id && title && text && publishedAt ? [{ id, title, text, href: link && isNoticeHref(link) ? link : null, publishedAt }] : [];
  });
}

/** Payload's REST read of the same notices, as a visitor (the collection's read access applies). */
export function siteNoticesURL(locale: "en" | "ko"): string {
  const query = new URLSearchParams({ locale, depth: "0", limit: String(SITE_NOTICES_LIMIT), sort: "-publishedAt" });
  for (const field of ["title", "text", "href", "publishedAt"]) query.set(`select[${field}]`, "true");
  return `/api/site-notices?${query}`;
}
