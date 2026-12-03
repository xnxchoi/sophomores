import english from "../../../../messages/en.json";
import korean from "../../../../messages/ko.json";
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, FieldHook, TextareaFieldValidation, TextFieldSingleValidation } from "payload";
import { revalidateTag } from "next/cache";
import { staffWrite, teamRead } from "../access";
import { builtInArguments, builtInText, checkKey, checkOverride, INTERFACE_COPY_SLUG, type OverrideProblem } from "@/i18n/copy-overrides";
import { staffLabel } from "@/payload/staff-labels";

const label = staffLabel;

/** Validation messages in the admin's language; Payload takes one plain string here. */
function problemMessage(problem: OverrideProblem, key: string, language: unknown): string {
  const schema = language === "ko" && korean.Staff.schema.interfaceCopyKeyUnknown ? korean.Staff.schema : english.Staff.schema;
  if (problem === "unknownKey") return schema.interfaceCopyKeyUnknown;
  if (problem === "buildTimeKey") return schema.interfaceCopyKeyBuildTime;
  if (problem === "directReadKey") return schema.interfaceCopyKeyDirectRead;
  if (problem === "invalidMessage") return schema.interfaceCopyInvalidMessage;
  const names = builtInArguments(key);
  return schema.interfaceCopyPlaceholders.replace("{names}", names.length > 0 ? names.join(", ") : "—");
}

const validateKey: TextFieldSingleValidation = (value, { req }) => {
  const key = value?.trim() ?? "";
  if (key === "") return true; // `required` reports the empty key.
  const problem = checkKey(key);
  return problem ? problemMessage(problem, key, req.i18n?.language) : true;
};

const validateText: TextareaFieldValidation = (value, { siblingData, req }) => {
  const key = String((siblingData as { key?: unknown }).key ?? "").trim();
  if (!value?.trim() || checkKey(key)) return true; // Blank keeps the built-in text; the key field reports its own problem.
  const problem = checkOverride(key, value);
  return problem ? problemMessage(problem, key, req.i18n?.language) : true;
};

const trimKey: FieldHook = ({ value }) => (typeof value === "string" ? value.trim() : value);

const builtIn = (locale: "en" | "ko"): FieldHook => ({ siblingData }) =>
  builtInText(String((siblingData as { key?: unknown }).key ?? ""), locale) ?? "";

/** Pages read these entries through one cache tag; expire it at once so the next page load shows the change. */
const refreshPages = () => {
  try {
    revalidateTag(INTERFACE_COPY_SLUG, { expire: 0 });
  } catch {
    // Outside a Next request (scripts, tests) there is nothing to revalidate.
  }
};
const afterChange: CollectionAfterChangeHook = ({ doc, context }) => {
  if (!context.disableRevalidate) refreshPages();
  return doc;
};
const afterDelete: CollectionAfterDeleteHook = ({ doc, context }) => {
  if (!context.disableRevalidate) refreshPages();
  return doc;
};

/**
 * Site interface text edited in the admin (owner, 4 Dec: "they're supposed to be up on payload as well. That's what
 * I want to happen."). One entry per catalogue key; messages/en.json and ko.json stay the built-in text, so deleting
 * an entry restores it. Saves take effect without versions or drafts, like the site notices.
 */
export const InterfaceCopy: CollectionConfig = {
  slug: INTERFACE_COPY_SLUG,
  labels: { singular: label.interfaceCopy, plural: label.interfaceCopies },
  admin: {
    useAsTitle: "key",
    group: label.websiteCopy,
    description: label.interfaceCopyDescription,
    defaultColumns: ["key", "en", "ko", "updatedAt"],
    listSearchableFields: ["key", "en", "ko"],
  },
  access: { read: teamRead, create: staffWrite, update: staffWrite, delete: staffWrite },
  hooks: { afterChange: [afterChange], afterDelete: [afterDelete] },
  fields: [
    {
      name: "key",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: label.interfaceCopyKey,
      admin: { description: label.interfaceCopyKeyDescription },
      hooks: { beforeValidate: [trimKey] },
      validate: validateKey,
    },
    {
      name: "builtInEn",
      type: "textarea",
      virtual: true,
      label: label.interfaceCopyBuiltInEnglish,
      admin: { readOnly: true },
      hooks: { afterRead: [builtIn("en")] },
    },
    { name: "en", type: "textarea", label: label.interfaceCopyEnglish, validate: validateText },
    {
      name: "builtInKo",
      type: "textarea",
      virtual: true,
      label: label.interfaceCopyBuiltInKorean,
      admin: { readOnly: true, description: label.interfaceCopyBuiltInKoreanDescription },
      hooks: { afterRead: [builtIn("ko")] },
    },
    { name: "ko", type: "textarea", label: label.interfaceCopyKorean, validate: validateText },
  ],
};
