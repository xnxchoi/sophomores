import { getTranslations } from "next-intl/server";

/**
 * The shop's search field: a plain GET form to /shop/search, so it works without script. The field keeps the browser's
 * own focus ring (keyboard focus shows it; no outline is removed), and the button is a text control of 44 px.
 */
export async function ShopSearchForm({ defaultValue }: { defaultValue: string }) {
  const t = await getTranslations("Customer.components_commerce_storefront");
  return <form role="search" action="/shop/search" method="get"
    className="mt-8 flex max-w-md items-center gap-3 border-b border-foreground/40 pb-1">
    <label htmlFor="shop-search-q" className="sr-only">{t("searchLabel")}</label>
    <input id="shop-search-q" name="q" type="search" defaultValue={defaultValue} maxLength={100} placeholder={t("searchPlaceholder")}
      className="min-w-0 flex-1 bg-transparent py-2 text-[15px] placeholder:text-muted-foreground" />
    <button type="submit" className="min-h-11 px-2 text-[13px] font-medium underline underline-offset-4 hover:opacity-70">{t("searchSubmit")}</button>
  </form>;
}
