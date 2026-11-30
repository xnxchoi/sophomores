import type { ComponentProps, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { editionRefundTerms } from "@/lib/commerce/refund-policy";
import { editionPerks } from "@/lib/commerce/edition-rules";
import { RefundTerms } from "./refund-terms";
import type { CommerceEditionOffer, CommerceEditionShop } from "@/lib/commerce/editions";
import { Link } from "@/components/core/Link/Link";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { Badge } from "@/components/arc/badge/badge";
import { ArcRoles } from "./arc-roles";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { ShopHome, type ShopEvent } from "./shop/shop-home";
import { coverTextures, pageTextures, stagePhoto } from "./product-page/product-page";
import { DetailPanel, StandInPanel } from "./shop/detail-panel";
import { EditionPanel } from "./shop/edition-panel";
import { pageColours, readProductPageContent, type ProductPageContent } from "./product-page/_shared/content";
import { EDITION_I_ORDER, editionFinishFor } from "./shop/_shared/edition-finish";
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
  /** The art card behind it while it is featured: the event's hero image or the piece's image. */
  image: { url: string; alt: string | null } | null;
};

/**
 * Book shop, laid out as stripe.press's home with their book scene copied verbatim (shop/shop-home.tsx,
 * shop/stripe-scene.tsx), with the owner's twist (30 Nov): stripe.press has book after book; ours has stand-ins for all
 * but one (past events, then LOSTINSEOUL pieces, never sold) and ends on Edition I, the one book with an offer. Each
 * edition is still its own product (commerce is unchanged): Edition I's four bundles are chosen on its one book, in the
 * owner's order, and Book only is a plain link under them. Display facts only.
 * Products order by their shelf order, then the shop's own order.
 * `contents`: each product's page fields by product ID (art, book textures, shelf title); a product without them shows
 * its first image and a plain book. Every shop route passes the same list (the scene keeps its first catalogue).
 */
