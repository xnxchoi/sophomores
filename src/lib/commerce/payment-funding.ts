import { z } from "zod";
import type { CommerceDocument } from "./_shared/transaction";

const staffReceiptTime = z.iso.datetime({ offset: true });

/** Local order completion under a Toss TEST key. Not authority to deliver externally or claim real funds. */
export function isSettledTestCardPayment(order: CommerceDocument, payment: CommerceDocument): boolean {
  return (order.status === "processing" || order.status === "completed") &&
    payment.status === "succeeded" && matchesTestCardPayment(order, payment);
}

/** Recognize a refunded sandbox card for contradiction review, not as paid or refundable. */
export function isRefundedTestCardPayment(order: CommerceDocument, payment: CommerceDocument): boolean {
  return order.status === "refunded" && payment.status === "cancelled" && matchesTestCardPayment(order, payment);
}

function matchesTestCardPayment(order: CommerceDocument, payment: CommerceDocument): boolean {
  return order.paymentProvider === "toss" && order.paymentMethod === "card" && order.paymentMode === "test" &&
    typeof order.paymentChannel === "string" && order.paymentChannel.startsWith("test_gck_") &&
    order.transferReference == null && order.transferConfirmedAt == null && order.transferConfirmedBy == null &&
    payment.paymentMethod === "toss" && payment.checkoutMethod === "card" &&
    typeof payment.toss === "object" && payment.toss !== null &&
    Reflect.get(payment.toss, "paymentMode") === "test" && Reflect.get(payment.toss, "clientKey") === order.paymentChannel;
}

/** Receipt of test-channel funds is never inferred from the gateway result or the current deployment mode. */
export function isFundedOrder(order: CommerceDocument): boolean {
  if ((order.status !== "processing" && order.status !== "completed") ||
    typeof order.paymentChannel !== "string" || !order.paymentChannel.trim()) return false;
  if (order.paymentMethod === "card" && order.paymentMode === "live") {
    if (order.paymentProvider !== "portone") return order.paymentChannel.startsWith("live_gck_");
    // The original reviewed TEST channel remains disqualified from historical LIVE proof.
    return order.paymentChannel !== "bank-transfer" &&
      order.paymentChannel !== "channel-key-23c1cd59-1efd-42b7-b3ec-192f1c7bd221" &&
      order.paymentChannel !== process.env.PORTONE_SANDBOX_TEST_CHANNEL_KEY;
  }
  const needsTransfer = (order.paymentMethod === "card" && order.paymentMode === "test" && order.paymentChannel !== "bank-transfer") ||
    (order.paymentMethod === "bank-transfer" && order.paymentMode === "manual" && order.paymentChannel === "bank-transfer");
  return needsTransfer && typeof order.transferConfirmedBy === "string" && order.transferConfirmedBy.trim() !== "" &&
    staffReceiptTime.safeParse(order.transferConfirmedAt).success;
}

export function isFundedPayment(order: CommerceDocument, payment: CommerceDocument): boolean {
  const historical = payment.paymentMethod === "portone";
  const channel = historical ? payment.portone : payment.toss;
  const key = historical ? "channelKey" : "clientKey";
  const provider = order.paymentMethod === "bank-transfer" ? "bank-transfer" : payment.paymentMethod;
  return isFundedOrder(order) && payment.status === "succeeded" &&
    (historical || payment.paymentMethod === "toss") &&
    (order.paymentProvider === provider || (order.paymentProvider == null && !historical)) &&
    payment.checkoutMethod === order.paymentMethod && !!channel && typeof channel === "object" &&
    "paymentMode" in channel && channel.paymentMode === order.paymentMode &&
    Reflect.get(channel, key) === order.paymentChannel;
}
