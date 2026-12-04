/**
 * Settings sections — structural source of truth.
 */
export type SettingsSectionSlug = "general" | "account" | "security";

export const SETTINGS_SECTION_SLUGS: ReadonlyArray<SettingsSectionSlug> = [
  "general",
  "account",
  "security",
];

export const SETTINGS_SECTION_META: Record<
  SettingsSectionSlug,
  { label: "generalLabel" | "accountLabel" | "securityLabel" }
> = {
  general: {
    label: "generalLabel",
  },
  account: {
    label: "accountLabel",
  },
  security: {
    label: "securityLabel",
  },
};
