import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { connection } from "next/server";
import { PrivateRoute } from "@/components/auth/private-route";
import { loadCartProps } from "../../cart/load-cart";
import { ShopCartPanel } from "../../cart/shop-cart-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("cart"), robots: { index: false, follow: false } };
}

/**
 * /shop/editions/cart: the cart under /shop/editions, in stripe.press's cart column (owner, 4 Dec: under /shop/editions
 * everything is stripe.press, cart included). The same steps as /shop/cart (ShopCartPanel over CartContents), read the same
 * way. A member's cart is private: the page is guarded by PrivateRoute, and it sends its sign-in step to /shop/cart, where
 * the account fields render (inPlace). The proxy's private, no-store path for this address is AMW's (efb48d4bc).
 */
export default async function EditionsCartPage() {
  await connection();
  return <PrivateRoute>
    <main className="min-h-dvh px-[30px] pt-24 pb-24 text-foreground md:ml-auto md:w-[40%] max-md:px-4">
      <ShopCartPanel inPlace {...await loadCartProps()} />
    </main>
  </PrivateRoute>;
}
