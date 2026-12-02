import english from "../../../../messages/en.json";
import type { CollectionConfig, Field } from "payload";
import { v7 as uuidv7 } from "uuid";
import { isCmsSuperAdmin, orderAccess, serverOwnedField } from "@/lib/auth/access";
import { readTransferDisposition } from "@/lib/commerce/bank-transfer";

const transfer = english.Staff.bankTransfer;

// Added to the plugin's immutable commerce fields (not a second orders collection).
export const paymentRecordFields: Field[] = [
  { name: "paymentMode", label: transfer.paymentMode, type: "select", options: [
    { label: transfer.test, value: "test" }, { label: transfer.live, value: "live" }, { label: transfer.manual, value: "manual" },
  ] },
  { name: "paymentChannel", label: transfer.paymentChannel, type: "text", maxLength: 200 },
  { name: "paymentMethod", label: transfer.paymentMethod, type: "select", options: [
    { label: transfer.card, value: "card" }, { label: transfer.bankTransfer, value: "bank-transfer" },
  ] },
  { name: "transferReference", label: transfer.reference, type: "text", unique: true, maxLength: 64 },
  { name: "transferDeadline", label: transfer.deadline, type: "date", index: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
  { name: "transferBankName", label: transfer.bankName, type: "text", maxLength: 100 },
  { name: "transferHolder", label: transfer.holder, type: "text", maxLength: 120 },
  { name: "transferAccountNumber", label: transfer.accountNumber, type: "text", maxLength: 80, hidden: true,
    access: { read: () => false } },
  { name: "transferConfirmedAt", label: transfer.confirmedAt, type: "date" },
  { name: "transferConfirmedBy", label: transfer.confirmedBy, type: "text", maxLength: 128,
    access: { read: ({ req }) => isCmsSuperAdmin(req.user) } },
  { name: "transferDisposition", type: "text", virtual: true, admin: { hidden: true },
    access: { read: ({ req }) => isCmsSuperAdmin(req.user) },
    hooks: { afterRead: [({ req, siblingData }) => siblingData.status === "held" && siblingData.transferConfirmedAt &&
      typeof siblingData.id === "string" && typeof siblingData.commerceAttemptID === "string"
      ? readTransferDisposition(req, siblingData.id, siblingData.commerceAttemptID)
      : undefined] } },
];

export const Orders: CollectionConfig = {
  slug: "orders",
  access: orderAccess,
  admin: {
    useAsTitle: "id",
    group: english.Staff.schema.eCommerceTicketing,
    description: english.Staff.schema.ticketPurchasesEventReservationsAndPaymentReceipts
  },
  hooks: {
    beforeChange: [
      ({ data, operation }) => {
        if (operation === "create" && data && !data.id) {
          return { ...data, id: uuidv7() };
        }
        return data;
      }
    ]
  },
  fields: [
    {
      name: "user",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "relationship",
      relationTo: "users",
      required: true,
      admin: {
        description:
          english.Staff.schema.registeredGuestOrMemberPlacingTheTicketReservation
      }
    },
    {
      name: "ticketQuantity",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "number",
      min: 1,
      max: 6,
      defaultValue: 1,
      required: true,
      admin: {
        description: english.Staff.schema.numberOfTickets16
      }
    },
    {
      name: "totalAmount",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "number",
      required: true,
      admin: {
        description:
          english.Staff.schema.totalInIntegerMinorUnitsEG50000
      }
    },
    {
      name: "currency",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "select",
      defaultValue: "KRW",
      options: [
        { label: english.Staff.schema.kRW, value: "KRW" },
        { label: english.Staff.schema.uSD, value: "USD" }
      ],
      required: true
    },
    {
      name: "status",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "select",
      defaultValue: "pending",
      options: [
        { label: english.Staff.schema.pendingPayment, value: "pending" },
        { label: english.Staff.schema.paidConfirmed, value: "paid" },
        { label: english.Staff.schema.cancelled, value: "cancelled" },
        { label: english.Staff.schema.refunded, value: "refunded" },
        { label: english.Staff.schema.heldForPaymentReview, value: "held" }
      ],
      required: true
    },
    {
      name: "paymentProvider",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "select",
      defaultValue: "portone",
      options: [
        { label: "PortOne (historical)", value: "portone" },
        { label: english.Staff.schema.stripeInternationalCreditCards, value: "stripe" },
        { label: transfer.bankTransfer, value: "bank-transfer" },
        { label: english.Staff.schema.complimentaryStaffGuestList, value: "complimentary" },
        { label: english.Staff.schema.tossPayments, value: "toss" }
      ],
      required: true
    },
    {
      name: "paymentReference",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "text",
      admin: {
        description:
          english.Staff.schema.transactionIDPaymentGatewayReceiptNumberOrApproval
      }
    },
    {
      name: "prepareKey",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "text",
      unique: true,
      minLength: 64,
      maxLength: 64,
      admin: {
        readOnly: true,
        description: english.Staff.schema.serverOwnedHashIdentifyingOnePaymentPreparationAttempt
      }
    },
    {
      name: "prepareFingerprint",
      access: { create: serverOwnedField, update: serverOwnedField },
      type: "text",
      minLength: 64,
      maxLength: 64,
      admin: {
        readOnly: true,
        description: english.Staff.schema.serverOwnedHashBindingAnAttemptToIts
      }
    }
  ]
};
