import { MemberAuthProviders } from "../../member-auth/fixtures/providers";
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { CommerceOffer } from "../../../src/lib/commerce/catalogue";
import { membershipCartProduct } from "../../../src/lib/commerce/cart-products";
import { setupCartDom } from "../../fixtures/commerce/cart-dom";

// Wave 1 closed sales (Courtney, 29 Nov): does it work? With payments off, a signed-in cart shows Checkout disabled with
// the shop's "Release pending" up front; with them on, neither the disabled Checkout nor the reason appears.
let env: Awaited<ReturnType<typeof setupCartDom>>;
let ShopCartLines: typeof import("../../../src/app/(site)/shop/cart/shop-cart-lines").ShopCartLines;
let CommerceCart: typeof import("../../../src/components/commerce/cart").CommerceCart;
const offer = { productID: "p1", title: "Book only", description: "", images: [], priceKRW: 35000, maximumQuantity: 1,
  shippingFeeKRW: 3000, availableQuantity: 5 } as unknown as CommerceOffer;
const member = { id: "u1", cart: { docs: [] } };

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
  ["shop cart column", (salesClosed: boolean) => env.ui.render(<MemberAuthProviders>
    <ShopCartLines products={[membershipCartProduct(offer)]} signedIn salesClosed={salesClosed} /></MemberAuthProviders>)],
  ["cart page", (salesClosed: boolean) => env.ui.render(<MemberAuthProviders>
    <CommerceCart products={[membershipCartProduct(offer)]} wide signedIn salesClosed={salesClosed} /></MemberAuthProviders>)]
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
}
