import { createHash } from "node:crypto";
import { APIError, type PayloadRequest } from "payload";
import { z } from "zod";
import { isCmsSuperAdmin } from "@/lib/auth/access";
import { createCommerce, findCommerce, inPaymentTransaction, lockCommerce, readCommerce, relationshipID, updateCommerce } from "./_shared/transaction";
import { refundableOrderStatuses } from "./order-refund";
import { refundPolicy, refundTerms } from "./refund-policy";
import { findRefundRequest, requestOrderRefund, type RefundDependencies } from "./payments/refund";

const collection = "commerce-order-requests" as const;
const requestKind = z.enum(["cancel", "return", "exchange"]);
const requestReason = z.enum(["changed-mind", "damaged", "wrong-item", "late", "other"]);
const defectDisposition = z.enum(["confirmed", "not-confirmed"]);
export const orderRequestInput = z.strictObject({
  orderID: z.uuid(), kind: requestKind, reason: requestReason,
  note: z.string().trim().max(500).optional(), idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
});
export const orderRequestDecision = z.strictObject({
  action: z.literal("order-request-decision"), orderID: z.uuid(), requestID: z.uuid(),
  decision: z.enum(["approve", "decline", "receive-return", "inspect-return", "refund-return", "complete-exchange"]), reason: z.string().trim().min(1).max(200),
  defectDisposition: defectDisposition.optional(),
}).refine((input) => input.defectDisposition === undefined || input.decision === "inspect-return");
const evidence = z.strictObject({ at: z.iso.datetime(), by: z.string().min(1), reason: z.string().min(1).max(200) });
const progressSchema = z.strictObject({
  received: evidence.optional(), inspected: evidence.extend({ defectDisposition: defectDisposition.optional() }).optional(), refundDispatches: z.int().positive().optional(),
  declined: evidence.optional(),
}).refine((value) => !value.inspected || !!value.received);
const progressOf = (record: RequestRecord) => progressSchema.parse(record.progress ?? {});
const hasRecordedRefund = (order?: Order) => order?.status === "refunded" && !!order.commerceRefund?.refundedAt;

type Order = {
  id: string; transactions?: unknown; status?: string | null; commerceVersion?: unknown; commerceSnapshot?: unknown;
  fulfillment?: { status?: string | null; deliveredAt?: string | null } | null;
  commerceRefund?: { refundedAt?: string | null } | null;
  amount?: number | null; paymentMethod?: string | null; paymentProvider?: string | null; transferConfirmedAt?: string | null;
};
type RequestRecord = {
  id: string; kind: z.infer<typeof requestKind>; reason: z.infer<typeof requestReason>;
  state: "requested" | "approved" | "declined" | "completed";
  progress?: unknown; note?: string | null; createdAt: string; decidedAt?: string | null;
};

