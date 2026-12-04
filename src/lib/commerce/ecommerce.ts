import { denyReviewCustomerOperation } from "@/lib/auth/review-editor-policy";
import english from "../../../messages/en.json";
import { randomUUID } from "node:crypto";
import { ecommercePlugin } from "@payloadcms/plugin-ecommerce";
import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeOperationHook, type CollectionConfig, type CollectionSlug, type Endpoint, type Field, type PayloadRequest, type Plugin, type Where } from "payload";
import { z } from "zod";
import { isCmsSuperAdmin } from "../auth/access";
import { CommerceEditionCollections, CommerceEditionProductFields } from "../../payload/collections/commerce-editions";
import { ProductPageFields } from "../../payload/collections/product-page-fields";
import { livePreviewAt } from "../../payload/admin/live-preview";
import { commerceEditionProductSchema } from "./editions";
import { Orders, paymentRecordFields } from "../../payload/collections/orders";
import { assertCommerceBrowserMutation, assertCommerceCartMutation, commerceAdmin, commerceAdminField, commerceAttemptCreate, commerceOwnerRead, commerceServerField, commerceServerWrite } from "./access";
import { commerceProductSchema, commercePublicationSchema, loadCommerceCatalogue } from "./catalogue";
import { guestCheckoutQuoteSchema, nativeCheckoutQuoteSchema, NO_ADDRESS_BOOK_PATH, productMaximumPerPersonSchema, shippingAddressSchema, ticketEmailConsentSchema } from "./contracts";
import { CART_EXPECTED_MEMBER_HEADER, CART_MERGE_BROWSER_HEADER, cartRefusalData, cartRefusalMessage, type CartRefusal } from "./cart-refusal";
import { cartQuantityError, SHARED_GUEST_CART_KIND } from "./cart-quantity";
import { cartQuantityInput, quantityStateSchema, type QuantityIntent } from "./cart-quantity-intent";
import { sharedTicketMode } from "./event-tickets";
import { purchaseSnapshotSchema, reservationAllowance } from "./purchase-snapshot";
import { MEMBERSHIP_ACCOUNT_LIMIT, MEMBERSHIP_RELEASE } from "./contracts";
import { preserveNativeCheckoutHold } from "./_shared/native-checkout-hold";
import { resolveNativeCartLine } from "./native-cart-line";
import { readCommerceJSON } from "./_shared/request-body";
import { inCommerceTransaction, inPaymentEndpoint, lockCommerce, readCommerce, relationshipID } from "./_shared/transaction";
import { queueOrderMail } from "./mail/queue";
import { releaseDueBeforeAvailability, transferEditFields, isTransferDecision, isRestoredTransferSettlement } from "./bank-transfer";
import { isFundedPayment, isSettledTestCardPayment } from "./payment-funding";
import { accountAllowanceAdmits, settleReservation } from "./reservations";
import { grantOrderAdmissions } from "./guests";
import { assertGuestSponsorMembership, grantMembershipOnPayment } from "./membership";
import { recordSettlementWalletGrants } from "./keys/wallet-attachment";
import { adapterConfig, assertPrincipalUnchanged, attemptReadStop, confirmTestCardTransfer, tossPaymentAdapter, wasRetiredCheckoutIntent, type AdapterDependencies } from "./payments/adapter";
import { allowsTestSettlementOrigin, canSettleTestCard } from "./payments/native-live";
import { isSandboxRuntime } from "../auth/review-editor-policy";
import { isVerifiedCommerceWebhook } from "./payments/endpoints";
import { isVerifiedPaymentCancellation } from "./payments/review";
import { isVerifiedOrderRefund, refundableOrderStatuses } from "./order-refund";
import { runReconciliation, settleIfProviderPaid, withBrowserReturn } from "./payments/admission";
import { resolvePendingPaidFence } from "./payments/accounting";
import { tossPaymentKey } from "./toss/browser";
import { sweepExpiredTransfers } from "./bank-transfer";

const deny = () => false;
const quantityWrites = new WeakMap<PayloadRequest, { cartID: string; itemID: string; intent: QuantityIntent }>();
// Keep the standalone catalogues and product switch unchanged. The installed
// plugin uses the same optional variant relationship on each native item.
function withNativeSKU(fields: Field[]): Field[] {
  return fields.map((field): Field => {
    if (field.type === "tabs") return { ...field, tabs: field.tabs.map((tab) => ({ ...tab, fields: withNativeSKU(tab.fields) })) };
    if (field.type === "array" && field.name === "items") return {
      ...field, fields: [...field.fields, { name: "variant", type: "relationship", relationTo: "variants" }],
    };
    return field;
  });
}
const immutableFields = (fields: Field[]): Field[] => fields.map((field): Field => {
  if (field.type === "tabs") return { ...field, tabs: field.tabs.map((tab) => ({ ...tab, fields: immutableFields(tab.fields) })) };
  if ("fields" in field) return { ...field, fields: immutableFields(field.fields), ...("name" in field ? { access: { ...field.access, create: commerceServerField, update: commerceServerField } } : {}) } as Field;
  if (field.type === "ui" || field.type === "join") return field;
  return { ...field, access: { ...field.access, create: commerceServerField, update: commerceServerField }, admin: { ...field.admin, readOnly: true } } as Field;
});

