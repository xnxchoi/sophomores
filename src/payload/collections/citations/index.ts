import type { CollectionConfig } from "payload";
import { staffWrite } from "../access";
import { staffLabel } from "@/payload/staff-labels";

export const Citations: CollectionConfig = {
  slug: "citations",
  admin: { useAsTitle: "quote", group: staffLabel.reading },
  access: {
    read: ({ req }) => Boolean(req.user),
    // Editorial quotes: no member interface writes them, and rows have no owner.
    create: staffWrite,
    update: staffWrite,
    delete: staffWrite
  },
  fields: [
    { name: "post", type: "relationship", relationTo: "posts", required: true },
    { name: "quote", type: "textarea", required: true },
    { name: "start", type: "number", required: true },
    { name: "end", type: "number", required: true },
    { name: "note", type: "textarea" },
    { name: "authorLabel", type: "text" }
  ]
};
