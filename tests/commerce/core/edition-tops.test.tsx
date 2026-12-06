import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: each edition's product page has its own top (gallery shape, ground) and its own material card (owner, 6 Dec).
test("each tier opens with its own top and material card", async (t) => {
  const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const w = dom.window;
  const globals: Record<string, unknown> = {
    window: w, self: w, document: w.document, navigator: w.navigator, HTMLElement: w.HTMLElement, HTMLInputElement: w.HTMLInputElement,
    HTMLButtonElement: w.HTMLButtonElement, HTMLAnchorElement: w.HTMLAnchorElement, Element: w.Element, Node: w.Node, Event: w.Event,
    MutationObserver: w.MutationObserver, requestAnimationFrame: w.requestAnimationFrame.bind(w),
    cancelAnimationFrame: w.cancelAnimationFrame.bind(w), getComputedStyle: w.getComputedStyle.bind(w),
    localStorage: w.localStorage, sessionStorage: w.sessionStorage, CSS: { escape: (value: string) => value },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));

  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { EnglishMessages } = await import("../../fixtures/english-messages");
  const { OsklenProductPage } = await import("@/components/commerce/osklen-product/osklen-product-page");
  const { readProductPageContent } = await import("@/components/commerce/product-page/_shared/content");
  const { resolveEditionRule } = await import("@/lib/commerce/edition-rules");

  const prices = { "book-only": 35_000, personal: 82_000, privee: 189_000, premium: 329_000, "sur-mesure": 399_000 } as const;
  const photo = (id: string) => ({ image: { url: "https://images.example.test/" + id + ".jpg", alt: "" } });
  const seen: Record<string, { top: string | null; ground: boolean; material: string | null }> = {};
  const phones: Record<string, string> = {};
  for (const kind of Object.keys(prices) as (keyof typeof prices)[]) {
    const rule = resolveEditionRule(kind, prices[kind]);
    assert.ok(rule, kind);
    const product = { productID: kind, title: kind, description: "", images: [photo(kind + "-1"), photo(kind + "-2")], maximumPerPerson: null } as never;
    const offer = { ...rule, productID: kind, priceKRW: prices[kind], availableQuantity: 5 } as never;
    const container = w.document.createElement("div");
    w.document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
      root.render(createElement(EnglishMessages, null,
        createElement(OsklenProductPage, { product, offer, content: readProductPageContent(null), related: [], ticketName: null })));
    });
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
    seen[kind] = {
      top: container.querySelector("[data-top]")?.getAttribute("data-top") ?? null,
      ground: Boolean(container.querySelector("[data-tier='" + kind + "']")?.className.includes("bg-foreground")),
      material: container.querySelector("[data-material]")?.getAttribute("data-material") ?? null,
    };
    // What a phone shows (class markers, not geometry: jsdom has no layout; the real 390 px renders are in the PR): the gallery's own
    // classes and the buy column's. Every tier must differ here too, not only at md.
    phones[kind] = (container.querySelector("[data-top]")?.className ?? "") + " | " + (container.querySelector("[data-tier] > div.z-10")?.className ?? "");
    await act(async () => { root.unmount(); });
  }

  assert.deepEqual(seen["book-only"], { top: "short", ground: false, material: null }, "book only: the short plain page, no material card");
  assert.deepEqual(seen.personal, { top: "standard", ground: false, material: "cover" });
  assert.deepEqual(seen.privee, { top: "tall", ground: false, material: "blend" });
  assert.deepEqual(seen.premium, { top: "standard", ground: true, material: "plate" }, "premium: dark ground and the metal plate");
  assert.deepEqual(seen["sur-mesure"], { top: "framed", ground: false, material: "custom" });
  const tops = Object.values(seen).map(({ top, ground }) => top + ":" + ground);
  assert.equal(new Set(tops).size, tops.length, "no two editions share a top: " + tops.join(", "));
  assert.equal(new Set(Object.values(phones)).size, Object.keys(prices).length, "every tier has its own phone top (gallery and buy column classes)");
});
