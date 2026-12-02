import assert from "node:assert/strict";
import type { PayloadRequest } from "payload";
import { inPaymentTransaction, lockCommerce } from "../../../src/lib/commerce/_shared/transaction";
import { refundRequestScope } from "../../../src/lib/commerce/payments/refund";
import { nativeClaimFixture } from "./claim-native-fixture";

type Rows = Record<string, (Record<string, unknown> & { id: string })[]>;
type Where = { and: Where[] } | Record<string, { equals: unknown }>;
function matches(row: Record<string, unknown>, where: Where): boolean {
  if ("and" in where && Array.isArray(where.and)) return where.and.every(part => matches(row, part));
  return Object.entries(where).every(([key, filter]) => row[key] === filter.equals);
}

/** In-memory rows; actual installed transaction owner and parameterized lock SQL, with a synthetic driver only. */
export function walletPassRequestFixture(rows: Rows, orderID: string) {
  const lockKey = "commerce:order-benefits:" + orderID;
  const trace: string[] = [];
  let tail = Promise.resolve();
  async function request(label: "pass" | "refund") {
    let unlock: (() => void) | undefined;
    let locked = false;
    const { req, adapter } = await nativeClaimFixture(async () => { throw Error("Unused claim endpoint"); }, {
      onQuery: async (kind, values) => {
        if (kind === "select") {
          assert.deepEqual(values, [lockKey], "the same exact order lock as the refund writer");
          const previous = tail;
          tail = new Promise(resolve => { unlock = resolve; });
          await previous;
          locked = true;
        }
        trace.push(label + ":" + kind);
        if (kind === "commit" || kind === "rollback") { locked = false; unlock?.(); }
      },
    });
    const read = (args: { req: PayloadRequest; collection: string }) => {
      assert.equal(args.req === req, true);
      if (req.transactionID) {
        assert.equal(locked && Boolean(adapter.sessions[String(req.transactionID)]), true, "final reads use the locked session");
        trace.push(label + ":read:" + args.collection);
      }
      return rows[args.collection] ?? [];
    };
    Object.assign(req.payload, {
      findByID: async (args: { req: PayloadRequest; collection: string; id: string }) =>
        structuredClone(read(args).find(row => row.id === args.id) ?? null),
      find: async (args: { req: PayloadRequest; collection: string; where: Where }) => {
        const docs = read(args).filter(row => matches(row, args.where));
        return { docs: structuredClone(docs), totalDocs: docs.length, hasNextPage: false };
      },
    });
    return req;
  }
  async function recordRefund(payment: string) {
    const req = await request("refund");
    const marker = await inPaymentTransaction(req, async () => {
      await lockCommerce(req, ["order-benefits:" + orderID]);
      return { id: "synthetic-request", scope: refundRequestScope(payment) };
    });
    rows["commerce-reconciliations"] = [marker];
  }
  return { ordinary: () => request("pass"), recordRefund, trace };
}
