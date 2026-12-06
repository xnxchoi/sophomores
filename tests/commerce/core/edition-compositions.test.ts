import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { editionSections } from "@/components/commerce/osklen-product/_shared/edition-sections";

// Narrow: each tier has its own composition (order), book only keeps the plain page, and the copy exists in both catalogues.
test("book only has no extra sections", () => assert.deepEqual(editionSections("book-only"), []));

test("each tier opens on its own section, so no two tiers share an order", () => {
  const orders = ["personal", "privee", "premium", "sur-mesure"].map((kind) => editionSections(kind as "personal").join(">"));
  assert.equal(new Set(orders).size, orders.length, orders.join(" | "));
  assert.equal(editionSections("privee")[0], "blend");
  assert.equal(editionSections("premium")[0], "plate");
  assert.equal(editionSections("sur-mesure")[0], "custom");
  assert.equal(editionSections("personal")[0], "cover");
});

test("every higher tier keeps the personnelle things after its own section", () => {
  const personal = editionSections("personal");
  for (const kind of ["privee", "premium", "sur-mesure"] as const) {
    assert.deepEqual(editionSections(kind).slice(1), personal, kind);
  }
});

test("the section copy exists in both catalogues with the same structure", () => {
  const en = JSON.parse(readFileSync("messages/en.json", "utf8")).Customer.components_commerce_book_offer;
  const ko = JSON.parse(readFileSync("messages/ko.json", "utf8")).Customer.components_commerce_book_offer;
  for (const key of Object.keys(en).filter((k) => k.startsWith("section"))) assert.ok(key in ko, key);
  assert.deepEqual(Object.keys(en), Object.keys(ko));
});
