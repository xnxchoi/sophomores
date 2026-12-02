import type { CollectionConfig } from "payload";
import { staffWrite } from "../access";
import { staffLabel } from "@/payload/staff-labels";

export const Playlists: CollectionConfig = {
  slug: "playlists",
  admin: { useAsTitle: "title", group: staffLabel.radio },
  access: { read: () => true, create: staffWrite, update: staffWrite, delete: staffWrite },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "slug", type: "text", required: true, unique: true },
    { name: "coverUrl", type: "text" },
    { name: "tracks", type: "relationship", relationTo: "tracks", hasMany: true }
  ]
};
