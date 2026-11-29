import { isDeepStrictEqual } from "node:util";
import type { PayloadRequest } from "payload";
import { z } from "zod";
import { loadWalletConfig, predictMemberSafe } from "@/lib/member-auth/wallet/safe";
import { readCommerce, relationshipID, requirePaymentTransaction, updateCommerce, type CommerceDocument } from "../_shared/transaction";
import { matchesFrozenEventTicket, sameTicketTarget } from "../event-tickets";
import { optionalRelationshipID, purchaseSnapshotSchema, type PurchaseSnapshot } from "../purchase-snapshot";
import { commerceSnapshotHash } from "../snapshot-hash";
import { isFundedPayment } from "../payment-funding";
import { keyGrantOperationKey, memberEventGrantOperationKey, MEMBER_EVENT_GRANT, parseKeyGrantTarget, isTxHash, ticketTokenIdentity } from "./contracts";
import { ticketDeliveryResult, ticketEmailResult, ticketEmailState, type TicketEmailState, type TicketEmailTransport } from "./ticket-email-contract";

const INTENTS = "commerce-key-grant-intents";
const TIMEOUT_MS = 1_500;
const verifiedEmail = z.email().max(254);

type GrantFence = <T>(work: (req: PayloadRequest, intent: CommerceDocument, held: boolean) => Promise<T>) => Promise<T>;
type Key = { lock: string; chainID: number; tokenID: string; recipient: string };
type Input = { runFenced: GrantFence; transport: TicketEmailTransport; budget: () => number; warn: () => void;
  action: "initial" | "resend"; keyStillHeld: (key: Key, signal: AbortSignal) => Promise<boolean> };

function confirmedKey(intent: CommerceDocument, held: boolean): Key | null {
  if (held || intent.state !== "granted" || !isTxHash(intent.settledTxHash) || typeof intent.tokenID !== "string") return null;
  const { lock, chainID, recipient, ticketMode, ticketTier } = parseKeyGrantTarget(intent.target);
  const identity = ticketTokenIdentity(chainID, lock, intent.tokenID);
  if (!ticketTier || !identity || (ticketMode === "shared" && intent.ticketTokenKey !== identity)) return null;
  return { lock, chainID, recipient, tokenID: intent.tokenID };
}

export async function verifiedTicketBuyer(req: PayloadRequest, intent: CommerceDocument) {
  const target = parseKeyGrantTarget(intent.target);
  const tier = target.ticketTier;
  if ((tier !== "member" && tier !== "guest") || intent.recipientMode !== "member_safe" ||
    (tier === "member") !== (intent.purpose === MEMBER_EVENT_GRANT)) return null;
  const buyer = optionalRelationshipID(intent.beneficiaryUser);
  if (!buyer) return null;
  const admission = await readCommerce(req, "commerce-admissions", relationshipID(intent.entitlement));
  const order = await readCommerce(req, "orders", relationshipID(intent.order));
  const payment = await readCommerce(req, "transactions", relationshipID(intent.payment));
  const snapshot = purchaseSnapshotSchema.safeParse(order.commerceSnapshot);
  if (!snapshot.success || !matchesSettlement(order, payment, snapshot.data) || order.commerceVersion !== "commerce-v1" || typeof admission.unit !== "number" ||
    intent.operationKey !== (tier === "member" ? memberEventGrantOperationKey(order.id, admission.unit) : keyGrantOperationKey(order.id, admission.unit)) ||
    optionalRelationshipID(admission.buyer) !== buyer || optionalRelationshipID(order.customer) !== buyer ||
    optionalRelationshipID(payment.customer) !== buyer || snapshot.data.customerID !== buyer ||
    admission.ticketTier !== tier || !snapshot.data.eventID || snapshot.data.eventID !== optionalRelationshipID(admission.event)) return null;
  const pin = tier === "member"
    ? snapshot.data.version === 2 && snapshot.data.editionEntitlements.freeLaunchTicket && snapshot.data.memberTicketTarget
    : snapshot.data.version === 3 && snapshot.data.ticketTarget;
  const pinnedTarget = { chainID: target.chainID, lock: target.lock, ...(target.ticketMode ? { mode: target.ticketMode } : {}) };
  if (!pin || !sameTicketTarget(pin, pinnedTarget) || !sameTicketTarget(admission.ticketTarget, pinnedTarget) ||
    !matchesFrozenEventTicket(await readCommerce(req, "commerce-events", snapshot.data.eventID), tier, snapshot.data.productID, pin)) return null;
  if (!await exactWallet(req, buyer, target)) return null;
  return { target, buyer };
}

