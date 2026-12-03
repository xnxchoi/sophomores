import { getLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { listCommerceEditionProducts, type CommerceEditionShop } from "@/lib/commerce/editions";
import { CommerceShopView } from "@/components/commerce/book-offer";
import { notFound } from "next/navigation";
import { readProductPageContent, type ProductPageContent } from "@/components/commerce/product-page/_shared/content";
import { loadProductPageDocuments } from "../products/[id]/page-documents";
import { PrivateRoute } from "@/components/auth/private-route";
import { loadCartProps } from "../cart/load-cart";
import { loadShopEvent } from "../shop-event";
import { loadShelfStandIns } from "../shop-shelf";
import type { ShelfStandIn } from "@/components/commerce/book-offer";
import { draftMode, headers } from "next/headers";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import type { ShopEvent } from "@/components/commerce/shop/shop-home";
import { ShopCartPanel } from "../cart/shop-cart-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("shop"), robots: { index: false, follow: false } };
}

/** /shop/editions: the book shop, the stripe.press-derived shelf with its details and reader (owner, 3 Dec: "shop/editions
 * becomes the special page for selling our books"); /shop is the storefront. */
export default async function EditionsPage() {
  await connection();
  let editions: CommerceEditionShop | null = null;
  // Each listed product's page fields (art, book textures, shelf title and order); a failed read leaves the books plain.
  const contents: Record<string, ProductPageContent> = {};
  // A read that threw is a failure to show with a retry, never the closed shop (Review-B).
  let failed = false;
  // The event the bundle editions admit to, for the section after the shelf; a failed read leaves that section empty.
  let event: ShopEvent | null = null;
  // The shelf's stand-ins before Edition I; a failed read leaves the shelf to the editions.
  let standIns: ShelfStandIn[] = [];
  // Live Preview: a verified staff viewer in draft mode sees drafts and refreshes on every autosave.
  let staff = false;
  try {
    const payload = await getPayload({ config });
    // Each edition is its own product: list them all, never pick one (owner).
    editions = await listCommerceEditionProducts(payload);
    if (editions.status === "displayable") {
      const ids = editions.products.map((entry) => entry.product.productID);
      const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
      staff = Boolean(viewer);
      const documents = await loadProductPageDocuments(payload, ids, { draft: staff, locale: await getLocale() }).catch(() => [] as unknown[]);
      for (const id of ids) contents[id] = readProductPageContent(documents.find((document) => String((document as { id?: unknown }).id) === id));
      event = await loadShopEvent(payload, ids, await getLocale(), viewer).catch(() => null);
      standIns = await loadShelfStandIns(payload, await getLocale(), viewer).catch(() => []);
    }
  } catch {
    failed = true;
    console.error("Published book information is unavailable.");
  }

  // No apology page (owner, 1 Dec: "book records cannot be shown, should not be shown"): a shop that can't be read, or
  // has no published book, is the site's not-found, decided here before anything renders (notFound() throws, so it
  // stays out of the try above).
  if (failed || !editions || editions.status !== "displayable" || editions.products.length === 0) notFound();

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {staff && <RefreshOnSave />}
      {/* The cart opens in place here (/shop/editions is session-varying, private no-store); its lines sit behind the private guard. */}
      <CommerceShopView shop={editions} contents={contents} event={event} standIns={standIns} cartPanel={<PrivateRoute><ShopCartPanel inPlace {...await loadCartProps()} /></PrivateRoute>} />
    </div>
  );
}
