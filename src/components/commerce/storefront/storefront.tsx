import { useLocale, useTranslations } from "next-intl";
import type { CommerceEditionShop } from "@/lib/commerce/editions";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { cn } from "@/lib/utils";
import { EditionsRail, HeroCaption } from "./storefront-motion";
import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import { labelledSeedArt, productPhotos, readProductPageContent, type ProductMedia, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";
import { stagePhoto } from "@/components/commerce/product-page/product-page";

type Listed = Extract<CommerceEditionShop, { status: "displayable" }>["products"][number];

/**
 * The storefront at /shop, after Osklen's shop home (reference record docs/reference/commerce-experience/04c-site-records/
 * osklen.md; walked live 3 Dec at 1440 and 390): a rounded image floating over a blurred, darkened enlargement of itself,
 * then a rail of every published edition with name and price on one line, edge to edge in twos on a phone, the second
 * photo on hover where a product has one. An edition without a photograph of its own shows its plain plate. Sophomores'
 * own type, tokens and content; nothing borrowed but the composition.
 *
 * The catalogue is the approved, published editions only, so that is what it lists, with their own photography (never a
 * cover texture or a fixture), or the Unsplash feed's photo where its placeholder is on (owner, 4 Dec), credited. The hero
 * takes an edition's own stage art first, else its feed photo, and is left out when none has either. No categories,
 * filters, wishlist or quick add: a product opens its page.
 */
export function Storefront({ shop, contents }: { shop: Extract<CommerceEditionShop, { status: "displayable" }>; contents: Record<string, ProductPageContent> }) {
  const t = useTranslations("Customer.components_commerce_storefront");
  const sold = useTranslations("Customer.components_commerce_book_offer");
  const locale = useLocale();
  const money = new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const empty = readProductPageContent(null);
  // The shelf's order: shelf order first, then the shop's own (price) order, as the editions shelf lists them.
  const listed = shop.products
    .map((entry, index) => ({ entry, index, content: contents[entry.product.productID] ?? empty }))
    .sort((a, b) => (a.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) - (b.content.shelfOrder ?? Number.MAX_SAFE_INTEGER) || a.index - b.index);
  const staged = listed.map(({ entry, content }) => ({ entry, art: stageArtOf(content.stageArt) })).filter(({ art }) => art);
  const hero = staged.find(({ art }) => !art?.credit) ?? staged[0];
  // Every edition is on the rail, as Osklen's home lists its products (owner, 6 Dec: "nothing of the old list left"). An
  // edition without a photograph of its own shows the plain plate its card already draws, never a line under the rail.
  // The card shows the same photograph as the product page: its own images, else the stage art or first image (stagePhoto).
  const cards = listed.map((item) => {
    const own = productPhotos(item.entry.product.images, item.content);
    const stage = stagePhoto(item.entry.product, item.content.stageArt);
    return { ...item, photos: own.length > 0 ? own : stage ? [stage] : [] };
  });
  return <main className="pb-10 text-foreground">
    <h1 className="sr-only">{t("title")}</h1>
    {hero?.art && <Hero art={hero.art} title={contents[hero.entry.product.productID]?.shelfTitle ?? hero.entry.product.title}
      href={productHref(hero.entry)} label={t("seeDetails")} />}
    <section aria-labelledby="storefront-editions" className={cn(hero?.art ? "pt-20 max-md:pt-16" : "pt-[7.5rem] max-md:pt-28")}>
      <div className="flex items-baseline justify-between gap-6 px-[30px] max-md:px-4">
        <h2 id="storefront-editions" className="text-[22px] leading-[1.1] font-medium tracking-[-0.02em] max-md:text-[17px]">{t("heading")}</h2>
        <Link href="/shop/editions" className="group/focus inline-flex min-h-11 items-center text-[13px] transition-opacity hover:opacity-70">
          <FocusShape>{t("viewShelf")} →</FocusShape>
        </Link>
      </div>
      <EditionsRail count={cards.length}>
        {cards.map(({ entry, content, photos }) => <li key={entry.product.productID} className="w-[408px] shrink-0 snap-start max-md:w-1/2">
          <EditionCard href={productHref(entry)} title={content.shelfTitle ?? entry.product.title} photos={photos}
            price={money.format(entry.offer.priceKRW)} soldOut={entry.offer.availableQuantity === 0 ? sold("editionSoldOut") : null} />
        </li>)}
      </EditionsRail>
    </section>
  </main>;
}

/** An edition without a photograph of its own: a plain line, its name, price and the way to its page (coordinator, 3 Dec:
 * "Plain lines … no box or plate"). */
export function EditionLine({ href, title, price, soldOut }: { href: string; title: string; price: string; soldOut: string | null }) {
  return <li className="border-t border-foreground/15 last:border-b">
    <Link href={href} className="group/focus flex min-h-12 items-center justify-between gap-6 py-2 text-sm leading-[1.35] transition-opacity hover:opacity-70 max-md:text-[13px]">
      <FocusShape className="min-w-0 font-medium [overflow-wrap:anywhere]">{title}</FocusShape>
      <span className="shrink-0 text-right tabular-nums text-foreground/85">
        {price}
        {soldOut && <span className="ml-2 text-xs text-muted-foreground">{soldOut}</span>}
      </span>
    </Link>
  </li>;
}

/** One edition's card: its photo (the second on hover where it has one, as Osklen's), then name and price on one line;
 * a feed photo's credit under it, outside the link.
 * `tall`: the rail's portrait card (Osklen's 408 x 567); the pair's is a little squarer, and on wider windows no taller
 * than the window leaves room for, so its name and price stay in view (the photo crops). */
export function EditionCard({ href, title, photos, price, soldOut, tall = true }: { href: string; title: string; photos: ProductMedia[]; price: string;
  soldOut: string | null; tall?: boolean }) {
  return <><Link href={href} className="group/card group/focus block outline-none">
    <FocusShape className="block rounded-[14px]">
      <span className={cn("relative block overflow-hidden rounded-[14px] bg-muted", tall ? "aspect-[408/567]" : "aspect-[4/5] w-full md:max-h-[calc(100dvh-16rem)]")}>
        <EditionPhotos photos={photos} />
      </span>
    </FocusShape>
    <span className="mt-3 flex items-start justify-between gap-4 px-3 text-sm leading-[1.35] max-md:px-4 max-md:text-[13px]">
      <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{title}</span>
      <span className="shrink-0 text-right tabular-nums text-foreground/85">
        {price}
        {soldOut && <span className="block text-xs text-muted-foreground">{soldOut}</span>}
      </span>
    </span>
  </Link>
  {photos[0]?.credit && <UnsplashCredit credit={photos[0].credit} className="mt-1 px-3 max-md:px-4" />}</>;
}

/** The only photographed edition: its photo at half the width, its name, price and way in beside it; on a phone, the
 * card across the width. */

function EditionPhotos({ photos }: { photos: ProductMedia[] }) {
  return <>
    {photos[0] && <img src={photos[0].url} alt={photos[0].alt ?? ""} loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover" />}
    {photos[1] && <img src={photos[1].url} alt="" aria-hidden="true" loading="lazy" draggable={false}
      className="absolute inset-0 size-full object-cover opacity-0 pointer-fine:group-hover/card:opacity-100" />}
  </>;
}

/** Osklen's hero: the picture, rounded, over a blurred and darkened enlargement of itself (measured there: blur 56px,
 * brightness 0.75), with the product's name and its way in at the centre. */
function Hero({ art, title, href, label }: { art: ProductMedia; title: string; href: string; label: string }) {
  return <section aria-labelledby="storefront-hero" className="relative isolate flex min-h-[min(100dvh,62rem)] items-center justify-center overflow-hidden px-[30px] pt-[6.5rem] pb-16 max-md:px-4 max-md:pt-24 max-md:pb-10">
    <img src={art.url} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 -z-1 size-full scale-110 object-cover blur-[56px] brightness-75" />
    <figure className="relative w-[min(70vw,1000px)] overflow-hidden rounded-[32px] max-md:w-full max-md:rounded-[24px]">
      <img src={art.url} alt={art.alt ?? ""} loading="eager" draggable={false} className="block aspect-[16/9] w-full object-cover max-md:aspect-[4/5]" />
      <figcaption className="absolute inset-0 flex items-center justify-center p-6 text-center">
        <HeroCaption title={title} titleId="storefront-hero" href={href} label={label} />
        {art.credit && <UnsplashCredit credit={art.credit} className="absolute bottom-3 left-4 z-1 rounded-full bg-background/75 px-2 text-foreground/80" />}
      </figcaption>
    </figure>
  </section>;
}

const productHref = (entry: Listed) => "/shop/products/" + encodeURIComponent(entry.product.productID);

/** The stage art, unless it is a labelled seed placeholder: the editor's own, or the Unsplash feed's photo
 * (products/[id]/page-documents.ts puts that in as stage art, with the credit it must show). */
function stageArtOf(art: ProductMedia | null | undefined): ProductMedia | null {
  return art && !labelledSeedArt.test(art.url) ? art : null;
}
