import "server-only";
import type { CollectionSlug, GlobalSlug, Payload } from "payload";
import { cache } from "react";

/**
 * The Unsplash feed (owner, 2 Dec): photos from one Unsplash collection the owner keeps adding to fill the empty image
 * fields that take a mood photo (an event's hero image, a product's stage art, a shelf piece's image).
 *
 * - Dedupe: each photo is one Media record keyed on its Unsplash ID (media.unsplash.photoID, unique).
 * - Freshness: the collection is read again only once the feed's window (unsplash-feed.refreshHours, default 24 h) has
 *   passed since its last read (syncedAt); a read adds the photos it doesn't have yet. The read runs in the background,
 *   so a page never waits on Unsplash.
 * - Unsplash's API guidelines: images load from the URLs the API returns (hotlinking, so the record stores no file), the
 *   photographer and Unsplash are credited with links carrying utm_source/utm_medium, and the photo's download endpoint is
 *   requested once, the first time it fills a field.
 * - The editor's own upload always wins: an empty field stays empty in the CMS; the photo is chosen when the page reads
 *   it, the same one for the same record each time (a stable pick from the record's id).
 *
 * The access key is UNSPLASH_ACCESS_KEY (server env only). Without it nothing is read and no fallback shows.
 */

const API = "https://api.unsplash.com";
const UTM = "utm_source=sophomores&utm_medium=referral";
const PAGE_SIZE = 30;
/** 20 pages: 600 photos, far more than a mood collection holds; a bound on one read's requests. */
const MAX_PAGES = 20;

type UnsplashPhoto = {
  id: string; width: number; height: number; description: string | null; alt_description: string | null;
  urls: { raw: string; regular: string };
  links: { html: string; download_location: string };
  user: { name: string; links: { html: string } };
};

export type UnsplashCredit = { name: string; profileURL: string; unsplashURL: string };
/** A fallback image: what an image field's reader needs, plus the credit the page must show with it. */
export type UnsplashImage = { url: string; alt: string | null; width: number | null; height: number | null; credit: UnsplashCredit };

type FeedMedia = { id: string | number; url?: string | null; alt?: string | null; width?: number | null; height?: number | null;
  unsplash?: { photoID?: string | null; imageURL?: string | null; photographer?: string | null; photographerURL?: string | null;
    downloadLocation?: string | null; usedAt?: string | null } | null };

const accessKey = () => process.env.UNSPLASH_ACCESS_KEY?.trim() || null;

async function unsplash(url: string, key: string) {
  return fetch(url.startsWith("https://") ? url : API + url, { cache: "no-store", signal: AbortSignal.timeout(10_000),
    headers: { Authorization: "Client-ID " + key, "Accept-Version": "v1" } });
}

const withUTM = (url: string) => url + (url.includes("?") ? "&" : "?") + UTM;

/** The served image: the raw URL with Unsplash's own sizing parameters (their docs: resize from `urls.raw`). */
const imageURL = (photo: UnsplashPhoto) => photo.urls.raw + (photo.urls.raw.includes("?") ? "&" : "?") + "w=2400&q=80&fm=jpg&fit=max";

/** One read at a time in this process; across instances the claimed `syncedAt` keeps reads to one per window. */
let reading: Promise<unknown> | null = null;

/**
 * Reads the collection again if the window has passed, adding the photos not stored yet. Returns what it did. The window
 * is claimed before the read, so concurrent pages don't each read; a failed read gives the claim back.
 */
export async function refreshUnsplashFeed(payload: Payload, now = Date.now()): Promise<"fresh" | "added" | "off" | "failed"> {
  const key = accessKey();
  if (!key) return "off";
  const feed = await payload.findGlobal({ slug: "unsplash-feed" as GlobalSlug, depth: 0, overrideAccess: true }) as
    { collectionID?: string | null; refreshHours?: number | null; syncedAt?: string | null };
  const collectionID = feed.collectionID?.trim();
  if (!collectionID) return "off";
  const last = Date.parse(feed.syncedAt ?? "");
  if (Number.isFinite(last) && now - last < (feed.refreshHours ?? 24) * 3_600_000) return "fresh";
  const claim = (syncedAt: string | null) => payload.updateGlobal({ slug: "unsplash-feed" as GlobalSlug, data: { syncedAt } as never,
    depth: 0, overrideAccess: true, context: { disableRevalidate: true } });
  await claim(new Date(now).toISOString());
  try {
    const photos: UnsplashPhoto[] = [];
    for (let page = 1; page <= MAX_PAGES; page++) {
      const response = await unsplash(`/collections/${encodeURIComponent(collectionID)}/photos?per_page=${PAGE_SIZE}&page=${page}`, key);
      if (!response.ok) throw new Error("Unsplash answered " + response.status);
      const batch = await response.json() as UnsplashPhoto[];
      photos.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
    const known = await payload.find({ collection: "media" as CollectionSlug, depth: 0, overrideAccess: true, pagination: false,
      limit: photos.length || 1, select: { unsplash: { photoID: true, imageURL: true } } as never,
      where: { "unsplash.photoID": { in: photos.map((photo) => photo.id) } } });
    const have = new Map((known.docs as FeedMedia[]).map((doc) => [doc.unsplash?.photoID, doc]));
    for (const photo of photos) {
      const stored = have.get(photo.id);
      // A record without its image URL (added before the field existed) gets it; nothing else on a stored photo changes.
      if (stored && !stored.unsplash?.imageURL)
        await payload.update({ collection: "media" as CollectionSlug, id: stored.id, overrideAccess: true, depth: 0,
          data: { unsplash: { imageURL: imageURL(photo) } } as never }).catch(() => undefined);
      if (stored) continue;
      // A photo a concurrent read added first fails the unique photoID; that one is kept.
      await payload.create({ collection: "media" as CollectionSlug, overrideAccess: true, depth: 0, data: {
        alt: photo.alt_description || photo.description || null, width: photo.width, height: photo.height, mimeType: "image/jpeg",
        unsplash: { photoID: photo.id, imageURL: imageURL(photo), photographer: photo.user.name, photographerURL: photo.user.links.html,
          pageURL: photo.links.html, downloadLocation: photo.links.download_location },
      } as never }).catch(() => undefined);
    }
    return "added";
  } catch (error) {
    await claim(feed.syncedAt ?? null).catch(() => undefined);
    payload.logger.warn({ msg: "Unsplash feed read failed", err: error instanceof Error ? error.message : String(error) });
    return "failed";
  }
}

/** The feed's photos, once per request, in a fixed order so a pick stays put while nothing is added. */
const feedPhotos = cache(async (payload: Payload): Promise<FeedMedia[]> => {
  const result = await payload.find({ collection: "media" as CollectionSlug, depth: 0, overrideAccess: true, pagination: false,
    limit: MAX_PAGES * PAGE_SIZE, sort: "createdAt",
    select: { url: true, alt: true, width: true, height: true, unsplash: true } as never,
    where: { "unsplash.photoID": { exists: true } } }).catch(() => ({ docs: [] as unknown[] }));
  return result.docs as FeedMedia[];
});

/** FNV-1a: a stable index for a record's id, so the same record shows the same photo on every read. */
function pick(seed: string, count: number) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < seed.length; index++) hash = Math.imul(hash ^ seed.charCodeAt(index), 0x01000193);
  return (hash >>> 0) % count;
}

