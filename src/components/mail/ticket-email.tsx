import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { MailDocument, type MailAssets } from "./mail-document";
import { MailHeading, MailText } from "./mail-parts";

/**
 * Reference design for the Unlock ticket email. Unlock (Locksmith/Wedlocks) sends the ticket and
 * only accepts a Markdown body per lock between its own header and footer, so this full page is
 * a design reference and the source of that Markdown body (scripts/mail-preview.ts writes both).
 */
export function TicketEmail({ locale, assets }: { locale: Locale; assets: MailAssets }) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  return (
    <MailDocument locale={locale} preview={t("ticket.body")} assets={assets} wordmark={t("common.wordmark")}>
      <MailHeading>{t("ticket.heading")}</MailHeading>
      <MailText>{t("ticket.body")}</MailText>
    </MailDocument>
  );
}
