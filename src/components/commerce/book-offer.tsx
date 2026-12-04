import type { ComponentProps, ReactNode } from "react";
import type { UnsplashCredit } from "@/lib/content/unsplash.server";
import { useLocale, useTranslations } from "next-intl";
import { editionRefundTerms } from "@/lib/commerce/refund-policy";
import { editionPerks } from "@/lib/commerce/edition-rules";
import { RefundTerms } from "./refund-terms";
import type { CommerceEditionOffer, CommerceEditionShop } from "@/lib/commerce/editions";
import { Badge } from "@/components/arc/badge/badge";
import { ArcRoles } from "./arc-roles";
import { ShopHome, type ShopEvent } from "./shop/shop-home";
import { coverTextures, pageTextures, stagePhoto } from "./product-page/product-page";
import { DetailPanel, StandInPanel } from "./shop/detail-panel";
import { pageColours, readProductPageContent, type ProductPageContent } from "./product-page/_shared/content";
import { editionFinishFor } from "./shop/_shared/edition-finish";
import { shelfOrder } from "./shop/_shared/shelf-order";

type ShopItem = ComponentProps<typeof ShopHome>["items"][number];

/** A shelf stand-in (owner, 30 Nov), as the shop's server reader gives it (app/(site)/shop/shop-shelf.ts). */
export type ShelfStandIn = {
  /** Its book's id in the scene: `event-<id>` or `piece-<row id>`, also its cover's address (shop/covers/<id>). */
  id: string; kind: "event" | "piece"; title: string; line: string | null;
  /** The event's start (ISO), written out here; null for a piece. */
  startsAt: string | null;
  /** The event's page, or the piece's outside link; null when it has none. */
  href: string | null; external: boolean;
  /** The art card behind it while it is featured: the event's hero image or the piece's image, else a photo from the
   * Unsplash feed with the credit it must show. */
  image: { url: string; alt: string | null; credit?: UnsplashCredit } | null;
};

/**
 * Book shop, laid out as stripe.press's home with their book scene copied verbatim (shop/shop-home.tsx,
 * shop/stripe-scene.tsx), with the owner's twist (30 Nov): stripe.press has book after book; ours has stand-ins for all
 * but one (past events, then LOSTINSEOUL pieces, never sold) and ends on the five editions, the books with an offer. Each
 * edition is its own product and its own book (owner, 1 Dec): five books, each with its own details, finish and sticker.
 * Display facts only.
 * Products order by their shelf order, then the shop's own order.
 * `contents`: each product's page fields by product ID (art, book textures, shelf title); a product without them shows
 * its first image and a plain book. Every shop route passes the same list (the scene keeps its first catalogue).
 */
