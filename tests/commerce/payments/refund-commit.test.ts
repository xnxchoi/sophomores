import assert from "node:assert/strict";
import test from "node:test";
import type { PayloadRequest } from "payload";
import { requestOrderRefund, refundRequestScope } from "@/lib/commerce/payments/refund";
import { commerceSnapshotHash } from "@/lib/commerce/snapshot-hash";
import { tossKeyFingerprint } from "@/lib/commerce/toss/config";
import { nativeTransactionFixture } from "../core/native-transaction-fixture";

test("staff refund sends the cancellation only after the native refund-request commit acknowledges", async (t) => {
  for (const commitAcknowledged of [false, true]) {
    const native = await nativeTransactionFixture(commitAcknowledged ? {} : { commitError: new Error("Fixture commit failure") });
    t.after(native.cleanup);
    const { req } = native;
    const orderID = "915de316-e98d-4ca7-9d32-f5cb6785daba";
    const transactionID = "915de316-e98d-4ca7-9d32-f5cb6785daf0";
    const cartID = "915de316-e98d-4ca7-9d32-f5cb6785daf1";
    const paymentID = transactionID.replaceAll("-", "");
    const config = { mode: "live", origin: "http://localhost:3000", clientKey: "live_gck_FAKEONLY001",
      secretKey: "live_gsk_FAKEONLY002", localTestCheckout: false } as const;
    const item = { product: "book", variant: "sku", quantity: 1 };
    const snapshot = {
      version: 2, kind: "native-edition-v1", customerID: "buyer", cartID, productID: item.product,
      releaseID: item.product, eventID: null, productVersion: "1", variantID: item.variant,
      variantVersion: "1", optionID: "option", variantTypeID: "type", editionLabel: "Book",
      editionKind: "book-only", editionRuleVersion: 1, maximumQuantity: 1,
      editionEntitlements: { membershipSignet: false, freeLaunchTicket: false },
      termsRevision: "1", disclosureRevision: "1", fulfillmentRevision: "1", benefitRevision: "1",
      quantity: 1, currency: "KRW", unitAmount: 35000, shippingAmount: 0, totalAmount: 35000, orderName: "Book",
      shippingAddress: { country: "KR", recipientName: "Fixture", phone: "01012345678", postalCode: "12345", addressLine1: "Fixture" },
    } as const;
    const row = { id: transactionID, status: "succeeded", order: orderID, customer: snapshot.customerID, cart: cartID,
      amount: snapshot.totalAmount, currency: "KRW", paymentMethod: "toss", items: [item],
      toss: { paymentID, snapshot, snapshotHash: commerceSnapshotHash(snapshot), prepareKey: "a".repeat(64),
        clientKey: config.clientKey, paymentMode: config.mode, keyFingerprint: tossKeyFingerprint(config) } };
    req.user = { collection: "admins", id: "fixture-admin", role: "admin", _strategy: "staff-better-auth" } as unknown as PayloadRequest["user"];
    let writes = 0;
    let cancels = 0;
    let reconciles = 0;
    Object.assign(req.payload, {
      logger: { warn: () => {} },
      findByID: async ({ collection }: { collection: string }) => {
        if (collection === "transactions") return row;
        assert.equal(collection, "orders");
        return { id: orderID, commerceVersion: "commerce-v1", status: "processing", transactions: [transactionID], paymentMethod: "card" };
      },
      find: async () => ({ docs: [] }),
      create: async ({ collection, data }: { collection: string; data: { scope: string } }) => {
        assert.equal(collection, "commerce-reconciliations");
        assert.equal(data.scope, refundRequestScope(transactionID));
        assert.ok(req.transactionID);
        writes++;
        return { id: "refund-ledger" };
      },
    });
    const refund = () => requestOrderRefund({ req, orderID, reason: "Fixture refund", deps: {
      config,
      cancelPayment: async (input) => {
        cancels++;
        assert.equal(req.transactionID, undefined);
        assert.equal(native.events.at(-1), "commit");
        assert.equal(input.idempotencyKey, `refund:${transactionID}`);
        return { ok: true };
      },
      reconcile: async () => { reconciles++; },
    } });
    if (commitAcknowledged) assert.deepEqual(await refund(), { outcome: "requested" });
    else assert.deepEqual(await refund(), { outcome: "record-unconfirmed" });
    assert.equal(writes, 1);
    assert.equal(cancels, Number(commitAcknowledged));
    assert.equal(reconciles, Number(commitAcknowledged));
    assert.ok(native.events.includes("commit"));
    assert.equal(req.transactionID, undefined);
    assert.equal(Object.keys(native.adapter.sessions).length, 0);
  }
});