/** The cart guard; the authorizer is a seam for tests (as in secureCommerceEndpoint), never a caller override. */
export const createSecureCart = (authorizeMutation: (req: PayloadRequest) => Promise<string> = assertCommerceCartMutation): CollectionBeforeChangeHook => async ({ req, data, originalDoc, operation }) => {
  const internal = commerceServerWrite(req);
  const owner = internal ? req.user?.id : await authorizeMutation(req);
  if (!owner || req.user?.collection !== "users") throw new APIError("Cart ownership required", 403);
  // A browser write may pin the member the page confirmed; a different signed-in member is refused, never written for.
  const expectedMember = internal ? null : req.headers?.get(CART_EXPECTED_MEMBER_HEADER) ?? null;
  if (expectedMember !== null && expectedMember !== String(owner)) {
    throw new APIError(cartRefusalMessage("account-changed"), 409, cartRefusalData("account-changed"));
  }
  let current = originalDoc;
  if (operation === "update") {
    await lockCommerce(req, [`cart:${originalDoc.id}`]);
    current = await readCommerce(req, "carts", String(originalDoc.id));
  }
  // One open cart per member: a browser create holds the member's cart lock for its transaction and is refused when an
  // open cart already exists, so retries, concurrent calls and lost acknowledgements converge on that one cart. SYSTEM
  // read (overrideAccess): the member's own open-cart existence, scoped by customer, answered as that cart only.
  if (operation === "create" && !internal) {
    await lockCommerce(req, [`cart-owner:${owner}`]);
    const open = await req.payload.find({ collection: "carts" as CollectionSlug, req, overrideAccess: true, depth: 0, limit: 1,
      where: { and: [{ customer: { equals: String(owner) } }, { purchasedAt: { exists: false } }] } });
    if (open.docs.length) throw new APIError(cartRefusalMessage("open-cart-exists"), 409,
      { ...cartRefusalData("open-cart-exists"), cartID: String(open.docs[0].id) });
  }
  if (current?.purchasedAt || (current?.customer && relationshipID(current.customer) !== String(owner))) throw new APIError(cartRefusalMessage("cart-locked"), 409, cartRefusalData("cart-locked"));
  // Official finalization owns purchasedAt and inventory. A reserved sold-out
  // item must still settle at its immutable charge, not at a fresh quotation.
  if (internal && data.purchasedAt) return { ...data, customer: String(owner), currency: "KRW", items: current.items, subtotal: current.subtotal };
  if (!internal && operation === "update") {
    const active = await req.payload.find({ collection: "transactions" as never, req, overrideAccess: true, depth: 0, limit: 1,
      where: { and: [{ cart: { equals: current.id } }, { status: { in: ["pending", "processing"] } }] } });
    if (active.docs.length) throw new APIError(cartRefusalMessage("payment-in-progress"), 409, cartRefusalData("payment-in-progress"));
  }
  if (data.customer && relationshipID(data.customer) !== String(owner)) throw new APIError("Cart ownership mismatch", 403);
  // Payload beforeValidate restores omitted fields from the document (including
  // undefined values and virtual status). Presence is not submitted intent.
  if (!internal && ((data.purchasedAt != null && data.purchasedAt !== current?.purchasedAt)
    || (data.secret != null && data.secret !== current?.secret))) throw new APIError("Cart field is server owned", 403);
  if (data.currency && data.currency !== "KRW") throw new APIError("Unsupported currency", 400);
  function refuse(reason: CartRefusal): never { throw new APIError(cartRefusalMessage(reason), 409, cartRefusalData(reason)); }
  const lineSchema = z.object({ id: z.string().optional(), product: z.union([z.string().min(1), z.object({ id: z.string().min(1) })]),
    quantity: z.int().min(1), variant: z.nullish(z.unknown()), ticketKind: z.unknown().optional() });
  const items = z.array(lineSchema).parse(data.items ?? current?.items ?? []);
  const mergeBrowserCart = !internal && req.headers?.get(CART_MERGE_BROWSER_HEADER) === "1";
  if (mergeBrowserCart && (operation !== "update" || expectedMember === null || items.some(({ variant, ticketKind }) =>
    variant != null || ticketKind != null))) throw new APIError("Invalid browser cart merge", 400);
  const productIDs = items.map(({ product }) => relationshipID(product));
  if (new Set(productIDs).size !== productIDs.length) refuse("duplicate-product");
  // Quantity intents are minimums, not increments. A retry is idempotent even when the first response was lost.
  // Read the authoritative cart only after taking the existing write lock above; never trust a browser copy.
  const lockedItems = z.array(lineSchema).parse(mergeBrowserCart ? current?.items ?? [] : []);
  const intentByProduct = new Map(items.map(({ product, quantity }) => [relationshipID(product), quantity] as const));
  const lockedIDs = new Set(lockedItems.map(({ product }) => relationshipID(product)));
  const requestedItems = mergeBrowserCart ? [
    ...lockedItems.map((item) => ({ ...item, quantity: Math.max(item.quantity, intentByProduct.get(relationshipID(item.product)) ?? 0) })),
    ...items.filter(({ product }) => !lockedIDs.has(relationshipID(product))),
  ] : items;
  const previousQuantities = new Map<string, number>((current?.items ?? []).map(
    (line: { product: unknown; quantity: number }) => [relationshipID(line.product), line.quantity],
  ));
  let subtotal = 0;
  let membershipInCart = false;
  const canonicalItems: typeof items = [];
  for (const item of requestedItems) {
    const productID = relationshipID(item.product);
    const quantityError = cartQuantityError({ ...item, productID });
    // Explicit guest markers cannot opt an arbitrary product into multi-unit ticket rules.
    if (item.ticketKind != null && quantityError) throw new APIError(quantityError, 400);
    // A native edition (owner, 27 Nov: editions go in the cart): its one SKU is filled in server-side, priced from the
    // published edition, and held to the same account allowance reservePurchase enforces (bundle editions share the
    // one-membership-per-account allowance through their event).
    const native = await resolveNativeCartLine(req, productID, item.variant);
    if (native !== "legacy") {
      if (!native || item.ticketKind != null) refuse("offer-unavailable");
      const membership = reservationAllowance(native.productID, native.eventID) === MEMBERSHIP_RELEASE;
      if (membership && (membershipInCart || item.quantity > MEMBERSHIP_ACCOUNT_LIMIT)) refuse("membership-in-cart");
      membershipInCart ||= membership;
      // An existing line can be reduced after stock or the limit drops. Checkout still checks fresh availability.
      if (item.quantity > (previousQuantities.get(native.productID) ?? 0)) {
        if (native.availableQuantity === null || item.quantity > native.availableQuantity) refuse("offer-unavailable");
        if (native.accountLimit !== null) {
          if (item.quantity > native.accountLimit) refuse("product-limit-reached");
          if (!internal && !await accountAllowanceAdmits(req, { customerID: String(owner),
            productID: native.productID, eventID: native.eventID, quantity: item.quantity, accountLimit: native.accountLimit })) {
            refuse(membership ? "limit-reached" : "product-limit-reached");
          }
        }
      }
      canonicalItems.push({ ...item, variant: native.variantID });
      subtotal += native.priceKRW * item.quantity;
      continue;
    }
    // Legacy products: only the guest ticket (an event entry) is still sold, and always alone (owner, 27 Nov: nothing
    // virtual on its own, so no standalone membership; guest tickets stay as they are).
    if (quantityError) throw new APIError(quantityError, 400);
    if (item.variant != null) throw new APIError("Variants unavailable", 409);
    const offer = await loadCommerceCatalogue({ req, productID });
    if (!offer || (item.ticketKind != null && (item.ticketKind !== SHARED_GUEST_CART_KIND || !offer.ticketTarget)) ||
      item.quantity > offer.availableQuantity || item.quantity > offer.maximumQuantity) throw new APIError(cartRefusalMessage("offer-unavailable"), 409, cartRefusalData("offer-unavailable"));
    // A legacy offer that isn't a guest ticket is the standalone membership: never sold (owner, 27 Nov).
    if (!offer.ticketTarget) refuse("offer-unavailable");
    if (requestedItems.length > 1) refuse("guest-ticket-alone");
    // A browser line that is new or larger is refused early at the account limit. Removing or clearing is never blocked.
    const previousQuantity = previousQuantities.get(offer.productID);
    if (!internal && sharedTicketMode(offer.ticketTarget) && previousQuantities.size > 0 && previousQuantity === undefined) {
      throw new APIError(cartRefusalMessage("cart-locked"), 409, cartRefusalData("cart-locked"));
    }
    if (item.quantity > (previousQuantity ?? 0)) {
      if (offer.maximumPerPerson != null && item.quantity > offer.maximumPerPerson) refuse("product-limit-reached");
      if (sharedTicketMode(offer.ticketTarget)) await assertGuestSponsorMembership(req, String(owner));
      const limit = Math.min(offer.maximumQuantity, offer.maximumPerPerson ?? offer.maximumQuantity);
      if (!internal && !await accountAllowanceAdmits(req, { customerID: String(owner), productID: offer.productID,
        eventID: offer.event.id, quantity: item.quantity, accountLimit: limit, guest: true })) {
        refuse(limit < offer.maximumQuantity ? "product-limit-reached" : "limit-reached");
      }
    }
    canonicalItems.push(item);
    subtotal += offer.priceKRW * item.quantity;
  }
  if (!Number.isSafeInteger(subtotal)) refuse("offer-unavailable");
  const write = quantityWrites.get(req);
  const previousLines = new Map<string, { product: unknown; quantity: number; quantityIntent?: unknown }>();
  for (const line of current?.items ?? []) if (typeof line.id === "string") previousLines.set(line.id, line);
  const fencedItems = canonicalItems.map((item) => {
    const previous = item.id ? previousLines.get(item.id) : undefined;
    if (!previous || relationshipID(previous.product) !== relationshipID(item.product)) return { ...item, id: randomUUID() };
    const state = previous.quantityIntent == null ? undefined : quantityStateSchema.parse(previous.quantityIntent);
    const intent = write && write.cartID === current.id && write.itemID === item.id ? write.intent : undefined;
    const quantityIntent = intent || item.quantity !== previous.quantity
      ? quantityStateSchema.parse({ revision: (state?.revision ?? 0) + 1, last: intent ?? state?.last }) : state;
    return { ...item, quantityIntent: quantityIntent ?? null };
  });
  return { ...data, ...(operation === "create" ? { id: randomUUID() } : {}), customer: String(owner), currency: "KRW", items: fencedItems, subtotal };
};

