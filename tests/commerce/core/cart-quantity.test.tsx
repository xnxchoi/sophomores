import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { CART_EXPECTED_MEMBER_HEADER } from "@/lib/commerce/cart-refusal";

test("the full cart changes the saved edition quantity and keeps the last confirmed value on refusal", async (t) => {
  const dom = new JSDOM("<!doctype html><body></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  for (const key of ["window", "self", "document", "localStorage", "HTMLElement", "Element", "Node", "MutationObserver", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle", "IS_REACT_ACT_ENVIRONMENT"] as const) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    const raw = key === "window" || key === "self" ? dom.window : key === "IS_REACT_ACT_ENVIRONMENT" ? true : dom.window[key];
    const value = typeof raw === "function" && ["requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle"].includes(key)
      ? Function.prototype.bind.call(raw, dom.window) : raw;
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  let quantity = 1;
  const writes: number[] = [];
  const cart = () => ({ id: "cart", customer: "buyer", status: "active",
    items: [{ id: "line", product: "book", variant: "sku", quantity }] });
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), dom.window.location.origin).pathname;
    if (path === "/api/users/me") return Response.json({ user: { id: "buyer", cart: { docs: ["cart"] } } });
    if (path === "/api/commerce/no-address-book") return Response.json({ docs: [] });
    if (path === "/api/carts/cart") return Response.json(cart());
    assert.equal(path, "/api/carts/cart/update-item");
    assert.equal(init?.method, "POST");
    assert.equal(new Headers(init?.headers).get(CART_EXPECTED_MEMBER_HEADER), "buyer");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.itemID, "line");
    writes.push(body.quantity);
    if (body.quantity > 2) return new Response(null, { status: 409 });
    quantity = body.quantity;
    return Response.json({ success: true, cart: cart() });
  });
  const [{ act, fireEvent, render }, { CommerceCart }, { CommerceProvider }, { EnglishMessages }] = await Promise.all([
    import("@testing-library/react/pure"), import("@/components/commerce/cart"),
    import("@/components/commerce/checkout"), import("../../fixtures/english-messages"),
  ]);
  const view = render(<EnglishMessages><CommerceProvider><CommerceCart editionCheckoutHref="/shop/checkout" products={[{
    productID: "book", editionVariantID: "sku", kind: "edition", title: "Book only", image: null,
    unitPriceKRW: 35000, shippingKRW: null, maxQuantity: 4, availableQuantity: 20, productHref: null,
  }]} /></CommerceProvider></EnglishMessages>);
  try {
    await act(async () => {});
    const count = () => view.getByRole("spinbutton").getAttribute("aria-valuenow");
    assert.equal(count(), "1");
    assert.equal(view.getByRole("spinbutton").getAttribute("aria-valuemax"), "4");
    const increase = () => fireEvent.click(view.getByRole("button", { name: "Increase Quantity" }));
    await act(async () => { increase(); });
    assert.equal(count(), "2");
    await act(async () => { increase(); });
    assert.equal(count(), "2");
    assert.deepEqual(writes, [2, 3]);
    assert.ok(view.getByText("We couldn't change the quantity. Try again."));
  } finally { view.unmount(); }
});
