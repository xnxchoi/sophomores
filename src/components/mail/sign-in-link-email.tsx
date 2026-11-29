import { Link, Text } from "react-email";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { MailDocument, type MailAssets } from "./mail-document";
import { MailButton, MailHeading, MailNote, MailText } from "./mail-parts";

export function SignInLinkEmail({ locale, assets, url }: { locale: Locale; assets: MailAssets; url: string }) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  return (
    <MailDocument locale={locale} preview={t("signInLink.preview")} assets={assets} wordmark={t("common.wordmark")}>
      <MailHeading>{t("signInLink.heading")}</MailHeading>
      <MailText>{t("signInLink.body")}</MailText>
      <MailButton href={url}>{t("signInLink.action")}</MailButton>
      <MailNote>{t("signInLink.fallback")}</MailNote>
      <Text className="m-0 mt-1 text-center font-sans text-[12px] leading-[18px] break-all text-quiet">
        <Link href={url} className="text-quiet underline">{url}</Link>
      </Text>
      <MailNote>{t("signInLink.caution")}</MailNote>
    </MailDocument>
  );
}
