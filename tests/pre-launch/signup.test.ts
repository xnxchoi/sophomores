import assert from "node:assert/strict";
import test from "node:test";
import { koreanMobileE164, recordSignup, signupInput } from "../../src/lib/pre-launch/signup.server";

const questions = [{ key: "working-on", label: "What are you working on right now?", placeholder: "", required: false }];
function store() {
  const rows: Array<Record<string, unknown>> = [];
  return {
    rows,
    find: async ({ where }: { where: { or: Array<Record<string, { equals: string }>> } }) => {
      const hit = rows.filter((row) => where.or.some((clause) => Object.entries(clause).every(([field, { equals }]) => row[field] === equals)));
      return { totalDocs: hit.length, docs: hit };
    },
    create: async ({ data }: { data: Record<string, unknown> }) => { rows.push(data); return data; }
  };
}

test("a sign-up is stored once, quietly, with its question text; an unproven phone is never kept", async () => {
  const db = store();
  const input = signupInput.parse({ email: " New@Example.com ", phone: "010-1234-5678", answers: [{ key: "working-on", answer: "A shop" },
    { key: "unknown", answer: "dropped" }], locale: "ko", consent: true });
  const now = new Date("2026-11-29T13:00:00Z");
  assert.equal(await recordSignup(db as never, input, questions, { now, checkPhone: async () => false }), "recorded");
  assert.equal(db.rows.length, 1);
  assert.equal(db.rows[0].email, "new@example.com");
  assert.equal(db.rows[0].phone, undefined, "no phone without a verified code");
  assert.deepEqual(db.rows[0].answers, [{ key: "working-on", question: "What are you working on right now?", answer: "A shop" }]);
  // The same email again: same answer, no second row (no account-existence disclosure).
  assert.equal(await recordSignup(db as never, input, questions, { now, checkPhone: async () => false }), "recorded");
  assert.equal(db.rows.length, 1);
  // A verified phone is kept in E.164 with its time.
  const verified = signupInput.parse({ email: "other@example.com", phone: "+82 10 9876 5432", answers: [], locale: "en", consent: true });
  assert.equal(await recordSignup(db as never, verified, questions, { now, checkPhone: async () => true }), "recorded");
  assert.equal(db.rows[1].phone, "+821098765432");
  assert.equal(db.rows[1].phoneVerifiedAt, now.toISOString());
  assert.equal(koreanMobileE164("02-123-4567"), null);
  assert.equal(signupInput.safeParse({ email: "a@b.co", answers: [], locale: "ko", consent: false }).success, false, "consent is required");
});
