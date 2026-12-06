import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { editionBoxCopy, editionBoxLines } from "@/components/commerce/osklen-product/_shared/edition-box";
import { resolveEditionRule } from "@/lib/commerce/edition-rules";

// Narrow: what each edition puts in the box follows its kind and recorded entitlements (owner's facts, 6 Dec).
const lines = (kind: string) => {
  const rule = resolveEditionRule(kind, { "book-only": 35_000, personal: 82_000, premium: 329_000, privee: 189_000, "sur-mesure": 399_000 }[kind]!);
  assert.ok(rule, kind);
  return editionBoxLines({ editionKind: rule.editionKind, editionEntitlements: rule.editionEntitlements });
};

test("book only is the book alone", () => assert.deepEqual(lines("book-only"), ["book"]));
test("personnelle adds the personalised cover, yearbook place and slot, and membership", () =>
  assert.deepEqual(lines("personal"), ["book", "personalCover", "yearbook", "yearbookSlot", "membership"]));
test("premium adds the metal membership plate to the personnelle contents", () =>
  assert.deepEqual(lines("premium"), ["book", "personalCover", "yearbook", "yearbookSlot", "membership", "plate"]));
test("privée adds its private blend, sur mesure its customised card", () => {
  assert.deepEqual(lines("privee").slice(-1), ["blend"]);
  assert.deepEqual(lines("sur-mesure").slice(-1), ["customCard"]);
});

test("every box line has its copy key in both catalogues, with the same structure", () => {
  const en = JSON.parse(readFileSync("messages/en.json", "utf8")).Customer.components_commerce_book_offer;
  const ko = JSON.parse(readFileSync("messages/ko.json", "utf8")).Customer.components_commerce_book_offer;
  for (const key of Object.values(editionBoxCopy)) {
    assert.equal(typeof en[key], "string", key);
    assert.ok(key in ko, key);
  }
  assert.deepEqual(Object.keys(en), Object.keys(ko));
});
