import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";

// Narrow: the edition's sections come from its Payload rows (page.sections) when it has any, else from its tier's
// default composition; the reader drops a row it cannot read (owner, 6 Dec: each edition's sections CMS-editable).
test("sections: the CMS rows win, the tier default fills in, a bad row drops out", async (t) => {
  const dom = new JSDOM("<!doctype html><body><div id=\"root\"></div></body>", { url: "https://shop.preview.sophomores.co", pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const w = dom.window;
  const globals: Record<string, unknown> = {
    window: w, self: w, document: w.document, navigator: w.navigator, HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node,
    Event: w.Event, MutationObserver: w.MutationObserver, requestAnimationFrame: w.requestAnimationFrame.bind(w),
    cancelAnimationFrame: w.cancelAnimationFrame.bind(w), getComputedStyle: w.getComputedStyle.bind(w),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} }, IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key));
  }
  const { createElement, act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { EnglishMessages } = await import("../../fixtures/english-messages");
  const { EditionSections } = await import("@/components/commerce/osklen-product/edition-sections");
  const { readProductPageContent } = await import("@/components/commerce/product-page/_shared/content");

  const labels = async (props: Record<string, unknown>) => {
    const container = w.document.createElement("div");
    w.document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(createElement(EnglishMessages, null, createElement(EditionSections as never, props as never))); });
    const out = [...container.querySelectorAll("section")].map((section) => section.getAttribute("aria-label"));
    const images = [...container.querySelectorAll("img")].map((image) => image.getAttribute("src"));
    const text = container.textContent ?? "";
    await act(async () => { root.unmount(); });
    return { out, images, text };
  };
  const photos = [{ url: "https://images.example.test/p1.jpg", alt: "" }];

  // No rows: Premium's default composition opens on the metal plate.
  const fallback = await labels({ kind: "premium", photos, ticketName: null, sections: [] });
  assert.equal(fallback.out[0], "The metal membership plate");
  assert.equal(fallback.out.length, 5);

  // Rows from the CMS (a Payload document as the reader gets it): their order, their text, their photograph.
  const doc = { page: { sections: [
    { id: "a", blockType: "edition-section", kind: "ticket", title: "Edition I", body: "Admits two." },
    { id: "b", blockType: "edition-section", kind: "plate", title: "Steel", body: "Brushed.", image: { url: "https://images.example.test/own.jpg", alt: "" } },
    { id: "c", blockType: "edition-section", kind: "nonsense", title: "dropped" },
    { id: "d", blockType: "edition-section", kind: "blend" },
  ] } };
  const content = readProductPageContent(doc);
  assert.deepEqual(content.sections.map((row) => row.kind), ["ticket", "plate", "blend"], "a row with an unknown kind is dropped");
  const cms = await labels({ kind: "premium", photos, ticketName: "Sophomores Edition I", sections: content.sections });
  assert.deepEqual(cms.out, ["Edition I", "Steel", "[Placeholder] The private blend"], "CMS order and titles; an empty title takes the catalogue's");
  assert.ok(cms.text.includes("Admits two."), "the CMS text replaces the catalogue's");
  assert.ok(cms.images.includes("https://images.example.test/p1.jpg"), "a row without a photograph takes the product's");

  // A section's own photograph shows on exactly the kinds whose admin field offers it; the others would ignore an upload.
  const { ProductPageFields } = await import("@/payload/collections/product-page-fields");
  const find = (fields: unknown[]): Record<string, unknown> | undefined => {
    for (const field of fields as Record<string, unknown>[]) {
      if (field.slug === "edition-section") return (field.fields as Record<string, unknown>[]).find((inner) => inner.name === "image");
      for (const key of ["fields", "blocks", "tabs"]) {
        const found = Array.isArray(field[key]) ? find(field[key] as unknown[]) : undefined;
        if (found) return found;
      }
    }
  };
  const imageField = find(ProductPageFields as unknown[]) as { admin: { condition: (data: unknown, sibling: { kind: string }) => boolean } } | undefined;
  assert.ok(imageField, "the section's photograph field is found");
  const own = { url: "https://images.example.test/own.jpg", alt: "" };
  const kinds = ["cover", "yearbook", "membership", "ticket", "blend", "plate", "custom"] as const;
  for (const kind of kinds) {
    const shown = (await labels({ kind: "personal", photos: [], ticketName: null, sections: [{ kind, image: own }] })).images.includes(own.url);
    assert.equal(imageField.admin.condition({}, { kind }), shown, `${kind}: the photograph field is offered exactly when the section draws it`);
  }

  // The ticket default names the event from the CMS.
  const ticket = await labels({ kind: "personal", photos, ticketName: "Sophomores Edition I", sections: readProductPageContent({ page: { sections: [{ kind: "ticket" }] } }).sections });
  assert.ok(ticket.text.includes("Sophomores Edition I"), "the default ticket line names the event");
});
