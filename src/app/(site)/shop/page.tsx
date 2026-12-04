import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { draftMode, headers } from "next/headers";
import { getPayload } from "payload";
import config from "@payload-config";
import { listCommerceEditionProducts, type CommerceEditionShop } from "@/lib/commerce/editions";
import { readProductPageContent, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import { Storefront } from "@/components/commerce/storefront/storefront";
import { ShopSearchForm } from "@/components/commerce/shop-search-form";
import { BagDrawer } from "@/components/commerce/osklen-bag/bag-drawer";
import { PrivateRoute } from "@/components/auth/private-route";
import { loadCartProps } from "./cart/load-cart";
import { loadProductPageDocuments } from "./products/[id]/page-documents";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("shop"), robots: { index: false, follow: false } };
}

/**
 * /shop: the storefront, after Osklen's shop home (owner, 3 Dec: "shop is osklen"; reference record
 * docs/reference/commerce-experience/04c-site-records/osklen.md), on the same catalogue, cart and checkout as the
 * editions shelf (/shop/editions). The catalogue is the approved, published editions and nothing else, so the page shows
 * those, with their own photography, and links to the shelf; it loads no 3D.
 */
export default async function ShopPage() {
  await connection();
  let editions: CommerceEditionShop | null = null;
  const contents: Record<string, ProductPageContent> = {};
  let failed = false;
  let staff = false;
  try {
    const payload = await getPayload({ config });
    editions = await listCommerceEditionProducts(payload);
    if (editions.status === "displayable") {
      const ids = editions.products.map((entry) => entry.product.productID);
      const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
      staff = Boolean(viewer);
      // A failed read leaves the products without art: plain plates, and no hero.
      const documents = await loadProductPageDocuments(payload, ids, { draft: staff, locale: await getLocale() }).catch(() => [] as unknown[]);
      for (const id of ids) contents[id] = readProductPageContent(documents.find((document) => String((document as { id?: unknown }).id) === id));
    }
  } catch {
    failed = true;
    console.error("Published book information is unavailable.");
  }
  // As the shelf: no apology page (owner, 1 Dec); a shop that can't be read, or has nothing published, is not found.
  if (failed || !editions || editions.status !== "displayable" || editions.products.length === 0) notFound();
  return <div className="min-h-dvh bg-background text-foreground">
    {staff && <RefreshOnSave />}
    <div className="px-[30px] pt-6 max-md:px-4"><ShopSearchForm defaultValue="" /></div>
    <Storefront shop={editions} contents={contents} />
    <PrivateRoute><BagDrawer {...await loadCartProps()} /></PrivateRoute>
  </div>;
}
