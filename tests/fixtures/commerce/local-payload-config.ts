import { en } from "payload/i18n/en";

// Minimal Payload config for test doubles that use the real createLocalReq.
export const localPayloadConfig = {
  i18n: { fallbackLanguage: "en", supportedLanguages: { en } },
} as const;
