import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: the order timeline's block is wrapped in MorphHeight. The first measured height is a snap (the baseline); a later
// change eases from it. Layout itself is not checked here.
test("MorphHeight snaps its baseline and eases later changes", async (t) => {
  const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const globals: Record<string, unknown> = {
    window: dom.window, document: dom.window.document, navigator: dom.window.navigator, HTMLElement: dom.window.HTMLElement,
    Element: dom.window.Element, Node: dom.window.Node, MutationObserver: dom.window.MutationObserver,
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window), cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window), IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }

  let trigger: ((blockSize: number) => void) | undefined;
  class FakeObserver {
    constructor(callback: (entries: { borderBoxSize: { blockSize: number }[] }[]) => void) {
      trigger = (blockSize) => callback([{ borderBoxSize: [{ blockSize }] }]);
    }
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  Object.defineProperty(globalThis, "ResizeObserver", { value: FakeObserver, configurable: true, writable: true });
  t.after(() => Reflect.deleteProperty(globalThis, "ResizeObserver"));

  // Imported after the DOM globals exist, so motion detects a browser-like environment when it loads.
  const { MorphHeight } = await import("@/components/core/MorphHeight/MorphHeight");
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.window.document.getElementById("root")!);
  await act(async () => { root.render(createElement(MorphHeight, null, createElement("p", null, "shipping"))); });

  const box = () => dom.window.document.querySelector<HTMLElement>("#root > div") as HTMLElement;
  const heightOf = () => box().style.height;
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  assert.equal(typeof trigger, "function", "a ResizeObserver is attached on mount");

  // The first measurement is a baseline: applied as a snap, so it is final well inside one normal duration (0.35 s).
  await act(async () => { trigger?.(48); });
  await pause(50);
  assert.equal(heightOf(), "48px", "the baseline is applied at once, not eased");

  // A later measurement eases from the baseline: still in flight 50 ms in, and it reaches its target.
  await act(async () => { trigger?.(96); });
  await pause(50);
  assert.notEqual(heightOf(), "96px", "a later change is eased, not snapped");
  let settled = false;
  for (let i = 0; i < 60 && !settled; i++) {
    await pause(20);
    settled = heightOf() === "96px";
  }
  assert.equal(settled, true, "the eased change reaches its measured height");
  await act(async () => { root.unmount(); });
});