async function findOrder(req: PayloadRequest, id: string, customer?: string): Promise<Order> {
  const { docs } = await req.payload.find({ collection: "orders", where: {
    id: { equals: id }, ...(customer === undefined ? {} : { customer: { equals: customer } }),
  }, limit: 1, depth: 0, overrideAccess: true, req, select: {
    status: true, commerceVersion: true, commerceSnapshot: true, fulfillment: true, commerceRefund: true,
    amount: true, transactions: true, paymentMethod: true, paymentProvider: true, transferConfirmedAt: true,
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
  const progress = progressOf(request);
  const order = state === "approved" || (state === "requested" && kind === "return") ? await findOrder(req, orderID) : undefined;
  const linked = Array.isArray(order?.transactions) && order.transactions.length === 1;
  const refund = linked && order ? await refundLedgerFor(req, order) : undefined;
  const refundRecorded = kind === "return" && hasRecordedRefund(order);
  const defectInspectionRequired = kind === "return" && isPersonalised(order?.commerceSnapshot) && !progress.inspected?.defectDisposition;
  return { id, kind, state, reason, note, createdAt, decidedAt,
    received: !!progress.received, inspected: !!progress.inspected && !defectInspectionRequired,
    defectInspectionRequired,
    refundRecorded,
    canDecline: state === "requested" || state === "approved" && !refundRecorded && linked && await mayDecline(req, request, refund),
  };
}

// Only called by the verified refund writer within the order-benefits transaction.
export async function completeRefundedOrderRequest(req: PayloadRequest, orderID: string, snapshot: unknown) {
  const [record] = await readRequests(req, orderID);
  if (!record) return;
  const cancel = record.kind === "cancel" && (record.state === "requested" || record.state === "approved");
  const inspectedReturn = record.kind === "return" && record.state === "approved" &&
    permitsReturnCompletion(record, snapshot, progressOf(record));
  if (cancel || inspectedReturn) {
    await updateCommerce(req, collection, record.id, { state: "completed" });
  }
}

export async function assertNoApprovedCancellation(req: PayloadRequest, orderID: string) {
  const [request] = await readRequests(req, orderID);
  if (request?.kind === "cancel" && request.state === "approved") throw new APIError("Cancellation approved", 409, undefined, true);
}

type Unavailable = "shipped" | "closed" | "personalised-edition" | "not-refundable-product";
type Eligibility = { action: "cancel" | "return"; unavailable?: never; defectOnly?: true } | { action: null; unavailable: Unavailable; defectOnly?: never };
const isDefectReturn = ({ kind, reason }: Pick<RequestRecord, "kind" | "reason">) =>
  kind === "return" && (reason === "damaged" || reason === "wrong-item");
const isPersonalised = (snapshot: unknown) => {
  const policy = refundPolicy(snapshot);
  return !policy.refundable && policy.reason === "personalised-edition";
};
const confirmedDefect = (record: RequestRecord, progress: ReturnType<typeof progressOf>) =>
  isDefectReturn(record) && progress.inspected?.defectDisposition === "confirmed";
const permitsReturnCompletion = (record: RequestRecord, snapshot: unknown, progress: ReturnType<typeof progressOf>) =>
  !!progress.inspected && (!isPersonalised(snapshot) || confirmedDefect(record, progress));

export function orderRequestEligibility(order: Order, eventStartsAt?: unknown, now?: number): Eligibility {
  if (!refundableOrderStatuses.includes(order.status ?? "")) return { action: null, unavailable: "closed" };
  const policy = refundPolicy(order.commerceSnapshot);
  const stage = order.fulfillment?.status ?? "pending";
  const tossCard = order.paymentMethod === "card" && order.paymentProvider === "toss" && !order.transferConfirmedAt;
  if (!policy.refundable && policy.reason === "personalised-edition" && stage === "delivered" && tossCard) {
    return { action: "return", defectOnly: true };
  }
  if (!policy.refundable) return { action: null, unavailable: policy.reason };
  if (refundTerms(policy, eventStartsAt, now).kind === "closed") return { action: null, unavailable: "closed" };
  if (!tossCard) return { action: null, unavailable: "closed" };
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

async function requestEligibility(req: PayloadRequest, order: Order): Promise<Eligibility> {
  const available = await eligibility(req, order);
  if (!available.action) return available;
  return await ledgerAvailable(req, await refundLedgerFor(req, order)) ? available : { action: null, unavailable: "closed" };
}

async function project(req: PayloadRequest, order: Order, record: RequestRecord | undefined) {
  const refundedAt = order.commerceRefund?.refundedAt ?? undefined;
  const refunded = record?.state === "completed" && record.kind !== "exchange" && order.status === "refunded" && !!refundedAt;
  const request = record ? { kind: record.kind, reason: record.reason, createdAt: record.createdAt,
    decidedAt: record.decidedAt ?? undefined, state: record.state,
    ...(refunded ? { refundAmount: order.amount, refundedAt } : {}) } : null;
  const allowed = request?.state === "requested" || request?.state === "approved" ?
    { action: null, unavailable: "closed" as const } : await requestEligibility(req, order);
  return { ...allowed, request, returnUntil: null };
}

export async function readOrderAfterSale(req: PayloadRequest, customer: string, orderID: string) {
  const order = await findOrder(req, orderID, customer);
  const [request] = await readRequests(req, order.id);
  return project(req, order, request);
}

const admits = (allowed: Eligibility, request: Pick<RequestRecord, "kind" | "reason">) =>
  allowed.action === (request.kind === "exchange" ? "return" : request.kind) &&
  (!allowed.defectOnly || isDefectReturn(request));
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
    if (current?.state === "requested" || current?.state === "approved" || !admits(await requestEligibility(req, order), input)) throw unavailable();
    await createCommerce(req, collection, { order: order.id, replayKey, kind: input.kind, reason: input.reason,
      note: input.note, state: "requested" });
    const [created] = await readRequests(req, order.id);
    return project(req, order, created);
  });
}

async function refundLedgerFor(req: PayloadRequest, order: Order) {
  if (!Array.isArray(order.transactions) || order.transactions.length !== 1) throw unavailable();
  return findRefundRequest(req, relationshipID(order.transactions[0]));
}

// A later approved request can reuse the payment's immutable provider ledger and idempotency key.
export async function hasActiveOrderRefund(req: PayloadRequest, orderID: string) {
  const [record] = await readRequests(req, orderID);
  return record?.state === "approved" && !!progressOf(record).refundDispatches;
}

export async function ledgerAvailable(req: PayloadRequest, refund: Awaited<ReturnType<typeof findRefundRequest>>, requestID?: string) {
  if (!refund) return true;
  if (!refund.orderRequestID) return false; // An earlier standalone refund may already have reached Toss.
  if (refund.orderRequestID === requestID) return true;
  const previous = await readCommerce(req, collection, refund.orderRequestID);
  return previous.state === "declined" && !progressSchema.parse(previous.progress ?? {}).refundDispatches;
}

async function mayDecline(req: PayloadRequest, record: RequestRecord, refund: Awaited<ReturnType<typeof findRefundRequest>>) {
  return !progressOf(record).refundDispatches && await ledgerAvailable(req, refund, record.id);
}

/** Called under order-benefits by the existing refund path, including the generic admin action. */
export async function assertOrderRequestAllowsRefund(req: PayloadRequest, orderID: string, requestID?: string) {
  const [record] = await readRequests(req, orderID);
  if (!requestID && record?.state !== "requested" && record?.state !== "approved") return false;
  if (!requestID || record?.id !== requestID || record.state !== "approved" ||
      record.kind === "exchange" || (record.kind === "return" && !progressOf(record).inspected)) throw unavailable();
  return confirmedDefect(record, progressOf(record));
}

/** Fence staff resolution before the provider can be called; a failed commit cannot authorize dispatch. */
export async function recordOrderRequestDispatch(req: PayloadRequest, orderID: string, requestID: string, permitsDispatch: () => boolean) {
  return inPaymentTransaction(req, async () => {
    await lockCommerce(req, [`order-benefits:${orderID}`]);
    await assertOrderRequestAllowsRefund(req, orderID, requestID);
    if (!permitsDispatch()) return false;
    const [record] = await readRequests(req, orderID);
    const progress = progressOf(record!);
    await updateCommerce(req, collection, requestID, {
      progress: { ...progress, refundDispatches: (progress.refundDispatches ?? 0) + 1 },
    });
    return true;
  });
}

/** Called once by the invocation that reserved a dispatch and proved its own POST had no effect. */
export async function releaseOrderRequestDispatch(req: PayloadRequest, orderID: string, requestID: string) {
  return inPaymentTransaction(req, async () => {
    await lockCommerce(req, [`order-benefits:${orderID}`]);
    const [record] = await readRequests(req, orderID);
    if (record?.id !== requestID || record.state !== "approved") return;
    const { refundDispatches, ...progress } = progressOf(record);
    if (!refundDispatches) throw unavailable();
    await updateCommerce(req, collection, requestID, {
      progress: refundDispatches === 1 ? progress : { ...progress, refundDispatches: refundDispatches - 1 },
    });
  });
}

export async function decideOrderRequest(req: PayloadRequest, input: z.infer<typeof orderRequestDecision>, deps?: RefundDependencies) {
  const staff = req.user;
  if (!staff || !isCmsSuperAdmin(staff)) throw new APIError("Administrator required", 403);
  if (await req.transactionID) throw new Error("An order decision cannot run inside a caller transaction");
  const dispatch = await inPaymentTransaction(req, async () => {
    await lockCommerce(req, [`order-benefits:${input.orderID}`]);
    const order = await findOrder(req, input.orderID);
    const [record] = await readRequests(req, order.id);
    if (!record || record.id !== input.requestID) throw unavailable();
    const audit = { at: new Date().toISOString(), by: String(staff.id), reason: input.reason };
    const progress = progressOf(record);
    const personalised = isPersonalised(order.commerceSnapshot);
    switch (input.decision) {
      case "approve":
        if (record.state === "completed") return null;
        if (record.state === "requested" && (hasRecordedRefund(order)
          ? record.kind === "return" && (!personalised || isDefectReturn(record))
          : admits(await eligibility(req, order), record))) {
          await updateCommerce(req, collection, record.id, { state: "approved", decidedAt: audit.at,
            decidedBy: staff.id, decisionReason: audit.reason });
        } else if (record.state !== "approved") throw unavailable();
        return record.kind === "cancel" ? "cancel" : null;
      case "decline":
        if (record.state === "declined") return null;
        if (!["requested", "approved"].includes(record.state) ||
            (record.kind === "return" && record.state === "approved" && hasRecordedRefund(order)) ||
            !await mayDecline(req, record, await refundLedgerFor(req, order))) throw unavailable();
        await updateCommerce(req, collection, record.id, { state: "declined", progress: { ...progress, declined: audit },
          ...(record.state === "requested" ? { decidedAt: audit.at, decidedBy: staff.id, decisionReason: audit.reason } : {}) });
        return null;
      case "receive-return":
      case "inspect-return": {
        const step = input.decision === "receive-return" ? "received" : "inspected";
        const disposition = input.defectDisposition;
        if (record.state === "declined" && step === "inspected" && disposition === "not-confirmed" &&
            progress.inspected?.defectDisposition === disposition) return null;
        if (record.kind === "return" && record.state === "completed" && progress[step]) {
          if (step === "inspected" && progress.inspected?.defectDisposition !== disposition) throw unavailable();
          return null;
        }
        if (record.kind === "cancel" || record.state !== "approved" ||
            (input.decision === "inspect-return" && !progress.received)) throw unavailable();
        if (step === "received") {
          if (!progress.received) await updateCommerce(req, collection, record.id, { progress: { ...progress, received: audit } });
          return null;
        }
        const defectInspection = personalised && record.kind === "return";
        if (defectInspection !== (disposition !== undefined) ||
            (disposition === "confirmed" && !isDefectReturn(record)) ||
            (progress.inspected?.defectDisposition && progress.inspected.defectDisposition !== disposition)) throw unavailable();
        if (disposition === "not-confirmed" && progress.refundDispatches && !hasRecordedRefund(order)) throw unavailable();
        const next = { ...progress, inspected: disposition && !progress.inspected?.defectDisposition
          ? { ...audit, defectDisposition: disposition } : progress.inspected ?? audit };
        if (disposition === "not-confirmed") {
          await updateCommerce(req, collection, record.id, { state: "declined", progress: { ...next, declined: audit } });
        } else if (record.kind === "return" && hasRecordedRefund(order) && permitsReturnCompletion(record, order.commerceSnapshot, next)) {
          await updateCommerce(req, collection, record.id, { state: "completed", progress: next });
        } else if (next.inspected !== progress.inspected) {
          await updateCommerce(req, collection, record.id, { progress: next });
        }
        return null;
      }
      case "refund-return":
        if (record.kind !== "return") throw unavailable();
        if (record.state === "completed") return null;
        if (record.state !== "approved" || !permitsReturnCompletion(record, order.commerceSnapshot, progress)) throw unavailable();
        return "return";
      case "complete-exchange":
        if (record.kind !== "exchange") throw unavailable();
        if (record.state === "completed") return null;
        if (record.state !== "approved" || !progress.inspected) throw unavailable();
        await updateCommerce(req, collection, record.id, { state: "completed" });
        return null;
    }
  });
  if (dispatch) return requestOrderRefund({ req, orderID: input.orderID, orderRequestID: input.requestID,
    reason: dispatch === "cancel" ? "Approved cancellation request" : "Inspected return request", deps });
  return { outcome: "decision-recorded" as const };
}
