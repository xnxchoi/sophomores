import { APIError, type PayloadRequest } from "payload";
import { z } from "zod";
import { SAVED_ADDRESSES_PATH, savedAddressSchema, shippingAddressSchema } from "./contracts";
import { createCommerce, inClaimTransaction, lockCommerce, updateCommerce } from "./_shared/transaction";

export const savedAddressPath = `/${SAVED_ADDRESSES_PATH}`;
const addressID = z.uuid();
export const addressChange = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("create"), address: shippingAddressSchema, makeDefault: z.boolean().optional() }),
  z.strictObject({ action: z.literal("update"), id: addressID, address: shippingAddressSchema }),
  z.strictObject({ action: z.literal("delete"), id: addressID }),
  z.strictObject({ action: z.literal("set-default"), id: addressID }),
]);

export async function readSavedAddresses(req: PayloadRequest, customer: string) {
  const { docs } = await req.payload.find({ collection: "addresses", where: {
    customer: { equals: customer }, recipientName: { exists: true },
  }, limit: 10, sort: ["-isDefault", "-updatedAt", "id"], depth: 0, overrideAccess: true, req });
  return { docs: docs.map((row) => savedAddressSchema.parse({
    id: row.id, isDefault: row.isDefault === true, updatedAt: row.updatedAt,
    country: row.country, recipientName: row.recipientName, phone: row.phone,
    postalCode: row.postalCode, addressLine1: row.addressLine1, addressLine2: row.addressLine2 ?? undefined,
    deliveryInstructions: row.deliveryInstructions ?? undefined,
  })), totalDocs: docs.length };
}

export async function changeSavedAddress(req: PayloadRequest, customer: string, command: z.infer<typeof addressChange>) {
  return inClaimTransaction(req, async () => {
    await lockCommerce(req, [`saved-addresses:${customer}`]);
    const { docs } = await readSavedAddresses(req, customer);
    const current = docs.find((address) => address.isDefault);
    if (command.action === "create") {
      if (docs.length >= 10) throw new APIError("Address limit reached", 409);
      const makeDefault = !current || command.makeDefault === true;
      if (current && makeDefault) await updateCommerce(req, "addresses", current.id, { isDefault: false });
      await createCommerce(req, "addresses", { ...command.address, customer, isDefault: makeDefault });
    } else {
      const target = docs.find(({ id }) => id === command.id);
      if (!target) throw new APIError("Address unavailable", 404);
      if (command.action === "delete") {
        await req.payload.delete({ collection: "addresses", id: target.id, overrideAccess: true, req });
        const replacement = target.isDefault && docs.find(({ id }) => id !== target.id);
        if (replacement) await updateCommerce(req, "addresses", replacement.id, { isDefault: true });
      } else if (command.action === "update") {
        await updateCommerce(req, "addresses", target.id, {
          ...command.address, addressLine2: command.address.addressLine2 ?? null,
          deliveryInstructions: command.address.deliveryInstructions ?? null,
        });
      } else if (!target.isDefault) {
        if (current) await updateCommerce(req, "addresses", current.id, { isDefault: false });
        await updateCommerce(req, "addresses", target.id, { isDefault: true });
      }
    }
    return readSavedAddresses(req, customer);
  });
}