const commerceOrderFields: Field[] = [
  ...paymentRecordFields,
  { name: "commerceVersion", type: "select", defaultValue: "legacy", required: true, options: [{ label: english.Staff.schema.legacy, value: "legacy" }, { label: english.Staff.schema.commerceV1, value: "commerce-v1" }] },
  { name: "commerceAttemptID", type: "text", index: true },
  { name: "commerceSnapshot", type: "json" },
  { name: "fulfillment", type: "group", fields: [
    { name: "status", type: "select", options: [{ label: english.Staff.schema.pending, value: "pending" }, { label: english.Staff.schema.packed, value: "packed" }, { label: english.Staff.schema.shipped, value: "shipped" }, { label: english.Staff.schema.delivered, value: "delivered" }, { label: english.Staff.schema.returnRequested, value: "return-requested" }, { label: english.Staff.schema.returned, value: "returned" }], defaultValue: "pending" },
    { name: "carrier", type: "text" }, { name: "trackingNumber", type: "text" },
    { name: "shippedAt", type: "date" }, { name: "deliveredAt", type: "date" },
    { name: "returnDisposition", type: "select", options: [{ label: english.Staff.schema.pendingInspection, value: "pending-inspection" }, { label: english.Staff.schema.restock, value: "restock" }, { label: english.Staff.schema.doNotRestock, value: "do-not-restock" }] },
  ] },
  // Written once, only by recordOrderRefund (order-refund.ts) when Toss confirms a full cancellation.
  { name: "commerceRefund", type: "group", admin: { description: english.Staff.schema.orderRefundRecord }, fields: [
    { name: "refundedAt", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
    { name: "source", type: "select", options: [{ label: english.Staff.schema.refundSourceProvider, value: "provider" }, { label: english.Staff.schema.refundSourceAdmin, value: "admin" }] },
    { name: "providerEventID", type: "text" },
    { name: "transactionID", type: "text" },
  ] },
];

function ordersOverride(defaultCollection: CollectionConfig): CollectionConfig {
  const legacyFields = Orders.fields.filter((field) => !("name" in field) || !["currency", "status"].includes(field.name)).map((field) => ({ ...field, required: false }) as Field);
  // The existing currency column may contain legacy USD receipts. Preserve its
  // enum, while commerce-v1 creation below still requires the KRW snapshot.
  const preserveLegacyFields = (entries: Field[]): Field[] => entries.map((field): Field => {
    if ("name" in field && field.name === "status" && field.type === "select") return {
      ...field, defaultValue: "pending", index: true, options: [...field.options, { label: english.Staff.bankTransfer.awaiting, value: "awaiting-transfer" }, { label: english.Staff.schema.legacyPending, value: "pending" }, { label: english.Staff.schema.legacyPaid, value: "paid" }, { label: english.Staff.schema.legacyHeld, value: "held" }],
    };
    if ("name" in field && field.name === "currency" && field.type === "select") return { ...field, options: [...field.options, { label: english.Staff.schema.legacyUSD, value: "USD" }] };
    if ("fields" in field) return { ...field, fields: preserveLegacyFields(field.fields) } as Field;
    if (field.type === "tabs") return { ...field, tabs: field.tabs.map((tab) => ({ ...tab, fields: preserveLegacyFields(tab.fields) })) };
    return field;
  });
  const fields = preserveLegacyFields(withNativeSKU(defaultCollection.fields));
  return { ...defaultCollection,
    admin: { ...defaultCollection.admin, defaultColumns: ["createdAt", "status", "amount", "paymentMethod", "transferReference", "transferDeadline"],
      listSearchableFields: ["transferReference", "customerEmail"] },
    access: { admin: commerceAdmin, create: deny, update: deny, delete: deny,
      read: ({ req }) => {
        if (isCmsSuperAdmin(req.user)) return true;
        if (req.user?.collection !== "users") return false;
        const where: Where = { or: [{ customer: { equals: req.user.id } }, { user: { equals: req.user.id } }] };
        return where;
      } },
    fields: [...immutableFields([...fields, ...legacyFields, ...commerceOrderFields]), { name: "commerceOperations", type: "ui", admin: { components: { Field: "@/payload/admin/commerce/fields#OrderOperationsField" } } }],
    hooks: { ...defaultCollection.hooks, beforeChange: [...(defaultCollection.hooks?.beforeChange ?? []), ({ data, req, operation, originalDoc }) => {
      if (!commerceServerWrite(req) || (operation === "update" && originalDoc?.commerceVersion !== "commerce-v1")) throw new APIError("Order history is immutable", 403);
      if (operation === "create") {
        if (data.commerceVersion !== "commerce-v1" || !z.uuid().safeParse(data.commerceAttemptID).success) throw new APIError("Invalid commerce order", 400);
        const snapshot = purchaseSnapshotSchema.parse(data.commerceSnapshot);
        const settledCard = data.status === "processing" && data.paymentMethod === "card" && (data.paymentMode === "live" ||
          data.paymentMode === "test" && data.paymentProvider === "toss" && isSandboxRuntime()
          && allowsTestSettlementOrigin(process.env, undefined, req));
        if (data.amount !== snapshot.totalAmount || data.currency !== snapshot.currency || relationshipID(data.customer) !== snapshot.customerID || !(settledCard
          || data.status === "awaiting-transfer" && (data.paymentMode === "test" && data.paymentMethod === "card" || data.paymentMode === "manual" && data.paymentMethod === "bank-transfer"))) throw new APIError("Order snapshot mismatch", 409);
        return { ...data, id: randomUUID(), commerceSnapshot: snapshot };
      }
      // Keep the purchase snapshot immutable. Only the request holding the specific refund/transfer capability may
      // change financial status, record verified funds, or edit an open transfer's deadline or missing instructions.
      const refund = isVerifiedOrderRefund(req, String(originalDoc.id)) && refundableOrderStatuses.includes(originalDoc.status) && data.status === "refunded";
      const transfer = (originalDoc.status === "awaiting-transfer" || originalDoc.status === "cancelled" || originalDoc.status === "held") &&
        isTransferDecision(req, String(originalDoc.id), data.status);
      const changeable = transfer ? ["status", "transferConfirmedAt", "transferConfirmedBy", "updatedAt"] : refund ? ["status", "commerceRefund", "updatedAt"] : ["fulfillment", "updatedAt", ...(originalDoc.status === "awaiting-transfer" ? transferEditFields(req, String(originalDoc.id)) : [])];
      if (Object.keys(data).some((key) => !changeable.includes(key) && JSON.stringify(data[key]) !== JSON.stringify(originalDoc[key]))) throw new APIError("Financial order fields are immutable", 403);
      return data;
    }] },
  };
}

function transactionsOverride(defaultCollection: CollectionConfig): CollectionConfig {
  // Keep the historical fields in the schema, without registering a PortOne payment adapter or routes.
  const fields = withNativeSKU(defaultCollection.fields).map((field): Field => field.type === "tabs" ? {
    ...field, tabs: field.tabs.map((tab) => ({ ...tab, fields: tab.fields.map((child): Field =>
      child.type === "select" && child.name === "paymentMethod"
        ? { ...child, options: [{ label: "PortOne", value: "portone" }, ...child.options] } : child) })),
  } : field);
  return { ...defaultCollection, access: { admin: commerceAdmin, create: commerceAttemptCreate, update: deny, delete: deny, read: commerceOwnerRead },
    fields: immutableFields([...fields, { name: "portone", type: "group", admin: { hidden: true },
      fields: [
        { name: "paymentID", type: "text", unique: true, index: true },
        { name: "prepareKey", type: "text", unique: true, index: true },
        { name: "snapshot", type: "json" }, { name: "snapshotHash", type: "text" },
        { name: "paymentMode", type: "select", options: ["test", "live", "manual"] },
        { name: "storeID", type: "text" }, { name: "channelKey", type: "text" },
      ],
    }, { name: "checkoutMethod", type: "select", options: ["card", "bank-transfer"] }, { name: "commerceReviewHold", type: "checkbox", defaultValue: false, admin: { description: english.Staff.schema.verifiedPaymentRiskQuarantineNeverResetAutomatically } },
      { name: "commerceResolutionConflict", type: "checkbox", defaultValue: false, admin: { description: english.Staff.schema.authoritativePaymentConflictsWithARetiredAttemptOr } }]), hooks: { ...defaultCollection.hooks,
      beforeChange: [...(defaultCollection.hooks?.beforeChange ?? []), ({ data, req, operation, originalDoc }) => {
        if (!commerceServerWrite(req)) throw new APIError("Transaction is server owned", 403);
        const verifiedCancellation = originalDoc?.status === "succeeded" && data.status === "cancelled"
          && data.commerceReviewHold === true && isVerifiedPaymentCancellation(req, String(originalDoc.id));
        const restoredTransfer = originalDoc?.status === "cancelled" && data.status === "succeeded" &&
          isRestoredTransferSettlement(req, String(originalDoc.id), originalDoc.order);
        if (operation === "update" && ["succeeded", "failed", "refunded", "cancelled"].includes(originalDoc?.status) &&
          data.status !== undefined && data.status !== originalDoc.status && !verifiedCancellation && !restoredTransfer) {
          throw new APIError("Terminal payment state cannot regress", 409);
        }
        if (originalDoc?.commerceReviewHold === true && data.commerceReviewHold === false) throw new APIError("Payment review hold cannot be reset", 409);
        if (originalDoc?.commerceResolutionConflict === true && data.commerceResolutionConflict === false) throw new APIError("Payment resolution conflict cannot be reset", 409);
        return operation === "create" ? { ...data, id: data.id ?? randomUUID() } : data;
      }],
      afterChange: [...(defaultCollection.hooks?.afterChange ?? []), async ({ doc, previousDoc, req }) => {
        if (doc.status !== "succeeded" || previousDoc?.status === "succeeded") return doc;
        if (!commerceServerWrite(req) || !await req.transactionID) throw new Error("Settlement requires its active transaction");
        const orderID = relationshipID(doc.order);
        const order = await readCommerce(req, "orders", orderID);
        const simulated = isSandboxRuntime() && allowsTestSettlementOrigin(process.env, undefined, req) &&
          isSettledTestCardPayment(order, doc as typeof order);
        if (order.commerceVersion !== "commerce-v1" || (!simulated && (!isFundedPayment(order, doc as typeof order) ||
          (order.paymentMode !== "live" && !isTransferDecision(req, orderID, "processing"))))) throw new Error("Commerce settlement requires verified payment");
        const snapshot = purchaseSnapshotSchema.parse(order.commerceSnapshot);
        await settleReservation({ req, attemptID: String(order.commerceAttemptID), orderID });
        if (doc.paymentMethod === "toss") await resolvePendingPaidFence(req, {
          transactionID: String(doc.id), paymentID: doc.toss.paymentID, snapshotHash: doc.toss.snapshotHash,
          customerID: snapshot.customerID, cartID: snapshot.cartID,
        });
        // The order is paid once this transaction commits: confirm it to the buyer then, never inside it.
        if (!simulated) queueOrderMail(req, "order-confirmation", orderID, doc.customer);
        if (snapshot.eventID === null) return doc;
        await lockCommerce(req, [`order-benefits:${orderID}`]);
        const admissions = await grantOrderAdmissions({ req, orderID, transactionID: String(doc.id) });
        const memberID = relationshipID(doc.customer);
        if (snapshot.version !== 3) await grantMembershipOnPayment(req, memberID);
        // Record and bind only this settlement's owed keys; the grant worker remains separate.
        await recordSettlementWalletGrants({ req, orderID, transactionID: String(doc.id), beneficiaryID: memberID, admissions });
        return doc;
      }],
    } };
}

// beforeOperation runs BEFORE field beforeValidate fills omitted values from a
// stale draft. A private request map records input intent, never body trust flags.
const productSubmittedKeys = new WeakMap<PayloadRequest, ReadonlySet<string>>();
const captureProductSubmission: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (["create", "update", "updateByID"].includes(operation) && "data" in args && args.data && typeof args.data === "object") {
    productSubmittedKeys.set(args.req, new Set(Object.keys(args.data)));
  }
  return args;
};

