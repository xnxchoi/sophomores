import type { GlobalConfig, Payload, PayloadRequest } from "payload";
import { z } from "zod";
import english from "../../../messages/en.json";
import { isCmsSuperAdmin } from "@/lib/auth/access";
import { lockGlobalBeforeUpdate } from "./singleton-lock";
import { staffLabel } from "@/payload/staff-labels";

const labels = english.Staff.bankTransfer;
const deadline = z.int().min(1).max(720);

export const BankTransferSettings: GlobalConfig = {
  slug: "bank-transfer-settings",
  label: labels.settings,
  admin: { group: staffLabel.eCommerceTicketing },
  access: {
    read: ({ req }) => isCmsSuperAdmin(req.user),
    update: ({ req }) => isCmsSuperAdmin(req.user),
  },
  hooks: { beforeOperation: [lockGlobalBeforeUpdate] },
  fields: [
    { name: "enabled", type: "checkbox", label: labels.enabled, defaultValue: false },
    { name: "bankName", type: "text", label: labels.bankName, maxLength: 100 },
    { name: "holder", type: "text", label: labels.holder, maxLength: 120 },
    { name: "accountNumber", type: "text", label: labels.accountNumber, maxLength: 80 },
    { name: "deadlineHours", type: "number", label: labels.deadlineHours, required: true,
      defaultValue: 48, min: 1, max: 720, admin: { step: 1 },
      validate: (value: number | null | undefined) => deadline.safeParse(value).success || labels.deadlineHours },
  ],
};

/** Only the enabled flag goes to checkout; instructions are copied onto an authenticated buyer's order. */
export async function readBankTransferSettings(payload: Payload, req?: PayloadRequest) {
  const row = await payload.findGlobal({ slug: "bank-transfer-settings", depth: 0, overrideAccess: true, req });
  const bankName = row.bankName?.trim() ?? "";
  const holder = row.holder?.trim() ?? "";
  const accountNumber = row.accountNumber?.trim() ?? "";
  const hours = deadline.safeParse(row.deadlineHours ?? 48);
  return { enabled: row.enabled === true && !!bankName && !!holder && !!accountNumber && hours.success,
    bankName, holder, accountNumber, deadlineHours: hours.success ? hours.data : 48 };
}
