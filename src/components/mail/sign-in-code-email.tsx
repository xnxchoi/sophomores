import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { MailDocument, type MailAssets } from "./mail-document";
import { MailCode, MailHeading, MailNote, MailText } from "./mail-parts";

export function SignInCodeEmail({ locale, assets, code }: { locale: Locale; assets: MailAssets; code: string }) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  return (
    <MailDocument locale={locale} preview={t("signInCode.preview")} assets={assets} wordmark={t("common.wordmark")}>
      <MailHeading>{t("signInCode.heading")}</MailHeading>
      <MailText>{t("signInCode.body")}</MailText>
      <MailCode>{code}</MailCode>
      <MailNote>{t("signInCode.caution")}</MailNote>
    </MailDocument>
  );
}
