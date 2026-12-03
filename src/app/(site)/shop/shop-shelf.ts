import type { CollectionSlug, Payload, TypedUser } from "payload";
import { z } from "zod";
import type { ShelfStandIn } from "@/components/commerce/book-offer";
import { placeholderPhoto, type PlaceholderSlot } from "@/lib/content/unsplash.server";

/**
 * The shelf's stand-ins (owner, 30 Nov: "stripe.press has books after books; we will show something that will stand in
 * for the books, all but one … something that RELATES to the event", "a mix"): past events first, oldest first, each a
 * closed book; then the LOSTINSEOUL pieces staff list in Site details (shopShelfPieces). Edition I comes after them all.
 * Every word comes from the CMS (owner, 29 Nov). None is sold. Server only; a failed read leaves the shelf to Edition I.
 * Read as a visitor (published events only), or as verified staff in Live Preview (`viewer`, drafts too).
 */
const MAX_EVENTS = 6;
const text = z.string().trim().min(1);
const media = z.object({ url: text, alt: z.string().nullish() }).nullish().catch(null);
const eventDoc = z.object({ id: z.union([z.string(), z.number()]).transform(String), slug: text,
  heroImage: media, heroImagePlaceholder: z.string().nullish().catch(null), details: z.object({ title: text, startsAt: text, endsAt: z.string().nullish(), status: z.string().nullish() }) });
const pieceRow = z.object({ id: text, title: text, line: z.string().nullish(), url: z.string().nullish(), image: media,
  imagePlaceholder: z.string().nullish().catch(null) });
const https = (value: string | null | undefined) => value && value.startsWith("https://") && URL.canParse(value) ? value : null;

export async function loadShelfStandIns(payload: Payload, locale: string, viewer?: TypedUser | null, now = Date.now()): Promise<ShelfStandIn[]> {
  const language = locale === "ko" ? "ko" : "en";
  const [events, editorial] = await Promise.all([
    payload.find({ collection: "events" as CollectionSlug, locale: language, depth: 1, limit: MAX_EVENTS * 2, sort: "-details.startsAt",
      draft: Boolean(viewer), ...(viewer ? { user: viewer } : {}), overrideAccess: false,
      where: { "details.startsAt": { less_than: new Date(now).toISOString() } } as never }).catch(() => ({ docs: [] as unknown[] })),
    payload.findGlobal({ slug: "site-editorial" as never, locale: language, depth: 1, overrideAccess: false })
      .catch(() => null as unknown),
  ]);
  // Each stand-in's placeholder switch (Unsplash feed › Placeholders) and its own choice, by stand-in id.
  const placeholders = new Map<string, [PlaceholderSlot, string | null | undefined]>();
  const past = events.docs.flatMap((doc) => {
    const parsed = eventDoc.safeParse(doc);
    if (!parsed.success) return [];
    const { details } = parsed.data, ended = Date.parse(details.endsAt ?? "") || Date.parse(details.startsAt);
    // Only what took place: ended, and not called off.
    if (!Number.isFinite(ended) || ended >= now || details.status === "cancelled") return [];
    placeholders.set("event-" + parsed.data.id, ["eventHeroImage", parsed.data.heroImagePlaceholder]);
    return [{ id: "event-" + parsed.data.id, kind: "event" as const, title: details.title, line: null, startsAt: details.startsAt,
      href: "/events/" + encodeURIComponent(parsed.data.slug), external: false,
      image: parsed.data.heroImage ? { url: parsed.data.heroImage.url, alt: parsed.data.heroImage.alt ?? null } : null }];
  }).slice(0, MAX_EVENTS).reverse();
  const rows = z.array(z.unknown()).catch([]).parse((editorial as { shopShelfPieces?: unknown } | null)?.shopShelfPieces ?? []);
  const pieces = rows.flatMap((row) => {
    const parsed = pieceRow.safeParse(row);
    if (!parsed.success) return [];
    const link = https(parsed.data.url);
    placeholders.set("piece-" + parsed.data.id, ["shelfPieceImage", parsed.data.imagePlaceholder]);
    return [{ id: "piece-" + parsed.data.id, kind: "piece" as const, title: parsed.data.title, line: parsed.data.line?.trim() || null,
      startsAt: null, href: link, external: link !== null,
      image: parsed.data.image ? { url: parsed.data.image.url, alt: parsed.data.image.alt ?? null } : null }];
  });
  // An event or piece without an image takes a photo from the Unsplash feed (owner, 2 Dec), the same one its event page shows,
  // where its placeholder is on (owner, 4 Dec).
  return Promise.all([...past, ...pieces].map(async (standIn) => {
    if (standIn.image) return standIn;
    const [slot, override] = placeholders.get(standIn.id) ?? ["shelfPieceImage", "off"];
    const photo = await placeholderPhoto(payload, slot, override, standIn.id.replace(/^(event|piece)-/, "$1:"));
    return photo ? { ...standIn, image: { url: photo.url, alt: photo.alt, credit: photo.credit } } : standIn;
  }));
}

/** One stand-in by its scene id, for its cover (shop/covers/[id]); null when it isn't on the shelf now. */
export async function loadShelfStandIn(payload: Payload, id: string, locale: string): Promise<ShelfStandIn | null> {
  if (!/^(event|piece)-[A-Za-z0-9-]{1,64}$/.test(id)) return null;
  return (await loadShelfStandIns(payload, locale)).find((standIn) => standIn.id === id) ?? null;
}
