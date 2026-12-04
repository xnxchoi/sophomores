import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { CART_EXPECTED_MEMBER_HEADER } from "@/lib/commerce/cart-refusal";
import type { QuantityIntent } from "@/lib/commerce/cart-quantity-intent";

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
  const writeResults: ("refuse" | "timeout" | "delay" | "lose-receipt" | "round-trip")[] = [];
  let delayed: QuantityIntent | undefined;
  let savedIntent: QuantityIntent | undefined;
  let revision = 0;
  let staleRead: unknown;
  let itemsRemoved = false;
  let reads = 0;
  const writes: number[] = [];
  const intents: QuantityIntent[] = [];
  function apply(intent: QuantityIntent) {
    if (savedIntent?.operationID === intent.operationID) return "replayed";
    if (revision !== intent.baseRevision) return "conflict";
    quantity = intent.quantity;
    savedIntent = intent;
    revision++;
    return "applied";
  }
  const cart = () => ({ id: "cart", customer: "buyer", status: "active",
    items: itemsRemoved ? [] : [{ id: "line", product: "book", variant: "sku", quantity,
      quantityIntent: revision ? { revision, last: savedIntent } : null }] });
  t.mock.method(globalThis, "fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = new URL(String(input), dom.window.location.origin).pathname;
    if (path === "/api/users/me") return Response.json({ user: { id: "buyer", cart: { docs: ["cart"] } } });
    if (path === "/api/commerce/no-address-book") return Response.json({ docs: [] });
    if (path === "/api/carts/cart") {
      reads++;
      if (String(input).includes("select[status]=true")) {
        assert.equal(init?.cache, "no-store");
        assert.ok(init?.signal);
        if (staleRead) {
          const stale = staleRead;
          staleRead = undefined;
          return Response.json(stale);
        }
      }
      return Response.json(cart());
    }
    if (path === "/api/carts/cart/remove-item") {
      assert.equal(JSON.parse(String(init?.body)).itemID, "line");
      itemsRemoved = true;
      return Response.json({ success: true, cart: cart() });
    }
    assert.equal(path, "/api/carts/cart/update-item");
    assert.equal(init?.method, "POST");
    assert.ok(init?.signal);
    assert.equal(new Headers(init?.headers).get(CART_EXPECTED_MEMBER_HEADER), "buyer");
    const { itemID, ...intent } = JSON.parse(String(init?.body)) as QuantityIntent & { itemID: string };
    assert.equal(itemID, "line");
    writes.push(intent.quantity);
    intents.push(intent);
    const result = writeResults.shift();
    if (result === "refuse") return Response.json({ success: false, error: { code: "COMMERCE_REJECTED" } }, { status: 409 });
    if (result === "timeout" || result === "delay") {
      if (result === "delay") delayed = intent;
      throw new DOMException("Write response timed out", "TimeoutError");
    }
    if (result === "round-trip") {
      const next = { operationID: crypto.randomUUID(), baseRevision: revision, quantity: 2 };
      assert.equal(apply(next), "applied");
      assert.equal(apply({ operationID: crypto.randomUUID(), baseRevision: revision, quantity: 1 }), "applied");
    }
    const outcome = apply(intent);
    if (result === "lose-receipt") return new Response("malformed acknowledgement");
    return Response.json({ cartID: "cart", owner: "buyer", itemID, ...intent, outcome, revision, currentQuantity: quantity },
      { status: outcome === "conflict" ? 409 : 200 });
  });
  const [{ act, fireEvent, render }, { CommerceCart }, { CommerceProvider }, { EnglishMessages }] = await Promise.all([
    import("@testing-library/react/pure"), import("@/components/commerce/cart"),
    import("@/components/commerce/checkout"), import("../../fixtures/english-messages"),
  ]);
  const tree = () => <EnglishMessages><CommerceProvider><CommerceCart editionCheckoutHref="/shop/checkout" products={[{
    productID: "book", editionVariantID: "sku", kind: "edition", title: "Book only", image: null,
    unitPriceKRW: 35000, shippingKRW: null, maxQuantity, availableQuantity: 20, productHref: null,
  }]} /></CommerceProvider></EnglishMessages>;
  let view = render(tree());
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
    writeResults.push("round-trip");
    fireEvent.change(input, { target: { value: "4" } });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    assert.deepEqual(writes.splice(0), [4], "no second write after another device changed 1 to 2 and back to 1");
    assert.equal(count(), "1");
    assert.ok(view.getByText("We couldn't change the quantity. Try again."));
    assert.ok(view.getByRole("link", { name: "Continue to checkout" }));
    fireEvent.change(input, { target: { value: "4" } });
    staleRead = cart();
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    assert.equal(intents.at(-1)?.baseRevision, 2, "only a new edit uses the refreshed revision");
    assert.equal(count(), "1", "the post-ack GET was older than the acknowledgement");
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    await act(async () => { fireEvent.click(view.getByRole("button", { name: "Refresh cart" })); });
    assert.equal(count(), "4");
    assert.equal(dom.window.document.activeElement === input, true);
    const decrease = () => fireEvent.click(view.getByRole("button", { name: "Decrease Quantity" }));
    writeResults.push("refuse");
    const beforeRefusal = reads;
    await act(async () => { decrease(); });
    assert.equal(count(), "4");
    assert.equal(reads, beforeRefusal);
    assert.ok(view.getByText("We couldn't change the quantity. Try again."));
    writeResults.push("lose-receipt");
    await act(async () => { decrease(); });
    assert.equal(count(), "3");
    assert.deepEqual(writes.slice(-2), [3, 3]);
    assert.deepEqual(intents.at(-1), intents.at(-2), "replay keeps operation identity and base revision");
    writeResults.push("timeout", "refuse");
    await act(async () => { decrease(); });
    assert.deepEqual(writes.slice(-2), [2, 2]);
    assert.equal(count(), "3");
    assert.ok(view.getByText("We couldn't change the quantity. Try again."));
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    writeResults.push("delay", "timeout");
    await act(async () => { decrease(); });
    assert.equal(delayed?.quantity, 2);
    assert.deepEqual(writes.slice(-2), [2, 2], "there is exactly one automatic replay");
    assert.equal(count(), "3");
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    view.unmount();
    view = render(tree());
    await act(async () => {});
    assert.equal(count(), "3", "a remounted cart can still load the old committed value");
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    assert.equal((view.getByRole("button", { name: "Decrease Quantity" }) as HTMLButtonElement).disabled, false);
    assert.equal((view.getByRole("button", { name: "Remove Book only" }) as HTMLButtonElement).disabled, false);
    const retry = () => fireEvent.click(view.getByRole("button", { name: "Try again" }));
    writeResults.push("timeout");
    await act(async () => { retry(); });
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    assert.ok(delayed);
    apply(delayed);
    await act(async () => { retry(); });
    assert.equal(count(), "2");
    assert.ok(view.getByRole("link", { name: "Continue to checkout" }));
    maxQuantity = 1;
    view.rerender(tree());
    assert.equal(count(), "2");
    await act(async () => { decrease(); });
    assert.equal(count(), "1");
    assert.deepEqual(writes, [4, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1]);

    maxQuantity = 4;
    view.rerender(tree());
    const increase = () => fireEvent.click(view.getByRole("button", { name: "Increase Quantity" }));
    writeResults.push("timeout", "timeout");
    await act(async () => { increase(); });
    assert.equal(view.queryByRole("link", { name: "Continue to checkout" }), null);
    await act(async () => { fireEvent.click(view.getByRole("button", { name: "Remove Book only" })); });
    assert.equal(view.queryByRole("spinbutton"), null);
    assert.equal(view.queryByRole("button", { name: "Try again" }), null);
  } finally { view.unmount(); }
});
