import type { PayloadRequest } from "payload";
import { sharedGuestSalePin } from "../event-tickets";
import { loadCommerceOffer } from "../catalogue";
import { hasGuestSponsorMembership } from "../membership";
import { accountAllowanceAdmits } from "../reservations";
import { nativePurchaseSnapshotSchema } from "../native-edition-receipt";
import { commerceSnapshotHash } from "../snapshot-hash";

/** Read only the buyer's saved cart. The destination cannot replace a different line;
 * an unfinished payment locks the existing cart even when there are no lines. */
async function canUseGuestCart(req: PayloadRequest, customerID: string, guestProductID: string): Promise<boolean> {
  const open = await req.payload.find({ collection: "carts", req, overrideAccess: false, depth: 0, limit: 2,
    select: { customer: true, items: { product: true }, purchasedAt: true },
    where: { and: [{ customer: { equals: customerID } }, { purchasedAt: { exists: false } }] } });
  if (open.docs.length === 0) return true;
  const [cart] = open.docs;
  if (open.docs.length !== 1 || cart.customer !== customerID || cart.purchasedAt != null) return false;
  const items = cart.items ?? [];
  if (items.length && !(items.length === 1 && items[0].product === guestProductID)) return false;
  // Same cart-scoped existence check as createSecureCart; do not expose any payment details.
  const active = await req.payload.count({ collection: "transactions", req, overrideAccess: true,
    where: { and: [{ cart: { equals: cart.id } }, { status: { in: ["pending", "processing"] } }] } });
  return active.totalDocs === 0;
}

/** A link to the current sale, not authority to purchase. Reservation rechecks quantities and membership under lock. */
export async function canBuyReceiptGuestTicket(req: PayloadRequest, orderID: string, total: number, order: {
  customer?: unknown; commerceSnapshot?: unknown; commerceAttemptID?: string | null; transactions?: unknown[] | null;
  status?: unknown;
}): Promise<boolean> {
  const user = req.user;
  const sale = sharedGuestSalePin();
  if (user?.collection !== "users" || user.id !== order.customer || !sale ||
      (order.status !== "processing" && order.status !== "completed") ||
      !order.commerceAttemptID || order.transactions?.length !== 1 || order.transactions[0] !== order.commerceAttemptID) return false;
  const snapshot = nativePurchaseSnapshotSchema.safeParse(order.commerceSnapshot);
  if (!snapshot.success || snapshot.data.customerID !== user.id || snapshot.data.editionKind !== "personal" ||
      snapshot.data.eventID !== sale.eventID || snapshot.data.totalAmount !== total) return false;
  const payment = await req.payload.findByID({ collection: "transactions", id: order.commerceAttemptID, req,
    overrideAccess: false, disableErrors: true, depth: 0, select: { status: true, order: true, customer: true,
      commerceReviewHold: true, commerceResolutionConflict: true, amount: true, currency: true, paymentMethod: true,
      portone: { snapshotHash: true }, toss: { snapshotHash: true } } });
  if (payment?.id !== order.commerceAttemptID || payment.status !== "succeeded" || payment.order !== orderID ||
      payment.customer !== user.id || payment.commerceReviewHold || payment.commerceResolutionConflict ||
      payment.amount !== total || payment.currency !== snapshot.data.currency ||
      (payment.paymentMethod === "portone" ? payment.portone : payment.paymentMethod === "toss" ? payment.toss : null)?.snapshotHash !==
        commerceSnapshotHash(snapshot.data)) return false;
  if (!await hasGuestSponsorMembership(req.payload, String(user.id), req)) return false;
  const offer = await loadCommerceOffer(req.payload, req, sale.productID);
  if (!offer?.ticketTarget || offer.event.id !== sale.eventID || offer.productID !== sale.productID || offer.availableQuantity < 1) return false;
  if (!await canUseGuestCart(req, String(user.id), sale.productID)) return false;
  return accountAllowanceAdmits(req, { customerID: String(user.id), eventID: sale.eventID, productID: sale.productID, quantity: 1,
    accountLimit: Math.min(offer.maximumQuantity, offer.maximumPerPerson ?? offer.maximumQuantity), guest: true });
}