async function verifiedTarget(req: PayloadRequest, intent: CommerceDocument) {
  const verified = await verifiedTicketBuyer(req, intent);
  if (!verified) return null;
  const { target, buyer } = verified;
  const user = await readCommerce(req, "users", buyer);
  const email = verifiedEmail.safeParse(user.email);
  if (!email.success || user.id !== buyer || user.emailVerified !== true || user.banned === true) return null;
  return { network: target.chainID, lockAddress: target.lock, userAddress: target.recipient, metadata: { protected: { email: email.data } } };
}

function matchesSettlement(order: CommerceDocument, payment: CommerceDocument, snapshot: PurchaseSnapshot) {
  const links = order.transactions;
  if (order.commerceAttemptID !== payment.id || !Array.isArray(links) || links.length !== 1 ||
    optionalRelationshipID(links[0]) !== payment.id || !isFundedPayment(order, payment) ||
    optionalRelationshipID(payment.order) !== order.id ||
    optionalRelationshipID(payment.cart) !== snapshot.cartID ||
    order.amount !== snapshot.totalAmount || payment.amount !== snapshot.totalAmount ||
    order.currency !== snapshot.currency || payment.currency !== snapshot.currency) return false;
  const portone = payment.portone;
  if (!portone || typeof portone !== "object" || !("snapshot" in portone) || !("snapshotHash" in portone)) return false;
  const paid = purchaseSnapshotSchema.safeParse(portone.snapshot);
  return paid.success && isDeepStrictEqual(paid.data, snapshot) && portone.snapshotHash === commerceSnapshotHash(paid.data);
}

async function recordEvidence(req: PayloadRequest, intentID: string, evidence: TicketEmailState) {
  const written = await updateCommerce(req, INTENTS, intentID, { ticketEmail: evidence });
  if (written.id !== intentID || !isDeepStrictEqual(written.ticketEmail, evidence)) throw new Error("Ticket email evidence write not acknowledged");
}

async function exactWallet(req: PayloadRequest, buyer: string, target: ReturnType<typeof parseKeyGrantTarget>) {
  const config = loadWalletConfig();
  if (!config || config.chainID !== target.chainID) return false;
  const expected = await predictMemberSafe(config, buyer);
  const { docs, totalDocs } = await req.payload.find({ collection: "member-wallets", req, overrideAccess: true, depth: 0, limit: 2,
    where: { activeSlot: { equals: buyer } } });
  const [wallet] = docs;
  return totalDocs === 1 && !!wallet && wallet.status === "active" && relationshipID(wallet.member) === buyer &&
    target.recipient === expected.safeAddress && wallet.walletKey === `${target.chainID}:${target.recipient}` &&
    Object.entries(expected).every(([key, value]) => Reflect.get(wallet, key) === value);
}

/** Ticket email has its own short budget and never runs inside the grant pass. */
async function bounded<T>(budget: () => number, work: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
  const time = Math.min(TIMEOUT_MS, budget());
  if (time <= 0) return;
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      new Promise<undefined>(resolve => { timer = setTimeout(() => { resolve(undefined); stop.abort(); }, time); }),
      work(stop.signal),
    ]);
  } catch { return undefined; }
  finally { if (timer !== undefined) clearTimeout(timer); stop.abort(); }
}