function productsOverride(defaultCollection: CollectionConfig): CollectionConfig {
  // readVersions: Payload's default lets any signed-in user (members included) read every version, drafts and all.
  return { ...defaultCollection, access: { ...defaultCollection.access, admin: commerceAdmin, delete: deny, readVersions: commerceAdmin },
    // Live Preview (owner, 29 Nov 15:54): the product's own shop address, through the shared draft-mode entry.
    admin: { ...defaultCollection.admin, useAsTitle: "title", livePreview: livePreviewAt(({ data }) => "/shop/products/" + encodeURIComponent(String(data.id ?? ""))) }, fields: [...defaultCollection.fields, ...CommerceEditionProductFields,
      { name: "title", type: "text", required: true }, { name: "description", type: "textarea", required: true },
      { name: "images", type: "array", fields: [{ name: "image", type: "upload", relationTo: "media", required: true }] },
      { name: "event", type: "relationship", relationTo: "commerce-events" as never },
      { name: "saleStartsAt", type: "date" }, { name: "saleEndsAt", type: "date" },
      { name: "dispatchSchedule", type: "textarea" },
      { name: "shippingFeeKRW", type: "number", min: 0, validate: (value: unknown) => value == null || Number.isSafeInteger(value) || "Shipping must be an approved integer KRW amount" },
      { name: "maximumPerPerson", type: "number", min: 1, label: english.Staff.schema.maximumPerPerson,
        admin: { description: english.Staff.schema.maximumPerPersonHelp },
        validate: (value: unknown) => productMaximumPerPersonSchema.safeParse(value).success || english.Staff.schema.maximumPerPersonInvalid },
      { name: "publicationApproved", type: "checkbox", defaultValue: false },
      { name: "reservedQuantity", type: "number", defaultValue: 0, min: 0, access: { create: commerceServerField, update: commerceServerField }, admin: { readOnly: true } },
      // Product page content only; nothing in it takes part in commerce.
      ...ProductPageFields,
    ], hooks: { ...defaultCollection.hooks,
      beforeOperation: [captureProductSubmission, ...(defaultCollection.hooks?.beforeOperation ?? [])],
      beforeChange: [...(defaultCollection.hooks?.beforeChange ?? []), async ({ req, data, originalDoc, operation }) => {
      let current = originalDoc;
      let next: Record<string, unknown> = { ...data, reservedQuantity: 0 };
      if (operation === "update") {
        await lockCommerce(req, [`product:${originalDoc.id}`]);
        current = await req.payload.db.findOne({ collection: "products", where: { id: { equals: originalDoc.id } }, draftsEnabled: false, req });
      }
      // Native parents track reservations; the SKU holds actual inventory.
      if (operation === "update" && current?.commerceModel !== "native-edition-v2") {
        if (!current || !Number.isSafeInteger(current.inventory) || !Number.isSafeInteger(current.reservedQuantity)) throw new APIError("Canonical product inventory unavailable", 409);
        const inventoryChanged = productSubmittedKeys.get(req)?.has("inventory") === true && data.inventory !== originalDoc.inventory;
        if (inventoryChanged && originalDoc.inventory !== current.inventory) throw new APIError("Inventory changed; reload before adjusting stock", 409);
        const inventory = inventoryChanged ? data.inventory : current.inventory;
        if (!Number.isSafeInteger(inventory) || Number(inventory) < Number(current.reservedQuantity)) throw new APIError("Inventory cannot fall below active reservations", 409);
        // Never publish the stale draft's operational counters back to main.
        next = { ...data, inventory, reservedQuantity: current.reservedQuantity };
        if (data.event && relationshipID(data.event) !== relationshipID(current.event)) {
          const paid = await req.payload.find({ collection: "transactions" as never, req, overrideAccess: true, depth: 0, limit: 1,
            where: { and: [{ "items.product": { equals: current.id } }, { status: { in: ["pending", "processing", "succeeded"] } }] } });
          if (Number(current.reservedQuantity ?? 0) > 0 || paid.docs.length) throw new APIError("Release event is immutable after reservation or sale", 409);
        }
      }
      const model = next.commerceModel ?? current?.commerceModel ?? "legacy-v1";
      if (operation === "update" && model !== (current?.commerceModel ?? "legacy-v1")) throw new APIError("Product commerce model is immutable", 409);
      // Edition parents have no legacy offer. Only explicitly approved display facts publish here.
      if (model === "native-edition-v2") {
        if (current) next = { ...next, reservedQuantity: current.reservedQuantity };
        if (next.enableVariants === true) throw new APIError("Edition purchasing is not enabled", 409);
        if (data._status === "published" || (originalDoc?._status === "published" && data._status !== "draft")) {
          commerceEditionProductSchema.parse({ ...current, ...next, id: current?.id ?? data.id ?? "new", updatedAt: new Date().toISOString() });
        }
        return next;
      }
      if (data._status === "published" && originalDoc?._status !== "published") {
        commercePublicationSchema.parse(await req.payload.findGlobal({ slug: "commerce-publication" as never, draft: false, overrideAccess: true, req }));
      }
      if (data._status === "published" || (originalDoc?._status === "published" && data._status !== "draft")) {
        commerceProductSchema.parse({ ...current, ...next, id: current?.id ?? data.id ?? "new", updatedAt: new Date().toISOString() });
      }
      return next;
    }] } };
}

