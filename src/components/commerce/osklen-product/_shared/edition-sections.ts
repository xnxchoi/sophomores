import type { CommerceEditionOffer } from "@/lib/commerce/editions";

/**
 * The composition of each edition's page below its information (owner, 6 Dec: each edition its own page, higher tiers
 * visibly more considered). Book only keeps the plain Osklen page. Each other edition has its own order: personnelle
 * shows its things in turn; privée opens on its blend, Premium on its metal plate, sur mesure on its bespoke card. The
 * contents are the owner's facts, placeholders marked in the copy.
 */
export type EditionSection = "cover" | "yearbook" | "membership" | "ticket" | "blend" | "plate" | "custom";

export function editionSections(kind: CommerceEditionOffer["editionKind"]): EditionSection[] {
  const personal: EditionSection[] = ["cover", "yearbook", "membership", "ticket"];
  switch (kind) {
    case "book-only": return [];
    case "personal": return personal;
    case "privee": return ["blend", ...personal];
    case "premium": return ["plate", ...personal];
    case "sur-mesure": return ["custom", ...personal];
    default: return [];
  }
}

/** The section a tier leads with, shown on its material card: only these four, never the shared ones (yearbook, membership, ticket). */
export type EditionFeature = Extract<EditionSection, "cover" | "blend" | "plate" | "custom">;

export function editionFeature(kind: CommerceEditionOffer["editionKind"]): EditionFeature | null {
  switch (kind) {
    case "personal": return "cover";
    case "privee": return "blend";
    case "premium": return "plate";
    case "sur-mesure": return "custom";
    default: return null;
  }
}
