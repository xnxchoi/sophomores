import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { runKeyGrantTick } from "@/lib/commerce/keys/grant-catch-up";
import type { KeyGrantAdapter } from "@/lib/commerce/keys/contracts";
import { dispatchKeyGrants, reconcileKeyGrants, deliverGrantedTicketEmail } from "@/lib/commerce/keys/worker";
import { unlockTicketEmailMode, type TicketEmailTransport } from "@/lib/commerce/keys/ticket-email-contract";
import { loadWalletConfig, predictMemberSafe } from "@/lib/member-auth/wallet/safe";
import { commerceSnapshotHash } from "@/lib/commerce/snapshot-hash";
import type { PurchaseSnapshot } from "@/lib/commerce/purchase-snapshot";
import { nativeTransactionFixture, type NativeFaults } from "../core/native-transaction-fixture";
import { fakePayload } from "./support/fake-payload";

const lock = `0x${"a".repeat(40)}`;
const hash = `0x${"c".repeat(64)}`;
const email = "fixture@example.invalid";
const pin = { chainID: 84532, lock, mode: "shared" };
const buyer = "0195a1f2-7c3e-7d4b-9a10-2b3c4d5e6f70";
const env = { UNLOCK_TICKET_EMAIL_ENABLED: undefined, UNLOCK_SEPARATE_GUEST_LOCK_ENABLED: "0", MEMBER_WALLET_CHAIN_ID: "84532",
  MEMBER_WALLET_OWNER_ADDRESS: `0x${"1".repeat(40)}`, MEMBER_WALLET_LOCK_ADDRESS: `0x${"2".repeat(40)}`,
  UNLOCK_SHARED_TICKET_EVENT_ID: "event" };
