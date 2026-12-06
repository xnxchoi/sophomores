import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { CommerceEditionOffer } from "@/lib/commerce/editions";
import type { ProductMedia } from "../product-page/_shared/content";
import { editionSections, type EditionSection } from "./_shared/edition-sections";

/**
 * Each edition's own sections below its information (owner, 6 Dec): an order and a composition per tier, not a shared
 * template. Photographs come from the product; where it has none, the plate is the muted ground. Copy is the book-offer
 * namespace, with placeholders marked in it.
 */
export function EditionSections({ kind, photos, ticketName }: { kind: CommerceEditionOffer["editionKind"]; photos: ProductMedia[];
  ticketName: string | null }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const first = photos[0], second = photos[1] ?? photos[0];
  const blocks: Record<EditionSection, ReactNode> = {
    // The cover, shown on the book: a portrait plate with the personalised line beside it.
    cover: <section aria-label={t("sectionCoverTitle")} className="grid gap-8 px-[30px] py-16 max-md:px-4 md:grid-cols-2 md:items-center">
      <Plate photo={first} />
      <div><h2 className="text-[22px] font-medium tracking-[-0.02em]">{t("sectionCoverTitle")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{t("sectionCoverBody")}</p></div>
    </section>,
    // The yearbook page: text and image the other way round, so it reads as a page turned.
    yearbook: <section aria-label={t("sectionYearbookTitle")} className="grid gap-8 px-[30px] py-16 max-md:px-4 md:grid-cols-2 md:items-center md:[&>*:first-child]:order-2">
      <Plate photo={second} />
      <div><h2 className="text-[22px] font-medium tracking-[-0.02em]">{t("sectionYearbookTitle")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{t("sectionYearbookBody")}</p></div>
    </section>,
    // Membership: centred, one line of type, no plate.
    membership: <section aria-label={t("sectionMembershipTitle")} className="px-[30px] py-20 text-center max-md:px-4">
      <h2 className="text-[28px] font-medium tracking-[-0.02em] max-md:text-[22px]">{t("sectionMembershipTitle")}</h2>
      <p className="mx-auto mt-4 max-w-md text-[15px] leading-6 text-muted-foreground">{t("sectionMembershipBody")}</p>
    </section>,
    // The launch ticket: a framed card with the event's name from the CMS.
    ticket: <section aria-label={t("sectionTicketTitle")} className="px-[30px] py-16 max-md:px-4">
      <div className="max-w-xl rounded-[14px] border border-foreground/15 p-8">
        <h2 className="text-[17px] font-medium">{t("sectionTicketTitle")}</h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{t("sectionTicketBody", { event: ticketName ?? t("defaultTicketName") })}</p>
      </div>
    </section>,
    // Privée: a full-bleed blend, the photograph under the words.
    blend: <section aria-label={t("sectionBlendTitle")} className="relative h-[80dvh] min-h-[420px] overflow-hidden bg-muted">
      {first && <img src={first.url} alt={first.alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />}
      <div className="absolute bottom-6 left-6 right-6 max-w-md rounded-[14px] bg-background/80 p-6 backdrop-blur-[10px] max-md:left-4 max-md:right-4">
        <h2 className="text-[22px] font-medium tracking-[-0.02em]">{t("sectionBlendTitle")}</h2>
        <p className="mt-3 text-[15px] leading-6 text-muted-foreground">{t("sectionBlendBody")}</p>
      </div>
    </section>,
    // Premium: a dark feature for the metal plate, the material set large.
    plate: <section aria-label={t("sectionPlateTitle")} className="bg-foreground px-[30px] py-28 text-background max-md:px-4 max-md:py-20">
      <h2 className="text-[34px] font-medium leading-[1.05] tracking-[-0.03em] max-md:text-[26px]">{t("sectionPlateTitle")}</h2>
      <p className="mt-6 max-w-md text-[15px] leading-6 opacity-70">{t("sectionPlateBody")}</p>
    </section>,
    // Sur mesure: a bespoke frame, the process left as a placeholder.
    custom: <section aria-label={t("sectionCustomTitle")} className="px-[30px] py-16 max-md:px-4">
      <div className="rounded-[20px] border border-foreground/30 p-10 max-md:p-6">
        <h2 className="text-[22px] font-medium tracking-[-0.02em]">{t("sectionCustomTitle")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-6 text-muted-foreground">{t("sectionCustomBody")}</p>
      </div>
    </section>,
  };
  return <>{editionSections(kind).map((section) => <div key={section}>{blocks[section]}</div>)}</>;
}

/** A photograph on the muted ground, or the ground alone where the product has none. */
function Plate({ photo }: { photo?: ProductMedia }) {
  return <div className="relative aspect-[4/5] overflow-hidden rounded-[14px] bg-muted">
    {photo && <img src={photo.url} alt={photo.alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />}
  </div>;
}
