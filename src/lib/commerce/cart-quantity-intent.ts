import { z } from "zod";

export const quantityIntentSchema = z.strictObject({
  operationID: z.uuid(),
  baseRevision: z.int().nonnegative(),
  quantity: z.int().positive(),
});

export const cartQuantityInput = quantityIntentSchema.extend({ itemID: z.string().min(1).max(128) });
export const quantityStateSchema = z.strictObject({
  revision: z.int().positive(),
  last: quantityIntentSchema.optional(),
});
export const cartQuantityReceipt = cartQuantityInput.extend({
  owner: z.string().min(1),
  cartID: z.string().min(1),
  outcome: z.enum(["applied", "replayed", "conflict"]),
  revision: z.int().nonnegative(),
  currentQuantity: z.int().positive(),
});
export type QuantityIntent = z.infer<typeof quantityIntentSchema>;
