import english from "../../../../messages/en.json";
import { ledgerCollection, relation } from "@/lib/commerce/_shared/collection";
import { MAX_ORDER_UNITS, nativeEditionQuantity } from "@/lib/commerce/contracts";

export const CommerceReservations = ledgerCollection("commerce-reservations", [
  { name: "attemptID", type: "text", required: true, unique: true },
  relation("customer", "users"), relation("product", "products"),
  { name: "event", type: "relationship", relationTo: "commerce-events", index: true },
  { name: "releaseID", type: "text", required: true },
  { name: "ticketTarget", type: "json" },
  { name: "quantity", type: "number", required: true, min: 1, validate: (value: unknown, { siblingData }: { siblingData: { event?: unknown } }) =>
    nativeEditionQuantity.safeParse(value).success && (siblingData.event == null || Number(value) <= MAX_ORDER_UNITS) ||
    "Invalid reservation quantity" },
  { name: "snapshotHash", type: "text", required: true, minLength: 64, maxLength: 64 },
  { name: "state", type: "select", required: true, options: [{ label: english.Staff.schema.reserved, value: "reserved" }, { label: english.Staff.schema.settled, value: "settled" }, { label: english.Staff.schema.released, value: "released" }] },
  { name: "order", type: "relationship", relationTo: "orders" },
  { name: "releaseReason", type: "select", options: [{ label: english.Staff.schema.confirmedCancel, value: "confirmed-cancel" }, { label: english.Staff.schema.acceptedReturn, value: "accepted-return" }, { label: english.Staff.schema.verifiedFailure, value: "verified-failure" }] },
  { name: "providerEventID", type: "text" },
  { name: "returnedUnits", type: "json", defaultValue: [] },
]);