const paymentBase = { cartID: z.uuid(), currency: z.literal("KRW").optional(), secret: z.null().optional() };
// One kind of quote per Pay: a Guest ticket's or a native edition's, never both.
const initiateInput = z.strictObject({ ...paymentBase, attemptID: z.uuid(), shippingAddress: shippingAddressSchema, guestQuote: guestCheckoutQuoteSchema.optional(),
  nativeQuote: nativeCheckoutQuoteSchema.optional(), checkoutMethod: z.enum(["card", "bank-transfer"]).optional(), ticketEmailConsent: ticketEmailConsentSchema })
  .refine((input) => !(input.guestQuote && input.nativeQuote));
// The return from the Toss payment window carries paymentKey and amount (successUrl); a webhook dispatch carries neither.
const confirmInput = z.strictObject({ ...paymentBase, transactionID: z.uuid(), paymentID: z.string().regex(/^[a-f0-9]{32}$/),
  paymentKey: tossPaymentKey.optional(), amount: z.int().positive().optional() })
  .refine((input) => (input.paymentKey === undefined) === (input.amount === undefined));

async function readCartQuantityIntent(req: PayloadRequest, cartID: string, owner: string, itemID: string) {
  const cart = await req.payload.findByID({ collection: "carts", req, id: cartID, depth: 0, overrideAccess: false });
  const item = cart?.items?.find((line) => line.id === itemID);
  if (!cart || !item || cart.purchasedAt || cart.customer == null || relationshipID(cart.customer) !== owner) {
    throw new APIError("Cart or item unavailable", 404);
  }
  const state = item.quantityIntent == null ? undefined : quantityStateSchema.parse(item.quantityIntent);
  return { revision: state?.revision ?? 0, last: state?.last, currentQuantity: item.quantity };
}

