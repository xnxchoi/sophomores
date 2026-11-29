"use client";

import { useLocale, useTranslations } from "next-intl";
import type { MouseEvent } from "react";
import type { CommerceEditionOffer } from "@/lib/commerce/editions";
import type { ProductPageContent } from "../product-page/_shared/content";
import type { EditionProduct } from "../product-page/product-page";
import { DetailPanel } from "./detail-panel";
import { useEditionChoice } from "./use-edition-choice";
import type { ShopEvent } from "./shop-home";

export type EditionEntry = { product: EditionProduct; offer: CommerceEditionOffer; content: ProductPageContent; href: string };

/** Below this many left, an edition says how many there are (owner, 30 Nov: privée "10명 한정" / "10 only"). */
const LIMITED = 10;

/**
 * Edition I's details (owner, 30 Nov): one book, its editions chosen here in the owner's order, the least expensive in
 * focus by default. The chosen edition's details, add row, perks and refund rule follow the choice, and the scene's book
 * takes its finish (use-edition-finish.tsx). The book's own content is the default edition's (édition personnelle);
 * an edition's description, inclusions and dispatch schedule are its own. Book only is sold too, off the shelf: a plain
 * link under the editions that shows it here. An edition that can't be bought is disabled and says why before any press.
 */
export function EditionPanel({ bookID, editions, bookOnly, initial, event }: { bookID: string; editions: EditionEntry[];
  bookOnly: EditionEntry | null; initial: string; event?: (ShopEvent & { when: string }) | null }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const [chosenID, choose] = useEditionChoice(bookID, initial);
  // The caller passes at least one edition (book-offer.tsx builds this panel only for a non-empty line-up).
  const shared = editions[0]!;
  const chosen = [...editions, ...(bookOnly ? [bookOnly] : [])].find((entry) => entry.product.productID === chosenID) ?? shared;
  const content: ProductPageContent = chosen === shared ? shared.content : { ...shared.content,
    longDescription: chosen.content.longDescription, inclusions: chosen.content.inclusions,
    dispatchSchedule: chosen.content.dispatchSchedule ?? shared.content.dispatchSchedule };
  // The address follows the choice while the details are open, so a reload or a shared link lands on the same edition.
  const pick = (entry: EditionEntry) => {
    choose(entry.product.productID);
    if (window.location.pathname.startsWith("/shop/products/")) {
      try { window.history.replaceState(window.history.state, "", entry.href); } catch { /* the browser's history cap */ }
    }
  };
  const bookOnlyClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!bookOnly || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    pick(bookOnly);
  };
  const picker = <fieldset className="mt-[18px] border-y border-dotted border-foreground/45">
    <legend className="sr-only">{t("editions")}</legend>
    {editions.map((entry) => {
      const left = entry.offer.availableQuantity, soldOut = left === 0, unknown = left === null;
      return <label key={entry.product.productID}
        className="flex min-h-[41px] cursor-pointer items-center justify-between gap-3 border-t border-dotted border-foreground/45 text-[15px] leading-[1.4] transition-colors duration-200 ease-[ease] first:border-t-0 hover:bg-foreground/8 has-checked:bg-foreground/8 has-disabled:cursor-not-allowed has-disabled:opacity-60 has-disabled:hover:bg-transparent pointer-coarse:min-h-11">
        <span className="flex min-w-0 items-center gap-3 pl-4">
          <input type="radio" name={"edition-" + bookID} value={entry.product.productID} checked={entry === chosen}
            // Choosing only shows an edition; its add row says up front when it can't be bought. Sold out can't be chosen.
            disabled={soldOut} onChange={() => pick(entry)}
            className="size-3.5 shrink-0 accent-foreground outline-offset-2 focus-visible:outline-2 focus-visible:outline-current" />
          <span className="min-w-0 [overflow-wrap:anywhere]">{entry.product.title}</span>
          {(soldOut || unknown || (left !== null && left <= LIMITED)) && <span className="shrink-0 text-[12px] leading-[1.5] text-foreground/78">
            {soldOut ? t("editionSoldOut") : unknown ? t("editionUnknown") : t("editionLimited", { count: left })}</span>}
        </span>
        <span className="shrink-0 pr-4 tabular-nums">{money.format(entry.offer.priceKRW)}</span>
      </label>;
    })}
  </fieldset>;
  const after = bookOnly && <p className="mt-3">
    <a href={bookOnly.href} onClick={bookOnlyClick} aria-current={chosen === bookOnly || undefined}
      className="inline-flex min-h-11 items-center underline decoration-current/40 underline-offset-4 outline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-current aria-[current]:no-underline">
      {t("bookOnlyLink", { price: money.format(bookOnly.offer.priceKRW) })}</a>
  </p>;
  return <DetailPanel product={chosen.product} offer={chosen.offer} content={content} event={event} picker={picker} after={after} />;
}
