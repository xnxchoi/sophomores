import { createHash } from "node:crypto";
import { APIError, type PayloadRequest } from "payload";
import { z } from "zod";
import { isCmsSuperAdmin } from "@/lib/auth/access";
import { createCommerce, findCommerce, inPaymentTransaction, lockCommerce, updateCommerce } from "./_shared/transaction";
import { refundableOrderStatuses } from "./order-refund";
import { refundPolicy, refundTerms } from "./refund-policy";
import { requestOrderRefund, type RefundDependencies } from "./payments/refund";

const collection = "commerce-order-requests" as const;
const requestKind = z.enum(["cancel", "return", "exchange"]);
const requestReason = z.enum(["changed-mind", "damaged", "wrong-item", "late", "other"]);
export const orderRequestInput = z.strictObject({
  orderID: z.uuid(), kind: requestKind, reason: requestReason,
  note: z.string().trim().max(500).optional(), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
});
export const orderRequestDecision = z.strictObject({
  action: z.literal("order-request-decision"), orderID: z.uuid(), requestID: z.uuid(),
  decision: z.enum(["approve", "decline", "complete-exchange"]), reason: z.string().trim().min(1).max(200),
});
type Order = {
  id: string; status?: string | null; commerceVersion?: unknown; commerceSnapshot?: unknown;
  fulfillment?: { status?: string | null; deliveredAt?: string | null } | null;
  commerceRefund?: { refundedAt?: string | null } | null;
  amount?: number | null; paymentMethod?: string | null; paymentProvider?: string | null; transferConfirmedAt?: string | null;
};
type RequestRecord = {
  id: string; kind: z.infer<typeof requestKind>; reason: z.infer<typeof requestReason>;
  state: "requested" | "approved" | "declined" | "completed";
  note?: string | null; createdAt: string; decidedAt?: string | null;
};

async function findOrder(req: PayloadRequest, id: string, customer?: string): Promise<Order> {
  const { docs } = await req.payload.find({ collection: "orders", where: {
    id: { equals: id }, ...(customer === undefined ? {} : { customer: { equals: customer } }),
  }, limit: 1, depth: 0, overrideAccess: true, req, select: {
    status: true, commerceVersion: true, commerceSnapshot: true, fulfillment: true, commerceRefund: true,
    amount: true, paymentMethod: true, paymentProvider: true, transferConfirmedAt: true,
  } });
  const order = docs[0];
  if (!order || order.commerceVersion !== "commerce-v1") throw new APIError("Order unavailable", 404);
  return order;
}

async function readRequests(req: PayloadRequest, orderID: string): Promise<RequestRecord[]> {
  const { docs } = await req.payload.find({ collection, where: { order: { equals: orderID } },
    sort: ["-createdAt", "-id"], limit: 1, depth: 0, overrideAccess: true, req });
  return docs;
}

export async function readLatestStaffOrderRequest(req: PayloadRequest, orderID: string) {
  if (!isCmsSuperAdmin(req.user)) return null;
  const [request] = await readRequests(req, orderID);
  if (!request) return null;
  const { id, kind, state, reason, note, createdAt, decidedAt } = request;
  return { id, kind, state, reason, note, createdAt, decidedAt };
}

// Only called by the verified refund writer within the order-benefits transaction.
export async function completeRefundedOrderRequest(req: PayloadRequest, orderID: string) {
  const [record] = await readRequests(req, orderID);
  if (record?.state === "approved" && record.kind !== "exchange") {
    await updateCommerce(req, collection, record.id, { state: "completed" });
  }
}

export async function assertNoApprovedCancellation(req: PayloadRequest, orderID: string) {
  const [request] = await readRequests(req, orderID);
  if (request?.kind === "cancel" && request.state === "approved") throw new APIError("Cancellation approved", 409, undefined, true);
}

type Unavailable = "shipped" | "closed" | "personalised-edition" | "not-refundable-product";
type Eligibility = { action: "cancel" | "return"; unavailable?: never } | { action: null; unavailable: Unavailable };

export function orderRequestEligibility(order: Order, eventStartsAt?: unknown, now?: number): Eligibility {
  if (!refundableOrderStatuses.includes(order.status ?? "")) return { action: null, unavailable: "closed" };
  const policy = refundPolicy(order.commerceSnapshot);
  if (!policy.refundable) return { action: null, unavailable: policy.reason };
  if (refundTerms(policy, eventStartsAt, now).kind === "closed") return { action: null, unavailable: "closed" };
  if (order.paymentMethod !== "card" || order.paymentProvider !== "toss" || order.transferConfirmedAt) return { action: null, unavailable: "closed" };
  const stage = order.fulfillment?.status ?? "pending";
  if (stage === "pending" || stage === "packed") return { action: "cancel" };
  if (stage === "delivered" && policy.cutoff === "none") return { action: "return" };
  return { action: null, unavailable: stage === "shipped" ? "shipped" : "closed" };
}

