import { useLocale, useTranslations } from "next-intl";
import type { CommerceEditionShop } from "@/lib/commerce/editions";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { cn } from "@/lib/utils";
import { EditionsRail, HeroCaption } from "./storefront-motion";
import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import { labelledSeedArt, readProductPageContent, type ProductMedia, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";

type Listed = Extract<CommerceEditionShop, { status: "displayable" }>["products"][number];

/**
 * The storefront at /shop, after Osklen's shop home (reference record docs/reference/commerce-experience/04c-site-records/
 * osklen.md; walked live 3 Dec at 1440 and 390): a rounded image floating over a blurred, darkened enlargement of itself,
 * then a rail of products with name and price on one line, edge to edge in twos on a phone, the second photo on hover
 * where a product has one. An edition without a photograph of its own is a plain line under the rail instead: its name,
 * price and a link, no plate. Sophomores' own type, tokens and content; nothing borrowed but the composition.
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
  // Only editions with a photograph of their own are on the rail (coordinator, 3 Dec: "If they really have no image,
  // they shouldn't be listed"); every edition stays on the shelf, which the heading links to.
  const withPhotos = listed.map((item) => ({ ...item, photos: productPhotos(item.entry, item.content) }));
  const shown = withPhotos.filter(({ photos }) => photos.length > 0);
  // The rest are plain lines under it, name, price and the way to the page (coordinator, 3 Dec: "Plain lines … no box or
  // plate"), so the storefront always shows the whole catalogue; each moves up into the rail once it has a photograph.
  const unphotographed = withPhotos.filter(({ photos }) => photos.length === 0);
  return <main className="pb-24 text-foreground">
    <h1 className="sr-only">{t("title")}</h1>
    {hero?.art && <Hero art={hero.art} title={contents[hero.entry.product.productID]?.shelfTitle ?? hero.entry.product.title}
      href={productHref(hero.entry)} label={t("seeDetails")} />}
    <section aria-labelledby="storefront-editions" className={cn(hero?.art ? "pt-14 max-md:pt-10" : "pt-[6.5rem] max-md:pt-24")}>
      <div className="flex items-baseline justify-between gap-6 px-[30px] max-md:px-4">
        <h2 id="storefront-editions" className="text-[22px] leading-[1.1] font-medium tracking-[-0.02em] max-md:text-[17px]">{t("heading")}</h2>
        <Link href="/shop/editions" className="group/focus inline-flex min-h-11 items-center text-[13px] transition-opacity hover:opacity-70">
          <FocusShape>{t("viewShelf")} →</FocusShape>
        </Link>
      </div>
      {/* Three or more: Osklen's rail. Fewer would leave most of a rail empty, so two stand as a pair across the width (their
          two-up category cards) and one as a feature, its photo beside its name, price and way in. */}
      {shown.length >= 3 && <EditionsRail count={shown.length}>
        {shown.map(({ entry, content, photos }) => <li key={entry.product.productID} className="w-[408px] shrink-0 snap-start max-md:w-1/2">
          <EditionCard href={productHref(entry)} title={content.shelfTitle ?? entry.product.title} photos={photos}
            price={money.format(entry.offer.priceKRW)} soldOut={entry.offer.availableQuantity === 0 ? sold("editionSoldOut") : null} />
        </li>)}
      </EditionsRail>}
      {shown.length === 2 && <ul role="list" className="mt-5 grid grid-cols-2 gap-[21px] px-[30px] max-md:mt-4 max-md:gap-0 max-md:px-0">
        {shown.map(({ entry, content, photos }) => <li key={entry.product.productID}>
          <EditionCard href={productHref(entry)} title={content.shelfTitle ?? entry.product.title} photos={photos} tall={false}
            price={money.format(entry.offer.priceKRW)} soldOut={entry.offer.availableQuantity === 0 ? sold("editionSoldOut") : null} />
        </li>)}
      </ul>}
      {shown.length === 1 && shown.map(({ entry, content, photos }) => <Feature key={entry.product.productID} href={productHref(entry)}
        title={content.shelfTitle ?? entry.product.title} photos={photos} price={money.format(entry.offer.priceKRW)} label={t("seeDetails")}
        soldOut={entry.offer.availableQuantity === 0 ? sold("editionSoldOut") : null} />)}
      {unphotographed.length > 0 && <ul role="list" className={cn("px-[30px] max-md:px-4", shown.length > 0 ? "mt-10" : "mt-5 max-md:mt-4")}>
        {unphotographed.map(({ entry, content }) => <li key={entry.product.productID} className="border-t border-foreground/15 last:border-b">
          <Link href={productHref(entry)} className="group/focus flex min-h-12 items-center justify-between gap-6 py-2 text-sm leading-[1.35] transition-opacity hover:opacity-70 max-md:text-[13px]">
            <FocusShape className="min-w-0 font-medium [overflow-wrap:anywhere]">{content.shelfTitle ?? entry.product.title}</FocusShape>
            <span className="shrink-0 text-right tabular-nums text-foreground/85">
              {money.format(entry.offer.priceKRW)}
              {entry.offer.availableQuantity === 0 && <span className="ml-2 text-xs text-muted-foreground">{sold("editionSoldOut")}</span>}
            </span>
          </Link>
        </li>)}
      </ul>}
    </section>
  </main>;
}

