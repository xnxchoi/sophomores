import type { CollectionSlug, Payload } from "payload";

/**
 * The product page's content read (its `page` group, for the product and its shelf), server only.
 *
 * Published, approved products only, stated in the query, as the edition loaders do (lib/commerce/editions.ts). Access
 * is overridden on purpose: anonymous product reads open only once the commerce-publication global is approved, and the
 * page shows before purchasing opens. Only the page group is read. tests/commerce/core/product-page-display.db.test.ts
 * proves that nothing unpublished, unapproved or drafted comes back, with sales closed.
 */
export async function loadProductPageDocuments(payload: Payload, ids: readonly string[],
  { draft = false, locale }: { draft?: boolean; locale?: string } = {}): Promise<unknown[]> {
  // The page's text is per language (owner, 29 Nov): read the visitor's; an empty field shows the other language's text.
  // Live Preview (owner, 29 Nov 15:54): only a verified staff viewer in draft mode (`draft`) reads the latest drafts,
  // still of approved products only; everyone else reads the published document.
  const result = await payload.find({ collection: "products" as CollectionSlug, depth: 1, limit: 20, pagination: false,
    draft, overrideAccess: true, select: { page: true, dispatchSchedule: true }, ...(locale === "en" || locale === "ko" ? { locale } : {}),
    where: { and: [{ id: { in: [...new Set(ids)] } }, ...(draft ? [] : [{ _status: { equals: "published" } }]), { publicationApproved: { equals: true } }] } });
  return result.docs as unknown[];
}