export function CommerceShopView({ shop, contents = {}, event, standIns = [], initialOpen, initialFolio, cartPanel, cartOpen }: { shop: CommerceEditionShop | null; contents?: Record<string, ProductPageContent>;
  /** The event the bundle editions admit to, from Payload, for the section after the shelf. */
  event?: ShopEvent | null;
  /** The shelf's stand-ins before Edition I (app/(site)/shop/shop-shelf.ts). */
  standIns?: readonly ShelfStandIn[];
  /** A product's address: the shop opens with that product's details open (stripe.press renders /book/<slug> as its home). */
  initialOpen?: string;
  /** A reading address's folio (/shop/products/<id>/page/<folio>): the product's pages open on that spread. */
  initialFolio?: string;
  /** The cart's address (/shop/cart): the shop opens in its cart mode with this in the cart column (stripe.press's /cart). */
  cartPanel?: ReactNode; cartOpen?: boolean }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  if (!shop || shop.status === "unavailable" || shop.products.length === 0) return <BookUnavailable />;
  const empty = readProductPageContent(null), money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const listed = shop.products
    .map((entry, index) => ({ entry, index, content: contents[entry.product.productID] ?? empty }))
    .sort((a, b) => (a.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) - (b.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
    .map(({ entry, content }) => ({ product: entry.product, offer: entry.offer, content, title: content.shelfTitle ?? entry.product.title,
      price: money.format(entry.offer.priceKRW), href: "/shop/products/" + encodeURIComponent(entry.product.productID) }));
  const shownEvent = event ? { ...event, when: eventWhen(event.startsAt, locale) } : null;
  // Edition I (owner, 30 Nov): its four bundle editions are one book, chosen on it in the owner's order; Book only is
  // sold from a plain link under them, off the shelf. With no bundle on sale, Book only stands as its own book.
  const lineUp = EDITION_I_ORDER.flatMap((kind) => listed.filter((entry) => entry.offer.editionKind === kind && entry.offer.editionEntitlements.freeLaunchTicket));
  const bookOnly = lineUp.length ? listed.find((entry) => entry.offer.editionKind === "book-only") ?? null : null;
  const entries = listed.filter((entry) => !lineUp.includes(entry) && entry !== bookOnly);
  const shared = lineUp[0];
  const editionIDs = [...lineUp, ...(bookOnly ? [bookOnly] : [])].map((entry) => entry.product.productID);
  const addressed = initialOpen && editionIDs.includes(initialOpen) ? initialOpen : null;
  const initialEdition = addressed ?? lineUp.find((entry) => typeof entry.offer.availableQuantity === "number" && entry.offer.availableQuantity > 0)?.product.productID
    ?? shared?.product.productID ?? null;
  const baseCover = shared ? coverTextures(shared.content) : {};
  // An edition's own map replaces the shared book's; a missing one is the shared book's.
  const coverOf = (content: ProductPageContent) => Object.fromEntries(Object.entries({ ...baseCover, ...coverTextures(content) })
    .map(([slot, url]) => [slot, url ?? baseCover[slot as keyof typeof baseCover]]));
  const editionBook = shared && initialEdition ? {
    id: shared.product.productID, title: shared.content.shelfTitle ?? t("editionI"), price: shared.price, href: shared.href,
    stageArt: stagePhoto(shared.product, shared.content.stageArt), pages: pageTextures(shared.content), cover: baseCover,
    colours: pageColours(shared.content),
    pageCount: shared.content.details?.pages ?? undefined, romanCount: shared.content.details?.romanCount ?? undefined,
    details: <EditionPanel bookID={shared.product.productID} initial={initialEdition} event={shownEvent}
      editions={lineUp.map(({ product, offer, content, href }) => ({ product, offer, content, href }))}
      bookOnly={bookOnly && { product: bookOnly.product, offer: bookOnly.offer, content: bookOnly.content, href: bookOnly.href }} />,
    refund: <RefundTerms terms={editionRefundTerms(shared.offer.editionEntitlements)} as="span" />,
    aliases: editionIDs.filter((id) => id !== shared.product.productID),
    editions: { initial: initialEdition, finishes: Object.fromEntries([...lineUp, ...(bookOnly ? [bookOnly] : [])].map((entry) =>
      [entry.product.productID, editionFinishFor(entry.offer.editionKind, entry.content.book, coverOf(entry.content))])) },
  } : null;
  const standInItems = standIns.map((standIn) => ({ id: standIn.id, title: standIn.title, price: "", href: "/shop",
    link: standIn.href ?? undefined, closed: true, stageArt: standIn.image,
    cover: { diffuse: "/shop/covers/" + encodeURIComponent(standIn.id) + "?locale=" + (locale === "ko" ? "ko" : "en") },
    details: <StandInPanel kind={standIn.kind} title={standIn.title} line={standIn.line} href={standIn.href} external={standIn.external}
      when={standIn.startsAt ? new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", dateStyle: "long" }).format(new Date(standIn.startsAt)) : null} /> }));
  // Full window width, no page inset: the scene, its cards and the details stack are laid out against the window, as
  // on stripe.press (their details are 40 % of the window, the praise and colophon bands its full width). The plain
  // fallback list sets its own inset (ShopFallback).
  return <main className="pt-[4.5rem] pb-24 text-foreground">
    <h1 className="sr-only">{t("book")}</h1>
    <ShopHome event={shownEvent} initialOpen={editionBook && addressed ? editionBook.id : initialOpen} initialFolio={initialFolio} cartPanel={cartPanel} cartOpen={cartOpen} labels={{ featured: t("featured"), shelf: t("allProducts"), viewDetails: t("viewDetails"), toShelf: t("allProducts"),
      openBook: t("openBook"), closeBook: t("closeTheBook"), previousPage: t("previousPage"), nextPage: t("nextPage"),
      titles: t("titles"),
      // Templates: each book fills in its own title on the client.
      openTitle: t("openTitle", { title: "{title}" }), showOnShelf: t("showOnShelf", { title: "{title}" }),
      previousProduct: t("previousProduct"), nextProduct: t("nextProduct"),
      highlighter: t("highlighter"), pinkHighlighter: t("pinkHighlighter"), yellowHighlighter: t("yellowHighlighter"),
      magnifierOn: t("magnifierOn"), magnifierOff: t("magnifierOff"),
      copySpreadLink: t("copySpreadLink"), spreadLinkCopied: t("spreadLinkCopied"),
      eventLink: t("eventLink"), pagesToCome: t("pagesToCome") }} items={shelfOrder<ShopItem>([...standInItems, ...entries.map(({ product, offer, content, title, price, href }) => ({
      id: product.productID, title, price, href, stageArt: stagePhoto(product, content.stageArt), pages: pageTextures(content), cover: coverTextures(content), pageCount: content.details?.pages ?? undefined,
      colours: pageColours(content),
      romanCount: content.details?.romanCount ?? undefined,
      // The details for this book, opened in the scene: stripe.press's detail panel on our fields (slice G).
      details: <DetailPanel product={product} offer={offer} content={content} event={shownEvent} />,
      // Its refund rule, a line under its title wherever the shop lists it (owner, 25 Nov; Review-B r3).
      refund: <RefundTerms terms={editionRefundTerms(offer.editionEntitlements)} as="span" />,
    }))], editionBook)} />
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

/** No published product to show (also the product page's fail-closed state). */
/** `retry`: a failed read (not a closed or missing product) passes its in-place retry (CommerceLoadRetry). */
export function BookUnavailable({ retry }: { retry?: ReactNode }) {
  const t = useTranslations("Customer.components_commerce_book_offer");
  return <PageInset as="main" className="min-h-[70svh] pt-36 pb-24 text-foreground sm:pt-44">
    <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">{t("book")}</p>
    <h1 className="mt-5 max-w-3xl font-display text-[2.5rem] font-normal leading-[1.05] tracking-[-0.02em]">{t("unavailableTitle")}</h1>
    <p className="mt-4 max-w-lg text-base leading-6 text-muted-foreground">{t("unavailableDetail")}</p>
    {retry}
    <nav aria-label={t("information")} className="mt-8 flex flex-wrap gap-x-6 gap-y-1">
      <Link href="/help" className="group/focus inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4">{t("help")}</FocusShape></Link>
      <Link href="/me/orders" className="group/focus inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4">{t("orders")}</FocusShape></Link>
    </nav>
  </PageInset>;
}

/** The event's start, written out in the visitor's language at the venue's time (Seoul), in one locale format. */
function eventWhen(startsAt: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })
    .format(new Date(startsAt));
}