function eligibleAttempt(intent: CommerceDocument, action: Input["action"], recipient: string) {
  if (action === "initial") return intent.ticketEmail == null ? 1 : null;
  const prior = ticketEmailState.safeParse(intent.ticketEmail);
  return prior.success && prior.data.delivery === "not_sent" && prior.data.attempts === 1 &&
    prior.data.recipient === recipient ? 2 : null;
}

async function sendTicket(req: PayloadRequest, { transport, budget, keyStillHeld }: Input, key: Key, entry: NonNullable<Awaited<ReturnType<typeof verifiedTarget>>>) {
  const fenced = <T>(start: (signal: AbortSignal) => Promise<T>) => bounded(budget, async signal => {
    await requirePaymentTransaction(req);
    signal.throwIfAborted();
    if (budget() <= 0) throw new Error("Ticket email deadline elapsed");
    return start(signal);
  });
  const claim = await fenced(signal => keyStillHeld(key, signal));
  await requirePaymentTransaction(req);
  if (claim !== true) return { metadata: "unknown", delivery: "not_sent" } as const;
  const metadataReply = await fenced(signal => transport({ method: "PUT", path: "/v2/api/metadata/users", body: { users: [entry] }, signal }));
  await requirePaymentTransaction(req);
  const metadata = metadataReply ? ticketEmailResult(metadataReply, entry) : "unknown";
  // An unacknowledged PUT may have written metadata, which can itself affect Unlock's key watcher.
  if (metadata === "unknown") return { metadata, delivery: "unknown" } as const;
  if (metadata === "rejected" || budget() <= 0) return { metadata, delivery: "not_sent" } as const;
  const reply = await fenced(signal => transport({ method: "POST",
    path: `/v2/api/ticket/${key.chainID}/${key.lock}/${key.tokenID}/email`, signal }));
  await requirePaymentTransaction(req);
  return { metadata, delivery: reply ? ticketDeliveryResult(reply) : "unknown" } as const;
}

export async function attemptGrantedTicketEmail(input: Input): Promise<"skipped" | "accepted" | "not_sent" | "unknown"> {
  const { runFenced, budget, action, warn } = input;
  try {
    // Reserve in a committed transaction before any external side effect. Unknown is sticky after a crash.
    const reserved = await runFenced(async (req, intent, held) => {
      const key = confirmedKey(intent, held);
      const attempts = key && eligibleAttempt(intent, action, key.recipient);
      if (!key || !attempts || budget() <= 0 || !await verifiedTarget(req, intent) ||
        !await bounded(budget, signal => input.keyStillHeld(key, signal))) return null;
      await requirePaymentTransaction(req);
      if (budget() <= 0) return null;
      const next: TicketEmailState = { recipient: key.recipient, metadata: "unknown", delivery: "unknown", attempts };
      await recordEvidence(req, intent.id, next);
      return { key, next };
    });
    if (!reserved) return "skipped";
    const delivery = await runFenced(async (req, intent, held) => {
      const key = confirmedKey(intent, held);
      const stored = ticketEmailState.safeParse(intent.ticketEmail);
      if (!key || key.tokenID !== reserved.key.tokenID || key.recipient !== reserved.key.recipient ||
        key.lock !== reserved.key.lock || key.chainID !== reserved.key.chainID ||
        !stored.success || stored.data.attempts !== reserved.next.attempts || stored.data.metadata !== "unknown" ||
        stored.data.delivery !== "unknown" || stored.data.recipient !== key.recipient) return "unknown";
      const entry = await verifiedTarget(req, intent);
      const outcome = entry ? await sendTicket(req, input, key, entry) : { metadata: "unknown", delivery: "not_sent" } as const;
      if (outcome.metadata !== "unknown" || outcome.delivery !== "unknown") {
        await recordEvidence(req, intent.id, { ...reserved.next, ...outcome });
      }
      return outcome.delivery;
    });
    if (delivery !== "accepted") warn();
    return delivery;
  } catch { warn(); return "unknown"; }
}
