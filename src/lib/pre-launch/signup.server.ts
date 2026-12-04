import { z } from "zod";
import type { CollectionSlug, Payload } from "payload";
import { preLaunchConsentVersion } from "@/payload/globals/pre-launch-form";
import { createMessageConfirmation, reissueMessageConfirmation, type SendMessageConfirmation } from "./message-confirmation.server";
import type { PreLaunchQuestion } from "./questions.server";

/** A Korean mobile number as +8210XXXXXXXX (010-1234-5678, 01012345678, +82 10 1234 5678), or null. */
export function koreanMobileE164(value: string): string | null {
  const digits = value.replace(/[\s().-]/g, "");
  const local = digits.startsWith("+82") ? `0${digits.slice(3)}` : digits.startsWith("82") ? `0${digits.slice(2)}` : digits;
  return /^01[016789]\d{7,8}$/.test(local) ? `+82${local.slice(1)}` : null;
}

export const signupInput = z.object({
  email: z.string().trim().toLowerCase().max(254).email(),
  phone: z.string().trim().max(32).optional(),
  /** The phone step's single-use token (/api/phone-verification/pre-launch); without one the phone is not stored. */
  phoneProof: z.string().max(512).optional(),
  answers: z.array(z.object({ key: z.string().max(64), answer: z.string().max(1000) })).max(6),
  locale: z.enum(["ko", "en"]),
  /** The required privacy consent (collection and use). */
  consent: z.literal(true),
  /** The separate, optional opt-in to promotional messages (정보통신망법 §50); off unless the visitor ticked it. */
  messageConsent: z.boolean().default(false)
}).strict();

export type SignupInput = z.infer<typeof signupInput>;

/** Proof check for the phone step: returns the verified E.164 number for this proof, or null. */
export type PhoneProofCheck = (proof: string | undefined, phone: string) => Promise<boolean>;

/**
 * Stores one sign-up. Idempotent and quiet: an email or phone already on the list answers exactly like a new sign-up,
 * so the form never tells anyone whether an address has signed up (personal-data baseline). Answers keep the question
 * text they were asked with.
 */
export async function recordSignup(payload: Pick<Payload, "create" | "find" | "db">, input: SignupInput, questions: PreLaunchQuestion[],
  { now = new Date(), checkPhone, sendConfirmation }: { now?: Date; checkPhone: PhoneProofCheck; sendConfirmation?: SendMessageConfirmation }): Promise<"recorded" | "invalid"> {
  const phone = input.phone ? koreanMobileE164(input.phone) : null;
  if (input.phone && !phone) return "invalid";
  // Only a verified number is kept: storing an unproven one would let anyone hold someone else's number on the list.
  const verifiedPhone = phone && await checkPhone(input.phoneProof, phone) ? phone : null;
  const byKey = new Map(questions.map((question) => [question.key, question]));
  const answers = input.answers.flatMap(({ key, answer }) => {
    const question = byKey.get(key);
    return question && answer.trim() ? [{ key, question: question.label, answer: answer.trim() }] : [];
  });
  if (questions.some((question) => question.required && !answers.some((answer) => answer.key === question.key))) return "invalid";
  const notify = async (confirmation: { token: string } | null) => {
    if (!confirmation || !sendConfirmation) return;
    try { await sendConfirmation({ email: input.email, locale: input.locale, token: confirmation.token }); }
    catch { console.error("Pre-launch message confirmation could not be scheduled."); }
  };
  const existing = await payload.find({ collection: "pre-launch-signups" as CollectionSlug, depth: 0, limit: 1, overrideAccess: true,
    where: { or: [{ email: { equals: input.email } }, ...(verifiedPhone ? [{ phone: { equals: verifiedPhone } }] : [])] } });
  if (existing.totalDocs > 0) {
    if (input.messageConsent && sendConfirmation) await notify(await reissueMessageConfirmation(payload.db, input.email, now));
    return "recorded";
  }
  const confirmation = input.messageConsent ? createMessageConfirmation(input.email, now) : null;
  try {
    await payload.create({ collection: "pre-launch-signups" as CollectionSlug, overrideAccess: true, data: {
      email: input.email, ...(verifiedPhone ? { phone: verifiedPhone, phoneVerifiedAt: now.toISOString() } : {}),
      answers, locale: input.locale, consentAt: now.toISOString(), consentVersion: preLaunchConsentVersion,
      messageConsent: false,
      ...confirmation?.fields,
      source: "pre-launch-modal"
    } as never });
  } catch (error) {
    // A concurrent sign-up with the same email or phone lost the unique race: same answer as a new sign-up.
    const raced = await payload.find({ collection: "pre-launch-signups" as CollectionSlug, depth: 0, limit: 1, overrideAccess: true,
      where: { or: [{ email: { equals: input.email } }, ...(verifiedPhone ? [{ phone: { equals: verifiedPhone } }] : [])] } });
    if (raced.totalDocs === 0) throw error;
    return "recorded";
  }
  await notify(confirmation);
  return "recorded";
}
