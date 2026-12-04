import type { CollectionSlug, PayloadRequest } from "payload";
import { z } from "zod";
import { nativeCheckoutQuoteSchema, nativeEditionQuantity, type NativeCheckoutQuote } from "./contracts";
import { editionRefundTerms, sameRefundTerms, type RefundTerms } from "./refund-policy";
import { findNativeEditionProduct, nativeEditionProductSchema, quoteNativeEditionProduct, resolveNativeEditionTicket } from "./native-edition-purchase";
import { relationshipID } from "./_shared/transaction";

/** The fields a native quote and a native purchase snapshot share: what the buyer reviews is what prepare charges. */
type QuotedFields = Readonly<{
  cartID: string; productID: string; variantID: string; quantity: number; currency: string;
  unitAmount: number; shippingAmount: number; totalAmount: number;
  productVersion: string; variantVersion: string; disclosureRevision: string;
  termsRevision: string; fulfillmentRevision: string; benefitRevision: string;
}>;

/** The browser quote for these facts; null when they don't make one (never a guessed or partial quote). */
export function nativeCheckoutQuote(fields: QuotedFields, refundTerms: RefundTerms): NativeCheckoutQuote | null {
  const { cartID, productID, variantID, quantity, currency, unitAmount, shippingAmount, totalAmount, productVersion,
    variantVersion, disclosureRevision, termsRevision, fulfillmentRevision, benefitRevision } = fields;
  const quote = nativeCheckoutQuoteSchema.safeParse({ cartID, productID, variantID, quantity, currency, unitAmount,
    shippingAmount, totalAmount, productVersion, variantVersion, disclosureRevision, termsRevision, fulfillmentRevision,
    benefitRevision, refundTerms });
  return quote.success ? quote.data : null;
}

const scalarKeys = ["cartID", "productID", "variantID", "quantity", "currency", "unitAmount", "shippingAmount", "totalAmount",
  "productVersion", "variantVersion", "disclosureRevision", "termsRevision", "fulfillmentRevision", "benefitRevision"] as const;

/** Field by field, refund terms included: the quote the buyer saw is still the one that applies. */
export function sameNativeCheckoutQuote(shown: NativeCheckoutQuote, current: NativeCheckoutQuote): boolean {
  return scalarKeys.every((key) => shown[key] === current[key]) && sameRefundTerms(shown.refundTerms, current.refundTerms);
}

const relation = z.union([z.string().min(1), z.number(), z.object({ id: z.union([z.string().min(1), z.number()]) })])
  .transform((value) => relationshipID(value));
const checkoutCart = z.object({
  id: z.uuid(), customer: relation, status: z.literal("active"), currency: z.literal("KRW"), purchasedAt: z.null().optional(),
  items: z.array(z.object({ product: relation, variant: relation, quantity: nativeEditionQuantity, ticketKind: z.null().optional() })).max(1),
});

/** `viewerID`: the verified member the quote was read for; the page offers Pay only while that member is signed in. */
export type NativeCheckout = Readonly<{ quote: NativeCheckoutQuote; productName: string; editionLabel: string; viewerID: string }>;

type CheckoutRead = { kind: "ready"; checkout: NativeCheckout } | { kind: "empty" | "closed" | "unavailable" };

/**
 * What /shop/checkout quotes: the signed-in member's own active cart (MEMBER read, overrideAccess false), holding exactly
 * one native edition SKU, quoted from the published record through the same derivation prepare uses
 * (quoteNativeEditionProduct). Fails closed (null) on no cart, more than one open cart, another owner, an inactive cart,
 * any other line, or an edition that can't be quoted for this buyer now. Reads no address. Display and precondition
 * only: prepare re-derives and compares under its locks.
 */
export async function readNativeCheckoutStateForMember(req: PayloadRequest): Promise<CheckoutRead> {
  if (req.user?.collection !== "users") return { kind: "unavailable" };
  // The viewer, captured as a value: a session object changed in place during the reads can't move the quote to another member.
  const viewerID = String(req.user.id);
  const open = await req.payload.find({ collection: "carts" as CollectionSlug, req, overrideAccess: false, depth: 0, limit: 2,
    pagination: false, where: { and: [{ customer: { equals: viewerID } }, { purchasedAt: { exists: false } }] } });
  if (req.user?.collection !== "users" || String(req.user.id) !== viewerID) return { kind: "unavailable" };
  if (open.docs.length === 0) return { kind: "empty" };
  if (open.docs.length !== 1) return { kind: "unavailable" };
  const cart = checkoutCart.safeParse(open.docs[0]);
  if (!cart.success || cart.data.customer !== viewerID) return { kind: "unavailable" };
  const [line] = cart.data.items;
  if (!line) return { kind: "empty" };
  const storedProduct = await findNativeEditionProduct(req, line.product);
  if (req.user?.collection !== "users" || String(req.user.id) !== viewerID) return { kind: "unavailable" };
  if (storedProduct === undefined) return { kind: "closed" };
  const product = nativeEditionProductSchema.safeParse(storedProduct);
  if (!product.success || product.data.id !== line.product) return { kind: "unavailable" };
  const startsAt = Date.parse(product.data.saleStartsAt);
  const endsAt = Date.parse(product.data.saleEndsAt);
  if (!(startsAt < endsAt)) return { kind: "unavailable" };
  const now = Date.now();
  if (now < startsAt || now >= endsAt) return { kind: "closed" };
  const quote = await quoteNativeEditionProduct(req, product.data, line.variant, line.quantity);
  if (!quote || quote.customerID !== viewerID || quote.edition.variantID !== line.variant) return { kind: "unavailable" };
  // A bundle's launch event and ticket target must pass the same check prepare makes, or nothing is quoted.
  try { await resolveNativeEditionTicket(req, product.data, quote); } catch { return { kind: "unavailable" }; }
  // The viewer is still the member these reads were for, after the last lookup.
  if (req.user?.collection !== "users" || String(req.user.id) !== viewerID) return { kind: "unavailable" };
  const shown = nativeCheckoutQuote({
    cartID: cart.data.id, productID: quote.productID, variantID: quote.edition.variantID, quantity: quote.quantity,
    currency: quote.currency, unitAmount: quote.unitAmount, shippingAmount: quote.shippingAmount, totalAmount: quote.totalAmount,
    productVersion: quote.productVersion, variantVersion: quote.edition.variantVersion,
    // The same mapping as the purchase snapshot: its disclosure revision is the publication's version.
    disclosureRevision: quote.publicationVersion, termsRevision: quote.termsRevision,
    fulfillmentRevision: quote.fulfillmentRevision, benefitRevision: quote.benefitRevision,
  }, editionRefundTerms(quote.editionEntitlements));
  return shown ? { kind: "ready", checkout: { quote: shown, productName: quote.productName, editionLabel: quote.edition.label, viewerID } }
    : { kind: "unavailable" };
}

export async function readNativeCheckout(req: PayloadRequest): Promise<NativeCheckout | null> {
  const result = await readNativeCheckoutStateForMember(req);
  return result.kind === "ready" ? result.checkout : null;
}
