import type { CollectionSlug, Payload, TypedUser } from "payload";
import { z } from "zod";
import type { ShopEvent } from "@/components/commerce/shop/shop-home";
import { loadEventForTicketEvent } from "@/lib/content/events.server";

const ticketEvent = z.object({ id: z.union([z.string(), z.number()]).transform(String), name: z.string().trim().min(1),
  partIStartsAt: z.string().min(1), publicationApproved: z.literal(true) });
const productEvent = z.object({ event: ticketEvent });

/**
 * The event the bundle editions admit to, for the shop's after-shelf section and a product's [ Event ] block. Owner,
 * 29 Nov: everything about the event is read from Payload, so renaming it in admin renames it here. The ticketing event
 * comes from the products' own `event` relation (only its name, start and approval are populated); its wording comes
 * from its published events page (UI-Shell's reader, lib/content/events.server.ts): title, start, venue, brief, the
 * Shop tab's kicker and blurb, the Ticket tab's name, and its /events/<slug> address. Verified staff in Live Preview
 * (`viewer`) see the event's draft. Without an events page the ticketing record's name and start show, linking home.
 * Server only; a missing event shows no section.
 */
export async function loadShopEvent(payload: Payload, productIDs: readonly string[], locale: string,
  viewer?: TypedUser | null): Promise<ShopEvent | null> {
  if (productIDs.length === 0) return null;
  const products = await payload.find({ collection: "products" as CollectionSlug, depth: 1, limit: 20, pagination: false,
    draft: false, overrideAccess: true, select: { event: true },
    populate: { ["commerce-events" as CollectionSlug]: { name: true, partIStartsAt: true, publicationApproved: true } },
    where: { and: [{ id: { in: [...new Set(productIDs)] } }, { _status: { equals: "published" } }, { publicationApproved: { equals: true } }] } });
  const event = products.docs.map((doc) => productEvent.safeParse(doc)).find((parsed) => parsed.success)?.data?.event;
  if (!event) return null;
  const page = await loadEventForTicketEvent(payload, locale === "ko" ? "ko" : "en", event.id, { viewer }).catch(() => null);
  if (!page) return { title: event.name, startsAt: event.partIStartsAt, venue: null, brief: null, kicker: null, blurb: null,
    ticketName: null, href: "/" };
  return { title: page.title, startsAt: page.startsAt, venue: page.venues[0]?.name || null, brief: page.brief || null,
    kicker: page.shop.kicker || null, blurb: page.shop.blurb || null, ticketName: page.ticket.name || null,
    href: "/events/" + encodeURIComponent(page.slug) };
}
