import { z } from "zod";
import { refundTermsSchema } from "./refund-policy";

const identifier = z.string().trim().min(1).max(128);
const amount = z.int().min(0).max(Number.MAX_SAFE_INTEGER);

/**
 * Account rules are keyed by token type (owner, 22 Nov: "other tokens may come in
 * later, and those may not have the same rule"). Commerce v1 sells the membership
 * token only, and every v1 settle grants membership. Its type is the allowance
 * namespace, so the single membership token per account rule holds across every
 * product and release. A future token type gets its own namespace and its own
 * recorded limit without touching this one. Tickets, guest invites and
 * event/invitation keys never use this allowance.
 */
export const MEMBERSHIP_RELEASE = "membership";
/** The rule new v1 snapshots are created under. Each snapshot records its own. */
export const MEMBERSHIP_ACCOUNT_LIMIT = 1;
/** A blank product maximum imposes no additional per-account limit. */
export const productMaximumPerPersonSchema = z.int().positive().nullish();
/**
 * Admission-backed purchases allocate at most three units in the admission ledger.
 */
export const MAX_ORDER_UNITS = 3;
// Physical-only editions do not allocate per-unit admissions. Their limit is
// the product's allowance and stock, not the admission ledger's unit bound.
export const nativeEditionQuantity = z.int().positive();

/** Public claim rejections are deliberately paired with their HTTP status. */
export const guestClaimRejectionSchema = z.discriminatedUnion("code", [
  z.strictObject({ code: z.literal("CLAIM_INVALID"), status: z.literal(400) }),
  z.strictObject({ code: z.literal("CLAIM_EXPIRED"), status: z.literal(410) }),
  z.strictObject({ code: z.literal("CLAIM_CONSUMED"), status: z.literal(409) }),
  z.strictObject({ code: z.literal("CLAIM_UNAVAILABLE"), status: z.literal(409) }),
  z.strictObject({ code: z.literal("ACCOUNT_NOT_ELIGIBLE"), status: z.literal(403) }),
  z.strictObject({ code: z.literal("EVENT_ALREADY_BOUND"), status: z.literal(409) }),
]);

/** KR is the implemented address format, not an assertion of approved coverage. */
export const shippingAddressSchema = z.strictObject({
  country: z.literal("KR"),
  recipientName: z.string().trim().min(1).max(100),
  phone: z.string().trim().regex(/^(?:\+82[ -]?|0)[0-9 -]{8,15}$/),
  postalCode: z.string().trim().regex(/^\d{5}$/),
  addressLine1: z.string().trim().min(1).max(300),
  addressLine2: z.string().trim().max(200).optional(),
  deliveryInstructions: z.string().trim().max(500).optional(),
});
export type ShippingAddress = Readonly<z.infer<typeof shippingAddressSchema>>;

/** The displayed Guest quote is a precondition, never a source of price or cart authority. */
export const guestCheckoutQuoteSchema = z.strictObject({
  productID: z.uuid(),
  quantity: z.int().min(1).max(MAX_ORDER_UNITS),
  totalAmount: amount.positive(),
  // The refund terms shown beside Pay; the server re-derives them and refuses a stale quote (Review-B r3).
  refundTerms: refundTermsSchema,
});
export type GuestCheckoutQuote = Readonly<z.infer<typeof guestCheckoutQuoteSchema>>;

/**
 * The native edition quote shown beside Pay on /shop/checkout: one edition SKU, one unit, KRW, one shipping fee, with the
 * revisions and refund terms the buyer reviewed. Like the Guest quote it is a precondition, never a source of price or
 * cart authority: prepare re-derives it from the cart under lock and refuses any difference, so a changed charge,
 * product, SKU, publication (disclosure), terms, fulfillment or benefit revision, or refund term, asks for a new review.
 * No customer ID and no address.
 */
export const nativeCheckoutQuoteSchema = z.strictObject({
  cartID: z.uuid(), productID: z.uuid(), variantID: identifier, quantity: nativeEditionQuantity, currency: z.literal("KRW"),
  unitAmount: z.int().min(1).max(Number.MAX_SAFE_INTEGER), shippingAmount: amount,
  totalAmount: z.int().min(1).max(Number.MAX_SAFE_INTEGER),
  productVersion: identifier, variantVersion: identifier, disclosureRevision: identifier,
  termsRevision: identifier, fulfillmentRevision: identifier, benefitRevision: identifier,
  refundTerms: refundTermsSchema,
}).refine((quote) => quote.totalAmount === quote.unitAmount * quote.quantity + quote.shippingAmount);
export type NativeCheckoutQuote = Readonly<z.infer<typeof nativeCheckoutQuoteSchema>>;

// Version the disclosure without duplicating the checkout email in a snapshot.
export const TICKET_EMAIL_CONSENT = "unlock-ticket-email-v1";
export const ticketEmailConsentSchema = z.literal(TICKET_EMAIL_CONSENT).optional();


export const purchaseChargeFields = {
  customerID: identifier, cartID: identifier, productID: identifier, eventID: identifier,
  quantity: z.int().min(1).max(MAX_ORDER_UNITS), accountLimit: z.int().min(1).max(MAX_ORDER_UNITS), currency: z.literal("KRW"),
  unitAmount: z.int().min(1).max(Number.MAX_SAFE_INTEGER),
  shippingAmount: amount, totalAmount: z.int().min(1).max(Number.MAX_SAFE_INTEGER),
  orderName: z.string().trim().min(1).max(200), shippingAddress: shippingAddressSchema,
  productVersion: z.string().trim().min(1).max(100), eventVersion: z.string().trim().min(1).max(100),
};

export const matchesPurchaseCharge = (value: {
  quantity: number; accountLimit: number; unitAmount: number; shippingAmount: number; totalAmount: number;
}) => value.quantity <= value.accountLimit && Number.isSafeInteger(value.unitAmount * value.quantity + value.shippingAmount)
  && value.totalAmount === value.unitAmount * value.quantity + value.shippingAmount;

// Keep legacy field order: existing reservation hashes depend on it.
const { customerID, cartID, productID, eventID, ...charge } = purchaseChargeFields;
export const commerceSnapshotSchema = z.strictObject({
  version: z.literal(1), customerID, cartID, productID, eventID, releaseID: z.literal(MEMBERSHIP_RELEASE), ...charge,
}).refine((value) => value.quantity <= value.accountLimit, { message: "Quantity exceeds the recorded account limit" })
  .refine(matchesPurchaseCharge, { message: "Charge snapshot arithmetic mismatch" });
export type CommerceSnapshot = Readonly<Omit<z.infer<typeof commerceSnapshotSchema>, "shippingAddress"> & { shippingAddress: ShippingAddress }>;

/** API path read by both the plugin client and the checkout address form. */
export const NO_ADDRESS_BOOK_PATH = "commerce/no-address-book";
export const SAVED_ADDRESSES_PATH = "commerce/saved-addresses";
export const savedAddressSchema = shippingAddressSchema.extend({
  id: z.uuid(), isDefault: z.boolean(), updatedAt: z.iso.datetime(),
});
export const savedAddressListSchema = z.object({
  docs: z.array(savedAddressSchema), totalDocs: z.int().nonnegative(),
});
