import { mergeWith } from "lodash-es";
import en from "../../messages/en.json";
import ko from "../../messages/ko.json";

/** An empty Korean value shows the English one (owner activated the fallback on 2026-11-13); neither input is mutated. */
export function withEnglishFallback<T extends object>(english: T, korean: object): T {
  return mergeWith({}, english, korean, (englishValue: unknown, koreanValue: unknown) =>
    koreanValue === "" ? englishValue : undefined,
  );
}

// One native next-intl catalogue for client and server consumers: the built-in text. Pages read it with the
// admin's interface-text entries applied, through src/i18n/effective-messages.ts.
export const messagesByLocale = {
  en,
  ko: withEnglishFallback(en, ko),
};