const snapshotBase = {
  customerID: buyer, cartID: "cart", productID: "offer", releaseID: "offer", eventID: "event",
  productVersion: "1", quantity: 1, currency: "KRW", shippingAmount: 0, orderName: "Fixture",
  shippingAddress: { country: "KR", recipientName: "Fixture", phone: "01012345678", postalCode: "12345", addressLine1: "Fixture" },
};
function configure(t: TestContext) {
  for (const [key, value] of Object.entries(env)) {
    const previous = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
  }
}
async function fixture(tier: "member" | "guest" = "guest", faults: NativeFaults = {}) {
  const config = loadWalletConfig(env);
  assert.ok(config);
  const wallet = await predictMemberSafe(config, buyer);
  const safe = wallet.safeAddress;
  const snapshot = tier === "guest" ? { ...snapshotBase, kind: "guest-ticket-v1", version: 3,
    eventVersion: "1", accountLimit: 2, unitAmount: 100, totalAmount: 100, ticketTarget: pin }
    : { ...snapshotBase, kind: "native-edition-v1", version: 2, editionKind: "personal", editionLabel: "Personal",
      variantID: "variant", variantVersion: "1", optionID: "option", variantTypeID: "edition", editionRuleVersion: 1,
      maximumQuantity: 1, editionEntitlements: { membershipSignet: true, freeLaunchTicket: true },
      termsRevision: "1", disclosureRevision: "1", fulfillmentRevision: "1", benefitRevision: "1",
      unitAmount: 82000, totalAmount: 82000, memberTicketTarget: pin };
  const f = fakePayload([{
    id: "intent", operationKey: tier === "member" ? "unlock-grant:v1:order:1:member-event" : "unlock-grant:v1:order:1",
    entitlement: "adm", state: "pending", attempts: 0, beneficiaryUser: buyer, recipientMode: "member_safe",
    purpose: tier === "member" ? "member-event" : "primary",
    target: { chainID: 84532, lock, recipient: safe, ticketTier: tier, ticketMode: "shared" },
  }], [{ id: "adm", status: "available", buyer, unit: 1, event: "event", ticketTier: tier, ticketTarget: pin }],
  [{ id: "payment", order: "order", customer: buyer, status: "succeeded" }]);
  const frozen = snapshot as PurchaseSnapshot;
  f.rows.orders = [{ ...f.rows.orders[0], customer: buyer, commerceVersion: "commerce-v1", commerceSnapshot: structuredClone(frozen),
    commerceAttemptID: "payment", transactions: ["payment"], amount: frozen.totalAmount, currency: frozen.currency }];
  Object.assign(f.rows.transactions[0], { paymentMethod: "toss", cart: frozen.cartID, amount: frozen.totalAmount, currency: frozen.currency,
    toss: { paymentMode: "live", clientKey: "live_gck_FAKEONLY001", snapshot: structuredClone(frozen), snapshotHash: commerceSnapshotHash(frozen) } });
  f.rows["commerce-events"] = [{ id: "event", checkInAuthority: "unlock-events",
    unlockTicketConfiguration: { version: 1, mode: "shared", chainID: 84532, eventLock: lock,
      guestProductID: tier === "guest" ? "offer" : "other-offer" } }];
  f.rows.users = [{ id: buyer, email, emailVerified: true }];
  f.rows["member-wallets"] = [{ ...wallet, id: "wallet", member: buyer, activeSlot: buyer, status: "active", walletKey: `84532:${safe}` }];
  const sequence: string[] = [];
  let proof: Awaited<ReturnType<KeyGrantAdapter["reconcile"]>> = { kind: "confirmed", tokenID: "7" };
  let now = new Date("2026-11-28T12:00:00Z");
  const adapter: KeyGrantAdapter = {
    signer: `eip155:84532:0x${"1".repeat(40)}`,
    async prepare({ nonceFloor }) {
      sequence.push("prepare");
      return { kind: "prepared", txHash: hash, raw: "0x02", nonce: nonceFloor, fee: { maxFeePerGas: "100", maxPriorityFeePerGas: "10" } };
    },
    async broadcast() { sequence.push("grant"); return { kind: "submitted" }; },
    async reconcile() { sequence.push("chain"); return proof; },
    async prepareReplacement() { throw new Error("unexpected replacement"); },
    async rebroadcast() { throw new Error("unexpected rebroadcast"); },
    release() {},
  };
  const native = await nativeTransactionFixture(faults);
  const deliveryPayload = Object.assign(native.req.payload, f.payload, { db: native.adapter });
  const loseOwnership = () => {
    const sessions = native.adapter.sessions;
    for (const id of Object.keys(sessions)) delete sessions[id];
  };
  const row = f.rows["commerce-key-grant-intents"][0];
  const logs: string[] = [];
  const requests: string[] = [];
  const writer = (reply: () => Promise<{ status: number; body: unknown }>): TicketEmailTransport => async request => {
    requests.push(request.path);
    if (request.method === "POST") return reply();
    return { status: 200, body: { error: [], result: request.body.users } };
  };
  return { ...f, native, deliveryPayload, loseOwnership, safe, row, sequence, requests, logs, writer, adapter,
    setProof(value: typeof proof) { proof = value; },
    clock: () => now.getTime(),
    advance() { now = new Date(now.getTime() + 60 * 60_000); },
    dispatch: (prepareTicketEmail?: Parameters<typeof dispatchKeyGrants>[0]["prepareTicketEmail"], deadline?: number) =>
      dispatchKeyGrants({ payload: f.payload, adapter, now: () => now, prepareTicketEmail, deadline, log: line => logs.push(line) }),
    reconcile: () => reconcileKeyGrants({ payload: f.payload, adapter, now: () => now }),
    deliver: (transport: TicketEmailTransport, action: "initial" | "resend" = "initial", held = true, deadline?: number) =>
      deliverGrantedTicketEmail({ payload: deliveryPayload, intentID: row.id, transport, action,
        keyStillHeld: async () => { sequence.push("owner"); return held; }, now: () => now, deadline, log: line => logs.push(line) }),
  };
}

