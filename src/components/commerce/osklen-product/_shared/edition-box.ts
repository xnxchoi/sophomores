import type { CommerceEditionOffer } from "@/lib/commerce/editions";

/**
 * What an edition puts in the box, as lines of its page's copy (owner, 6 Dec: the facts from the owner's record, placeholders
 * marked). Book only is the book; the bundle editions (personnelle and up) add the personalised cover, the yearbook place
 * and slot and the membership with its launch ticket; Premium adds the metal membership plate; privée adds its private
 * blend and sur mesure its customised card (both placeholders until their contents are written). Derived from the offer's
 * kind and recorded entitlements, so the page cannot promise what the rule does not grant.
 */
export type EditionBoxLine = "book" | "personalCover" | "yearbook" | "yearbookSlot" | "membership" | "plate" | "blend" | "customCard";

/** The copy key of each line in the book-offer namespace. */
export const editionBoxCopy = {
  book: "boxBook",
  personalCover: "boxPersonalCover",
  yearbook: "boxYearbook",
  yearbookSlot: "boxYearbookSlot",
  membership: "boxMembership",
  plate: "boxPlate",
  blend: "boxBlend",
  customCard: "boxCustomCard",
} as const satisfies Record<EditionBoxLine, string>;

export function editionBoxLines(offer: Pick<CommerceEditionOffer, "editionKind" | "editionEntitlements">): EditionBoxLine[] {
  const { membershipSignet, privateBlend, cardCustomization } = offer.editionEntitlements;
  return [
    "book",
    ...(membershipSignet ? ["personalCover", "yearbook", "yearbookSlot", "membership"] as const : []),
    ...(offer.editionKind === "premium" ? ["plate"] as const : []),
    ...(privateBlend ? ["blend"] as const : []),
    ...(cardCustomization ? ["customCard"] as const : []),
  ];
}
