import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow behavioural pin for saved addresses: focus inside the editor is lost to a conceal (hide, then pagehide: a second
// conceal must not drop the restore), and it returns to the list only once the page guard has lifted inert. Modelled here
// by a wrapper that carries inert and data-concealed the way PrivatePageGuard sets them.
test("saved addresses returns focus to the list after a repeated conceal, once inert is lifted", async (t) => {
  const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const w = dom.window;
  const globals: Record<string, unknown> = {
    window: w, document: w.document, navigator: w.navigator, HTMLElement: w.HTMLElement, HTMLInputElement: w.HTMLInputElement,
    HTMLButtonElement: w.HTMLButtonElement, HTMLFormElement: w.HTMLFormElement, Element: w.Element, Node: w.Node, Event: w.Event,
    KeyboardEvent: w.KeyboardEvent, MouseEvent: w.MouseEvent, MutationObserver: w.MutationObserver,
    requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w),
    getComputedStyle: w.getComputedStyle.bind(w), CSS: { escape: (value: string) => value },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }

  const address = (id: string, name: string) => ({
    id, country: "KR", recipientName: name, phone: "010-1234-5678", postalCode: "04524",
    addressLine1: "Seoul road 1", isDefault: id === "a", updatedAt: "2026-12-01T00:00:00.000Z",
  });
  t.mock.method(globalThis, "fetch", async () => new Response(
    JSON.stringify({ docs: [address("a", "Kim"), address("b", "Lee")] }), { status: 200, headers: { "content-type": "application/json" } }));

  // Imported after the DOM globals exist, so the libraries detect a browser environment when they load.
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { EnglishMessages } = await import("../../fixtures/english-messages");
  const { SavedAddresses } = await import("@/app/(site)/me/settings/addresses/page.client");
  const container = w.document.getElementById("root")!;
  const guard = w.document.createElement("div");
  guard.id = "guard";
  container.appendChild(guard);
  const root = createRoot(guard);
  await act(async () => {
    root.render(createElement(EnglishMessages, null, createElement(SavedAddresses, { principal: "member-1" })));
  });
  const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const settle = async () => { await act(async () => { await pause(60); }); };
  const list = () => w.document.querySelector<HTMLElement>("[data-address-fallback]");
  const setVisibility = (state: "visible" | "hidden") => {
    Object.defineProperty(w.document, "visibilityState", { value: state, configurable: true });
  };
  await settle();
  assert.ok(list(), "the list is read and shown");

  // Open the editor for the first address; focus goes into its first field.
  const edit = w.document.querySelector<HTMLButtonElement>("[data-address-trigger='a']");
  assert.ok(edit, "the first row has an Edit control");
  await act(async () => { edit.click(); });
  await settle();
  const editor = w.document.querySelector("form");
  assert.ok(editor?.contains(w.document.activeElement), "focus is inside the editor");

  // Conceal, twice: the page hides, then pagehide fires. The guard inerts the wrapper as it does for a hidden page.
  setVisibility("hidden");
  await act(async () => { w.document.dispatchEvent(new w.Event("visibilitychange")); });
  guard.setAttribute("data-concealed", "");
  guard.setAttribute("inert", "");
  await act(async () => { w.dispatchEvent(new w.Event("pagehide")); });
  await settle();
  assert.equal(w.document.querySelector("form"), null, "the editor is discarded");

  // Reveal while the wrapper is still inert: the list reads again, but focus must wait for the guard.
  setVisibility("visible");
  await act(async () => { w.document.dispatchEvent(new w.Event("visibilitychange")); });
  await settle();
  assert.ok(list(), "the list is read again");
  assert.equal(w.document.activeElement === list(), false, "focus does not land on the list while it is inert");

  // The guard lifts inert: focus now returns to the list.
  guard.removeAttribute("inert");
  guard.removeAttribute("data-concealed");
  await settle();
  assert.equal(w.document.activeElement === list(), true, "focus returns to the list once it is interactive");

  await act(async () => { root.unmount(); });
});