test("the grant and pre-grant email wait for actual funds, independently of a succeeded TEST payment", async t => {
  configure(t);
  const receipt = { transferConfirmedAt: "2026-11-29T03:00:00.000Z", transferConfirmedBy: "staff" };
  for (const [mode, method, status, evidence, permitted] of [
    ["test", "card", "awaiting-transfer", {}, false],
    ["test", "card", "processing", { transferConfirmedAt: receipt.transferConfirmedAt }, false],
    ["test", "card", "processing", { transferConfirmedBy: receipt.transferConfirmedBy }, false],
    ["test", "card", "processing", { paymentMode: "live" }, false],
    ["test", "card", "processing", receipt, true],
    ["manual", "bank-transfer", "processing", receipt, true],
    ["live", "card", "processing", {}, true],
  ] as const) {
    const f = await fixture();
    const clientKey = mode === "manual" ? "bank-transfer" : `${mode}_gck_FAKEONLY001`;
    Object.assign(f.rows.orders[0], { paymentMode: mode, paymentMethod: method, paymentChannel: clientKey, paymentProvider: method === "bank-transfer" ? "bank-transfer" : "toss", status, ...evidence });
    const payment = f.rows.transactions[0];
    Object.assign(payment, { checkoutMethod: method, toss: { ...payment.toss as object, paymentMode: mode, clientKey } });
    const metadata = async () => { f.sequence.push("metadata"); return "acknowledged" as const; };
    assert.equal(await f.dispatch(metadata), permitted ? 1 : 0);
    assert.equal(await f.dispatch(metadata), 0);
    assert.deepEqual(f.sequence, permitted ? ["metadata", "prepare", "grant"] : []);
  }
});

for (const tier of ["member", "guest"] as const) test(`${tier}: one confirmed grant, initial email and one explicit resend after a proven no-send`, async t => {
  configure(t);
  const f = await fixture(tier);
  const failed = f.writer(async () => ({ status: 404, body: { message: "No key found for lock and keyId" } }));
  const accepted = f.writer(async () => ({ status: 200, body: { sent: true } }));
  assert.equal(await f.dispatch(), 1);
  assert.equal(await f.deliver(failed), "skipped");
  assert.equal(await f.reconcile(), 1);
  assert.equal(await f.deliver(failed), "not_sent");
  assert.equal(await f.deliver(accepted), "skipped");
  assert.equal(await f.deliver(accepted, "resend"), "accepted");
  assert.equal(await f.deliver(accepted, "resend"), "skipped");
  assert.equal(await f.dispatch(), 0);
  assert.deepEqual(f.sequence, ["prepare", "grant", "chain", "owner", "owner", "owner", "owner"]);
  assert.deepEqual(f.requests, ["/v2/api/metadata/users", `/v2/api/ticket/84532/${lock}/7/email`,
    "/v2/api/metadata/users", `/v2/api/ticket/84532/${lock}/7/email`]);
  assert.equal(f.row.state, "granted");
  assert.equal(JSON.stringify(f.row).includes(email), false);
  assert.equal(f.logs.join().includes(email), false);
});

test("off, deadlines, holds and a missing canonical owner proof cause no writes", async t => {
  configure(t);
  const f = await fixture();
  const writer = f.writer(async () => ({ status: 200, body: { sent: true } }));
  await f.dispatch();
  await f.reconcile();
  process.env.UNLOCK_TICKET_EMAIL_ENABLED = "0";
  assert.equal(await f.deliver(writer), "skipped");
  delete process.env.UNLOCK_TICKET_EMAIL_ENABLED;
  assert.equal(await f.deliver(writer, "initial", true, 0), "skipped");
  assert.equal(await f.deliver(writer, "initial", false), "skipped");
  f.rows.transactions[0].commerceReviewHold = true;
  assert.equal(await f.deliver(writer), "skipped");
  assert.deepEqual(f.requests, []);
  assert.equal(f.row.ticketEmail, undefined);
});

test("unknown POST survives replay and cannot authorize a resend or a re-grant", async t => {
  configure(t);
  const f = await fixture();
  const writer = f.writer(async () => { throw new Error(email); });
  await f.dispatch();
  await f.reconcile();
  assert.equal(await f.deliver(writer), "unknown");
  assert.equal(await f.deliver(writer, "resend"), "skipped");
  assert.equal(await f.deliver(writer), "skipped");
  assert.equal(await f.dispatch(), 0);
  assert.equal(f.requests.length, 2);
  assert.equal(f.row.state, "granted");
  assert.equal(f.logs.join().includes(email), false);
});

