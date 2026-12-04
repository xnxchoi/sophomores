import assert from "node:assert/strict";
import { test } from "node:test";
import { previewRefundPolicy, previewRefundReplacement } from "../../../scripts/seed-preview-commerce";

test("preview refund copy uses the current Part I cutoff and stays labelled as test text", () => {
  const policy = (start: unknown) => previewRefundPolicy("2026-12-04", start).sections[0]!;
  const editionI = policy("2026-12-18T11:30:00.000Z");
  assert.equal(editionI.heading, "Preview test text, not final policy");
  assert.match(editionI.paragraphs[0]!, /12월 15일.*20:30/);
  assert.match(policy("2026-12-19T12:45:00.000Z").paragraphs[0]!, /12월 16일.*21:45/);
  assert.doesNotMatch(policy(undefined).paragraphs[0]!, /\d+월|\d+:\d+/);
});

test("reseed refreshes a prior generated deadline without replacing edited refund copy", () => {
  const effectiveDate = "2026-12-04";
  const legacy = { effectiveDate, sections: [{ heading: "Preview test text, not final policy", paragraphs: ["Old draft"] }] };
  const first = previewRefundReplacement(legacy, legacy, "2026-12-18T11:30:00.000Z");
  assert.ok(first);
  const shiftedStart = "2026-12-19T12:45:00.000Z";
  const shifted = previewRefundReplacement(first, legacy, shiftedStart);
  assert.deepEqual(shifted, previewRefundPolicy(effectiveDate, shiftedStart));
  assert.ok(shifted);
  assert.deepEqual(previewRefundReplacement(shifted, legacy, undefined), previewRefundPolicy(effectiveDate, undefined));
  assert.equal(previewRefundReplacement(shifted, legacy, shiftedStart), undefined);
  const edited = { ...first, sections: [{ ...first.sections[0]!, paragraphs: [...first.sections[0]!.paragraphs, "Staff edit"] }] };
  assert.equal(previewRefundReplacement(edited, legacy, shiftedStart), undefined);
});
