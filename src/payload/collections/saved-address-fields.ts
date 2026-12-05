import type { Field } from "payload";

export const savedAddressFields: Field[] = [
  { name: "recipientName", type: "text", maxLength: 100 },
  { name: "deliveryInstructions", type: "textarea", maxLength: 500 },
  { name: "isDefault", type: "checkbox", defaultValue: false },
];

export const savedAddressDeleteContract: import("@payloadcms/drizzle/postgres").PostgresSchemaHook = ({ adapter, schema }) => {
  const account = adapter.rawTables.addresses?.columns.customer;
  if (!account?.reference) throw new Error("Saved address owner relationship is unavailable");
  account.reference.onDelete = "cascade";
  return schema;
};
