import { z } from "zod";

export const quantityIntentSchema = z.strictObject({
  operationID: z.uuid(),
  sequence: z.int().positive(),
  quantity: z.int().positive(),
});

export const cartQuantityInput = quantityIntentSchema.extend({ itemID: z.string().min(1).max(128) });
export const cartQuantityReceipt = cartQuantityInput.extend({
  success: z.literal(true),
  owner: z.string().min(1),
  cartID: z.string().min(1),
  outcome: z.enum(["applied", "replayed", "superseded"]),
});
export type QuantityIntent = z.infer<typeof quantityIntentSchema>;
