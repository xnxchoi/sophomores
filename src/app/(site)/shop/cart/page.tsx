import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { CartView } from "./cart-view";
import { loadCartProps } from "./load-cart";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return {
    title: t("cart"),
    robots: { index: false, follow: false }
  };
}

/**
 * /shop/cart loaded as a page: the ordinary cart (CartView), from the storefront and on a direct load (owner, 3 Dec:
 * "shop is osklen"). Inside the editions shelf the cart still opens in place over the scene: the shelf takes cart links,
 * the cart key and Back/Forward onto this address on the client (shop/use-cart-route.tsx), so this page never renders
 * there.
 */
export default async function CartPage() {
  await connection();
  return <CartView {...await loadCartProps()} />;
}