async function eligibility(req: PayloadRequest, order: Order) {
  const policy = refundPolicy(order.commerceSnapshot);
  if (!policy.refundable || policy.cutoff !== "event") return orderRequestEligibility(order);
  const eventID = z.object({ eventID: z.uuid() }).safeParse(order.commerceSnapshot);
  const event = eventID.success ? await req.payload.findByID({ collection: "commerce-events", id: eventID.data.eventID,
    depth: 0, disableErrors: true, overrideAccess: true, req, select: { partIStartsAt: true } }) : null;
  return orderRequestEligibility(order, event?.partIStartsAt);
}

async function project(req: PayloadRequest, order: Order, record: RequestRecord | undefined) {
  const refundedAt = order.commerceRefund?.refundedAt ?? undefined;
  const refunded = record?.state === "completed" && record.kind !== "exchange" && order.status === "refunded" && !!refundedAt;
  const request = record ? { kind: record.kind, reason: record.reason, createdAt: record.createdAt,
    decidedAt: record.decidedAt ?? undefined, state: record.state,
    ...(refunded ? { refundAmount: order.amount, refundedAt } : {}) } : null;
  const allowed = request?.state === "requested" || request?.state === "approved" ?
    { action: null, unavailable: "closed" as const } : await eligibility(req, order);
  return { ...allowed, request, returnUntil: null };
}

export async function readOrderAfterSale(req: PayloadRequest, customer: string, orderID: string) {
  const order = await findOrder(req, orderID, customer);
  const [request] = await readRequests(req, order.id);
  return project(req, order, request);
}

const admits = (allowed: Eligibility, kind: RequestRecord["kind"]) =>
  allowed.action === (kind === "exchange" ? "return" : kind);
const unavailable = () => new APIError("Order request unavailable", 409, undefined, true);

export async function submitOrderRequest(req: PayloadRequest, customer: string, input: z.infer<typeof orderRequestInput>) {
  return inPaymentTransaction(req, async () => {
    // Fulfillment and refund also serialize at this boundary; do not decide on a pre-lock snapshot.
    await lockCommerce(req, [`order-benefits:${input.orderID}`]);
    const order = await findOrder(req, input.orderID, customer);
    const [current] = await readRequests(req, order.id);
    const replayKey = createHash("sha256").update(JSON.stringify([order.id, input.idempotencyKey])).digest("hex");
    const previous = await findCommerce(req, collection, "replayKey", replayKey);
    if (previous) {
      if (previous.kind !== input.kind || previous.reason !== input.reason || (previous.note ?? "") !== (input.note ?? "")) throw unavailable();
      return project(req, order, current);
    }
    if (current?.state === "requested" || current?.state === "approved" || !admits(await eligibility(req, order), input.kind)) throw unavailable();
    await createCommerce(req, collection, { order: order.id, replayKey, kind: input.kind, reason: input.reason,
      note: input.note, state: "requested" });
    const [created] = await readRequests(req, order.id);
    return project(req, order, created);
  });
}

export async function decideOrderRequest(req: PayloadRequest, input: z.infer<typeof orderRequestDecision>, deps?: RefundDependencies) {
  if (!isCmsSuperAdmin(req.user)) throw new APIError("Administrator required", 403);
  if (await req.transactionID) throw new Error("An order decision cannot run inside a caller transaction");
  const kind = await inPaymentTransaction(req, async () => {
    await lockCommerce(req, [`order-benefits:${input.orderID}`]);
    const order = await findOrder(req, input.orderID);
    const [record] = await readRequests(req, order.id);
    if (!record || record.id !== input.requestID) throw unavailable();
    if (input.decision === "approve" && record.state === "approved") return record.kind;
    if (input.decision === "approve" && record.state === "completed") return null;
    if ((input.decision === "decline" && record.state === "declined") ||
      (input.decision === "complete-exchange" && record.kind === "exchange" && record.state === "completed")) return null;
    if (input.decision === "complete-exchange" ? record.kind !== "exchange" || record.state !== "approved" :
      record.state !== "requested" || (input.decision === "approve" && !admits(await eligibility(req, order), record.kind))) throw unavailable();
    const state = input.decision === "approve" ? "approved" : input.decision === "decline" ? "declined" : "completed";
    await updateCommerce(req, collection, record.id, { state, decidedAt: new Date().toISOString(),
      decidedBy: req.user!.id, decisionReason: input.reason });
    return state === "approved" ? record.kind : null;
  });
  // Never invoke the payment provider before the decision is durably recorded.
  if (kind === "cancel" || kind === "return") {
    return requestOrderRefund({ req, orderID: input.orderID,
      reason: kind === "cancel" ? "Approved cancellation request" : "Approved return request", deps });
  }
  return { outcome: "decision-recorded" as const };
}
