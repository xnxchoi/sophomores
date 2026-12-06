import { useTranslations } from "next-intl";
import type { CommerceEditionOffer } from "@/lib/commerce/editions";
import type { ProductMedia, ProductPageContent } from "../product-page/_shared/content";
import { editionSections, type EditionSection } from "./_shared/edition-sections";

type Entry = ProductPageContent["sections"][number];

/** The catalogue copy of each section kind: what the page says until staff write their own (page.sections in Payload). */
const copyKeys = {
  cover: ["sectionCoverTitle", "sectionCoverBody"], yearbook: ["sectionYearbookTitle", "sectionYearbookBody"],
  membership: ["sectionMembershipTitle", "sectionMembershipBody"], ticket: ["sectionTicketTitle", "sectionTicketBody"],
  blend: ["sectionBlendTitle", "sectionBlendBody"], plate: ["sectionPlateTitle", "sectionPlateBody"], custom: ["sectionCustomTitle", "sectionCustomBody"],
} as const satisfies Record<EditionSection, readonly [string, string]>;

/**
 * Each edition's own sections below its information (owner, 6 Dec): an order and a composition per tier, not a shared
 * template. The sections are the product's own (page.sections, edited in Payload: their order, text and photograph);
 * with none, the tier's default sections and their catalogue copy. Photographs come from the product; where it has
 * none, the plate is the muted ground.
 */
export function EditionSections({ kind, photos, ticketName, sections }: { kind: CommerceEditionOffer["editionKind"]; photos: ProductMedia[];
  ticketName: string | null; sections: ProductPageContent["sections"] }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const entries: Entry[] = sections.length > 0 ? sections : editionSections(kind).map((section) => ({ kind: section }));
  return <>{entries.map((entry, index) => {
    const [titleKey, bodyKey] = copyKeys[entry.kind];
    const title = entry.title ?? t(titleKey);
    const body = entry.body ?? (entry.kind === "ticket" ? t(bodyKey, { event: ticketName ?? t("defaultTicketName") }) : t(bodyKey));
    // The section's own photograph, else the product's: the cover and yearbook take the first and second.
    const first = entry.image ?? photos[0], second = entry.image ?? photos[1] ?? photos[0];
    return <div key={index + ":" + entry.kind}>{block(entry.kind, title, body, first, second)}</div>;
  })}</>;
}

function block(kind: EditionSection, title: string, body: string, first?: ProductMedia, second?: ProductMedia) {
  switch (kind) {
    // The cover, shown on the book: a portrait plate with the personalised line beside it.
    case "cover": return <section aria-label={title} className="grid gap-8 px-[30px] py-16 max-md:px-4 md:grid-cols-2 md:items-center">
      <Plate photo={first} />
      <div><h2 className="text-[22px] font-medium tracking-[-0.02em]">{title}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{body}</p></div>
    </section>;
    // The yearbook page: text and image the other way round, so it reads as a page turned.
    case "yearbook": return <section aria-label={title} className="grid gap-8 px-[30px] py-16 max-md:px-4 md:grid-cols-2 md:items-center md:[&>*:first-child]:order-2">
      <Plate photo={second} />
      <div><h2 className="text-[22px] font-medium tracking-[-0.02em]">{title}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{body}</p></div>
    </section>;
    // Membership: centred, one line of type, no plate.
    case "membership": return <section aria-label={title} className="px-[30px] py-20 text-center max-md:px-4">
      <h2 className="text-[28px] font-medium tracking-[-0.02em] max-md:text-[22px]">{title}</h2>
      <p className="mx-auto mt-4 max-w-md text-[15px] leading-6 text-muted-foreground">{body}</p>
    </section>;
    // The launch ticket: a framed card with the event's name from the CMS.
    case "ticket": return <section aria-label={title} className="px-[30px] py-16 max-md:px-4">
      <div className="max-w-xl rounded-[14px] border border-foreground/15 p-8">
        <h2 className="text-[17px] font-medium">{title}</h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{body}</p>
      </div>
    </section>;
    // Privée: a full-bleed blend, the photograph under the words.
    case "blend": return <section aria-label={title} className="relative h-[80dvh] min-h-[420px] overflow-hidden bg-muted">
      {first && <img src={first.url} alt={first.alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute bottom-6 left-6 right-6 max-w-md rounded-[14px] bg-background/80 p-6 backdrop-blur-[10px] max-md:left-4 max-md:right-4">
        <h2 className="text-[22px] font-medium tracking-[-0.02em]">{title}</h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{body}</p>
      </div>
    </section>;
    // Premium: a dark feature for the metal plate, the material set large.
    case "plate": return <section aria-label={title} className="bg-foreground px-[30px] py-28 text-background max-md:px-4 max-md:py-20">
      <h2 className="text-[34px] font-medium leading-[1.05] tracking-[-0.03em] max-md:text-[26px]">{title}</h2>
      <p className="mt-6 max-w-md text-[15px] leading-6 opacity-70">{body}</p>
    </section>;
    // Sur mesure: a bespoke frame, the process left as a placeholder.
    case "custom": return <section aria-label={title} className="px-[30px] py-16 max-md:px-4">
      <div className="rounded-[20px] border border-foreground/30 p-10 max-md:p-6">
        <h2 className="text-[22px] font-medium tracking-[-0.02em]">{title}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{body}</p>
      </div>
    </section>;
  }
}

/** A photograph on the muted ground, or the ground alone where the product has none. */
function Plate({ photo }: { photo?: ProductMedia }) {
  return <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-muted">
    {photo && <img src={photo.url} alt={photo.alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />}
  </div>;
}