async function applyCartQuantity(req: PayloadRequest, endpoint: Endpoint, cartID: string, owner: string) {
  const { itemID, ...intent } = cartQuantityInput.parse(req.data);
  const decision = await inCommerceTransaction(req, async () => {
    await lockCommerce(req, [`cart:${cartID}`]);
    assertPrincipalUnchanged(req, owner);
    const previous = await readCartQuantityIntent(req, cartID, owner, itemID);
    if (previous.last?.operationID === intent.operationID) {
      if (previous.last.baseRevision !== intent.baseRevision || previous.last.quantity !== intent.quantity) {
        throw new APIError("Cart intent changed", 409);
      }
      return { outcome: "replayed" as const, ...previous };
    }
    if (previous.revision !== intent.baseRevision) return { outcome: "conflict" as const, ...previous };
    quantityWrites.set(req, { cartID, itemID, intent });
    try {
      const response = await endpoint.handler(req);
      if (!response.ok) throw new APIError("Cart quantity could not be saved", response.status);
      assertPrincipalUnchanged(req, owner);
      return undefined;
    } finally { quantityWrites.delete(req); }
  });
  // Payload's commit can return after a lost acknowledgement. Only confirm if the
  // database now shows this intent. A later write can hide it but does not prove
  // our write was refused, so it must not trigger the client's conflict rebase.
  const committed = decision ?? await readCartQuantityIntent(req, cartID, owner, itemID);
  if (!decision && (committed.revision <= intent.baseRevision ||
      committed.last?.operationID !== intent.operationID || committed.last?.baseRevision !== intent.baseRevision ||
      committed.last?.quantity !== intent.quantity)) throw new Error("Cart intent was not acknowledged");
  const outcome = decision?.outcome ?? "applied";
  return Response.json({ cartID, owner, itemID, ...intent, outcome, revision: committed.revision,
    currentQuantity: committed.currentQuantity },
  { status: outcome === "conflict" ? 409 : 200, headers: { "Cache-Control": "private, no-store" } });
}

