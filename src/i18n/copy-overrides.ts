import { cloneDeep, get, set } from "lodash-es";
import { createTranslator } from "next-intl";
import english from "../../messages/en.json";
import korean from "../../messages/ko.json";
import { withEnglishFallback } from "./messages";

// Interface text edited in the admin (owner, 4 Dec: "they're supposed to be up on payload as well. That's what I
// want to happen."). messages/en.json and ko.json stay the built-in text and the fallback; a Payload entry replaces
// one key's English, Korean or both. Shared by the collection's save checks and the site's message loader, so a
// value the admin refused can never reach a page, and a value that stops parsing later falls back to the file.

export const INTERFACE_COPY_SLUG = "interface-copy";

export type CopyOverride = { key: string; en?: string | null; ko?: string | null };
export type OverrideProblem = "unknownKey" | "buildTimeKey" | "directReadKey" | "invalidMessage" | "placeholders";

/** Payload reads these as plain strings when it builds its config, so an admin entry could never reach them. */
const buildTimePrefix = "Staff.schema.";
/**
 * Read straight from the files, outside the page's messages: emails (src/components/mail, src/lib/{commerce,member-auth}
 * mail content), the phone verification sheet (src/lib/phone-verification/messages.server.ts) and the developer
 * panels. Refused until those readers use getEffectiveMessages, so a save never looks done without showing.
 */
const directReadPrefixes = ["Mail.", "Verification.", "VerificationTrial.", "Developer."];

export function builtInText(key: string, locale: "en" | "ko"): string | undefined {
  const value: unknown = get(locale === "en" ? english : korean, key);
  return typeof value === "string" ? value : undefined;
}

export function checkKey(key: string): OverrideProblem | null {
  if (builtInText(key, "en") === undefined) return "unknownKey";
  if (key.startsWith(buildTimePrefix)) return "buildTimeKey";
  if (directReadPrefixes.some((prefix) => key.startsWith(prefix))) return "directReadKey";
  return null;
}

/**
 * Argument and tag names in an ICU message, as next-intl reads it: `{name}`, `{count, plural, …}` and `<link>`.
 * Plural and select bodies are message text again, so their own arguments count; option keys and `#` do not.
 * Apostrophe quoting follows ICU: `''` is a literal apostrophe and `'{…'` is literal text.
 */
export function messageArguments(message: string): string[] {
  const names = new Set<string>();
  let i = 0;
  const text = (insideBody: boolean) => {
    while (i < message.length) {
      const c = message[i];
      if (c === "'") {
        const next = message[i + 1];
        if (next === "'") i += 2;
        else if (next === "{" || next === "}" || next === "<") {
          const end = message.indexOf("'", i + 1);
          i = end === -1 ? message.length : end + 1;
        } else i += 1;
      } else if (c === "{") {
        i += 1;
        argument();
      } else if (c === "}") {
        if (insideBody) return;
        i += 1;
      } else if (c === "<") {
        const tag = /^<\/?([A-Za-z][\w-]*)\s*\/?>/.exec(message.slice(i));
        if (tag) names.add(`<${tag[1]}>`);
        i += tag ? tag[0].length : 1;
      } else i += 1;
    }
  };
  const argument = () => {
    const name = /^\s*([^\s,{}]+)\s*/.exec(message.slice(i));
    if (!name) return;
    names.add(name[1]);
    i += name[0].length;
    if (message[i] === "}") {
      i += 1;
      return;
    }
    if (message[i] !== ",") return;
    i += 1;
    const type = /^\s*(\w+)\s*/.exec(message.slice(i));
    i += type ? type[0].length : 0;
    if (type && ["plural", "select", "selectordinal"].includes(type[1])) {
      while (i < message.length) {
        const c = message[i];
        if (c === "}") {
          i += 1;
          return;
        }
        i += 1;
        if (c === "{") {
          text(true);
          i += 1;
        }
      }
      return;
    }
    let depth = 0;
    while (i < message.length) {
      const c = message[i++];
      if (c === "{") depth += 1;
      else if (c === "}") {
        if (depth === 0) return;
        depth -= 1;
      }
    }
  };
  text(false);
  return [...names].sort();
}

/**
 * Whether next-intl can parse the message. It returns a message unparsed when no values are passed, so a probe value
 * forces the parse; the missing real values then report FORMATTING_ERROR, which is expected here.
 */
function parses(message: string): boolean {
  let valid = true;
  const t = createTranslator({
    locale: "en",
    messages: { m: message },
    onError: (error) => {
      if (error.code === "INVALID_MESSAGE") valid = false;
    },
    getMessageFallback: () => "",
  }) as unknown as (key: string, values: Record<string, string>) => string;
  try {
    t("m", { __probe: "" });
  } catch {
    valid = false;
  }
  return valid;
}

export function builtInArguments(key: string): string[] {
  return messageArguments(builtInText(key, "en") ?? "");
}

/** null when the value may replace the key's text; both languages must keep the built-in English placeholders. */
export function checkOverride(key: string, value: string): OverrideProblem | null {
  const keyProblem = checkKey(key);
  if (keyProblem) return keyProblem;
  if (!parses(value)) return "invalidMessage";
  const expected = builtInArguments(key);
  const actual = messageArguments(value);
  if (expected.length !== actual.length || expected.some((name, index) => name !== actual[index])) return "placeholders";
  return null;
}

/**
 * The catalogue with admin entries applied, in this order: English file, English entry, Korean file, Korean entry.
 * An empty Korean value still shows the effective English, admin entry included (owner, 13 Nov fallback).
 */
export function applyOverrides(overrides: readonly CopyOverride[]) {
  const en = cloneDeep(english);
  const ko = cloneDeep(korean);
  for (const { key, en: englishValue, ko: koreanValue } of overrides) {
    if (englishValue?.trim() && checkOverride(key, englishValue) === null) set(en, key, englishValue);
    if (koreanValue?.trim() && checkOverride(key, koreanValue) === null) set(ko, key, koreanValue);
  }
  return { en, ko: withEnglishFallback(en, ko) };
}
