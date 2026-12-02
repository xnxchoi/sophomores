import english from "../../messages/en.json";
import { messagesByLocale } from "@/i18n/messages";

// Payload shows a label, description, placeholder or admin group in the admin's language when it is
// given one string per language (StaticLabel / StaticDescription: Record<language, string>). Staff copy
// lives in the shared catalogue, so each Staff.schema key becomes { en, ko }; an empty Korean value
// already falls back to English in messagesByLocale. Keep english.Staff.schema where Payload needs one
// plain string (validation messages, error messages, string building).
type StaffKey = keyof typeof english.Staff.schema;

export const staffLabel = Object.fromEntries(
  (Object.keys(english.Staff.schema) as StaffKey[]).map((key) => [
    key,
    { en: english.Staff.schema[key], ko: messagesByLocale.ko.Staff.schema[key] },
  ]),
) as Record<StaffKey, { en: string; ko: string }>;