/** The browser mutation wrapper; the authorizer is a seam for tests, never a caller override. */
export const secureCommerceEndpoint = (endpoint: Endpoint, authorizeMutation: (req: PayloadRequest) => Promise<string> = assertCommerceBrowserMutation,
  deps: AdapterDependencies = {}): Endpoint => ({ ...endpoint, handler: async (req) => {
  const denied = denyReviewCustomerOperation();
  if (denied) return denied;
  if (endpoint.path.endsWith("/webhooks") || endpoint.path.endsWith("/pending") || (endpoint.path === "/payments/toss/result" && endpoint.method === "get")) return endpoint.handler(req);
  const originalText = req.text;
  let confirmation: z.infer<typeof confirmInput> | undefined;
  let principal: string | undefined;
  try {
    if (!isVerifiedCommerceWebhook(req)) {
      principal = await authorizeMutation(req);
      if (!endpoint.path.endsWith("/resume")) {
        const raw = await readCommerceJSON(req);
        const parsed = endpoint.path.endsWith("/initiate") ? initiateInput.parse(raw)
          : endpoint.path.endsWith("/confirm-order") ? confirmInput.parse(raw)
          : endpoint.path === "/:id/update-item" ? cartQuantityInput.parse(raw) : z.record(z.string(), z.unknown()).parse(raw);
        req.data = parsed;
        req.text = async () => JSON.stringify(parsed);
        if (endpoint.path.endsWith("/confirm-order")) {
          confirmation = confirmInput.parse(parsed);
        }
      }
    }
    const execute = async () => {
      if (endpoint.path.endsWith("/initiate")) {
        const { attemptID, cartID } = initiateInput.parse(req.data);
        if (await wasRetiredCheckoutIntent(req, attemptID, cartID)) {
          assertPrincipalUnchanged(req, principal);
          return Response.json({ message: "Inspection attempt retired", outcome: "inspection-retired" },
            { headers: { "Cache-Control": "private, no-store" } });
        }
        await sweepExpiredTransfers(req);
        assertPrincipalUnchanged(req, principal);
        return inPaymentEndpoint(req, (ownedRequest) =>
          preserveNativeCheckoutHold(ownedRequest, () => endpoint.handler(ownedRequest)));
      }
      if (endpoint.path.endsWith("/confirm-order")) return inPaymentEndpoint(req, (ownedRequest) => {
        const config = adapterConfig(deps, ownedRequest);
        // Only the sandbox exercises the complete checkout with TEST proof.
        return config.mode === "test" && !canSettleTestCard(config, process.env, ownedRequest)
          ? confirmTestCardTransfer(ownedRequest, confirmInput.parse(ownedRequest.data), config)
          : endpoint.handler(ownedRequest);
      });
      if (authorizeMutation === assertCommerceCartMutation || endpoint.path === "/:id/update-item") {
        await releaseDueBeforeAvailability(req.payload, req);
        assertPrincipalUnchanged(req, principal);
        if (endpoint.path === "/:id/add-item" || endpoint.path === "/:id/remove-item" || endpoint.path === "/:id/update-item") {
          const cartID = z.uuid().parse(req.routeParams?.id);
          if (endpoint.path === "/:id/update-item") {
            if (!principal || req.headers.get(CART_EXPECTED_MEMBER_HEADER) !== principal || await req.transactionID) {
              throw new APIError("Cart member or transaction changed", 409);
            }
            return applyCartQuantity(req, endpoint, cartID, principal);
          }
          return inCommerceTransaction(req, async () => {
            // All three plugin handlers read and replace the full array. Serialize before the read,
            // not just in the write hook, so none can overwrite another handler's acknowledged edit.
            await lockCommerce(req, [`cart:${cartID}`]);
            assertPrincipalUnchanged(req, principal);
            const response = await endpoint.handler(req);
            assertPrincipalUnchanged(req, principal);
            response.headers.set("Cache-Control", "private, no-store");
            return response;
          });
        }
      }
      return endpoint.handler(req);
    };
    // The body read above awaits: the member authorized at entry must still be signed in
    // before the work runs and when any response, early or final, is returned.
    assertPrincipalUnchanged(req, principal);
    const input = confirmation;
    const webhook = isVerifiedCommerceWebhook(req);
    const settle = (value: NonNullable<typeof input>) => settleIfProviderPaid(req, value.paymentID, execute, deps, webhook);
    const response = input && !webhook ? await runReconciliation(req, input, 'confirm',
      () => input.paymentKey !== undefined && input.amount !== undefined
        ? withBrowserReturn(req, { paymentKey: input.paymentKey, amount: input.amount }, () => settle(input)) : settle(input),
      deps, { boundedRecheck: true, principal, widgetApproval: true }) : await execute();
    assertPrincipalUnchanged(req, principal);
    return response;
  } catch (error) {
    // An owned attempt read that stopped keeps its meaning: 403 authentication-required, 404 unavailable.
    const stop = attemptReadStop(req, principal, error);
    if (stop) return Response.json({ success: false, outcome: stop.outcome, error: { code: "COMMERCE_REJECTED", message: "Commerce request could not be completed." } },
      { status: stop.status, headers: { "Cache-Control": "private, no-store" } });
    return Response.json({ success: false, error: { code: "COMMERCE_REJECTED", message: "Commerce request could not be completed." } },
      { status: error instanceof APIError ? error.status : error instanceof z.ZodError || error instanceof SyntaxError ? 400 : 503, headers: { "Cache-Control": "private, no-store" } });
  } finally {
    req.text = originalText;
  }
} });
const secureEndpoint = (endpoint: Endpoint): Endpoint => secureCommerceEndpoint(endpoint);
/**
 * Address books are closed (the addresses collection denies every action). The installed plugin client (3.94.2) still
 * fetches one for every signed-in user and has no switch to stop it, so its provider points here (addressesSlug): one
 * constant empty list, no reads, no personal data, instead of a refused request that throws in the browser.
 */
