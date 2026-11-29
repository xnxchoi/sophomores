import assert from "node:assert/strict";
import test from "node:test";
import type { Payload, PayloadRequest } from "payload";
import { afterCommit, inPaymentTransaction } from "../../../src/lib/commerce/_shared/transaction";
import { deliverCommerceMail, type CommerceMailDependencies } from "../../../src/lib/commerce/mail/delivery";
import { commerceMailScope } from "../../../src/lib/commerce/mail/ledger";
import type { MemberMailConfig, MemberMailMessage } from "../../../src/lib/member-auth/mail";
import { nativeTransactionFixture } from "../core/native-transaction-fixture";

const orderID = "0193a4f2-7c1e-7d55-9a0b-3f6e2c8d4a11";
const buyer = "buyer@example.com";
const config = { host: "smtp.zeptomail.com", port: 465, username: "u", password: "p", from: "orders@example.com" } as MemberMailConfig;
const message = { to: { address: buyer } } as MemberMailMessage;

/** A reconciliation ledger with the real unique-scope rule and a transaction log. */
function fakeLedger() {
  const rows = new Map<string, { id: string; scope: string; state: unknown }>();
  const events: string[] = [];
  const payload = {
    db: {
      beginTransaction: async () => { events.push("begin"); return "tx"; },
      commitTransaction: async () => { events.push("commit"); },
      rollbackTransaction: async () => { events.push("rollback"); },
    },
    find: async ({ where }: { where: { scope: { equals: string } } }) => {
      const row = [...rows.values()].find((entry) => entry.scope === where.scope.equals);
      return { docs: row ? [row] : [] };
    },
    create: async ({ data }: { data: { scope: string; state: unknown } }) => {
      // A concurrent claim that passed the read still loses on the unique scope.
      if ([...rows.values()].some((entry) => entry.scope === data.scope)) throw new Error("duplicate key value violates unique constraint");
      const row = { id: `row-${rows.size + 1}`, ...data };
      rows.set(row.id, row);
      return row;
    },
    update: async ({ id, data }: { id: string; data: { state: unknown } }) => {
      const row = rows.get(id)!;
      row.state = data.state;
      return row;
    },
  } as unknown as Payload;
  return { payload, rows, events };
}

function deps(payload: Payload, overrides: Partial<CommerceMailDependencies> = {}) {
  const sent: MemberMailMessage[] = [];
  const logs: string[] = [];
  const base: Partial<CommerceMailDependencies> = {
    config: () => config,
    request: async () => ({ payload } as PayloadRequest),
    compose: async () => message,
    send: async (_config, mail) => { sent.push(mail); },
    log: (entry) => { logs.push(JSON.stringify(entry)); },
    ...overrides,
  };
  return { base, sent, logs };
}

test("order confirmation is sent once per order, even when settlement replays concurrently", async () => {
  const { payload, rows } = fakeLedger();
  const { base, sent } = deps(payload);
  const outcomes = await Promise.all([
    deliverCommerceMail(payload, "order-confirmation", orderID, {}, base),
    deliverCommerceMail(payload, "order-confirmation", orderID, {}, base),
  ]);
  const replay = await deliverCommerceMail(payload, "order-confirmation", orderID, {}, base);
  assert.deepEqual([...outcomes].sort(), ["sent", "skipped"]);
  assert.equal(replay, "skipped");
  assert.equal(sent.length, 1);
  const [row] = [...rows.values()];
  assert.equal(row.scope, commerceMailScope("order-confirmation", orderID));
  assert.equal((row.state as { status: string }).status, "sent");
});

test("a failing send never reaches the payment path or the logs, and is not retried", async () => {
  const { payload, rows, events } = fakeLedger();
  const { base, logs } = deps(payload, {
    send: async () => { throw new Error(`SMTP 550 rejected ${buyer}`); },
  });
  // The owned payment transaction (card, webhook and bank settlement) queues the mail; the queued
  // failure must not change its result, and the task gets the plain Payload, not the guarded proxy.
  const f = await nativeTransactionFixture();
  const plainPayload = f.req.payload;
  const seen: { value?: { plain: boolean; events: string[] } } = {};
  const result = await inPaymentTransaction(f.req, async () => {
    afterCommit(f.req, async (plain) => {
      seen.value = { plain: plain === plainPayload, events: [...f.events] };
      return deliverCommerceMail(payload, "order-confirmation", orderID, {}, base);
    });
    afterCommit(f.req, async () => { throw new Error(`boom ${buyer}`); });
    return "paid";
  });
  assert.equal(result, "paid");
  assert.equal(seen.value === undefined, true, "nothing runs before the payment returns");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(seen.value?.plain, true);
  assert.deepEqual(seen.value?.events, ["begin", "commit"], "the mail runs only after commit");
  assert.deepEqual(events, ["begin", "commit", "begin", "commit"], "claim and outcome each commit on their own");
  const [row] = [...rows.values()];
  assert.equal((row.state as { status: string }).status, "failed");
  assert.equal(logs.some((line) => line.includes(buyer)), false);
  assert.equal(logs.some((line) => line.includes(orderID)), true);
  assert.equal(await deliverCommerceMail(payload, "order-confirmation", orderID, {}, base), "skipped");

  // A rolled-back payment drops what it queued.
  const rolledBack = await nativeTransactionFixture();
  let ran = false;
  await assert.rejects(inPaymentTransaction(rolledBack.req, async () => {
    afterCommit(rolledBack.req, async () => { ran = true; });
    throw new Error("payment rolled back");
  }));
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(ran, false);
});
