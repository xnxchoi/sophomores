import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: the order timeline's block is wrapped in MorphHeight. Mounting must not tween the height from "auto" (the
// first measurement is the mount size); a later measurement still eases the height. Layout itself is not checked here.
test("MorphHeight leaves mount at auto and eases only on a later measurement", async (t) => {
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
  assert.equal(typeof trigger, "function", "a ResizeObserver is attached on mount");
  const heightOf = () => box().style.height;

  // First measurement: mount size. No pixel height is set, so there is nothing to tween from "auto".
  await act(async () => { trigger?.(48); });
  // Give any tween time to run to its end before reading the height.
  await new Promise((resolve) => setTimeout(resolve, 600));
  assert.equal(/px$/.test(heightOf()), false, "first measurement does not set a pixel height");

  // A later measurement (content grows) is applied.
  await act(async () => { trigger?.(96); });
  let applied = false;
  for (let i = 0; i < 50 && !applied; i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
    applied = /px$/.test(heightOf());
  }
  await act(async () => { root.unmount(); });
  assert.equal(applied, true, "a later measurement sets a pixel height");
});
