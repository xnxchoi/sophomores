import type { CollectionConfig } from "payload";
import { staffWrite } from "../access";
import { staffLabel } from "@/payload/staff-labels";

export const Tags: CollectionConfig = {
  slug: "tags",
  admin: { useAsTitle: "label", group: staffLabel.reading },
  access: { read: () => true, create: staffWrite, update: staffWrite, delete: staffWrite },
  fields: [
    { name: "label", type: "text", required: true },
    { name: "slug", type: "text", required: true, unique: true, index: true }
  ]
};