test("an existing hash is never re-granted before canonical reconciliation proves a revert", async t => {
  configure(t);
  const f = await fixture();
  await f.dispatch();
  f.setProof({ kind: "unknown" });
  await f.reconcile();
  f.advance();
  assert.equal(await f.dispatch(), 0);
  f.setProof({ kind: "definitelyReverted", code: "tx_reverted" });
  assert.equal(await f.reconcile(), 1);
  f.advance();
  assert.equal(await f.dispatch(), 1);
  assert.deepEqual(f.sequence, ["prepare", "grant", "chain", "chain", "prepare", "grant"]);
});

test("ticket email defaults on, and only explicit emergency off disables it", () => {
  assert.equal(unlockTicketEmailMode({}), "default");
  assert.equal(unlockTicketEmailMode({ UNLOCK_TICKET_EMAIL_ENABLED: "" }), "default");
  assert.equal(unlockTicketEmailMode({ UNLOCK_TICKET_EMAIL_ENABLED: "1" }), "default");
  assert.equal(unlockTicketEmailMode({ UNLOCK_TICKET_EMAIL_ENABLED: "0" }), "off");
  assert.equal(unlockTicketEmailMode({ UNLOCK_TICKET_EMAIL_ENABLED: "0", UNLOCK_TICKET_EMAIL_CONSENT_ENABLED: "1" }), "off");
});

test("email budget expiring during the metadata PUT never starts a POST", async t => {
  configure(t);
  const f = await fixture();
  await f.dispatch();
  await f.reconcile();
  const deadline = f.clock() + 1_000;
  const calls: string[] = [];
  const result = await f.deliver(async request => {
    calls.push(request.method);
    if (request.method !== "PUT") throw new Error("unexpected POST");
    f.advance();
    return { status: 200, body: { result: request.body.users, error: [] } };
  }, "initial", true, deadline);
  assert.equal(result, "not_sent");
  assert.deepEqual(calls, ["PUT"]);
  assert.equal(f.row.state, "granted");
});

test("a per-item metadata rejection is not a send, and a lost metadata response cannot authorize recovery", async t => {
  configure(t);
  for (const expect of ["not_sent", "unknown"] as const) {
    const f = await fixture();
    await f.dispatch();
    await f.reconcile();
    let posts = 0;
    const writer: TicketEmailTransport = async request => {
      if (request.method === "POST") {
        posts++;
        return { status: 200, body: { sent: true } };
      }
      if (expect === "unknown") throw new Error(email);
      return { status: 200, body: { result: [], error: [f.safe] } };
    };
    assert.equal(await f.deliver(writer), expect);
    assert.equal(posts, 0);
    if (expect === "unknown") assert.equal(await f.deliver(writer, "resend"), "skipped");
    assert.equal(f.row.state, "granted");
    assert.equal(f.logs.join().includes(email), false);
  }
});

test("attempt, sole linked transaction, frozen snapshot and settled charge must agree", async t => {
  configure(t);
  for (const disagreement of ["attempt", "foreign", "two", "order snapshot", "payment snapshot", "hash", "amount"] as const) {
    const f = await fixture();
    await f.dispatch();
    await f.reconcile();
    const order = f.rows.orders[0];
    const payment = f.rows.transactions[0];
    const toss = payment.toss as { snapshot: { orderName: string }; snapshotHash: string };
    if (disagreement === "attempt") order.commerceAttemptID = "different";
    if (disagreement === "foreign") order.transactions = ["different"];
    if (disagreement === "two") order.transactions = ["payment", "different"];
    if (disagreement === "order snapshot") (order.commerceSnapshot as { orderName: string }).orderName = "Different";
    if (disagreement === "payment snapshot") toss.snapshot.orderName = "Different";
    if (disagreement === "hash") toss.snapshotHash = "0".repeat(64);
    if (disagreement === "amount") payment.amount = 1;
    assert.equal(await f.deliver(f.writer(async () => ({ status: 200, body: { sent: true } }))), "skipped", disagreement);
    assert.deepEqual(f.requests, []);
    assert.equal(f.row.ticketEmail, undefined);
  }
});

