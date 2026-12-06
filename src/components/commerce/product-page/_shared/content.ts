import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { z } from "zod";
import { PALETTE, type PaletteName } from "@/utils/palette";

/**
 * The product page's content fields (spec: .tmp/packets-20261121/product-content-fields-spec-20261123.md; owner approved
 * "1. yes"). Auth adds them Payload-natively as the products' `page` group; until then a product simply has none, and
 * every section hides. Read defensively: a malformed field drops out on its own instead of failing the page.
 *
 * A pure module here (not .tsx): the route's server reader and the section components both use it, and it renders nothing.
 */
// `credit`: a photo from the Unsplash feed (lib/content/unsplash.server.ts) carries the credit it must show.
const media = z.object({ url: z.string().min(1), alt: z.string().nullish(), width: z.number().nullish(), height: z.number().nullish(),
  credit: z.object({ name: z.string(), profileURL: z.string(), unsplashURL: z.string() }).nullish().catch(null) });

// Recognize the labelled seed assets, including Payload-generated size suffixes, not arbitrary editorial filenames.
export const labelledSeedArt = /(?:^|\/)(?:edition-cover-placeholder-v\d+|placeholder-stage-art-v\d+|placeholder-cover-v\d+-[a-z\d-]+)(?:-\d+x\d+)?\.png(?:[?#]|$)/i;
const httpsURL = z.string().url().refine((value) => value.startsWith("https://"));
const richText = z.custom<SerializedEditorState>((value) => typeof value === "object" && value !== null && "root" in value);
const optional = <T extends z.ZodType>(schema: T) => schema.nullish().catch(null);
const list = <T extends z.ZodType>(schema: T, max: number) =>
  z.array(z.unknown()).catch([]).transform((items) => items.flatMap((item) => { const parsed = schema.safeParse(item); return parsed.success ? [parsed.data as z.infer<T>] : []; }).slice(0, max));

const paletteNames = Object.keys(PALETTE) as [PaletteName, ...PaletteName[]];

const contentSchema = z.object({
  shelfTitle: optional(z.string().max(60)),
  shelfOrder: optional(z.number().int()),
  kicker: optional(z.string().max(40)),
  byline: optional(z.string().max(120)),
  stageArt: optional(media),
  // Not a field: the Unsplash feed's photo for a product with none of its own, where its placeholder is on (page-documents.ts).
  placeholderPhoto: optional(media),
  longDescription: optional(richText),
  about: optional(z.object({
    heading: optional(z.string().max(40)),
    body: optional(richText),
    links: list(z.object({ label: z.string().min(1), url: httpsURL }), 6)
  })),
  formats: list(z.object({ label: z.string().min(1), url: optional(httpsURL), note: optional(z.string()), effect: optional(z.enum(["none", "hologram", "radio"])) }), 4),
  inclusions: list(z.object({ label: z.string().min(1), note: optional(z.string()) }), 8),
  // The edition's own sections under its details (page.sections, one block type with a kind). None: its default sections.
  sections: list(z.object({
    kind: z.enum(["cover", "yearbook", "membership", "ticket", "blend", "plate", "custom"]),
    title: optional(z.string().trim().min(1).max(80)), body: optional(z.string().trim().min(1).max(400)), image: optional(media),
  }), 8),
  // The product's own dispatch schedule (products.dispatchSchedule, outside the page group), under [ Delivery ].
  dispatchSchedule: optional(z.string().trim().min(1)),
  praise: list(z.object({ quote: z.string().min(1).max(600), name: z.string().min(1), role: optional(z.string()), url: optional(httpsURL) }), 8),
  details: optional(z.object({
    trimWidthMM: optional(z.number().positive()), trimHeightMM: optional(z.number().positive()), spineMM: optional(z.number().positive()),
    weightG: optional(z.number().int().positive()), pages: optional(z.number().int().positive()), words: optional(z.number().int().positive()),
    romanCount: optional(z.number().int().nonnegative())
  })),
  typefaces: list(z.object({ name: z.string().min(1), foundry: optional(z.string()) }), 12),
  materials: list(z.object({ item: z.string().min(1) }), 16),
  techniques: list(z.object({ item: z.string().min(1) }), 16),
  gallery: list(z.object({ image: media, caption: optional(z.string()) }), 12),
  book: optional(z.object({
    coverDiffuse: optional(media), coverBumpBase: optional(media), coverBumpCustom: optional(media),
    coverFoil: optional(media), coverGloss: optional(media), coverGlitter: optional(media),
    // An Edition I edition's own finish and sticker (owner, 30 Nov); empty takes the edition's default.
    finish: optional(z.enum(["paper", "cloth", "gloss"])),
    sticker: optional(z.object({ text: optional(z.string().trim().min(1).max(12)), image: optional(media), off: optional(z.boolean()) })),
    // Its page colours while its details are open (owner, 30 Nov), palette names; used only as a pair.
    pageColours: optional(z.object({ ground: optional(z.enum(paletteNames)), ink: optional(z.enum(paletteNames)) })),
    pages: list(z.object({ image: optional(media) }), 1000)
  }))
});

export type ProductPageContent = z.infer<typeof contentSchema>;
export type ProductMedia = z.infer<typeof media>;

/** The `page` group of a product document (depth 1, so uploads are objects), or an empty content set. */
export function readProductPageContent(document: unknown): ProductPageContent {
  const page = typeof document === "object" && document !== null && "page" in document ? (document as { page: unknown }).page : undefined;
  const dispatchSchedule = typeof document === "object" && document !== null && "dispatchSchedule" in document
    ? (document as { dispatchSchedule: unknown }).dispatchSchedule : undefined;
  const parsed = contentSchema.safeParse({ ...(typeof page === "object" && page !== null ? page : {}), dispatchSchedule });
  return parsed.success ? parsed.data : contentSchema.parse({});
}

/** The book's page colours as hex (ground, ink), when both are set; otherwise null and the page keeps the site's own. */
export function pageColours(content: ProductPageContent): { ground: string; ink: string } | null {
  const chosen = content.book?.pageColours;
  return chosen?.ground && chosen.ink ? { ground: PALETTE[chosen.ground].hex, ink: PALETTE[chosen.ink].hex } : null;
}

/**
 * A product's own photographs, first its images, then its gallery: never stage art, cover textures or seeds. None: the
 * Unsplash feed's photo, where its photo placeholder is on (content.placeholderPhoto). Used by the storefront's cards
 * and the Osklen product page's gallery.
 */
export function productPhotos(images: readonly { image?: unknown }[], content: ProductPageContent): ProductMedia[] {
  const photos: ProductMedia[] = [];
  const add = (media: ProductMedia | null | undefined) => {
    if (media && !labelledSeedArt.test(media.url) && !photos.some((photo) => photo.url === media.url)) photos.push(media);
  };
  for (const { image } of images) {
    if (typeof image === "object" && image && "url" in image && typeof image.url === "string") {
      const alt = "alt" in image && typeof image.alt === "string" ? image.alt : null;
      add({ url: image.url, alt });
    }
  }
  for (const { image } of content.gallery) add(image);
  if (photos.length === 0) add(content.placeholderPhoto ?? null);
  return photos;
}
