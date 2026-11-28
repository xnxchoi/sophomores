import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createLocalReq } from "payload";
import { keccak256 } from "viem";
import { up, down } from "@/payload/migrations/20261128_120000_ticket_email_evidence";
import { withCommerceWrite } from "@/lib/commerce/access";
import { inPaymentTransaction } from "@/lib/commerce/_shared/transaction";
import { recordMemberWallet } from "@/lib/commerce/keys/member-wallet";
import type { KeyGrantAdapter } from "@/lib/commerce/keys/contracts";
import { deliverGrantedTicketEmail, dispatchKeyGrants, reconcileKeyGrants } from "@/lib/commerce/keys/worker";
import type { TicketEmailTransport } from "@/lib/commerce/keys/ticket-email-contract";
import { loadWalletConfig, predictMemberSafe } from "@/lib/member-auth/wallet/safe";
import { isolateTransport, openProofDatabase, seedConfiguredAttempt } from "../core/payment-postgres-fixture";
import { proofTargets } from "../../support/proof-ports.mjs";

test("real PostgreSQL preserves the flag-off grant and fences one explicit email recovery", {
  skip: process.env.AMW_TICKET_EMAIL_DATABASE_TESTS !== "1", timeout: 120_000,
}, async t => {
  const target = proofTargets.ticketEmail;
  isolateTransport(t, target.port);
  const db = await openProofDatabase(true, new Set(), target);
  t.after(db.close);
  // Push supplies the disposable base schema only. Exercise the shipped DDL
  // against it, including the rollback guard once evidence exists.
  const migration = { db: db.adapter.drizzle, payload: db.payload, req: await createLocalReq({}, db.payload) };
  await db.adapter.drizzle.transaction(tx => down({ ...migration, db: tx }));
  await up(migration);
  const lock = `0x${"a".repeat(40)}`;
  const memberLock = `0x${"b".repeat(40)}`;
  const hash = keccak256("0x02");
  const env = { MEMBER_WALLET_CHAIN_ID: "84532", MEMBER_WALLET_OWNER_ADDRESS: `0x${"1".repeat(40)}` };
  for (const [key, value] of Object.entries({ ...env, UNLOCK_TICKET_EMAIL_ENABLED: "0" })) {
    const previous = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
  const f = await seedConfiguredAttempt(db.payload, undefined, { chainID: 84532, lock, memberLock });
  const { payload } = db;
  const config = loadWalletConfig(env);
  assert.ok(config);
  const { safeAddress: recipient } = await predictMemberSafe(config, f.customerID);
  const req = await createLocalReq({ user: f.user }, payload);
  assert.equal(await inPaymentTransaction(req, () => recordMemberWallet(req, f.customerID, env)), "recorded");

  const order = randomUUID(), admission = randomUUID();
  // Seed ledger identities; exercise all transitions and email evidence through real Local API hooks.
  await payload.db.create({ collection: "orders", customID: order, data: {
    customer: f.customerID, commerceVersion: "commerce-v1", commerceAttemptID: f.transactionID, commerceSnapshot: f.snapshot,
    currency: "KRW", amount: f.snapshot.totalAmount, status: "processing", transactions: [f.transactionID],
  } });
  await payload.db.updateOne({ collection: "transactions", id: f.transactionID, data: { order, status: "succeeded" } });
  await payload.db.create({ collection: "commerce-admissions", customID: admission, data: {
    orderUnitKey: `${order}:1`, unit: 1, order, transaction: f.transactionID, event: f.eventID, buyer: f.customerID,
    status: "available", ticketTier: "guest", ticketTarget: { chainID: 84532, lock },
  } });
  const intent = await withCommerceWrite(req, () => payload.create({ collection: "commerce-key-grant-intents", overrideAccess: true, req, data: {
    operationKey: `unlock-grant:v1:${order}:1`, order, payment: f.transactionID, entitlement: admission,
    beneficiaryUser: f.customerID, recipientMode: "member_safe", state: "awaiting_wallet", purpose: "primary", attempts: 0,
  } }));
  await withCommerceWrite(req, () => payload.update({ collection: "commerce-key-grant-intents", id: intent.id, overrideAccess: true, req, data: {
    state: "pending", target: { chainID: 84532, lock, ticketTier: "guest", recipient },
  } }));
  let broadcasts = 0;
  const adapter: KeyGrantAdapter = {
    signer: `eip155:84532:0x${"1".repeat(40)}`,
    prepare: async ({ nonceFloor }) => ({ kind: "prepared", txHash: hash, raw: "0x02", nonce: nonceFloor,
      fee: { maxFeePerGas: "100", maxPriorityFeePerGas: "10" } }),
    broadcast: async () => { broadcasts++; return { kind: "submitted" }; },
    reconcile: async () => ({ kind: "confirmed", tokenID: "7" }),
    prepareReplacement: async () => { throw new Error("unexpected replacement"); },
    rebroadcast: async () => { throw new Error("unexpected rebroadcast"); },
    release() {},
  };
  const reads = () => payload.findByID({ collection: "commerce-key-grant-intents", id: intent.id, overrideAccess: true, depth: 0 });
  assert.equal(await dispatchKeyGrants({ payload, adapter }), 1);
  assert.equal(await reconcileKeyGrants({ payload, adapter }), 1);
  assert.equal((await reads()).state, "granted");
  assert.equal((await reads()).ticketEmail ?? null, null);
  let post = 0;
  const transport: TicketEmailTransport = async request => {
    if (request.method === "PUT") return { status: 200, body: { result: request.body.users, error: [] } };
    if (++post === 1) return { status: 404, body: { message: "No key found for lock and keyId" } };
    return { status: 200, body: { sent: true } };
  };
  const deliver = (action: "initial" | "resend") => deliverGrantedTicketEmail({ payload, intentID: intent.id, transport,
    action, keyStillHeld: async () => true, log() {} });
  assert.equal(await deliver("initial"), "skipped");
  assert.equal(post, 0);
  delete process.env.UNLOCK_TICKET_EMAIL_ENABLED;
  assert.equal(await deliver("initial"), "not_sent");
  const recovery = await Promise.all([deliver("resend"), deliver("resend")]);
  assert.deepEqual([...recovery].sort(), ["accepted", "skipped"]);
  assert.equal(post, 2);
  assert.equal(await dispatchKeyGrants({ payload, adapter }), 0);
  assert.equal(broadcasts, 1);
  const stored = await reads();
  assert.equal(stored.state, "granted");
  assert.deepEqual(stored.ticketEmail, { recipient, attempts: 2, metadata: "accepted", delivery: "accepted" });
  const evidenceOnly = JSON.stringify(stored.ticketEmail);
  assert.equal(evidenceOnly.includes("@"), false);
  await assert.rejects(db.adapter.drizzle.transaction(tx => down({ ...migration, db: tx })), error => {
    const cause = error instanceof Error ? error.cause : null;
    return cause instanceof Error && cause.message === "Cannot drop recorded ticket email evidence";
  });
  assert.deepEqual((await reads()).ticketEmail, stored.ticketEmail);
});