export function CommerceShopView({ shop, contents = {}, event, standIns = [], initialOpen, initialFolio, cartPanel, cartOpen }: { shop: Extract<CommerceEditionShop, { status: "displayable" }>; contents?: Record<string, ProductPageContent>;
  /** The event the bundle editions admit to, from Payload, for the section after the shelf. */
  event?: ShopEvent | null;
  /** The shelf's stand-ins before Edition I (app/(site)/shop/shop-shelf.ts). */
  standIns?: readonly ShelfStandIn[];
  /** A product's address: the shop opens with that product's details open (stripe.press renders /book/<slug> as its home). */
  initialOpen?: string;
  /** A reading address's folio (/shop/editions/<id>/page/<folio>): the product's pages open on that spread. */
  initialFolio?: string;
  /** The cart's address (/shop/cart): the shop opens in its cart mode with this in the cart column (stripe.press's /cart). */
  cartPanel?: ReactNode; cartOpen?: boolean }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  const empty = readProductPageContent(null), money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const listed = shop.products
    .map((entry, index) => ({ entry, index, content: contents[entry.product.productID] ?? empty }))
    .sort((a, b) => (a.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) - (b.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
    .map(({ entry, content }) => ({ product: entry.product, offer: entry.offer, content, title: content.shelfTitle ?? entry.product.title,
      price: money.format(entry.offer.priceKRW), href: "/shop/editions/" + encodeURIComponent(entry.product.productID) }));
  const shownEvent = event ? { ...event, when: eventWhen(event.startsAt, locale) } : null;
  // Each product is a book in the scene, whatever kind of product it is (owner, 2 Dec: "each thing can be a book. One can
  // be a clothing, one can be a perfume. That should not matter."): its own cover, finish, sticker and details. A product
  // without cover maps of its own takes the shop's shared cover, the first listed product's that has them.
  const shared = listed.find((entry) => Object.values(coverTextures(entry.content)).some(Boolean)) ?? listed[0];
  const baseCover = shared ? coverTextures(shared.content) : {};
  const coverOf = (content: ProductPageContent) => Object.fromEntries(Object.entries({ ...baseCover, ...coverTextures(content) })
    .map(([slot, url]) => [slot, url ?? baseCover[slot as keyof typeof baseCover]]));
  const standInItems = standIns.map((standIn) => ({ id: standIn.id, title: standIn.title, price: "", href: "/shop/editions",
    link: standIn.href ?? undefined, closed: true, stageArt: standIn.image,
    cover: { diffuse: "/shop/covers/" + encodeURIComponent(standIn.id) + "?locale=" + (locale === "ko" ? "ko" : "en") },
    details: <StandInPanel kind={standIn.kind} title={standIn.title} line={standIn.line} href={standIn.href} external={standIn.external}
      when={standIn.startsAt ? new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", dateStyle: "long" }).format(new Date(standIn.startsAt)) : null} /> }));
  // Full window width, no page inset: the scene, its cards and the details stack are laid out against the window, as
  // on stripe.press (their details are 40 % of the window, the praise and colophon bands its full width). The plain
  // fallback list sets its own inset (ShopFallback).
  return <main className="pt-[4.5rem] pb-24 text-foreground">
    <h1 className="sr-only">{t("book")}</h1>
    <ShopHome event={shownEvent} initialOpen={initialOpen} initialFolio={initialFolio} cartPanel={cartPanel} cartOpen={cartOpen} labels={{ featured: t("featured"), shelf: t("allProducts"), viewDetails: t("viewDetails"), toShelf: t("allProducts"),
      openBook: t("openBook"), closeBook: t("closeTheBook"), previousPage: t("previousPage"), nextPage: t("nextPage"),
      titles: t("titles"),
      // Templates: each book fills in its own title on the client.
      openTitle: t("openTitle", { title: "{title}" }), showOnShelf: t("showOnShelf", { title: "{title}" }),
      previousProduct: t("previousProduct"), nextProduct: t("nextProduct"), footer: t("footer"), productNavigation: t("productNavigation"),
      highlighter: t("highlighter"), pinkHighlighter: t("pinkHighlighter"), yellowHighlighter: t("yellowHighlighter"),
      magnifierOn: t("magnifierOn"), magnifierOff: t("magnifierOff"),
      copySpreadLink: t("copySpreadLink"), spreadLinkCopied: t("spreadLinkCopied"),
      eventLink: t("eventLink"), pagesToCome: t("pagesToCome") }} items={shelfOrder<ShopItem>([...standInItems, ...listed.map(({ product, offer, content, title, price, href }) => ({
      id: product.productID, title, price, href, stageArt: stagePhoto(product, content.stageArt), pages: pageTextures(content), cover: coverOf(content), pageCount: content.details?.pages ?? undefined,
      colours: pageColours(content),
      romanCount: content.details?.romanCount ?? undefined,
      // The details for this book, opened in the scene: stripe.press's detail panel on our fields (slice G).
      details: <DetailPanel product={product} offer={offer} content={content} event={shownEvent} />,
      // Its refund rule, a line under its title wherever the shop lists it (owner, 25 Nov; Review-B r3).
      // Its finish and sticker (use-edition-finish.tsx): its own fields, else its kind's default, else plain paper.
      finish: editionFinishFor(offer.editionKind ?? "", content.book, coverOf(content)),
      refund: <RefundTerms terms={editionRefundTerms(offer.editionEntitlements)} as="span" />,
    }))], null)} />
  </main>;
}

/** Price, what the product includes and the per-account limit, from E1's server offer. Shared by the shop, product and checkout. */
export function ProductFacts({ offer, ticketName, className }: { offer: CommerceEditionOffer;
  /** The event's own name for its ticket (its Ticket tab); the shared default when unset. */
  ticketName?: string | null; className?: string }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  return <ArcRoles><div className={className}>
    <p className="text-[15px] leading-[21px] tabular-nums">{new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(offer.priceKRW)}</p>
    <p className="mt-2 max-w-prose text-xs leading-5 text-muted-foreground">{offer.editionEntitlements.membershipSignet ? t("includesBundle", { ticket: ticketName ?? t("defaultTicketName") }) : t("includesBookOnly")}
      {editionPerks(offer.editionEntitlements).privateBlend && <> {t("includesPrivateBlend")}</>}
      {editionPerks(offer.editionEntitlements).cardCustomization && <> {t("includesCardCustomization")}</>}</p>
    {offer.maximumQuantity === 1 && <div className="mt-3"><Badge size="md">{t("onePerAccount")}</Badge></div>}
  </div></ArcRoles>;
}

/** Checkout for a native product while purchase is not open: the product's facts and the not-open note, with no cart or Pay.
 * The checkout page's own top link already goes back to the product page, so the summary has none. */
export function NativeCheckoutSummary({ title, offer, ticketName }: { title: string; offer: CommerceEditionOffer; ticketName?: string | null }) {
  return <section aria-labelledby="native-checkout-heading" className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] xl:grid-cols-[minmax(0,1fr)_28rem] lg:gap-x-16 xl:gap-x-24">
    <div className="min-w-0">
      <h2 id="native-checkout-heading" className="text-[15px] leading-[21px] [overflow-wrap:anywhere]">{title}</h2>
      <ProductFacts offer={offer} ticketName={ticketName} className="mt-4" />
    </div>
    {/* The refund rule beside the buy row, before any Pay (owner, 25 Nov; Review-B r2). */}
    <div className="min-w-0"><PurchaseNotOpen priceKRW={offer.priceKRW} /><RefundTerms terms={editionRefundTerms(offer.editionEntitlements)} className="mt-3" /></div>
  </section>;
}

/**
 * Native products are display-only until native settlement exists (purchaseReady: false). stripe.press spec §6, owner
 * ("Yes, but change wording to 'Release pending'"): the buy row itself, faded and aria-disabled, with its price; no box.
 */
export function PurchaseNotOpen({ priceKRW }: { priceKRW: number }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  return <div role="group" aria-disabled="true" aria-labelledby="book-purchase-heading"
    className="flex min-h-10 items-center justify-between gap-4 self-start border-y border-dotted border-foreground/45 text-[15px] leading-[21px] opacity-60 pointer-coarse:min-h-11">
    <p id="book-purchase-heading">{t("purchaseNotOpen")}</p>
    <p className="tabular-nums">{new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(priceKRW)}</p>
  </div>;
}

/** The event's start, written out in the visitor's language at the venue's time (Seoul), in one locale format. */
function eventWhen(startsAt: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })
    .format(new Date(startsAt));
}