test("without positive native claim commit acknowledgement no PUT or POST starts", async t => {
  configure(t);
  const f = await fixture("guest", { commitError: new Error("claim commit acknowledgement lost") });
  await f.dispatch();
  await f.reconcile();
  assert.equal(await f.deliver(f.writer(async () => ({ status: 200, body: { sent: true } }))), "unknown");
  assert.ok(f.native.events.includes("commit"));
  assert.deepEqual(f.requests, []);
  assert.equal(await f.dispatch(), 0);
});

test("an unacknowledged outcome is not returned as accepted", async t => {
  configure(t);
  let commits = 0;
  const f = await fixture("guest", { onQuery(kind) {
    if (kind === "commit" && ++commits === 2) throw new Error("outcome commit acknowledgement lost");
  } });
  await f.dispatch();
  await f.reconcile();
  const transport = f.writer(async () => ({ status: 200, body: { sent: true } }));
  assert.equal(await f.deliver(transport), "unknown");
  assert.equal(await f.deliver(transport, "resend"), "skipped");
  assert.equal(f.requests.length, 2);
  assert.equal(await f.dispatch(), 0);
});

test("ownership lost after PUT prevents POST and leaves no repeatable outcome", async t => {
  configure(t);
  const f = await fixture();
  await f.dispatch();
  await f.reconcile();
  const requests: string[] = [];
  const transport: TicketEmailTransport = async request => {
    requests.push(request.method);
    if (request.method !== "PUT") throw new Error("unexpected POST");
    f.loseOwnership();
    return { status: 200, body: { result: request.body.users, error: [] } };
  };
  assert.equal(await f.deliver(transport), "unknown");
  assert.deepEqual(requests, ["PUT"]);
  assert.equal(await f.deliver(transport, "resend"), "skipped");
  assert.equal(await f.dispatch(), 0);
});


for (const tier of ["member", "guest"] as const) test(`${tier}: the separately authorized metadata step precedes signing, never runs on replay`, async t => {
  configure(t);
  const f = await fixture(tier);
  const prepareTicketEmail: NonNullable<Parameters<typeof dispatchKeyGrants>[0]["prepareTicketEmail"]> = async input => {
    assert.deepEqual(Object.keys(input).sort(), ["attemptID", "intentID", "signal"]);
    assert.equal(input.intentID, f.row.id);
    assert.equal(input.attemptID, f.row.attemptID);
    assert.equal(f.row.state, "submitted");
    assert.equal(f.row.txHash, undefined);
    assert.ok(!input.signal.aborted);
    f.sequence.push("metadata");
    return "acknowledged";
  };
  assert.equal(await f.dispatch(prepareTicketEmail), 1);
  assert.equal(await f.dispatch(prepareTicketEmail), 0);
  assert.deepEqual(f.sequence, ["metadata", "prepare", "grant"]);
});

test("metadata failure is redacted and does not change grant success", async t => {
  configure(t);
  const f = await fixture();
  assert.equal(await f.dispatch(async () => { throw new Error(email); }), 1);
  assert.deepEqual(f.sequence, ["prepare", "grant"]);
  assert.equal(f.row.txHash, hash);
  assert.equal(f.logs.length, 1);
  assert.equal(f.logs[0].includes(email), false);
});

test("emergency-off, refund requests, and non-ticket Signet intents do not reach the metadata port", async t => {
  configure(t);
  const off = await fixture();
  process.env.UNLOCK_TICKET_EMAIL_ENABLED = "0";
  const never = async (): Promise<never> => { assert.fail("unexpected metadata call"); };
  // A thrown assertion would be swallowed as a provider failure; check the log too.
  assert.equal(await off.dispatch(never), 1);
  assert.deepEqual(off.logs, []);
  delete process.env.UNLOCK_TICKET_EMAIL_ENABLED;

  const refunded = await fixture();
  refunded.rows["commerce-reconciliations"].push({ id: "refund", scope: "reconciliation-refund-request:payment" });
  assert.equal(await refunded.dispatch(never), 1);
  assert.deepEqual(refunded.logs, []);

  const signet = await fixture("member");
  Object.assign(signet.row, { purpose: "primary", target: { chainID: 84532, lock: env.MEMBER_WALLET_LOCK_ADDRESS, recipient: signet.safe } });
  assert.equal(await signet.dispatch(never), 1);
  assert.deepEqual(signet.logs, []);
});

