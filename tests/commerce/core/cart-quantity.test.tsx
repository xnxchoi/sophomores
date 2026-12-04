import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { CART_EXPECTED_MEMBER_HEADER } from "@/lib/commerce/cart-refusal";

test("the full cart keeps checkout blocked until an uncertain quantity write is confirmed", async (t) => {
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
  let maxQuantity = 4;
  let refuse = false;
  let loseReceipt = false;
  let delayCommit = false;
  let delayedQuantity: number | undefined;
  let failRead = false;
  let reads = 0;
  const writes: number[] = [];
  const cart = () => ({ id: "cart", customer: "buyer", status: "active",
    items: [{ id: "line", product: "book", variant: "sku", quantity }] });
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), dom.window.location.origin).pathname;
    if (path === "/api/users/me") return Response.json({ user: { id: "buyer", cart: { docs: ["cart"] } } });
    if (path === "/api/commerce/no-address-book") return Response.json({ docs: [] });
    if (path === "/api/carts/cart") {
      reads++;
      if (String(input).includes("select[status]=true")) {
        assert.equal(init?.cache, "no-store");
        assert.ok(init?.signal);
      }
      return failRead ? new Response(null, { status: 503 }) : Response.json(cart());
    }
    assert.equal(path, "/api/carts/cart/update-item");
    assert.equal(init?.method, "POST");
    assert.ok(init?.signal);
    assert.equal(new Headers(init?.headers).get(CART_EXPECTED_MEMBER_HEADER), "buyer");
    const body = JSON.parse(String(init?.body));
    assert.equal(body.itemID, "line");
    writes.push(body.quantity);
    if (refuse) return Response.json({ success: false, error: { code: "COMMERCE_REJECTED" } }, { status: 409 });
    if (delayCommit) {
      delayedQuantity = body.quantity;
      throw new DOMException("Write response timed out", "TimeoutError");
    }
    quantity = body.quantity;
    if (loseReceipt) return new Response("malformed acknowledgement");
    return Response.json({ success: true, cart: cart() });
  });
  const [{ act, fireEvent, render }, { CommerceCart }, { CommerceProvider }, { EnglishMessages }] = await Promise.all([
    import("@testing-library/react/pure"), import("@/components/commerce/cart"),
    import("@/components/commerce/checkout"), import("../../fixtures/english-messages"),
  ]);
  const tree = () => <EnglishMessages><CommerceProvider><CommerceCart editionCheckoutHref="/shop/checkout" products={[{
    productID: "book", editionVariantID: "sku", kind: "edition", title: "Book only", image: null,
    unitPriceKRW: 35000, shippingKRW: null, maxQuantity, availableQuantity: 20, productHref: null,
  }]} /></CommerceProvider></EnglishMessages>;
  const view = render(tree());
  try {
    await act(async () => {});
    const count = () => view.getByRole("spinbutton").getAttribute("aria-valuenow");
    assert.equal(count(), "1");
    assert.equal(view.getByRole("spinbutton").getAttribute("aria-valuemax"), "4");
    const input = view.getByRole("spinbutton");
    await act(async () => {
      input.focus();
      fireEvent.change(input, { target: { value: "2" } });
      fireEvent.change(input, { target: { value: "23" } });
    });
    assert.deepEqual(writes, []);
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    assert.deepEqual(writes, []);
    assert.equal(count(), "1");
    fireEvent.change(input, { target: { value: "4" } });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    assert.equal(count(), "4");
    assert.equal(dom.window.document.activeElement === input, true);
    const decrease = () => fireEvent.click(view.getByRole("button", { name: "Decrease Quantity" }));
    refuse = true;
    const beforeRefusal = reads;
    await act(async () => { decrease(); });
    assert.equal(count(), "4");
    assert.equal(reads, beforeRefusal);
    assert.ok(view.getByText("We couldn't change the quantity. Try again."));
    refuse = false;
    loseReceipt = true;
    await act(async () => { decrease(); });
    assert.equal(count(), "3");
    failRead = true;
    await act(async () => { decrease(); });
    assert.equal(count(), "3");
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    assert.ok(view.getByText("We couldn't verify the saved quantity. Refresh your cart before checking out."));
    failRead = false;
    await act(async () => { fireEvent.click(view.getByRole("button", { name: /refresh/i })); });
    assert.equal(count(), "2");
    delayCommit = true;
    await act(async () => { decrease(); });
    assert.equal(delayedQuantity, 1);
    assert.equal(count(), "2", "the first read can still see the old committed value");
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    await act(async () => { fireEvent.click(view.getByRole("button", { name: /refresh/i })); });
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null, "an old value must not clear uncertainty");
    quantity = delayedQuantity!;
    delayCommit = false;
    await act(async () => { fireEvent.click(view.getByRole("button", { name: /refresh/i })); });
    assert.equal(count(), "1");
    assert.ok(view.getByRole("link", { name: "Continue to checkout" }));
    loseReceipt = false;
    await act(async () => { fireEvent.click(view.getByRole("button", { name: "Increase Quantity" })); });
    maxQuantity = 1;
    view.rerender(tree());
    assert.equal(count(), "2");
    await act(async () => { decrease(); });
    assert.equal(count(), "1");
    assert.deepEqual(writes, [4, 3, 3, 2, 1, 2, 1]);
  } finally { view.unmount(); }
});
