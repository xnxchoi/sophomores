import type { Field, StaticLabel } from "payload";
import { staffLabel } from "@/payload/staff-labels";

/**
 * One image field's own placeholder choice (owner, 4 Dec: a site-wide switch per field, and each record can override it):
 * "site" follows Unsplash feed › Placeholders, "on" and "off" decide for this record alone. Read by
 * lib/content/unsplash.server.ts (placeholderPhoto); an empty value is "site".
 */
export const placeholderField = (name: string, label: StaticLabel = staffLabel.placeholderImage, description = staffLabel.placeholderOverrideHelp,
  position?: "sidebar"): Field => ({
  name, type: "select", defaultValue: "site", label,
  options: [
    { label: staffLabel.placeholderSite, value: "site" },
    { label: staffLabel.placeholderOn, value: "on" },
    { label: staffLabel.placeholderOff, value: "off" },
  ],
  admin: { description, ...(position ? { position } : {}) },
});
