import "server-only";
import { placeholderPhoto, type UnsplashCredit } from "./unsplash.server";
import type { CollectionSlug, Payload, TypedUser } from "payload";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { loadPublishedCommerceEditions } from "@/lib/commerce/editions";
import { eventCaptionDefaults } from "./event-defaults";

/** Event-dependent wording for other pages: what staff wrote, else the page's own text before (event-defaults); "" only where there was none. */
export type EventCaptions = {
  warp: {
    preludeLeft: string; preludeRight: string; passage1: string;
    notice1Sender: string; notice1Time: string; notice1Body: string;
    notice2Sender: string; notice2Time: string; notice2Body: string;
    centerHeadline: string; skipLabel: string;
    chapterLabels: { hero: string; origin: string; strategy: string; people: string; contacts: string };
  };
  shop: { kicker: string; blurb: string };
  ticket: { name: string; note: string };
};

/** What the event pages (and the home, shop and ticket surfaces) receive: display values only. */
export type EventView = {
  id: string;
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  status: "scheduled" | "postponed" | "cancelled";
  tagline: string;
  concept: string;
  theme: string;
  brief: string;
  /** `position`: both coordinates set and in range, or null (no map). */
  venues: { name: string; address: string; mapUrl: string; position: { latitude: number; longitude: number } | null }[];
  schedule: { time: string; item: string; note: string }[];
  /** The hero image; when the event has none, a photo from the Unsplash feed, with the credit it must show. */
  image: { url: string; alt: string; width?: number; height?: number; credit?: UnsplashCredit } | null;
  body: SerializedEditorState | null;
  /** The linked ticketing event's id (commerce-events), or null. */
  ticketEvent: string | null;
  /** The linked ticketing event's sale, from the shop's own edition reader; null when nothing is on sale for it. */
  tickets: { href: string; soldOut: boolean } | null;
  /** When the linked ticketing event's published product goes on sale (its saleStartsAt), or null when none is set. */
  ticketsOpenAt: string | null;
} & EventCaptions;

/** Who reads: a visitor (published only), or verified staff in Live Preview / draft mode (drafts too). */
export type EventReader = { viewer?: TypedUser | null };

