import { createHash, randomBytes } from "node:crypto";
import type { Payload } from "payload";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { loadMemberMailConfig } from "@/lib/member-auth/mail-config";
import { sendMemberMail } from "@/lib/member-auth/mail";
import { preLaunchMessageConsentVersion } from "@/payload/globals/pre-launch-form";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const confirmationToken = /^[A-Za-z0-9_-]{43}$/;
export type SendMessageConfirmation = (input: { email: string; locale: Locale; token: string }) => Promise<void>;
type ProofStore = Pick<Payload["db"], "findOne" | "updateOne">;
const collection = "pre-launch-signups";
const retryDelayMs = 15 * 60_000;

export function createMessageConfirmation(email: string, now: Date) {
  const token = randomBytes(32).toString("base64url");
  return { token, fields: {
    messageConfirmationHash: digest(token),
    messageConfirmationEmail: email,
    messageConfirmationExpiresAt: new Date(now.getTime() + 24 * 60 * 60_000).toISOString(),
    messageConsentAt: now.toISOString(),
    messageConsentVersion: preLaunchMessageConsentVersion,
  } };
}

/** Payload bulk Local API selects then updates by ID; native atomic adapter keeps the proof predicate on the write. */
export async function confirmPreLaunchMessages(db: ProofStore, token: string, now = new Date()) {
  if (!confirmationToken.test(token)) return false;
  const at = now.toISOString();
  const hash = digest(token);
  const proof = await db.findOne<{ id: string; messageConfirmationEmail?: string | null }>({
    collection, where: { messageConfirmationHash: { equals: hash } },
    select: { messageConfirmationEmail: true },
  });
  if (!proof?.messageConfirmationEmail) return false;
  return Boolean(await db.updateOne({
    collection,
    where: { and: [
      { messageConfirmationHash: { equals: hash } },
      { messageConfirmationExpiresAt: { greater_than: at } },
      { messageConfirmedAt: { exists: false } },
      { email: { equals: proof.messageConfirmationEmail } },
      { messageConfirmationEmail: { equals: proof.messageConfirmationEmail } },
    ] },
    data: { messageConsent: true, messageConfirmedAt: at, messageConfirmationHash: null,
      messageConfirmationEmail: null, messageConfirmationExpiresAt: null, updatedAt: at },
    options: { atomic: true },
  }));
}

/** Compare-and-set so two sign-ups cannot schedule two confirmation emails for one address. */
export async function reissueMessageConfirmation(db: Pick<ProofStore, "updateOne">, email: string, now: Date) {
  const proof = createMessageConfirmation(email, now);
  const at = now.toISOString();
  const reserved = await db.updateOne({
    collection, options: { atomic: true },
    where: { and: [
      { email: { equals: email } }, { messageConfirmedAt: { exists: false } },
      { or: [{ messageConfirmationExpiresAt: { exists: false } }, { messageConfirmationExpiresAt: { less_than_equal: at } }] },
      { or: [{ messageConsentAt: { exists: false } }, { messageConsentAt: { less_than_equal: new Date(now.getTime() - retryDelayMs).toISOString() } }] },
    ] },
    data: { ...proof.fields, updatedAt: at },
  });
  return reserved ? proof : null;
}

/** On a failed send leave a short cooldown, not a full day, without invalidating a newer proof. */
export async function noteConfirmationMailFailure(db: Pick<ProofStore, "updateOne">, token: string, now = new Date()) {
  const until = new Date(now.getTime() + retryDelayMs).toISOString();
  await db.updateOne({
    collection, options: { atomic: true },
    where: { and: [
      { messageConfirmationHash: { equals: digest(token) } },
      { messageConfirmationExpiresAt: { greater_than: until } },
    ] },
    data: { messageConfirmationExpiresAt: until },
  });
}

export function sendPreLaunchMessageConfirmation(origin: string): SendMessageConfirmation {
  return async ({ email, locale, token }) => {
    const config = loadMemberMailConfig(process.env);
    if (!config) throw new Error("Pre-launch confirmation mail unavailable.");
    const url = new URL("/pre-launch/confirm-messages", origin);
    // Fragment survives navigation but never appears in HTTP URLs, access logs or referrers.
    url.hash = token;
    const t = createTranslator({ locale, namespace: "PreLaunch", messages: messagesByLocale[locale] });
    await sendMemberMail(config, {
      from: { name: "Sophomores", address: config.from }, to: { address: email },
      envelope: { from: config.from, to: [email] },
      subject: t("messageConfirmationSubject"),
      text: t("messageConfirmationMail", { url: url.href }),
      disableFileAccess: true, disableUrlAccess: true, xMailer: false,
    });
  };
}
