import "server-only";
import type { GlobalSlug, Payload } from "payload";
import { preLaunchDefaultQuestions } from "@/payload/globals/pre-launch-form";

/** One question as the sign-up shows it. */
export type PreLaunchQuestion = { key: string; label: string; placeholder: string; required: boolean };

/**
 * The sign-up questions in this language (the pre-launch-form global). An unreadable store, or none set yet, shows the
 * built-in defaults, so the sign-up never loses its questions.
 */
export async function readPreLaunchQuestions(payload: Pick<Payload, "findGlobal"> | null, locale: "en" | "ko"): Promise<PreLaunchQuestion[]> {
  const fallback = preLaunchDefaultQuestions.map(({ key, en, ko }) => ({ key, label: locale === "ko" ? ko : en, placeholder: "", required: false }));
  if (!payload) return fallback;
  try {
    const form = await payload.findGlobal({ slug: "pre-launch-form" as GlobalSlug, locale, depth: 0, overrideAccess: true }) as {
      questions?: Array<{ key?: unknown; label?: unknown; placeholder?: unknown; required?: unknown }> | null;
    };
    const questions = (form.questions ?? []).flatMap((question) =>
      typeof question.key === "string" && question.key.trim() && typeof question.label === "string" && question.label.trim()
        ? [{ key: question.key.trim(), label: question.label.trim(),
            placeholder: typeof question.placeholder === "string" ? question.placeholder : "", required: question.required === true }]
        : []);
    return questions.length > 0 ? questions.slice(0, 6) : fallback;
  } catch {
    return fallback;
  }
}
