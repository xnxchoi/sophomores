import { z } from "zod";
import type { CommerceDocument } from "./_shared/transaction";
import { reviewedTestChannel } from "../tickets/portone/config";

const staffReceiptTime = z.iso.datetime({ offset: true });

/** Receipt of test-channel funds is never inferred from the gateway result or the current deployment mode. */
export function isFundedOrder(order: CommerceDocument): boolean {
  if ((order.status !== "processing" && order.status !== "completed") ||
    typeof order.paymentChannel !== "string" || !order.paymentChannel.trim()) return false;
  if (order.paymentMethod === "card" && order.paymentMode === "live") {
    return order.paymentChannel !== "bank-transfer" && order.paymentChannel !== reviewedTestChannel?.channelKey &&
      order.paymentChannel !== process.env.PORTONE_SANDBOX_TEST_CHANNEL_KEY;
  }
  const needsTransfer = (order.paymentMethod === "card" && order.paymentMode === "test" && order.paymentChannel !== "bank-transfer") ||
    (order.paymentMethod === "bank-transfer" && order.paymentMode === "manual" && order.paymentChannel === "bank-transfer");
  return needsTransfer && typeof order.transferConfirmedBy === "string" && order.transferConfirmedBy.trim() !== "" &&
    staffReceiptTime.safeParse(order.transferConfirmedAt).success;
}

export function isFundedPayment(order: CommerceDocument, payment: CommerceDocument): boolean {
  const channel = payment.portone;
  return isFundedOrder(order) && payment.status === "succeeded" && payment.paymentMethod === "portone" &&
    payment.checkoutMethod === order.paymentMethod && !!channel && typeof channel === "object" &&
    "paymentMode" in channel && channel.paymentMode === order.paymentMode &&
    "channelKey" in channel && channel.channelKey === order.paymentChannel;
}
