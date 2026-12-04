import assert from "node:assert/strict";
import { test } from "node:test";
import type { PayloadRequest } from "payload";
import { nativeCheckoutQuote, readNativeCheckout, readNativeCheckoutStateForMember, sameNativeCheckoutQuote } from "@/lib/commerce/native-checkout-quote";
import { buildNativePurchaseSnapshot } from "@/lib/commerce/native-edition-purchase";
import { currentRefundTerms } from "@/lib/commerce/payments/refund-terms";
import { localPayloadConfig } from "../../fixtures/commerce/local-payload-config";

// The checkout page's quote and prepare's snapshot come from one derivation (quoteNativeEditionProduct); the page reads
// only the member's own active cart and fails closed on anything else.

const productID = "7f2c1f9e-1c55-4c43-9d4e-0d7c1d5b2a11";
const cartID = "0b7a4f0e-4f7c-4a43-8d6f-2d9c1f6a5e21";
const policy = { effectiveDate: "2000-01-01", sections: [{ heading: "Fixture", paragraphs: ["Synthetic."] }] };
const publication = {
  _status: "published", publicationApproved: true, physicalProductApproved: true, fulfillmentReady: true,
  addressRetentionApproved: true, shippingCountries: ["KR"], updatedAt: "publication-r1",
  disclosure: {
    seller: { name: "Fixture", representative: "Fixture", address: "Fixture address", phone: "02-1234-5678", registrationNumber: "123-45-67890" },
    policies: { terms: policy, privacy: policy, refund: policy },
  },
};
const product = {
  id: productID, commerceModel: "native-edition-v2", _status: "published", publicationApproved: true,
  title: "Book only", description: "Book description", images: [{ image: "img" }], variantTypes: ["type"], updatedAt: "product-r1",
  saleStartsAt: "2000-01-01T00:00:00.000Z", saleEndsAt: "2100-01-01T00:00:00.000Z",
  shippingFeeKRW: 3_000, dispatchSchedule: "Fixture", event: null,
};
const sku = {
  id: "v", product: productID, options: ["o"], _status: "published", publicationApproved: true,
  priceInKRWEnabled: true, priceInKRW: 35_000, inventory: 3, updatedAt: "variant-r1",
};
const activeCart = { id: cartID, customer: "buyer", status: "active", currency: "KRW", purchasedAt: null,
  items: [{ id: "line", product: productID, variant: "v", quantity: 1 }] };
const address = { country: "KR", recipientName: "Fixture", phone: "01012345678", postalCode: "12345", addressLine1: "Fixture" } as const;

function fixture({ approvedPublication = publication, carts = [activeCart], savedProduct = product, productMissing = false } = {}) {
  const req = {
    user: { collection: "users", id: "buyer", emailVerified: true },
    payload: {
      config: localPayloadConfig,
      collections: { products: {}, variants: {}, variantTypes: {}, variantOptions: {} },
      async findGlobal() { return approvedPublication; },
      async find(args: { collection: string; limit: number; depth: number }) {
        if (args.collection === "carts") return { docs: carts };
        const rows = {
          orders: [],
          products: productMissing ? [] : [{ ...savedProduct, reservedQuantity: 0 }],
          variants: [sku],
          variantOptions: [{ id: "o", variantType: "type", label: "Chosen Edition", value: "book-only", updatedAt: "o1" }],
        };
        return { docs: rows[args.collection as keyof typeof rows] ?? [] };
      },
      async findByID({ collection }: { collection: string }) {
        return collection === "variantTypes" ? { id: "type", name: "edition" } : undefined;
      },
    },
  } as unknown as PayloadRequest;
  return { req };
}

test("prepare's snapshot re-derives exactly the quote the page showed, and a publication edit alone changes it", async () => {
  const { req } = fixture();
  const shown = (await readNativeCheckout(req))!.quote;
  const snapshot = await buildNativePurchaseSnapshot(req, { cartID, productID, variantID: "v", shippingAddress: address });
  const current = nativeCheckoutQuote(snapshot, await currentRefundTerms(req, snapshot));
  assert.ok(current);
  assert.equal(sameNativeCheckoutQuote(shown, current), true);

  const republished = fixture({ approvedPublication: { ...publication, updatedAt: "publication-r2" } }).req;
  const moved = await buildNativePurchaseSnapshot(republished, { cartID, productID, variantID: "v", shippingAddress: address });
  const after = nativeCheckoutQuote(moved, await currentRefundTerms(republished, moved));
  assert.ok(after);
  assert.equal(sameNativeCheckoutQuote(shown, after), false);
});

test("checkout distinguishes an empty bag, an ended sale, and unreadable purchase information", async () => {
  for (const carts of [[], [{ ...activeCart, items: [] }]]) {
    assert.deepEqual(await readNativeCheckoutStateForMember(fixture({ carts }).req), { kind: "empty" });
  }
  assert.deepEqual(await readNativeCheckoutStateForMember(fixture({
    savedProduct: { ...product, saleEndsAt: "2001-01-01T00:00:00.000Z" },
  }).req), { kind: "closed" });
  for (const saleEndsAt of [product.saleStartsAt, "1999-01-01T00:00:00.000Z"]) {
    assert.deepEqual(await readNativeCheckoutStateForMember(fixture({
      savedProduct: { ...product, saleEndsAt },
    }).req), { kind: "unavailable" });
  }
  assert.deepEqual(await readNativeCheckoutStateForMember(fixture({ productMissing: true }).req), { kind: "unavailable" });
  assert.deepEqual(await readNativeCheckoutStateForMember(fixture({
    carts: [{ ...activeCart, items: [{ ...activeCart.items[0]!, variant: "other" }] }],
  }).req), { kind: "unavailable" });
});
