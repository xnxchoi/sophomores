import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { cn } from "@/lib/utils";
import type { FooterSellerFacts } from "@/lib/site-info/seller-facts";

/**
 * Korean shop form: the seller's details in the footer only (owner, 21 Nov: "The seller information thing should be on
 * the footer ... it shouldn't be part of the fucking page"). A fact nobody has entered yet is left out, never invented,
 * and the server log names it (the owner fills it in Payload admin after launch).
 */
export function CommerceInfo({ facts }: { facts: FooterSellerFacts | null }) {
  const t = useTranslations("Interface.seller");
  if (!facts) return null;
  return (
    <section id="seller-information" aria-label={t("section")} className="scroll-mt-header">
      {/* One compact block in the Korean form's order (Courtney, 28 Nov: the stacked pairs were a long, sparse column):
          label and value on one row, the labels' column at most 45 % wide (a longer label wraps), the value column
          taking the rest, where the address and email wrap. The same block on every width. Rows on a 26 px pitch (16 px
          lines, 10 px apart) and a 24 px (md: 40 px) gap to the values: the owner's "TOO tight" (28 Nov). The phone's
          target reaches 28 px up and the legal links' targets end 25 px above this block (20 px either side of the
          divider), so only a phone with no plain row above it needs room: pt-1 (Review-B, 28 Nov).
          On a phone-width sign-in (FooterGate's in-flow wrapper, below sm) the pairs run on as one wrapped paragraph, two
          or three lines, so the sign-in step and the footer share one screen (NFC lane, 29 Nov). The phone and email keep
          their up and down reach, so on adjacent lines their targets still meet without crossing; with 4 px between lines a
          phone on the second line reaches up to 1 px short of the legal links' targets. */}
      <dl
        className={cn(
          "grid max-w-[44rem] grid-cols-[fit-content(45%)_minmax(0,1fr)] gap-x-6 gap-y-2.5 md:gap-x-10 max-sm:in-data-[footer=in-flow]:flex max-sm:in-data-[footer=in-flow]:flex-wrap max-sm:in-data-[footer=in-flow]:gap-x-3 max-sm:in-data-[footer=in-flow]:gap-y-1",
          facts.customerServicePhone && rowsAbovePhone(facts) === 0 && "pt-1"
        )}
      >
        {facts.tradeName && <InfoItem label={t("name")}>{facts.tradeName}</InfoItem>}
        {facts.representative && <InfoItem label={t("representative")}>{facts.representative}</InfoItem>}
        {facts.bizNum && <InfoItem label={t("registrationNumber")}>{facts.bizNum}</InfoItem>}
        {facts.mailOrderRegistration ? <InfoItem label={t("mailOrderNum")}>{facts.mailOrderRegistration}</InfoItem>
          : facts.mailOrderRegistrationPending && <InfoItem label={t("mailOrderRegistration")}>{t("mailOrderPending")}</InfoItem>}
        {facts.businessAddress && <InfoItem label={t("address")}>{facts.businessAddress}</InfoItem>}
        {facts.customerServicePhone && (
          <InfoItem label={t("phone")}>
            <FactLink reach="up" href={"tel:" + facts.customerServicePhone.replace(/[^\d+]/g, "")}>{facts.customerServicePhone}</FactLink>
          </InfoItem>
        )}
        {facts.customerServiceEmail && (
          <InfoItem label={t("email")}>
            <FactLink reach="down" href={"mailto:" + facts.customerServiceEmail}>{facts.customerServiceEmail}</FactLink>
          </InfoItem>
        )}
        {facts.hostingProvider && <InfoItem label={t("hostingProvider")}>{facts.hostingProvider}</InfoItem>}
      </dl>
    </section>
  );
}

/** How many plain fact rows sit above the phone row (the facts print in this fixed order; a missing one is left out). */
function rowsAbovePhone(facts: FooterSellerFacts): number {
  return [facts.tradeName, facts.representative, facts.bizNum, facts.mailOrderRegistration ?? facts.mailOrderRegistrationPending, facts.businessAddress].filter(Boolean).length;
}

/**
 * A tiny label beside its value (uppercase, 0.06em), in --gris-200 (10.4:1 on the flat gunmetal; see footer-shell for the grain); one row of the block's
 * shared columns (subgrid). Owner, 28 Nov: the footer at about a third of its size; 11 and 13 px would be 4 px, so both
 * sit on the 9 px floor.
 */
function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="col-span-2 grid grid-cols-subgrid items-baseline max-sm:in-data-[footer=in-flow]:flex max-sm:in-data-[footer=in-flow]:gap-1">
      <dt className="text-[9px] leading-4 tracking-[0.06em] text-gris-200 uppercase">{label}</dt>
      <dd className="min-w-0 text-[9px] leading-4 break-words text-foreground">{children}</dd>
    </div>
  );
}

/**
 * A 44 px target on a 16 px line, with the negative margin keeping the row as tight as the plain facts. The phone and
 * email rows are adjacent (26 px apart), so their targets must not cross (Santa review, 28 Nov: the email's box covered
 * the phone number): the phone's reaches up over the plain rows above it, the email's down into the footer's foot.
 */
function FactLink({ href, reach, children }: { href: string; reach: "up" | "down"; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group/focus inline-flex min-h-11 min-w-11 max-w-full break-all underline decoration-current underline-offset-4 hover:decoration-current",
        reach === "up" ? "-mt-7 items-end" : "-mb-7 items-start"
      )}
    >
      <FocusShape className="outline-offset-4">{children}</FocusShape>
    </Link>
  );
}
