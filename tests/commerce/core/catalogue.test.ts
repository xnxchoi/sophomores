import assert from "node:assert/strict";
import test from "node:test";
import { APIError, type Payload, type PayloadRequest } from "payload";
import { buildCommerceSnapshot, commerceProductSchema, commercePublicationSchema, loadCommerceOffer } from "../../../src/lib/commerce/catalogue";
import { localPayloadConfig } from "../../fixtures/commerce/local-payload-config";
import { publishedCommerceDisclosureSchema } from "../../../src/lib/commerce/disclosures";

test("seller disclosure accepts Korean mobile and existing business contact formats", () => {
  const policy = { effectiveDate: "2020-01-01", sections: [{ heading: "Fixture", paragraphs: ["Fixture"] }] };
  const accepts = (phone: string) => publishedCommerceDisclosureSchema.safeParse({
    seller: { name: "Fixture", registrationNumber: "123-45-67890", representative: "Fixture", address: "Fixture", phone },
    policies: { terms: policy, privacy: policy, refund: policy },
  }).success;
  for (const phone of ["01012345678", "010-1234-5678", "011-123-4567", "+82 10 1234 5678", "02-1234-5678", "070-1234-5678", "080-123-4567", "1588-1234"]) {
    assert.equal(accepts(phone), true, phone);
  }
  for (const phone of ["012-1234-5678", "010-123-4567", "+82 10 123 4567", "010-123-45", "+1 202 555 0100"]) {
    assert.equal(accepts(phone), false, phone);
  }
});

test("catalogue does not invent shipping fees, stock, approval or dispatch facts", () => {
  const doc = { id: "p", title: "Coin", _status: "published", publicationApproved: true, event: "e", saleStartsAt: "2026-01-01T00:00:00Z", saleEndsAt: "2027-01-01T00:00:00Z", dispatchSchedule: "Owner-approved schedule", shippingFeeKRW: 0, reservedQuantity: 0, inventory: 2, priceInKRWEnabled: true, priceInKRW: 1000, updatedAt: "v1", description: "Physical coin", images: [{ image: "img" }] };
  assert.equal(commerceProductSchema.safeParse(doc).success, true);
  for (const changed of [{ shippingFeeKRW: undefined }, { inventory: undefined }, { publicationApproved: false }, { dispatchSchedule: "" }]) assert.equal(commerceProductSchema.safeParse({ ...doc, ...changed }).success, false);
});
test("unapproved or draft legal/fulfillment content cannot open public commerce", () => {
  assert.equal(commercePublicationSchema.safeParse({ publicationApproved: true, _status: "draft" }).success, false);
  assert.equal(commercePublicationSchema.safeParse({}).success, false);
});

test("missing CMS publication never falls back to legacy/static commerce facts", async () => {
  let productReads = 0;
  const payload = {
    config: localPayloadConfig,
    findGlobal: async () => ({}),
    async find({ collection }: { collection: string }) {
      if (collection !== "orders") productReads++;
      return { docs: [], hasNextPage: false };
    },
  } as unknown as Payload;
  assert.equal(await loadCommerceOffer(payload), null);
  assert.equal(productReads, 0);
});

test("native prepare is held before catalogue I/O even with a pre-existing variant cart", async () => {
  const req = { user: { id: "owner", collection: "users" }, context: { allowNativeEditions: true } } as unknown as PayloadRequest;
  const cart = { id: "cart", customer: "owner", currency: "KRW", items: [{ product: "book", variant: "sku", quantity: 1 }] };
  await assert.rejects(buildCommerceSnapshot({ req, cart, shippingAddress: {
    country: "KR", recipientName: "Test", phone: "01012345678", postalCode: "12345", addressLine1: "Test address",
  } }), error => error instanceof APIError && error.status === 409 && error.message === "Variants unavailable");
});

test("CMS quote uses admission capacity and canonical price, never submitted subtotal", async t => {
  const policy = { effectiveDate: "2020-01-01", sections: [{ heading: "Test policy", paragraphs: ["Test fixture, not approved public policy."] }] };
  const publication = { _status: "published", publicationApproved: true, physicalProductApproved: true, fulfillmentReady: true,
    addressRetentionApproved: true, shippingCountries: ["KR"], disclosure: { seller: { name: "Test seller", registrationNumber: "123-45-67890", representative: "Test", address: "Test address", phone: "02-1234-5678" }, policies: { terms: policy, privacy: policy, refund: policy } } };
  const product = { id: "p", title: "Coin", description: "Physical coin", images: [{ image: "image" }], _status: "published", publicationApproved: true,
    event: "e", saleStartsAt: "2000-01-01T00:00:00Z", saleEndsAt: "2100-01-01T00:00:00Z", dispatchSchedule: "Approved fixture",
    shippingFeeKRW: 2500, inventory: 8, reservedQuantity: 0, priceInKRWEnabled: true, priceInKRW: 1000, updatedAt: "v1" };
  const event = { id: "e", name: "Event", publicationApproved: true, partIStartsAt: "2027-02-01T00:00:00Z", updatedAt: "v2", capacity: 5, committedQuantity: 2, reservedQuantity: 0 };
  const payload = {
    config: localPayloadConfig,
    findGlobal: async () => publication,
    async find({ collection, req }: { collection: string; req?: PayloadRequest }) {
      if (collection === "orders") {
        assert.ok(req);
        assert.equal(req.payloadAPI, "local");
        assert.equal(req.user, null);
        assert.equal(req.transactionID, undefined);
        return { docs: [], hasNextPage: false };
      }
      assert.equal(collection, "products");
      return { docs: [product], hasNextPage: false };
    },
    findByID: async () => event,
  } as unknown as Payload;
  const offer = await loadCommerceOffer(payload, undefined, "p", Date.parse("2026-11-09T00:00:00Z"));
  assert.equal(offer?.availableQuantity, 3, "total inventory remains independent of the account limit");
  assert.equal(offer?.maximumQuantity, 1, "the existing membership offer never advertises more than one per account");
  const req = { payload, user: { id: "owner", collection: "users" } } as unknown as PayloadRequest;
  const cart = { id: "cart", customer: "owner", currency: "KRW", items: [{ product: "p", quantity: 1 }], subtotal: 1 };
  const shippingAddress = { country: "KR" as const, recipientName: "Test", phone: "01012345678", postalCode: "12345", addressLine1: "Test address" };
  await assert.rejects(buildCommerceSnapshot({ req, cart, shippingAddress }), /Offer is not available/);
  // Even an exact preflight match cannot turn a canonical membership offer into a Guest offer.
  for (const [key, value] of Object.entries({ UNLOCK_SHARED_TICKET_EVENT_ID: "e", UNLOCK_SHARED_TICKET_GUEST_PRODUCT_ID: "p" })) {
    const previous = process.env[key];
    t.after(() => { if (previous === undefined) delete process.env[key]; else process.env[key] = previous; });
    process.env[key] = value;
  }
  await assert.rejects(buildCommerceSnapshot({ req, cart: { ...cart, items: [{ product: "p", quantity: 2, ticketKind: "shared-event-guest" }] },
    shippingAddress }), /Offer is not available/);
  await assert.rejects(buildCommerceSnapshot({ req, cart: { ...cart, customer: "other" }, shippingAddress }));
  await assert.rejects(buildCommerceSnapshot({ req, cart: { ...cart, items: [{ product: "p", quantity: 2 }] },
    shippingAddress }), /Only one unit/);
});