const noAddressBook: Endpoint = { path: `/${NO_ADDRESS_BOOK_PATH}`, method: "get", handler: () =>
  Response.json({ docs: [], totalDocs: 0 }, { headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }) };
/** The cart's own item endpoints answer to the signed-in account, as its write hook does; payment endpoints keep the purchase check. */
const secureCartEndpoint = (endpoint: Endpoint): Endpoint => secureCommerceEndpoint(endpoint, assertCommerceCartMutation);

/**
 * The plugin's client finds a signed-in member's saved cart through users.cart (GET /users/me, select cart, first doc).
 * Virtual join, no column: only the open cart (never a purchased one), newest first, read under the carts' own access.
 */
const memberCartJoin: Field = { name: "cart", type: "join", collection: "carts" as CollectionSlug, on: "customer",
  where: { purchasedAt: { exists: false } }, defaultSort: "-updatedAt", defaultLimit: 1, maxDepth: 1, admin: { hidden: true } };
const withMemberCartJoin = (collection: CollectionConfig): CollectionConfig => collection.slug !== "users"
  || collection.fields.some((field) => "name" in field && field.name === "cart") ? collection
  : { ...collection, fields: [...collection.fields, memberCartJoin] };

export const commercePlugin: Plugin = async (config) => {
  const plugin = ecommercePlugin({
    access: { isAdmin: commerceAdmin, adminOnlyFieldAccess: commerceAdminField,
      isAuthenticated: ({ req }) => req.user?.collection === "users", isCustomer: ({ req }) => req.user?.collection === "users",
      isDocumentOwner: commerceOwnerRead, adminOrPublishedStatus: async ({ req }) => {
        if (isCmsSuperAdmin(req.user)) return true;
        const publication = await req.payload.findGlobal({ slug: "commerce-publication" as never, draft: false, depth: 0, overrideAccess: true, req });
        const where: Where = { and: [{ _status: { equals: "published" } }, { publicationApproved: { equals: true } }] };
        return commercePublicationSchema.safeParse(publication).success ? where : false;
      }, publicAccess: deny },
    customers: { slug: "users" },
    // 3.92.1 sanitizePluginConfig turns addresses:false back into a truthy
    // object, and type generation unconditionally references its definition.
    // Keep that required schema inert: no address-book CRUD or retention path.
    addresses: { addressesCollectionOverride: ({ defaultCollection }) => ({ ...defaultCollection,
      admin: { ...defaultCollection.admin, hidden: true }, endpoints: [],
      access: { admin: deny, create: deny, read: deny, update: deny, delete: deny },
      hooks: { ...defaultCollection.hooks, beforeChange: [() => { throw new APIError("Address books are disabled", 403); }] },
    }) },
    currencies: { defaultCurrency: "KRW", supportedCurrencies: [{ code: "KRW", decimals: 0, label: english.Staff.schema.koreanWon, symbol: "₩" }] },
    inventory: true, products: { variants: false, productsCollectionOverride: ({ defaultCollection }) => productsOverride(defaultCollection) },
    carts: { allowGuestCarts: false, cartsCollectionOverride: ({ defaultCollection }) => ({ ...defaultCollection,
      access: { ...defaultCollection.access, admin: commerceAdmin, delete: deny },
      forceSelect: { ...defaultCollection.forceSelect, purchasedAt: true },
      fields: withNativeSKU(defaultCollection.fields).map((field): Field => field.type === "array" && field.name === "items"
        ? { ...field, fields: [...field.fields, { name: "ticketKind", type: "text", admin: { hidden: true } },
          { name: "quantityIntent", type: "json", admin: { hidden: true } }] }
        // A stored null means open at any age; an excluded timestamp proves nothing.
        : field.type === "select" && field.name === "status" && field.virtual === true
        ? { ...field, hooks: { ...field.hooks, afterRead: [({ data }) =>
          data?.purchasedAt === null ? "active" : data?.purchasedAt ? "purchased" : undefined] } }
        : (field.type === "text" || field.type === "date" || field.type === "relationship")
        && ["secret", "purchasedAt", "customer"].includes(field.name) ? { ...field, access: { ...field.access,
          create: field.name === "secret" ? deny : commerceServerField, update: field.name === "secret" ? deny : commerceServerField } } : field),
      endpoints: (Array.isArray(defaultCollection.endpoints) ? defaultCollection.endpoints : []).filter((endpoint) => !endpoint.path.includes("merge")).map(secureCartEndpoint),
      hooks: { ...defaultCollection.hooks, beforeChange: [createSecureCart()] } }) },
    orders: { ordersCollectionOverride: ({ defaultCollection }) => ordersOverride(defaultCollection) },
    transactions: { transactionsCollectionOverride: ({ defaultCollection }) => transactionsOverride(defaultCollection) },
    payments: { paymentMethods: [tossPaymentAdapter] },
  });
  const result = await plugin({ ...config, collections: [...(config.collections ?? [])], endpoints: [...(config.endpoints ?? [])] });
  return { ...result, collections: [...(result.collections ?? []).map(withMemberCartJoin), ...CommerceEditionCollections],
    endpoints: [...(result.endpoints ?? []).map((endpoint) => endpoint.path.startsWith("/payments/") ? secureEndpoint(endpoint) : endpoint), noAddressBook] };
};
