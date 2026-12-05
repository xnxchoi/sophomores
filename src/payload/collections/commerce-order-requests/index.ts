import type { CollectionConfig } from "payload";
import { commerceAdmin } from "@/lib/commerce/access";

const deny = () => false;

export const CommerceOrderRequests: CollectionConfig = {
  lockDocuments: false,
  slug: "commerce-order-requests",
  access: { admin: commerceAdmin, read: commerceAdmin, create: deny, update: deny, delete: deny },
  admin: { useAsTitle: "id", defaultColumns: ["order", "kind", "state", "createdAt"] },
  fields: [
    { name: "order", type: "relationship", relationTo: "orders", required: true, index: true },
    { name: "replayKey", type: "text", required: true, unique: true, hidden: true },
    { name: "kind", type: "select", required: true, options: ["cancel", "return", "exchange"] },
    { name: "state", type: "select", required: true, options: ["requested", "approved", "declined", "completed"] },
    { name: "reason", type: "select", required: true, options: ["changed-mind", "damaged", "wrong-item", "late", "other"] },
    { name: "note", type: "textarea", maxLength: 500 },
    { name: "decisionReason", type: "textarea", maxLength: 200 },
    { name: "progress", type: "json", admin: { readOnly: true } },
    { name: "decidedAt", type: "date" },
    { name: "decidedBy", type: "relationship", relationTo: "admins" },
  ],
};

export const orderRequestDeleteContract: import("@payloadcms/drizzle/postgres").PostgresSchemaHook = ({ adapter, schema }) => {
  const order = adapter.rawTables.commerce_order_requests?.columns.order;
  if (!order?.reference) throw new Error("Order request relationship is unavailable");
  order.reference.onDelete = "restrict";
  return schema;
};
