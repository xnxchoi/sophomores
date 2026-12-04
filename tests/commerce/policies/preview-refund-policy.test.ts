import assert from "node:assert/strict";
import { test } from "node:test";
import { previewRefundPolicy } from "../../../scripts/seed-preview-commerce";

test("preview refund copy uses the current Part I cutoff and stays labelled as test text", () => {
  const policy = (start: unknown) => previewRefundPolicy("2026-12-04", start).sections[0]!;
  const editionI = policy("2026-12-18T11:30:00.000Z");
  assert.equal(editionI.heading, "Preview test text, not final policy");
  assert.match(editionI.paragraphs[0]!, /12월 15일.*20:30/);
  assert.match(policy("2026-12-19T12:45:00.000Z").paragraphs[0]!, /12월 16일.*21:45/);
  assert.doesNotMatch(policy(undefined).paragraphs[0]!, /\d+월|\d+:\d+/);
});
