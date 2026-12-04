import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { listCommerceEditionProducts } from "@/lib/commerce/editions";
import { EditionLine } from "@/components/commerce/storefront/storefront";
import { ShopSearchForm } from "@/components/commerce/shop-search-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("shop"), robots: { index: false, follow: false } };
}

const queryLimit = 100;

/**
 * /shop/search?q=: the published editions whose names contain the query, case-insensitively. The same catalogue as /shop
 * and the shelf, read the same way; a shop that can't be read is not found, as /shop is (owner, 1 Dec: no apology page).
 * The query is what the shopper typed, never a person's detail, so it may sit in the address.
 */
export default async function ShopSearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  await connection();
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] ?? "" : q ?? "").trim().slice(0, queryLimit);
  let shop = null;
  try { shop = await listCommerceEditionProducts(await getPayload({ config })); }
  catch { console.error("Published search catalogue is unavailable."); }
  if (!shop || shop.status !== "displayable") notFound();
  const t = await getTranslations("Customer.components_commerce_storefront");
  const money = new Intl.NumberFormat(await getLocale(), { style: "currency", currency: "KRW", maximumFractionDigits: 0 });
  const needle = query.toLocaleLowerCase();
  const matches = needle ? shop.products.filter(({ product }) => product.title.toLocaleLowerCase().includes(needle)) : [];
  return <main className="min-h-dvh px-[30px] pt-24 pb-24 text-foreground max-md:px-4">
    <h1 className="text-[17px] font-medium">{t("searchHeading")}</h1>
    <ShopSearchForm defaultValue={query} />
    {needle && (matches.length === 0
      ? <p className="mt-10 text-[13px] text-muted-foreground">{t("searchEmpty", { query })}</p>
      : <ul role="list" className="mt-8">
        {matches.map(({ product, offer }) => <EditionLine key={product.productID} href={"/shop/products/" + encodeURIComponent(product.productID)}
          title={product.title} price={money.format(offer.priceKRW)} soldOut={offer.availableQuantity === 0 ? t("editionSoldOut") : null} />)}
      </ul>)}
  </main>;
}
