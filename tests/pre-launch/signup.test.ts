import assert from "node:assert/strict";
import test from "node:test";
import { confirmPreLaunchMessages } from "../../src/lib/pre-launch/message-confirmation.server";
import { koreanMobileE164, recordSignup, signupInput } from "../../src/lib/pre-launch/signup.server";
import { preLaunchConsentVersion, preLaunchMessageConsentVersion } from "../../src/payload/globals/pre-launch-form";

const questions = [{ key: "working-on", label: "What are you working on right now?", placeholder: "", required: false }];
function store() {
  const rows: Array<Record<string, unknown>> = [];
  return {
    rows,
    db: { updateOne: async () => null },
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

test("message consent is a separate opt-in: off unless ticked, and kept with its time and text version", async () => {
  const db = store();
  const now = new Date("2026-11-30T09:00:00Z");
  const quiet = signupInput.parse({ email: "quiet@example.com", answers: [], locale: "ko", consent: true });
  assert.equal(quiet.messageConsent, false, "unticked by default");
  await recordSignup(db as never, quiet, questions, { now, checkPhone: async () => false });
  assert.equal(db.rows[0].messageConsent, false);
  assert.equal(db.rows[0].messageConsentAt, undefined);
  assert.equal(db.rows[0].messageConsentVersion, undefined);
  const optedIn = signupInput.parse({ email: "news@example.com", answers: [], locale: "ko", consent: true, messageConsent: true });
  const sent: string[] = [];
  const sendConfirmation = async ({ token }: { token: string }) => { sent.push(token); };
  await recordSignup(db as never, optedIn, questions, { now, checkPhone: async () => false, sendConfirmation });
  await recordSignup(db as never, optedIn, questions, { now, checkPhone: async () => false, sendConfirmation });
  assert.equal(sent.length, 1);
  assert.equal(db.rows[1].messageConsent, false);
  assert.notEqual(db.rows[1].messageConfirmationHash, sent[0]);
  const adapter = { findOne: async () => db.rows[1], updateOne: async ({ where, data, options }: Parameters<Parameters<typeof confirmPreLaunchMessages>[0]["updateOne"]>[0]) => {
    assert.deepEqual(options, { atomic: true });
    const predicates = where?.and ?? [];
    const hash = predicates[0]?.messageConfirmationHash;
    const expires = predicates[1]?.messageConfirmationExpiresAt;
    assert.ok(hash && !Array.isArray(hash) && expires && !Array.isArray(expires));
    const row = db.rows[1];
    if (row.messageConfirmationHash !== hash.equals ||
        String(row.messageConfirmationExpiresAt) <= String(expires.greater_than) ||
        row.messageConfirmedAt || row.email !== (predicates[3]!.email as { equals: string }).equals ||
        row.messageConfirmationEmail !== (predicates[4]!.messageConfirmationEmail as { equals: string }).equals) return null;
    Object.assign(row, data);
    return row;
  } } as unknown as Parameters<typeof confirmPreLaunchMessages>[0];
  assert.equal(await confirmPreLaunchMessages(adapter, sent[0], new Date(now.getTime() + 86_400_000)), false);
  db.rows[1].email = "changed@example.com";
  assert.equal(await confirmPreLaunchMessages(adapter, sent[0], now), false);
  db.rows[1].email = optedIn.email;
  assert.equal(await confirmPreLaunchMessages(adapter, sent[0], now), true);
  assert.equal(await confirmPreLaunchMessages(adapter, sent[0], now), false);
  assert.equal(db.rows[1].messageConsent, true);
  assert.equal(db.rows[1].messageConfirmedAt, now.toISOString());
  assert.equal(db.rows[1].messageConsentAt, now.toISOString());
  assert.equal(db.rows[1].messageConsentVersion, preLaunchMessageConsentVersion);
  assert.equal(db.rows[1].consentVersion, preLaunchConsentVersion, "the privacy consent is recorded on its own");
});
