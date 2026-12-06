import { RichText } from "@payloadcms/richtext-lexical/react";
import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { CommerceEditionOffer } from "@/lib/commerce/editions";
import { editionRefundTerms } from "@/lib/commerce/refund-policy";
import { editionPerks } from "@/lib/commerce/edition-rules";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { cn } from "@/lib/utils";
import { RefundTerms } from "../refund-terms";
import { physicalDetails, stagePhoto, type EditionProduct } from "../product-page/product-page";
import { productPhotos, type ProductMedia, type ProductPageContent } from "../product-page/_shared/content";
import { EditionCard, EditionLine } from "../storefront/storefront";
import { EditionsRail } from "../storefront/storefront-motion";
import { AddToCart } from "./add-to-cart";
import { ProductGallery } from "./product-gallery";
import { editionBoxCopy, editionBoxLines } from "./_shared/edition-box";
import { EditionSections } from "./edition-sections";

export type RelatedProduct = { productID: string; title: string; images: readonly { image?: unknown }[]; content: ProductPageContent;
  priceKRW: number; soldOut: boolean };

const href = (productID: string) => "/shop/products/" + encodeURIComponent(productID);

/**
 * The Osklen product page (owner, 4 Dec: /shop/products/<id> is Osklen's, the default; teardown
 * .tmp/osklen-teardown/record.md §2, measured at 1440): a full-bleed photo row under the floating header, the buy box as
 * stacked frosted cards at the bottom right over the photos (394 px, radius 14, white at 70 % over a 10 px blur, no
 * shadow; absolute, scrolling away with the photos), then the details and the other editions.
 * Osklen's colour swatches are the editions here: each a link to its own page, as their swatches link to the sibling colour.
 * They have no size, wishlist or instalments for us, so those are left out.
 */
