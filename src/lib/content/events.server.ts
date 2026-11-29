import "server-only";
import type { CollectionSlug, Payload } from "payload";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { loadPublishedCommerceEditions } from "@/lib/commerce/editions";

/** What /events and /events/[slug] receive: published display values only. */
export type EventView = {
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  status: "scheduled" | "postponed" | "cancelled";
  brief: string;
  venues: { name: string; address: string; mapUrl: string }[];
  schedule: { time: string; item: string; note: string }[];
  image: { url: string; alt: string; width?: number; height?: number } | null;
  body: SerializedEditorState | null;
  /** The linked ticketing event's sale, from the shop's own edition reader; null when nothing is on sale for it. */
  tickets: { href: string; soldOut: boolean } | null;
};

type MediaRef = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null };
type EventDoc = {
  slug?: string | null;
  heroImage?: MediaRef | string | number | null;
  ticketEvent?: string | number | { id?: string | number } | null;
  details?: {
    title?: string | null;
    startsAt?: string | null;
    endsAt?: string | null;
    status?: string | null;
    brief?: string | null;
    venues?: { name?: string | null; address?: string | null; mapUrl?: string | null }[] | null;
    schedule?: { time?: string | null; item?: string | null; note?: string | null }[] | null;
    body?: SerializedEditorState | null;
  } | null;
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const id = (value: EventDoc["ticketEvent"]) =>
  value == null ? null : typeof value === "object" ? (value.id == null ? null : String(value.id)) : String(value);
/** Map links open off-site, so only an absolute https address is kept. */
const safeLink = (value: unknown) => {
  const candidate = text(value);
  if (!URL.canParse(candidate)) return "";
  const url = new URL(candidate);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
};
const statuses = new Set(["scheduled", "postponed", "cancelled"]);

function toEventView(doc: EventDoc, tickets: EventView["tickets"]): EventView | null {
  const slug = text(doc.slug);
  const title = text(doc.details?.title);
  const startsAt = text(doc.details?.startsAt);
  if (!slug || !title || !Number.isFinite(Date.parse(startsAt))) return null;
  const endsAt = text(doc.details?.endsAt);
  const status = text(doc.details?.status);
  const image = doc.heroImage && typeof doc.heroImage === "object" && text(doc.heroImage.url) ? doc.heroImage : null;
  return {
    slug,
    title,
    startsAt,
    endsAt: Number.isFinite(Date.parse(endsAt)) ? endsAt : null,
    status: statuses.has(status) ? (status as EventView["status"]) : "scheduled",
    brief: text(doc.details?.brief),
    venues: (doc.details?.venues ?? [])
      .map((venue) => ({ name: text(venue.name), address: text(venue.address), mapUrl: safeLink(venue.mapUrl) }))
      .filter((venue) => venue.name),
    schedule: (doc.details?.schedule ?? [])
      .map((row) => ({ time: text(row.time), item: text(row.item), note: text(row.note) }))
      .filter((row) => row.time && row.item),
    image: image
      ? { url: text(image.url), alt: text(image.alt), ...(image.width && image.height ? { width: image.width, height: image.height } : {}) }
      : null,
    body: doc.details?.body ?? null,
    tickets
  };
}

/**
 * The linked ticketing event's sale: its one published product, read through the shop's edition reader (which counts
 * the event's remaining admissions). Sold out when every edition has none left. Anything unreadable shows no tickets.
 */
async function ticketsFor(payload: Payload, ticketEvent: string | null): Promise<EventView["tickets"]> {
  if (!ticketEvent) return null;
  try {
    const { docs } = await payload.find({
      collection: "products" as CollectionSlug,
      where: { and: [{ event: { equals: ticketEvent } }, { _status: { equals: "published" } }, { publicationApproved: { equals: true } }] },
      draft: false,
      depth: 0,
      limit: 2,
      overrideAccess: true
    });
    if (docs.length !== 1) return null;
    const productID = String((docs[0] as { id: string | number }).id);
    const catalogue = await loadPublishedCommerceEditions(payload, undefined, productID);
    if (catalogue.status !== "displayable" || catalogue.editions.length === 0) return null;
    const soldOut = catalogue.editions.every((edition) => edition.availableQuantity === 0);
    return { href: `/shop/products/${encodeURIComponent(productID)}`, soldOut };
  } catch {
    return null;
  }
}

async function readEvents(payload: Payload, locale: "en" | "ko", slug?: string): Promise<EventView[]> {
  // No user is passed and access is enforced, so this is the visitor's read: published events only.
  const { docs } = await payload.find({
    collection: "events" as CollectionSlug,
    locale,
    draft: false,
    depth: 1,
    limit: slug ? 1 : 100,
    sort: "details.startsAt",
    overrideAccess: false,
    ...(slug ? { where: { slug: { equals: slug } } } : {})
  });
  const events = await Promise.all(
    (docs as EventDoc[]).map(async (doc) => toEventView(doc, await ticketsFor(payload, id(doc.ticketEvent))))
  );
  return events.filter((event): event is EventView => event !== null);
}

/** Every published event, earliest first. A failed read throws. */
export const loadPublishedEvents = (payload: Payload, locale: "en" | "ko") => readEvents(payload, locale);

/** One published event by its address, or null. */
export async function loadPublishedEvent(payload: Payload, locale: "en" | "ko", slug: string): Promise<EventView | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return (await readEvents(payload, locale, slug))[0] ?? null;
}

/** Upcoming (not yet ended) first, earliest first; then past events, latest first. */
export function splitEvents(events: EventView[], now = Date.now()) {
  const ended = (event: EventView) => Date.parse(event.endsAt ?? event.startsAt) < now;
  return {
    upcoming: events.filter((event) => !ended(event)),
    past: events.filter(ended).reverse()
  };
}