type MediaRef = { url?: string | null; alt?: string | null; width?: number | null; height?: number | null };
type Texts = Record<string, string | null | undefined> | null | undefined;
type EventDoc = {
  id?: string | number;
  slug?: string | null;
  heroImage?: MediaRef | string | number | null;
  heroImagePlaceholder?: string | null;
  ticketEvent?: string | number | { id?: string | number } | null;
  details?: {
    title?: string | null;
    startsAt?: string | null;
    endsAt?: string | null;
    status?: string | null;
    tagline?: string | null;
    concept?: string | null;
    theme?: string | null;
    brief?: string | null;
    venues?: { name?: string | null; address?: string | null; mapUrl?: string | null; latitude?: number | null; longitude?: number | null }[] | null;
    schedule?: { time?: string | null; item?: string | null; note?: string | null }[] | null;
    body?: SerializedEditorState | null;
  } | null;
  warp?: (Record<string, unknown> & { chapterLabels?: Texts }) | null;
  shop?: Texts;
  ticket?: Texts;
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const id = (value: EventDoc["ticketEvent"]) =>
  value == null ? null : typeof value === "object" ? (value.id == null ? null : String(value.id)) : String(value);
/** Map links open off-site, so only an absolute https address is kept. */
/** A venue's map position: both coordinates finite and in range, or null. */
function position(latitude?: number | null, longitude?: number | null) {
  if (typeof latitude !== "number" || typeof longitude !== "number") return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  return { latitude, longitude };
}

const safeLink = (value: unknown) => {
  const candidate = text(value);
  if (!URL.canParse(candidate)) return "";
  const url = new URL(candidate);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
};
const statuses = new Set(["scheduled", "postponed", "cancelled"]);
/** Each caption as staff wrote it, or the page's own text before (its default) when the field is empty. */
const pick = <K extends string>(source: Texts, keys: readonly K[], fallback: Record<string, string> = {}) =>
  Object.fromEntries(keys.map((key) => [key, text(source?.[key]) || (fallback[key] ?? "")])) as Record<K, string>;
const warpKeys = ["preludeLeft", "preludeRight", "passage1", "notice1Sender", "notice1Time",
  "notice1Body", "notice2Sender", "notice2Time", "notice2Body", "centerHeadline", "skipLabel"] as const;
const chapterKeys = ["hero", "origin", "strategy", "people", "contacts"] as const;

function toEventView(doc: EventDoc, { tickets, opensAt }: TicketSale, locale: "en" | "ko"): EventView | null {
  const defaults = eventCaptionDefaults[locale];
  const slug = text(doc.slug);
  const title = text(doc.details?.title);
  const startsAt = text(doc.details?.startsAt);
  if (doc.id == null || !slug || !title || !Number.isFinite(Date.parse(startsAt))) return null;
  const endsAt = text(doc.details?.endsAt);
  const status = text(doc.details?.status);
  const image = doc.heroImage && typeof doc.heroImage === "object" && text(doc.heroImage.url) ? doc.heroImage : null;
  return {
    id: String(doc.id),
    slug,
    title,
    startsAt,
    endsAt: Number.isFinite(Date.parse(endsAt)) ? endsAt : null,
    status: statuses.has(status) ? (status as EventView["status"]) : "scheduled",
    tagline: text(doc.details?.tagline),
    concept: text(doc.details?.concept),
    theme: text(doc.details?.theme),
    brief: text(doc.details?.brief),
    venues: (doc.details?.venues ?? [])
      .map((venue) => ({ name: text(venue.name), address: text(venue.address), mapUrl: safeLink(venue.mapUrl), position: position(venue.latitude, venue.longitude) }))
      .filter((venue) => venue.name),
    schedule: (doc.details?.schedule ?? [])
      .map((row) => ({ time: text(row.time), item: text(row.item), note: text(row.note) }))
      .filter((row) => row.time && row.item),
    image: image
      ? { url: text(image.url), alt: text(image.alt), ...(image.width && image.height ? { width: image.width, height: image.height } : {}) }
      : null,
    body: doc.details?.body ?? null,
    ticketEvent: id(doc.ticketEvent),
    tickets,
    ticketsOpenAt: opensAt,
    warp: { ...pick(doc.warp as Texts, warpKeys, defaults.warp), chapterLabels: pick(doc.warp?.chapterLabels, chapterKeys, defaults.chapterLabels) },
    shop: pick(doc.shop, ["kicker", "blurb"] as const, defaults.shop),
    ticket: pick(doc.ticket, ["name", "note"] as const, defaults.ticket)
  };
}

/**
 * The linked ticketing event's sale: its one published product, read through the shop's edition reader (which counts
 * the event's remaining admissions). Sold out when every edition has none left. Anything unreadable shows no tickets.
 * The product's sale start is read before the on-sale check, so it is known while the sale is still ahead.
 */
async function ticketsFor(payload: Payload, ticketEvent: string | null): Promise<TicketSale> {
  if (!ticketEvent) return { tickets: null, opensAt: null };
  let opensAt: string | null = null;
  try {
    const { docs } = await payload.find({
      collection: "products" as CollectionSlug,
      where: { and: [{ event: { equals: ticketEvent } }, { _status: { equals: "published" } }, { publicationApproved: { equals: true } }] },
      draft: false,
      depth: 0,
      limit: 2,
      overrideAccess: true
    });
    if (docs.length !== 1) return { tickets: null, opensAt };
    const product = docs[0] as { id: string | number; saleStartsAt?: string | null };
    opensAt = Number.isFinite(Date.parse(text(product.saleStartsAt))) ? text(product.saleStartsAt) : null;
    const productID = String(product.id);
    const catalogue = await loadPublishedCommerceEditions(payload, undefined, productID);
    if (catalogue.status !== "displayable" || catalogue.editions.length === 0) return { tickets: null, opensAt };
    const soldOut = catalogue.editions.every((edition) => edition.availableQuantity === 0);
    return { tickets: { href: `/shop/products/${encodeURIComponent(productID)}`, soldOut }, opensAt };
  } catch {
    return { tickets: null, opensAt };
  }
}

type TicketSale = { tickets: EventView["tickets"]; opensAt: string | null };

async function readEvents(payload: Payload, locale: "en" | "ko", where: Record<string, unknown> | undefined, limit: number, { viewer }: EventReader = {}): Promise<EventView[]> {
  // Access is always enforced. A visitor (no user) gets published events; verified staff in draft mode get drafts.
  const { docs } = await payload.find({
    collection: "events" as CollectionSlug,
    locale,
    draft: Boolean(viewer),
    ...(viewer ? { user: viewer } : {}),
    depth: 1,
    limit,
    sort: "details.startsAt",
    overrideAccess: false,
    ...(where ? { where: where as never } : {})
  });
  const events = await Promise.all(
    (docs as EventDoc[]).map(async (doc) => {
      const event = toEventView(doc, await ticketsFor(payload, id(doc.ticketEvent)), locale);
      if (!event || event.image) return event;
      const photo = await placeholderPhoto(payload, "eventHeroImage", doc.heroImagePlaceholder, "event:" + event.id);
      return photo ? { ...event, image: { url: photo.url, alt: photo.alt ?? "", ...(photo.width && photo.height ? { width: photo.width, height: photo.height } : {}),
        credit: photo.credit } } : event;
    })
  );
  return events.filter((event): event is EventView => event !== null);
}

/** Every published event, earliest first (drafts too for staff in Live Preview). A failed read throws. */
export const loadPublishedEvents = (payload: Payload, locale: "en" | "ko", reader?: EventReader) =>
  readEvents(payload, locale, undefined, 100, reader);

/** One event by its address, or null. */
export async function loadPublishedEvent(payload: Payload, locale: "en" | "ko", slug: string, reader?: EventReader): Promise<EventView | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  return (await readEvents(payload, locale, { slug: { equals: slug } }, 1, reader))[0] ?? null;
}

