/**
 * Edition I's editions on one book (owner, 30 Nov: "make one design work in 3 products … via things like texture
 * difference and adding sticker"): each edition is the same cover in its own finish, with an optional round sticker.
 * The finish and sticker are the edition's own product fields (page.book.finish / page.book.sticker); an empty field
 * takes the edition's default below. A pure module shared by the shop's server view (book-offer.tsx, which resolves each
 * edition) and the scene's swap (use-edition-finish.tsx), so it sits in this feature-private _shared/ folder.
 */
import type { SceneCover } from "../stripe-scene";

export type EditionFinishName = "paper" | "cloth" | "gloss";
export type EditionSticker = { text: string } | { image: string };
export type EditionFinish = { finish: EditionFinishName; sticker: EditionSticker | null;
  /** The edition's own cover maps; a missing one is the shared book's (édition personnelle's). */
  cover: SceneCover };

/** The owner's defaults (coordinator brief, 30 Nov): personnelle plain paper; privée a different texture and a "10"
 * sticker; Premium foil/gloss; sur mesure the Premium finish and a "custom" sticker. */
const defaults: Record<string, { finish: EditionFinishName; sticker: string | null }> = {
  personal: { finish: "paper", sticker: null },
  privee: { finish: "cloth", sticker: "10" },
  premium: { finish: "gloss", sticker: null },
  "sur-mesure": { finish: "gloss", sticker: "custom" },
};

type BookFields = { finish?: EditionFinishName | null;
  sticker?: { text?: string | null; image?: { url: string } | null; off?: boolean | null } | null } | null | undefined;

/** One edition's finish: its own fields first, then its edition's default. */
export function editionFinishFor(kind: string, book: BookFields, cover: SceneCover): EditionFinish {
  const fallback = defaults[kind] ?? { finish: "paper", sticker: null };
  const sticker = book?.sticker;
  return {
    finish: book?.finish ?? fallback.finish,
    sticker: sticker?.off ? null : sticker?.image?.url ? { image: sticker.image.url }
      : sticker?.text ? { text: sticker.text } : fallback.sticker ? { text: fallback.sticker } : null,
    cover,
  };
}

/** Edition I's editions in the owner's order (30 Nov): the least expensive first and in focus by default. */
export const EDITION_I_ORDER = ["personal", "privee", "premium", "sur-mesure"] as const;
