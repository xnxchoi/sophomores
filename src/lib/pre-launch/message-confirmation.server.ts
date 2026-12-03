import { createHash, randomBytes } from "node:crypto";
import type { Payload } from "payload";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { loadMemberMailConfig } from "@/lib/member-auth/mail-config";
import { sendMemberMail } from "@/lib/member-auth/mail";

const digest = (token: string) => createHash("sha256").update(token).digest("hex");
export const confirmationToken = /^[A-Za-z0-9_-]{43}$/;
export type SendMessageConfirmation = (input: { email: string; locale: Locale; token: string }) => Promise<void>;

export function createMessageConfirmation(now: Date) {
  const token = randomBytes(32).toString("base64url");
  return { token, fields: {
    messageConfirmationHash: digest(token),
    messageConfirmationExpiresAt: new Date(now.getTime() + 24 * 60 * 60_000).toISOString(),
  } };
}

/** Payload bulk Local API selects then updates by ID; native atomic adapter keeps the proof predicate on the write. */
export async function confirmPreLaunchMessages(db: Pick<Payload["db"], "updateOne">, token: string, now = new Date()) {
  if (!confirmationToken.test(token)) return false;
  const at = now.toISOString();
  return Boolean(await db.updateOne({
    collection: "pre-launch-signups",
    where: { and: [
      { messageConfirmationHash: { equals: digest(token) } },
      { messageConfirmationExpiresAt: { greater_than: at } },
      { messageConfirmedAt: { exists: false } },
    ] },
    data: { messageConsent: true, messageConfirmedAt: at, messageConfirmationHash: null,
      messageConfirmationExpiresAt: null, updatedAt: at },
    options: { atomic: true },
  }));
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