test("a grant deadline with no room for metadata does not start metadata I/O", async t => {
  configure(t);
  const f = await fixture();
  assert.equal(await f.dispatch(async () => { assert.fail("unexpected metadata call"); }, f.clock() + 20), 1);
  assert.deepEqual(f.logs, []);
  assert.deepEqual(f.sequence, ["prepare", "grant"]);
});


test("a proven-unsent grant retry never starts a second metadata handoff", async t => {
  configure(t);
  const f = await fixture();
  const prepareTicketEmail = async () => { f.sequence.push("metadata"); return "unconfirmed" as const; };
  f.adapter.prepare = async () => ({ kind: "definitelyNotSent", code: "rpc_unavailable" });
  assert.equal(await f.dispatch(prepareTicketEmail), 1);
  assert.equal(f.row.state, "failed_retryable");
  assert.deepEqual(f.sequence, ["metadata"]);
  f.advance();
  assert.equal(await f.dispatch(prepareTicketEmail), 1);
  assert.deepEqual(f.sequence, ["metadata"]);
});

test("the tick only hands off the allowlisted intent and emergency-off disables an injected writer", async t => {
  configure(t);
  for (const [enabled, admitted] of [[true, true], [false, true], [true, false]] as const) {
    const f = await fixture();
    const result = await runKeyGrantTick({
      payload: f.payload, grant: { ...f.adapter, keyInvalidAtDepth: async () => null },
      acquire: async () => async () => {}, scope: new Set(admitted ? [f.row.id] : []),
      env: { KEY_GRANT_POLYGON_LIVE: "1", UNLOCK_TICKET_EMAIL_ENABLED: enabled ? undefined : "0" },
      now: () => new Date(f.clock()),
      prepareTicketEmail: async () => { f.sequence.push("metadata"); return "acknowledged"; },
    });
    assert.equal(result.outcome, "ran");
    assert.deepEqual(f.sequence, !admitted ? [] : enabled ? ["metadata", "prepare", "grant"] : ["prepare", "grant"]);
  }
});


test("a stalled metadata authority is aborted and chain dispatch still proceeds", async t => {
  configure(t);
  const f = await fixture();
  let seen: AbortSignal | undefined;
  assert.equal(await f.dispatch(async ({ signal }) => {
    seen = signal;
    f.sequence.push("metadata");
    return new Promise<never>(() => {});
  }), 1);
  assert.equal(seen?.aborted, true);
  assert.deepEqual(f.sequence, ["metadata", "prepare", "grant"]);
  assert.equal(f.logs.length, 1);
});

test("the bounded tick can deliver confirmed tickets on replay without granting or emailing twice", async t => {
  configure(t);
  const f = await fixture();
  await f.dispatch();
  await f.reconcile();
  f.deliveryPayload.config = { i18n: { fallbackLanguage: "en", supportedLanguages: { en: { translations: {} } } } } as never;
  const tick = (off = false) => runKeyGrantTick({
    payload: f.deliveryPayload, grant: { ...f.adapter, keyInvalidAtDepth: async () => null },
    acquire: async () => async () => {}, scope: new Set([f.row.id]), now: () => new Date(f.clock()),
    env: { KEY_GRANT_POLYGON_LIVE: "1", UNLOCK_TICKET_EMAIL_ENABLED: off ? "0" : undefined },
    ticketDelivery: { transport: f.writer(async () => ({ status: 200, body: { sent: true } })), keyStillHeld: async () => true },
  });
  await tick(true);
  assert.equal(f.requests.length, 0);
  await tick();
  await tick();
  assert.equal(f.sequence.filter(entry => entry === "grant").length, 1);
  assert.equal(f.requests.length, 2);
  assert.equal(f.requests.filter(path => path.endsWith("/email")).length, 1);
});