export function OsklenProductPage({ product, offer, content, related, ticketName }: { product: EditionProduct; offer: CommerceEditionOffer;
  content: ProductPageContent; related: RelatedProduct[]; ticketName: string | null }) {
  const t = useTranslations("Customer.components_commerce_storefront");
  const book = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const title = content.shelfTitle ?? product.title;
  const price = money.format(offer.priceKRW);
  const own = productPhotos(product.images, content);
  const stage = stagePhoto(product, content.stageArt);
  const photos: ProductMedia[] = own.length > 0 ? own : stage ? [stage] : [];
  const perks = editionPerks(offer.editionEntitlements);
  const unavailable = offer.availableQuantity === 0 ? "editionSoldOut" as const : typeof offer.availableQuantity !== "number" ? "editionAvailabilityUnknown" as const : null;
  const editions = [{ productID: product.productID, title, current: true }, ...related.map((entry) => ({ productID: entry.productID, title: entry.title, current: false }))];
  const details = physicalDetails(content, locale, book);
  // As /shop: editions with a photograph of their own on the rail, the rest as plain lines under it.
  const others = related.map((entry) => ({ entry, photos: productPhotos(entry.images, entry.content) }));
  const pictured = others.filter(({ photos }) => photos.length > 0), plain = others.filter(({ photos }) => photos.length === 0);
  return <main className="pb-24 text-foreground">
    <div className="relative">
      {photos.length > 0 ? <ProductGallery photos={photos} label={book("gallery")} /> : <div className="h-[calc(4.5rem+1rem)] md:h-[50dvh]" />}
      <div className="relative z-10 flex flex-col gap-2 px-2 py-2.5 max-md:bg-muted md:absolute md:gap-2.5 md:py-0 md:right-[15px] md:bottom-7 md:max-h-[calc(100dvh-102px)] md:w-[394px] md:overflow-y-auto md:px-0 xl:right-8">
        <Card>
          <div className="flex items-start justify-between gap-4 text-[17px] leading-[1.07] font-medium">
            <h1 className="min-w-0 [overflow-wrap:anywhere]">{title}</h1>
            <p className="shrink-0 tabular-nums">{price}</p>
          </div>
          <p className="mt-6 line-clamp-2 max-w-[293px] text-[13px] leading-[1.2] tracking-[-0.02em] text-muted-foreground max-md:text-[11px]">{product.description}</p>
        </Card>
        <Card>
          {editions.length > 1 && <>
            <p className="flex items-baseline gap-8 text-[13px]"><span className="text-muted-foreground">{t("edition")}</span><span className="font-medium">{title}</span></p>
            <ul role="list" className="mt-4 flex flex-wrap gap-2">
              {editions.map((edition) => <li key={edition.productID}>
                <Link href={href(edition.productID)} aria-current={edition.current ? "page" : undefined}
                  className={cn("group/focus inline-flex min-h-9 items-center rounded-full border px-3 text-[13px] transition-colors pointer-coarse:min-h-11",
                    edition.current ? "border-foreground" : "border-foreground/15 hover:border-foreground")}>
                  <FocusShape>{edition.title}</FocusShape>
                </Link>
              </li>)}
            </ul>
            <div aria-hidden="true" className="my-5 h-px bg-foreground/40" />
          </>}
          <p className="mb-5 text-[12px] leading-[1.45] text-muted-foreground text-pretty">
            {offer.editionEntitlements.membershipSignet ? book("includesBundle", { ticket: ticketName ?? book("defaultTicketName") }) : book("includesBookOnly")}
            {perks.privateBlend && <> {book("includesPrivateBlend")}</>}
            {perks.cardCustomization && <> {book("includesCardCustomization")}</>}
            {offer.maximumQuantity === 1 && <> {book("onePerAccount")}.</>}
          </p>
          <AddToCart productID={product.productID} title={title} price={price} unavailable={unavailable} />
          <RefundTerms terms={editionRefundTerms(offer.editionEntitlements)} className="mt-3 text-center text-[11px] text-muted-foreground" />
        </Card>
      </div>
    </div>

    <section aria-label={book("information")} className="mt-16 flex flex-col gap-6 px-[30px] max-md:px-4 lg:flex-row-reverse lg:items-start lg:justify-between">
      <div className="flex w-full flex-col lg:w-[420px]">
        {(content.longDescription || product.description) && <Row label={book("description")} open>
          {content.longDescription ? <div className="[&_a]:underline [&_a]:underline-offset-4 [&_p+p]:mt-3"><RichText data={content.longDescription} disableContainer /></div>
            : <p className="whitespace-pre-line">{product.description}</p>}
        </Row>}
        <Row label={book("boxTitle")} open>
          <ul>{editionBoxLines(offer).map((line) => <li key={line}>– {book(editionBoxCopy[line])}</li>)}</ul>
        </Row>
        {content.inclusions.length > 0 && <Row label={book("included")}>
          <ul>{content.inclusions.map((item) => <li key={item.label}>– {item.label}{item.note && <span className="text-muted-foreground"> · {item.note}</span>}</li>)}</ul>
        </Row>}
        {details.length > 0 && <Row label={book("details")}><ul>{details.map((item) => <li key={item}>– {item}</li>)}</ul></Row>}
        {content.materials.length > 0 && <Row label={book("materials")}><ul>{content.materials.map(({ item }) => <li key={item}>– {item}</li>)}</ul></Row>}
        {content.techniques.length > 0 && <Row label={book("techniques")}><ul>{content.techniques.map(({ item }) => <li key={item}>– {item}</li>)}</ul></Row>}
        {content.dispatchSchedule && <Row label={book("delivery")}><p className="whitespace-pre-line">{content.dispatchSchedule}</p></Row>}
      </div>
      {/* The stage art beside the details, unless it is already the gallery's only photo; a feed photo shows its credit. */}
      {stage && own.length > 0 && <div className="relative hidden aspect-[540/620] w-[540px] max-w-full overflow-hidden rounded-[20px] bg-muted xl:block">
        <img src={stage.url} alt={stage.alt ?? ""} loading="lazy" className="absolute inset-0 size-full object-cover" />
        {stage.credit && <UnsplashCredit credit={stage.credit} className="absolute bottom-3 left-3 rounded-full bg-background/75 px-2 text-foreground/80" />}
      </div>}
    </section>

    {offer.editionKind !== "book-only" && <EditionSections kind={offer.editionKind} photos={photos} ticketName={ticketName} />}
    {related.length > 0 && <section aria-labelledby="more-editions" className="mt-20">
      <h2 id="more-editions" className="text-center text-[17px] font-medium">{t("moreEditions")}</h2>
      {pictured.length > 0 && <EditionsRail count={pictured.length}>
        {pictured.map(({ entry, photos }) => <li key={entry.productID} className="w-[408px] shrink-0 snap-start max-md:w-1/2">
          <EditionCard href={href(entry.productID)} title={entry.title} photos={photos} price={money.format(entry.priceKRW)}
            soldOut={entry.soldOut ? book("editionSoldOut") : null} />
        </li>)}
      </EditionsRail>}
      {plain.length > 0 && <ul role="list" className={cn("px-[30px] max-md:px-4", pictured.length > 0 ? "mt-10" : "mt-5")}>
        {plain.map(({ entry }) => <EditionLine key={entry.productID} href={href(entry.productID)} title={entry.title} price={money.format(entry.priceKRW)}
          soldOut={entry.soldOut ? book("editionSoldOut") : null} />)}
      </ul>}
    </section>}
  </main>;
}

/** One of Osklen's frosted buy-box cards: white at 70 % over a 10 px blur, radius 14, no shadow; solid on a phone. */
function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-[14px] bg-background p-[10px] md:bg-background/70 md:backdrop-blur-[10px]">{children}</div>;
}

/** Osklen's details accordion row (42–44 px, 15 px, rounded, a tint on hover; the body eases its height open). */
function Row({ label, open, children }: { label: string; open?: boolean; children: ReactNode }) {
  return <details open={open} className="group/row border-b border-foreground/15 [interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:transition-[height,content-visibility] [&::details-content]:transition-discrete [&::details-content]:duration-350 [&[open]::details-content]:h-auto">
    <summary className="group/focus flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-2 text-[15px] tracking-[-0.02em] transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden">
      <FocusShape>{label}</FocusShape>
      <span aria-hidden="true" className="text-lg leading-none transition-transform duration-300 group-open/row:rotate-45">+</span>
    </summary>
    <div className="px-2 pt-1 pb-5 text-[14px] leading-6 text-muted-foreground">{children}</div>
  </details>;
}
