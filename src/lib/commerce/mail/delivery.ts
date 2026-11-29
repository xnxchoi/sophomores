import { createLocalReq, type Payload, type PayloadRequest } from "payload";
import { createTranslator } from "next-intl";
import { z } from "zod";
import { asLocale, type Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { loadMemberMailConfig, type MemberMailConfig } from "@/lib/member-auth/mail-config";
import { mailAssets, sendMemberMail, type MemberMailMessage } from "@/lib/member-auth/mail";
import { withCommerceWrite } from "../access";
import { createCommerce, findCommerce, inCommerceTransaction, relationshipID, updateCommerce } from "../_shared/transaction";
import { projectOrderReceipt, projectOrderRecord } from "../receipt/order-receipt";

import { commerceMailScope, commerceMailStateSchema, type CommerceMailKind } from "./ledger";

export type CommerceMailDependencies = {
  config: () => MemberMailConfig | null;
  request: (payload: Payload) => Promise<PayloadRequest>;
  compose: (req: PayloadRequest, config: MemberMailConfig, kind: CommerceMailKind, orderID: string, locale?: Locale) =>
    Promise<MemberMailMessage | null>;
  send: (config: MemberMailConfig, message: MemberMailMessage) => Promise<void>;
  now: () => Date;
  /** Only the kind, the order id and a fixed cause: never an address, amount or provider error. */
  log: (entry: { msg: string; kind: CommerceMailKind; orderID: string }) => void;
};

const defaults: CommerceMailDependencies = {
  config: () => { try { return loadMemberMailConfig(process.env); } catch { return null; } },
  request: (payload) => createLocalReq({}, payload),
  compose: composeCommerceMail,
  send: (config, message) => sendMemberMail(config, message),
  now: () => new Date(),
  log: (entry) => console.error(JSON.stringify(entry)),
};

/**
 * Sends one customer email for an order, after the payment transaction that queued it committed.
 * Claims first in its own short transaction, so a retry, replay or second settlement never sends
 * twice (at most once: a send that fails stays failed for staff to follow up). Never throws.
 */
export async function deliverCommerceMail(payload: Payload, kind: CommerceMailKind, orderID: string,
  hint: { locale?: Locale } = {}, overrides: Partial<CommerceMailDependencies> = {}): Promise<"sent" | "skipped" | "failed"> {
  const deps = { ...defaults, ...overrides };
  try {
    if (!z.uuid().safeParse(orderID).success) return "skipped";
    const config = deps.config();
    if (!config) {
      deps.log({ msg: "Order email is not configured", kind, orderID });
      return "skipped";
    }
    const req = await deps.request(payload);
    const scope = commerceMailScope(kind, orderID);
    const state = (status: "claimed" | "sent" | "failed") =>
      commerceMailStateSchema.parse({ orderID, kind, status, at: deps.now().toISOString() });
    let claim: { id: string } | null;
    try {
      claim = await inCommerceTransaction(req, () => withCommerceWrite(req, async () =>
        await findCommerce(req, "commerce-reconciliations", "scope", scope) ? null
          : createCommerce(req, "commerce-reconciliations", { scope, state: state("claimed") })));
    } catch {
      // Includes losing the unique-scope race to a concurrent claim.
      deps.log({ msg: "Order email was not claimed", kind, orderID });
      return "skipped";
    }
    if (!claim) return "skipped";
    let outcome: "sent" | "failed" = "failed";
    try {
      const message = await deps.compose(req, config, kind, orderID, hint.locale);
      if (message) {
        await deps.send(config, message);
        outcome = "sent";
      }
    } catch { /* Recorded as failed below; the error may hold customer data. */ }
    const claimID = claim.id;
    try {
      await inCommerceTransaction(req, () => withCommerceWrite(req, () =>
        updateCommerce(req, "commerce-reconciliations", claimID, { state: state(outcome) })));
    } catch { deps.log({ msg: "Order email outcome was not recorded", kind, orderID }); }
    if (outcome === "failed") deps.log({ msg: "Order email was not sent", kind, orderID });
    return outcome;
  } catch {
    deps.log({ msg: "Order email was not sent", kind, orderID });
    return "failed";
  }
}

const orderFacts = z.object({
  id: z.uuid(), customer: z.string().min(1), commerceVersion: z.literal("commerce-v1"),
  status: z.string(), amount: z.int().positive(), currency: z.literal("KRW"),
});
const transferFacts = orderFacts.extend({
  status: z.literal("awaiting-transfer"), paymentMethod: z.literal("bank-transfer"), paymentMode: z.literal("manual"),
  transferDeadline: z.iso.datetime({ offset: true }), transferReference: z.string().min(1).max(64),
  transferBankName: z.string().trim().min(1), transferHolder: z.string().trim().min(1), transferAccountNumber: z.string().trim().min(1),
});
const guestCharge = z.object({ commerceSnapshot: z.object({
  orderName: z.string().trim().min(1), quantity: z.int().positive(), unitAmount: z.int().positive(),
}) });
const recipientFacts = z.object({ email: z.email(), localePreference: z.string().nullish() });

/** Reads only stored facts: the order, its snapshot and the buyer's account address. */
export async function composeCommerceMail(req: PayloadRequest, config: MemberMailConfig, kind: CommerceMailKind,
  orderID: string, requestLocale?: Locale): Promise<MemberMailMessage | null> {
  const raw = await req.payload.findByID({ collection: "orders", id: orderID, req, depth: 0, overrideAccess: true,
    disableErrors: true, showHiddenFields: kind === "bank-transfer" });
  const order = orderFacts.safeParse(raw);
  if (!order.success || order.data.id !== orderID) return null;
  const user = recipientFacts.safeParse(await req.payload.findByID({ collection: "users", id: relationshipID(order.data.customer),
    req, depth: 0, overrideAccess: true, disableErrors: true, select: { email: true, localePreference: true } }));
  if (!user.success) return null;
  const locale = requestLocale ?? asLocale(user.data.localePreference);
  const origin = staffAuthOrigin();
  const orderURL = `${origin}/me/orders/${orderID}`;
  const content = await import("./content");
  const envelope = {
    from: { name: "Sophomores" as const, address: config.from }, to: { address: user.data.email },
    envelope: { from: config.from, to: [user.data.email] },
    disableFileAccess: true as const, disableUrlAccess: true as const, xMailer: false as const,
  };

  if (kind === "bank-transfer") {
    const transfer = transferFacts.safeParse(raw);
    // No account on the order means no instructions to send: never ask for money without them.
    if (!transfer.success) return null;
    const mail = await content.renderBankTransferMail(locale, mailAssets(origin), {
      amount: transfer.data.amount, currency: transfer.data.currency, deadline: transfer.data.transferDeadline,
      reference: transfer.data.transferReference, bankName: transfer.data.transferBankName.trim(),
      holder: transfer.data.transferHolder.trim(), accountNumber: transfer.data.transferAccountNumber.trim(),
    }, orderURL);
    return { ...envelope, ...mail };
  }

  if (!["processing", "completed"].includes(order.data.status)) return null;
  const receipt = projectOrderReceipt(raw, orderID);
  const record = projectOrderRecord(raw as Parameters<typeof projectOrderRecord>[0]);
  if (!record.createdAt || record.amount === null || !record.currency) return null;
  let attachment: MemberMailMessage["attachments"];
  if (receipt) {
    const { renderReceiptPdf } = await import("../receipt/pdf");
    const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Customer.components_commerce_orders" });
    const pdf = await renderReceiptPdf(receipt, locale, {
      receipt: t("receipt.title"), orderNumber: t("orderNumber", { id: receipt.id }), date: t("receipt.date"),
      status: t("recordStatus", { status: t(`status.${receipt.status}`) }), quantity: t("quantity"), unitPrice: t("unitPrice"),
      shipping: t("shippingFee"), total: t("recordedAmount"), delivery: t("delivery"), benefits: t("receipt.benefits"),
      signet: t("receipt.signet"), ticket: t("receipt.ticket"),
      privateBlend: t("receipt.privateBlend"), cardCustomization: t("receipt.cardCustomization"),
    });
    attachment = [{ filename: `receipt-${receipt.id}.pdf`, content: Buffer.from(pdf), contentType: "application/pdf" }];
  }
  const address = receipt?.address;
  // A Guest-ticket order has no customer receipt projection; its frozen charge still names the purchase.
  const charge = receipt ? { orderName: receipt.name, quantity: receipt.quantity, unitAmount: receipt.unitAmount }
    : guestCharge.safeParse(raw).data?.commerceSnapshot;
  if (!charge) return null;
  const mail = await content.renderOrderConfirmationMail(locale, mailAssets(origin), {
    id: orderID, createdAt: record.createdAt, name: charge.orderName, edition: receipt?.edition ?? null,
    quantity: charge.quantity, unitAmount: charge.unitAmount, shippingAmount: receipt?.shippingAmount ?? null,
    totalAmount: record.amount, currency: record.currency, receiptAttached: !!attachment,
    address: address ? [address.recipientName, address.phone, address.addressLine1, address.addressLine2 ?? "",
      `${address.postalCode}, ${address.country}`].filter(Boolean) : null,
  }, orderURL);
  return { ...envelope, ...mail, ...(attachment ? { attachments: attachment } : {}) };
}
