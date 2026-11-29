import { render } from "react-email";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import type { MailAssets } from "@/components/mail/mail-document";
import { SignInCodeEmail } from "@/components/mail/sign-in-code-email";
import { SignInLinkEmail } from "@/components/mail/sign-in-link-email";

export type SignInMail = { kind: "code"; code: string } | { kind: "link"; url: string };

/** Subject, plain text and HTML for a sign-in email. The caller has already validated the code or link. */
export async function renderSignInMail(mail: SignInMail, locale: Locale, assets: MailAssets) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  if (mail.kind === "code") {
    return {
      subject: t("signInCode.subject"),
      // Hand-set text part: the code on its own line, as the HTML sets it.
      text: [t("signInCode.body"), "", mail.code, "", t("signInCode.caution")].join("\n"),
      html: await render(<SignInCodeEmail locale={locale} assets={assets} code={mail.code} />),
    };
  }
  return {
    subject: t("signInLink.subject"),
    text: [t("signInLink.body"), "", mail.url, "", t("signInLink.caution")].join("\n"),
    html: await render(<SignInLinkEmail locale={locale} assets={assets} url={mail.url} />),
  };
}
