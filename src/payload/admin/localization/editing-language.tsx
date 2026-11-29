"use client";

import { useTranslations } from "next-intl";
import { useLocale } from "@payloadcms/ui";
import "@/styles/staff-login.css";

/**
 * Which language this form saves (owner, 29 Nov 23:20: "updating a value on one locale will overwrite the other one").
 * Per-language text saves to the language picked in the header's locale switch only; shared fields (numbers, links,
 * images, identifiers) are the same in every language. Shown at the top of forms that hold per-language text.
 */
export function EditingLanguage() {
  const t = useTranslations("Staff.schema");
  const locale = useLocale();
  const language = typeof locale?.label === "string" ? locale.label : locale?.code ?? "";
  return <p className="staff:my-4 staff:rounded staff:border staff:border-solid staff:border-(--theme-elevation-150) staff:px-4 staff:py-3">
    {t("editingLanguage", { language })}</p>;
}
