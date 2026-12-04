import type { Metadata } from "next";
import { connection } from "next/server";
import { draftMode, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { listCommerceEditionProducts, loadCommerceEditionOffer, loadPublishedCommerceEditions, type CommerceEditionOffer } from "@/lib/commerce/editions";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import { readProductPageContent, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";
import type { EditionProduct } from "@/components/commerce/product-page/product-page";
import { OsklenProductPage, type RelatedProduct } from "@/components/commerce/osklen-product/osklen-product-page";
import { loadProductPageDocuments } from "./page-documents";
import { loadShopEvent } from "../../shop-event";
import { BagDrawer } from "@/components/commerce/osklen-bag/bag-drawer";
import { PrivateRoute } from "@/components/auth/private-route";
import { loadCartProps } from "../../cart/load-cart";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("shop"), robots: { index: false, follow: false } };
}

/**
 * A product's page, /shop/products/<id>: Osklen's product page (owner, 4 Dec: "the default"), for every way in except the
 * editions shelf, whose stripe.press page is /shop/editions/<id>. The same reads as that page: the catalogue and the offer
 * must agree on the product (fails closed), then its page fields and the other editions for the rail under it.
 */
export default async function ShopProductPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  let product: EditionProduct | null = null;
  let offer: CommerceEditionOffer | null = null;
  let content: ProductPageContent = readProductPageContent(null);
  let related: RelatedProduct[] = [];
  let ticketName: string | null = null;
  let staff = false;
  try {
    const payload = await getPayload({ config });
    const [catalogue, edition] = await Promise.all([loadPublishedCommerceEditions(payload, undefined, id), loadCommerceEditionOffer(payload, id)]);
    if (catalogue.status === "displayable" && edition && catalogue.product.productID === edition.productID) { product = catalogue.product; offer = edition; }
    if (product) {
      const shop = await listCommerceEditionProducts(payload).catch(() => null);
      const listed = shop?.status === "displayable" ? shop.products : [];
      const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
      staff = Boolean(viewer);
      const locale = await getLocale();
      const documents = await loadProductPageDocuments(payload, [id, ...listed.map((entry) => entry.product.productID)], { draft: staff, locale })
        .catch(() => [] as unknown[]);
      const contentOf = (productID: string) => readProductPageContent(documents.find((document) => String((document as { id?: unknown }).id) === productID));
      content = contentOf(id);
      ticketName = (await loadShopEvent(payload, [id], locale, viewer).catch(() => null))?.ticketName ?? null;
      related = listed
        .map((entry, index) => ({ entry, index, own: contentOf(entry.product.productID) }))
        .filter(({ entry }) => entry.product.productID !== id)
        .sort((a, b) => (a.own.shelfOrder ?? Number.MAX_SAFE_INTEGER) - (b.own.shelfOrder ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
        .map(({ entry, own }) => ({ productID: entry.product.productID, title: own.shelfTitle ?? entry.product.title, images: entry.product.images,
          content: own, priceKRW: entry.offer.priceKRW, soldOut: entry.offer.availableQuantity === 0 }));
    }
  } catch {
    console.error("Published product information is unavailable.");
  }
  // A product that isn't published, or can't be read, goes back to the shop (owner, 2 Dec: no apology page).
  if (!(product && offer)) redirect("/shop");
  return <>
    {staff && <RefreshOnSave />}
    <OsklenProductPage product={product} offer={offer} content={content} related={related} ticketName={ticketName} />
    <PrivateRoute><BagDrawer {...await loadCartProps()} /></PrivateRoute>
  </>;
}
