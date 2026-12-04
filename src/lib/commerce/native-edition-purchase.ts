import { readCommerce } from "./_shared/transaction";
import { assertEditionIMemberTicket, resolveEventTicketTarget, unlockEventTicketConfiguration, sharedEventTicketsEnabled } from "./event-tickets";
import type { PayloadRequest } from "payload";
import { z } from "zod";
import { type ShippingAddress } from "./contracts";
import { readNativeEditionQuote } from "./native-edition-quote";
import { nativePurchaseSnapshotSchema } from "./native-edition-receipt";
import { CURRENT_EDITION_RULE_VERSION } from "./edition-rules";
import { relationshipID } from "./_shared/transaction";

/** A published native edition's own record: the source of its sale window, shipping fee and revisions. */
export const nativeEditionProductSchema = z.object({
  id: z.uuid(), commerceModel: z.literal("native-edition-v2"),
  _status: z.literal("published"), publicationApproved: z.literal(true),
  updatedAt: z.string().min(1),
  saleStartsAt: z.iso.datetime({ offset: true }), saleEndsAt: z.iso.datetime({ offset: true }),
  shippingFeeKRW: z.int().min(0), dispatchSchedule: z.string().trim().min(1),
  event: z.unknown(),
});

export type NativeEditionProduct = Readonly<z.infer<typeof nativeEditionProductSchema>>;

/** The published native product record (SYSTEM read, published and approved only); undefined when there is none. */
export async function findNativeEditionProduct(req: PayloadRequest, productID: string): Promise<unknown> {
  const { docs } = await req.payload.find({
    collection: "products", draft: false, depth: 0, limit: 1, pagination: false, overrideAccess: true, req,
    where: { and: [{ id: { equals: productID } }, { _status: { equals: "published" } },
      { publicationApproved: { equals: true } }, { commerceModel: { equals: "native-edition-v2" } }] },
  });
  return docs[0];
}

/**
 * The one derivation of a native edition's quote from its product record, shared by the checkout page's quote and the
 * prepare snapshot, so what Pay shows and what prepare charges come from the same terms, fee and revisions. Null when
 * the buyer or the edition can't be quoted now (readNativeEditionQuote), or the record moved on since it was read.
 */
export async function quoteNativeEditionProduct(req: PayloadRequest, product: NativeEditionProduct, variantID: string, quantity: number) {
  const productID = product.id;
  const quote = await readNativeEditionQuote(req, { productID, variantID, quantity }, async () => ({
    productID, variantID, revision: product.updatedAt,
    saleStartsAt: product.saleStartsAt, saleEndsAt: product.saleEndsAt,
    shippingCountry: "KR", shippingAmount: product.shippingFeeKRW,
    disclosureRevision: product.updatedAt, fulfillmentRevision: product.updatedAt, benefitRevision: "edition-rule-v" + CURRENT_EDITION_RULE_VERSION,
  }));
  return quote && quote.productVersion === product.updatedAt ? quote : null;
}

/**
 * A bundle edition's launch event and member ticket target, the eligibility prepare holds it to: shared by the checkout
 * quote and the purchase snapshot, so the page never quotes a bundle prepare would refuse. Throws when it can't be sold.
 */
export async function resolveNativeEditionTicket(req: PayloadRequest, product: NativeEditionProduct,
  quote: Readonly<{ editionEntitlements: Readonly<{ freeLaunchTicket: boolean }> }>) {
  const eventID = quote.editionEntitlements.freeLaunchTicket ? z.uuid().parse(relationshipID(product.event)) : null;
  const event = eventID === null ? null : await readCommerce(req, "commerce-events", eventID);
  // As reservePurchase: the bundle's own approved event, never a guest offer's product sold as membership.
  if (eventID !== null && (!event || event.id !== eventID || event.publicationApproved !== true)) throw new Error("Launch event unavailable");
  const config = unlockEventTicketConfiguration.safeParse(event?.unlockTicketConfiguration);
  if (event?.unlockTicketConfiguration != null && !config.success) throw new Error("Event ticket configuration unavailable");
  if (config.success && config.data.guestProductID === product.id) throw new Error("Guest offer cannot be bought as an edition");
  const memberTicketTarget = event && config.success && "mode" in config.data ? resolveEventTicketTarget(event, "member", product.id) : undefined;
  assertEditionIMemberTicket(product.id, eventID, memberTicketTarget);
  if (event && memberTicketTarget && !sharedEventTicketsEnabled(event.id, memberTicketTarget)) throw new Error("Shared event tickets are disabled");
  return { eventID, memberTicketTarget };
}

export async function buildNativePurchaseSnapshot(req: PayloadRequest, input: {
  cartID: string; productID: string; variantID: string; quantity?: number; shippingAddress: ShippingAddress;
}) {
  const { cartID, productID, variantID, shippingAddress } = input;
  const product = nativeEditionProductSchema.parse(await findNativeEditionProduct(req, productID));
  if (product.id !== productID) throw new Error("Native product identity mismatch");
  const quote = await quoteNativeEditionProduct(req, product, variantID, input.quantity ?? 1);
  if (!quote) throw new Error("Native edition is not available");
  const { eventID, memberTicketTarget } = await resolveNativeEditionTicket(req, product, quote);
  return nativePurchaseSnapshotSchema.parse({
    version: 2, kind: "native-edition-v1", customerID: quote.customerID, cartID, productID, releaseID: quote.releaseID,
    eventID, productVersion: quote.productVersion, variantID, variantVersion: quote.edition.variantVersion,
    optionID: quote.edition.optionID, variantTypeID: quote.edition.variantTypeID, editionLabel: quote.edition.label,
    editionKind: quote.editionKind, editionRuleVersion: quote.editionRuleVersion, editionEntitlements: quote.editionEntitlements,
    maximumQuantity: quote.maximumQuantity, termsRevision: quote.termsRevision, disclosureRevision: quote.publicationVersion,
    fulfillmentRevision: quote.fulfillmentRevision, benefitRevision: quote.benefitRevision,
    quantity: quote.quantity, currency: quote.currency, unitAmount: quote.unitAmount,
    shippingAmount: quote.shippingAmount, totalAmount: quote.totalAmount, orderName: quote.productName, shippingAddress, ...(memberTicketTarget ? { memberTicketTarget } : {}),
  });
}