/** One edition's card: its photo (the second on hover where it has one, as Osklen's), then name and price on one line;
 * a feed photo's credit under it, outside the link.
 * `tall`: the rail's portrait card (Osklen's 408 x 567); the pair's is a little squarer, and on wider windows no taller
 * than the window leaves room for, so its name and price stay in view (the photo crops). */
function EditionCard({ href, title, photos, price, soldOut, tall = true }: { href: string; title: string; photos: ProductMedia[]; price: string;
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
function Feature({ href, title, photos, price, soldOut, label }: { href: string; title: string; photos: ProductMedia[]; price: string;
  soldOut: string | null; label: string }) {
  return <div className="mt-5 grid grid-cols-2 items-end gap-[21px] px-[30px] max-md:mt-4 max-md:grid-cols-1 max-md:gap-3 max-md:px-0">
    <Link href={href} className="group/card group/focus block outline-none" tabIndex={-1} aria-hidden="true">
      <span className="relative block aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-muted md:max-h-[calc(100dvh-16rem)]"><EditionPhotos photos={photos} /></span>
    </Link>
    <div className="flex flex-col items-start gap-1 pb-1 max-md:px-4">
      <p className="text-[22px] leading-[1.15] font-medium tracking-[-0.02em] [overflow-wrap:anywhere] max-md:text-[17px]">{title}</p>
      <p className="text-sm tabular-nums text-foreground/85">{price}{soldOut && <span className="ml-2 text-xs text-muted-foreground">{soldOut}</span>}</p>
      {photos[0]?.credit && <UnsplashCredit credit={photos[0].credit} />}
      <Link href={href} className="group/focus mt-2 inline-flex min-h-11 items-center text-[13px] transition-opacity hover:opacity-70">
        <FocusShape>{label} →<span className="sr-only">: {title}</span></FocusShape>
      </Link>
    </div>
  </div>;
}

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

/** The product's own photographs, first the product's images, then its gallery: never stage art, cover textures or seeds.
 * None: the Unsplash feed's photo, where the product's photo placeholder is on (content.placeholderPhoto). */
function productPhotos(entry: Listed, content: ProductPageContent): ProductMedia[] {
  const photos: ProductMedia[] = [];
  const add = (media: ProductMedia | null) => { if (media && !labelledSeedArt.test(media.url) && !photos.some((photo) => photo.url === media.url)) photos.push(media); };
  for (const { image } of entry.product.images) if (typeof image === "object" && image?.url) add({ url: image.url, alt: image.alt ?? null });
  for (const { image } of content.gallery) add(image);
  if (photos.length === 0) add(content.placeholderPhoto ?? null);
  return photos;
}
