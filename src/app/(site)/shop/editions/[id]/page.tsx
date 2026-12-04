import { getLocale, getTranslations } from "next-intl/server";
import { PrivateRoute } from "@/components/auth/private-route";
import { loadCartProps } from "../../cart/load-cart";
import { ShopCartPanel } from "../../cart/shop-cart-panel";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { listCommerceEditionProducts, loadCommerceEditionOffer, loadPublishedCommerceEditions, type CommerceEditionOffer } from "@/lib/commerce/editions";
import { CommerceShopView } from "@/components/commerce/book-offer";
import { redirect } from "next/navigation";
import type { CommerceEditionShop } from "@/lib/commerce/editions";
import { ProductPage, type ShelfEntry } from "@/components/commerce/product-page/product-page";
import { readProductPageContent, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";
import { loadProductPageDocuments } from "../../products/[id]/page-documents";
import { loadShopEvent } from "../../shop-event";
import { loadShelfStandIns } from "../../shop-shelf";
import type { ShelfStandIn } from "@/components/commerce/book-offer";
import { draftMode, headers } from "next/headers";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import type { ShopEvent } from "@/components/commerce/shop/shop-home";
// The shell's FX foot band is off here (owner: "Switch it off on certain page -> e.g. this").
import { FXFrameOff } from "@/components/shell/Footer/footer-visibility";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("shop"), robots: { index: false, follow: false } };
}

/**
 * One edition's stripe.press address, /shop/editions/<id> (owner, 4 Dec: under editions "you see the stripe press"; the
 * Osklen product page is /shop/products/<id>): the shop with this product's details open, at every width, as stripe.press renders
 * /book/<slug> as its home with that book open (owner, 25 Nov: details open in their scene). Without the shop's list
 * (it failed to load or doesn't include this product) the product's own page. Display facts from E1; purchase not open yet.
 */
export default async function EditionPage({ params }: { params: Promise<{ id: string; folio?: string }> }) {
  await connection();
  // `folio`: a reading address (page/[folio]/page.tsx), the spread the product's pages open on; the client checks it
  // against the book (components/commerce/shop/use-reading-address.tsx).
  const { id, folio } = await params;
  let product: Parameters<typeof ProductPage>[0]["product"] | null = null;
  let offer: CommerceEditionOffer | null = null;
  let content: ProductPageContent = readProductPageContent(null);
  let shelf: ShelfEntry[] = [];
  // The shop as /shop shows it, with every listed product's page fields; null leaves the product page alone.
  let shop: CommerceEditionShop | null = null;
  let event: ShopEvent | null = null;
  let standIns: ShelfStandIn[] = [];
  // Live Preview: a verified staff viewer in draft mode sees drafts and refreshes on every autosave.
  let staff = false;
  const contents: Record<string, ProductPageContent> = {};
  try {
    const payload = await getPayload({ config });
    const [catalogue, edition] = await Promise.all([loadPublishedCommerceEditions(payload, undefined, id), loadCommerceEditionOffer(payload, id)]);
    // Both server reads must agree on the product, or nothing is shown (fails closed).
    if (catalogue.status === "displayable" && edition && catalogue.product.productID === edition.productID) { product = catalogue.product; offer = edition; }
    if (product) {
      // The page's content fields (spec 23 Nov) and the shelf. Either failing leaves the page with its facts only.
      shop = await listCommerceEditionProducts(payload).catch(() => null);
      const listed = shop?.status === "displayable" ? shop.products : [];
      const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
      staff = Boolean(viewer);
      const documents = await loadProductPageDocuments(payload, [id, ...listed.map((entry) => entry.product.productID)], { draft: staff, locale: await getLocale() })
        .catch(() => [] as unknown[]);
      const contentOf = (productID: string) => readProductPageContent(documents.find((document) => String((document as { id?: unknown }).id) === productID));
      content = contentOf(id);
      for (const entry of listed) contents[entry.product.productID] = contentOf(entry.product.productID);
      event = await loadShopEvent(payload, [id, ...listed.map((entry) => entry.product.productID)], await getLocale(), viewer).catch(() => null);
      standIns = await loadShelfStandIns(payload, await getLocale(), viewer).catch(() => []);
      if (!listed.some((entry) => entry.product.productID === id)) shop = null;
      shelf = listed
        .map((entry, index) => ({ entry, index, own: contentOf(entry.product.productID) }))
        // Shelf order first; products without one keep the shop's price order after them.
        .sort((a, b) => (a.own.shelfOrder ?? Number.MAX_SAFE_INTEGER) - (b.own.shelfOrder ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
        .map(({ entry, own }) => ({ productID: entry.product.productID, title: own.shelfTitle ?? entry.product.title, current: entry.product.productID === id }));
    }
  } catch {
    console.error("Published product information is unavailable.");
  }
  // A book that isn't published, or can't be read, goes back to the book list (owner, 2 Dec), with no apology page. A page
  // load is redirected by the proxy before anything renders (lib/site-host/book-gate.ts); this covers in-app navigation.
  if (!(product && offer)) redirect("/shop/editions");
  return <div className="min-h-dvh bg-background text-foreground">
    {staff && <RefreshOnSave />}
    {shop?.status === "displayable" ? <CommerceShopView shop={shop} contents={contents} event={event} standIns={standIns} initialOpen={id} initialFolio={folio} cartPanel={<PrivateRoute><ShopCartPanel inPlace {...await loadCartProps()} /></PrivateRoute>} />
      : <><FXFrameOff /><ProductPage product={product} offer={offer} content={content} shelf={shelf} ticketName={event?.ticketName} /></>}
  </div>;
}
