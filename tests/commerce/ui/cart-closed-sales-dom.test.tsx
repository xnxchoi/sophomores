import { MemberAuthProviders } from "../../member-auth/fixtures/providers";
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { CommerceOffer } from "../../../src/lib/commerce/catalogue";
import { membershipCartProduct, type CartProduct } from "../../../src/lib/commerce/cart-products";
import { setupCartDom } from "../../fixtures/commerce/cart-dom";

// Wave 1 closed sales (Courtney, 29 Nov): does it work? With payments off, a signed-in cart shows Checkout disabled with
// the shop's "Release pending" up front; with them on, neither the disabled Checkout nor the reason appears.
let env: Awaited<ReturnType<typeof setupCartDom>>;
let ShopCartLines: typeof import("../../../src/app/(site)/shop/cart/shop-cart-lines").ShopCartLines;
let CommerceCart: typeof import("../../../src/components/commerce/cart").CommerceCart;
const offer = { productID: "p1", title: "Book only", description: "", images: [], priceKRW: 35000, maximumQuantity: 1,
  shippingFeeKRW: 3000, availableQuantity: 5 } as unknown as CommerceOffer;
const member = { id: "u1", cart: { docs: [] } };
const edition: CartProduct = { productID: "e1", kind: "edition", editionVariantID: "sku-e1", title: "Edition one",
  unitPriceKRW: 35000, maxQuantity: 1, shippingKRW: null, availableQuantity: null, image: null, productHref: "/shop/products/e1" };

before(async () => {
  env = await setupCartDom();
  ShopCartLines = (await import("../../../src/app/(site)/shop/cart/shop-cart-lines")).ShopCartLines;
  CommerceCart = (await import("../../../src/components/commerce/cart")).CommerceCart;
});
afterEach(() => { env.ui.cleanup(); env.ecommerce.resetFakeEcommerce(); env.dom.window.localStorage.clear(); });
after(async () => { await env.restore(); });

const screen = () => env.ui.screen;
const seedMember = () => env.ecommerce.setFakeEcommerce({ user: member, cart: { id: "c1", status: "active", items: [{ id: "i1", product: "p1", quantity: 1 }] } });
const closedCheckout = () => screen().queryByRole("button", { name: "Continue to checkout" }) as HTMLButtonElement | null;

for (const [name, render] of [
  ["shop cart column", (salesClosed: boolean, product = membershipCartProduct(offer), editionCheckoutHref?: string) => env.ui.render(<MemberAuthProviders>
    <ShopCartLines products={[product]} signedIn salesClosed={salesClosed} editionCheckoutHref={editionCheckoutHref} /></MemberAuthProviders>)],
  ["cart page", (salesClosed: boolean, product = membershipCartProduct(offer), editionCheckoutHref?: string) => env.ui.render(<MemberAuthProviders>
    <CommerceCart products={[product]} wide signedIn salesClosed={salesClosed} editionCheckoutHref={editionCheckoutHref} /></MemberAuthProviders>)]
] as const) {
  test(name + ": sales closed shows Checkout disabled with Release pending", () => {
    seedMember(); render(true);
    const button = closedCheckout();
    assert.equal(button !== null, true, "the disabled Checkout shows");
    assert.equal(button?.disabled, true);
    assert.equal(screen().getByText("Release pending").id, button?.getAttribute("aria-describedby"));
    assert.equal(screen().queryByRole("link", { name: "Continue to checkout" }) === null, true, "no checkout link");
  });

  test(name + ": sales open shows neither the disabled Checkout nor the reason", () => {
    seedMember(); render(false);
    assert.equal(closedCheckout() === null, true);
    assert.equal(screen().queryByText("Release pending") === null, true);
  });

  for (const closed of [true, false]) {
    test(name + ": a saved edition with a checkout URL " + (closed ? "stays disabled when closed" : "links to checkout when open"), () => {
      env.ecommerce.setFakeEcommerce({ user: member, cart: { id: "c1", customer: "u1", status: "active",
        items: [{ id: "i1", product: "e1", variant: "sku-e1", quantity: 1 }] } });
      render(closed, edition, "/shop/checkout");
      const link = screen().queryByRole("link", { name: "Continue to checkout" });
      const button = closedCheckout();
      if (closed) {
        assert.equal(link === null, true);
        assert.equal(button?.disabled, true);
        assert.equal(button?.getAttribute("aria-describedby"), screen().getByText("Release pending").id);
      } else {
        assert.equal(link?.getAttribute("href"), "/shop/checkout");
        assert.equal(button === null, true);
        assert.equal(screen().queryByText("Release pending") === null, true);
      }
    });
  }
}
