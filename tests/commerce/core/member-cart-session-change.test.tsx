import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { createElement } from "react";
import { useCartLine } from "@/components/commerce/use-cart-line";
import { currentShopViewerSnapshot } from "@/components/commerce/shop/use-shop-viewer";

test("a cross-tab session signal conceals the saved cart and retires old reads", async (t) => {
  const dom = new JSDOM("<!doctype html><body></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  t.mock.method(globalThis, "fetch", fetch);
  const globals = {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  let viewer: string | null = "member-a";
  let deferViewer = false;
  let deferCart = false;
  let releaseViewer: ((response: Response) => void) | undefined;
  let releaseCart: ((response: Response) => void) | undefined;
  const cartResponse = () => Response.json({
    id: "cart-a", customer: "member-a",
    items: [{ id: "line-a", product: "edition", quantity: 1 }],
  });
  globalThis.fetch = async (input) => {
    const url = String(input);
    if (url.startsWith("/api/users/me?")) {
      if (!url.includes("select[cart]") && deferViewer) {
        return new Promise<Response>((resolve) => { releaseViewer = resolve; });
      }
      return Response.json({ user: viewer ? { id: viewer, cart: { docs: viewer === "member-a" ? ["cart-a"] : [] } } : null });
    }
    assert.match(url, /^\/api\/carts\/cart-a\?/);
    if (deferCart) return new Promise<Response>((resolve) => { releaseCart = resolve; });
    return cartResponse();
  };

  const { act, render } = await import("@testing-library/react/pure");
  function Product() {
    const { inCart, known } = useCartLine("edition", false);
    return createElement("div", null, known ? inCart ? "in cart" : "not in cart" : "checking");
  }
  function signal(trigger: "signout" | "getSession") {
    dom.window.dispatchEvent(new dom.window.StorageEvent("storage", {
      key: "better-auth.message",
      newValue: JSON.stringify({ event: "session", data: { trigger }, clientId: "other-tab" }),
    }));
  }
  const view = render(createElement(Product));
  try {
    await act(async () => {});
    assert.equal(view.container.textContent, "in cart");

    // A same-account session event starts a fresh cart read even when the ID is unchanged.
    deferCart = true;
    await act(async () => { signal("getSession"); });
    assert.ok(releaseCart);
    assert.equal(view.container.textContent, "not in cart");

    // The tab never loses focus. Sign-out conceals immediately, before verification or stale cart data settles.
    viewer = null;
    deferViewer = true;
    await act(async () => { signal("signout"); });
    assert.equal(currentShopViewerSnapshot().viewer, undefined);
    assert.equal(view.container.textContent, "checking");
    await act(async () => { releaseCart?.(cartResponse()); });
    assert.equal(view.container.textContent, "checking");

    await act(async () => { releaseViewer?.(Response.json({ user: null })); });
    assert.equal(view.container.textContent, "not in cart");
    deferViewer = false;
    viewer = "member-b";
    await act(async () => { signal("getSession"); });
    assert.equal(currentShopViewerSnapshot().viewer, "member-b");
    assert.equal(view.container.textContent, "not in cart");
  } finally { view.unmount(); }
});
