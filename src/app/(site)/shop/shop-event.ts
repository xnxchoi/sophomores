import type { CollectionSlug, Payload } from "payload";
import { z } from "zod";
import type { ShopEvent } from "@/components/commerce/shop/shop-home";

const ticketEvent = z.object({ id: z.union([z.string(), z.number()]).transform(String), name: z.string().trim().min(1),
  partIStartsAt: z.string().min(1), publicationApproved: z.literal(true) });
const productEvent = z.object({ event: ticketEvent });
const displayEvent = z.object({ slug: z.string().trim().min(1),
  details: z.object({ title: z.string().trim().min(1), startsAt: z.string().min(1), brief: z.string().trim().nullish(),
    venues: z.array(z.object({ name: z.string().trim().min(1) })).nullish() }) });

/**
 * Owner, 29 Nov: nothing about the event is written statically; renaming it in admin renames it here. The event comes
 * from the products' own `event` relation (only its name, start and approval are populated), and its display page
 * (UI-Shell's `events` collection, linked by `ticketEvent`) when one is published: title, start, venue, brief and its
 * /events/<slug> address. Without a display page it shows the ticketing record's name and start and links to the home
 * page. Server only; a failed or missing read shows no section.
 */
export async function loadShopEvent(payload: Payload, productIDs: readonly string[], locale: string): Promise<ShopEvent | null> {
  if (productIDs.length === 0) return null;
  const products = await payload.find({ collection: "products" as CollectionSlug, depth: 1, limit: 20, pagination: false,
    draft: false, overrideAccess: true, select: { event: true },
    populate: { ["commerce-events" as CollectionSlug]: { name: true, partIStartsAt: true, publicationApproved: true } },
    where: { and: [{ id: { in: [...new Set(productIDs)] } }, { _status: { equals: "published" } }, { publicationApproved: { equals: true } }] } });
  const event = products.docs.map((doc) => productEvent.safeParse(doc)).find((parsed) => parsed.success)?.data?.event;
  if (!event) return null;
  const display = "events" in payload.collections ? await payload.find({ collection: "events" as CollectionSlug, depth: 0, limit: 1,
    draft: false, overrideAccess: false, locale: locale as never, where: { ticketEvent: { equals: event.id } } })
    .then((result) => displayEvent.safeParse(result.docs[0]))
    .then((parsed) => parsed.success ? parsed.data : null, () => null) : null;
  if (!display) return { title: event.name, startsAt: event.partIStartsAt, venue: null, brief: null, href: "/" };
  return { title: display.details.title, startsAt: display.details.startsAt, venue: display.details.venues?.[0]?.name ?? null,
    brief: display.details.brief || null, href: "/events/" + encodeURIComponent(display.slug) };
}
