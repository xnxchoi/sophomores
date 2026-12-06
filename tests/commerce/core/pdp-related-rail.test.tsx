import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: the Osklen product page lists every other edition on its rail, with the photograph that edition's own page shows
// (its images, else its stage art); no plain-line list follows it (owner, 6 Dec).
test("the product page's other editions are all rail cards with photographs", async (t) => {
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

  const empty = readProductPageContent(null);
  const staged = (id: string) => ({ ...empty, stageArt: { url: "https://images.example.test/" + id + ".jpg", alt: "" } });
  // Three other editions: one with its own image, two with stage art only (no product images): all must be photographed cards.
  const related = [
    { productID: "b", title: "B", images: [{ image: { url: "https://images.example.test/b-own.jpg", alt: "" } }], content: empty, priceKRW: 82000, soldOut: false },
    { productID: "c", title: "C", images: [], content: staged("c"), priceKRW: 189000, soldOut: false },
    { productID: "d", title: "D", images: [], content: staged("d"), priceKRW: 329000, soldOut: false },
  ];
  const product = { productID: "a", title: "A", description: "", images: [], maximumPerPerson: null } as never;
  const offer = { productID: "a", priceKRW: 35000, availableQuantity: 5, maximumQuantity: 5, editionKind: "book-only",
    editionEntitlements: { membershipSignet: false, freeLaunchTicket: false, privateBlend: false, cardCustomization: false } } as never;

  const root = createRoot(w.document.getElementById("root")!);
  await act(async () => {
    root.render(createElement(EnglishMessages, null, createElement(OsklenProductPage, { product, offer, content: empty, related, ticketName: null })));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)); });

  const section = w.document.querySelector("section[aria-labelledby='more-editions']");
  assert.ok(section, "the other-editions section renders");
  const lists = section.querySelectorAll("ul[role='list']");
  assert.equal(lists.length, 1, "one rail; no plain-line list follows it");
  assert.equal(lists[0].querySelectorAll(":scope > li.snap-start").length, related.length, "every other edition is a rail card");
  assert.equal(lists[0].querySelectorAll(":scope > li.snap-start img").length, related.length, "every card shows its photograph");

  await act(async () => { root.unmount(); });
});
