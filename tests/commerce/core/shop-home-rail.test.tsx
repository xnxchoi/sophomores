import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: /shop lists every published edition on Osklen's rail, and no old plain-line list follows it (owner, 6 Dec).
test("the shop home rail holds all five editions and no plain-line list", async (t) => {
  const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const w = dom.window;
  const globals: Record<string, unknown> = {
    window: w, self: w, document: w.document, navigator: w.navigator, HTMLElement: w.HTMLElement, HTMLInputElement: w.HTMLInputElement,
    HTMLButtonElement: w.HTMLButtonElement, HTMLAnchorElement: w.HTMLAnchorElement, Element: w.Element, Node: w.Node, Event: w.Event,
    MutationObserver: w.MutationObserver, requestAnimationFrame: w.requestAnimationFrame.bind(w),
    cancelAnimationFrame: w.cancelAnimationFrame.bind(w), getComputedStyle: w.getComputedStyle.bind(w),
    CSS: { escape: (value: string) => value },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }

  // Imported after the DOM globals exist, so motion and the rail detect a browser environment when they load.
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { EnglishMessages } = await import("../../fixtures/english-messages");
  const { Storefront } = await import("@/components/commerce/storefront/storefront");
  const { readProductPageContent } = await import("@/components/commerce/product-page/_shared/content");

  const names = ["Book only", "édition personnelle", "Premium", "édition privée", "édition sur mesure"];
  const prices = [35000, 82000, 329000, 189000, 399000];
  const shop = { status: "displayable", products: names.map((title, index) => ({
    product: { productID: "edition-" + index, title, description: "", images: [] },
    offer: { priceKRW: prices[index], availableQuantity: 5, editionEntitlements: {} },
  })) } as unknown as Parameters<typeof Storefront>[0]["shop"];

  const container = w.document.getElementById("root")!;
  const root = createRoot(container);
  await act(async () => {
    // Each edition has a stage photograph and no product images: the card must still show a photograph (as the PDP does).
    const contents = Object.fromEntries(names.map((_, index) => [
      "edition-" + index, { ...readProductPageContent(null), stageArt: { url: "https://images.example.test/edition-" + index + ".jpg", alt: "" } },
    ]));
    root.render(createElement(EnglishMessages, null, createElement(Storefront, { shop, contents })));
  });
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 60)); });

  const section = w.document.querySelector("section[aria-labelledby='storefront-editions']");
  assert.ok(section, "the editions section renders");
  const lists = section.querySelectorAll("ul[role='list']");
  assert.equal(lists.length, 1, "the editions sit on one rail; no plain-line list follows it");
  // Rail items are the snap-start cards; the plain lines that used to follow carry no snap-start.
  assert.equal(lists[0].querySelectorAll(":scope > li.snap-start").length, names.length, "every edition is a rail card");
  const cardsWithPhoto = lists[0].querySelectorAll(":scope > li.snap-start img").length;
  assert.equal(cardsWithPhoto, names.length, "every rail card shows its photograph, not an empty plate");

  await act(async () => { root.unmount(); });
});