/** The event linked to a ticketing event (commerce-events id), for the shop and ticket surfaces, or null. */
export async function loadEventForTicketEvent(payload: Payload, locale: "en" | "ko", ticketEvent: string, reader?: EventReader): Promise<EventView | null> {
  if (!ticketEvent) return null;
  return (await readEvents(payload, locale, { ticketEvent: { equals: ticketEvent } }, 1, reader))[0] ?? null;
}

/**
 * The site's current event (site-editorial.featuredEvent, site-wide), or null when none is set or it isn't published
 * (drafts too for a verified staff viewer). `homeCopy` is accepted for callers written against the earlier version and
 * is no longer used.
 */
export async function getFeaturedEvent(
  payload: Payload,
  locale: "en" | "ko",
  { viewer = null }: EventReader & { homeCopy?: Record<string, unknown> | null } = {}
): Promise<EventView | null> {
  const editorial = await payload.findGlobal({ slug: "site-editorial" as never, depth: 0, overrideAccess: false });
  const eventID = id((editorial as { featuredEvent?: EventDoc["ticketEvent"] } | null)?.featuredEvent);
  if (!eventID) return null;
  return (await readEvents(payload, locale, { id: { equals: eventID } }, 1, { viewer }))[0] ?? null;
}

/** Upcoming (not yet ended) first, earliest first; then past events, latest first. */
export function splitEvents(events: EventView[], now = Date.now()) {
  const ended = (event: EventView) => Date.parse(event.endsAt ?? event.startsAt) < now;
  return {
    upcoming: events.filter((event) => !ended(event)),
    past: events.filter(ended).reverse()
  };
}