/**
 * Background work the page doesn't wait for. Not Next's `after()`: its callbacks can run while a streamed page is still
 * rendering, and the shop pages' own `connection()` then fails ("used connection() inside after()"). The server is
 * long-lived (next start), so a detached task simply finishes on its own; its errors are logged, never thrown.
 */
function later(payload: Payload, task: () => Promise<unknown>) {
  void task().catch((error: unknown) =>
    payload.logger.warn({ msg: "Unsplash feed background task failed", err: error instanceof Error ? error.message : String(error) }));
}

/** The image fields the feed can fill (Unsplash feed › Placeholders, owner 4 Dec), each switched on or off site-wide. */
export type PlaceholderSlot = "eventHeroImage" | "productStageArt" | "productPhotos" | "shelfPieceImage";
const SLOT_DEFAULTS: Record<PlaceholderSlot, boolean> = { eventHeroImage: true, productStageArt: true, productPhotos: false, shelfPieceImage: false };

const placeholderSwitches = cache(async (payload: Payload): Promise<Record<PlaceholderSlot, boolean>> => {
  const feed = await payload.findGlobal({ slug: "unsplash-feed" as GlobalSlug, depth: 0, overrideAccess: true })
    .catch((error: unknown) => {
      payload.logger.warn({ msg: "Unsplash placeholder switches unreadable; using defaults", err: error instanceof Error ? error.message : String(error) });
      return null;
    }) as { placeholders?: Partial<Record<PlaceholderSlot, boolean | null>> | null } | null;
  const set = feed?.placeholders ?? {};
  return Object.fromEntries((Object.keys(SLOT_DEFAULTS) as PlaceholderSlot[]).map((slot) =>
    [slot, typeof set[slot] === "boolean" ? set[slot] : SLOT_DEFAULTS[slot]])) as Record<PlaceholderSlot, boolean>;
});

/**
 * The feed's photo for an empty image field, when placeholders are on for it: the record's own choice (`override`, its
 * *Placeholder field: "on" or "off"), else the site-wide switch for `slot`. Null when off, or when the feed is.
 */
export async function placeholderPhoto(payload: Payload, slot: PlaceholderSlot, override: unknown, seed: string): Promise<UnsplashImage | null> {
  const on = override === "on" || (override !== "off" && (await placeholderSwitches(payload))[slot]);
  return on ? unsplashFallback(payload, seed) : null;
}

/**
 * The feed's photo for an empty image field of the record `seed` (e.g. "event:<id>"), or null when the feed is off or
 * empty. Also keeps the feed fresh, and reports the photo's first use to Unsplash, both in the background.
 */
export async function unsplashFallback(payload: Payload, seed: string): Promise<UnsplashImage | null> {
  if (!accessKey()) return null;
  later(payload, () => (reading ??= refreshUnsplashFeed(payload).finally(() => { reading = null; })));
  const photos = (await feedPhotos(payload)).filter((photo) => photo.url && photo.unsplash?.photographer && photo.unsplash.photographerURL);
  if (photos.length === 0) return null;
  const photo = photos[pick(seed, photos.length)]!;
  const credit = photo.unsplash!;
  if (!credit.usedAt && credit.downloadLocation) {
    const key = accessKey()!, location = credit.downloadLocation;
    later(payload, async () => {
      const response = await unsplash(location, key).catch(() => null);
      if (!response?.ok) return;
      await payload.update({ collection: "media" as CollectionSlug, id: photo.id, overrideAccess: true, depth: 0,
        data: { unsplash: { ...credit, usedAt: new Date().toISOString() } } as never }).catch(() => undefined);
    });
  }
  return { url: photo.url!, alt: photo.alt ?? null, width: photo.width ?? null, height: photo.height ?? null,
    credit: { name: credit.photographer!, profileURL: withUTM(credit.photographerURL!), unsplashURL: withUTM("https://unsplash.com/") } };
}
