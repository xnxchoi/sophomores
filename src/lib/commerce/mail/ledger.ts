import { z } from "zod";

// Kept apart from the sender so the reconciliation collection (Payload config) never loads mail code.
export const commerceMailKinds = ["order-confirmation", "bank-transfer"] as const;
export type CommerceMailKind = (typeof commerceMailKinds)[number];

/** One ledger row per order and email. Its unique scope is the claim: at most one send, ever. */
export const commerceMailScope = (kind: CommerceMailKind, orderID: string) => `mail-delivery:${kind}:${orderID}`;

/** No address, name or bank detail is ever stored here. */
export const commerceMailStateSchema = z.strictObject({
  orderID: z.uuid(), kind: z.enum(commerceMailKinds), status: z.enum(["claimed", "sent", "failed"]), at: z.iso.datetime(),
});

/** A claim is created as claimed and may then move once, to sent or failed. */
export function assertCommerceMailState(scope: string, operation: "create" | "update", next: unknown, previous: unknown) {
  const state = commerceMailStateSchema.parse(next);
  if (scope !== commerceMailScope(state.kind, state.orderID)) throw new Error("Mail delivery scope mismatch");
  if (operation === "create") {
    if (state.status !== "claimed") throw new Error("Mail delivery must start as a claim");
    return;
  }
  const prior = commerceMailStateSchema.safeParse(previous).data;
  if (prior?.status !== "claimed" || state.status === "claimed" || prior.orderID !== state.orderID || prior.kind !== state.kind)
    throw new Error("Mail delivery state cannot change this way");
}
