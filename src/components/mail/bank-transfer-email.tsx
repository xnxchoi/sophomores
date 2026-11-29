import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { MailDocument, type MailAssets } from "./mail-document";
import { MailButton, MailFact, MailFacts, MailHeading, MailNote, MailText } from "./mail-parts";

/** The instructions copied onto this order from the Bank transfer settings when it was placed. */
export type BankTransferInstructions = {
  amount: number; currency: "KRW"; deadline: string; reference: string;
  bankName: string; holder: string; accountNumber: string;
};

export function BankTransferEmail({ locale, assets, transfer, orderURL }: {
  locale: Locale; assets: MailAssets; transfer: BankTransferInstructions; orderURL: string;
}) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  const tag = locale === "ko" ? "ko-KR" : "en-US";
  const due = new Date(transfer.deadline);
  const day = new Intl.DateTimeFormat(tag, { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(due);
  const time = new Intl.DateTimeFormat(tag, { timeZone: "Asia/Seoul", dateStyle: "long", timeStyle: "short" }).format(due);
  const money = new Intl.NumberFormat(tag, { style: "currency", currency: transfer.currency });
  return (
    <MailDocument locale={locale} preview={t("bankTransfer.preview", { deadline: day })} assets={assets} wordmark={t("common.wordmark")}>
      <MailHeading>{t("bankTransfer.heading", { deadline: day })}</MailHeading>
      <MailText>{t("bankTransfer.body")}</MailText>
      <MailFacts>
        <MailFact label={t("bankTransfer.amount")} value={money.format(transfer.amount)} strong />
        <MailFact label={t("bankTransfer.bank")} value={transfer.bankName} />
        <MailFact label={t("bankTransfer.holder")} value={transfer.holder} />
        <MailFact label={t("bankTransfer.account")} value={transfer.accountNumber} />
        <MailFact label={t("bankTransfer.reference")} value={transfer.reference} />
        <MailFact label={t("bankTransfer.deadline")} value={t("bankTransfer.deadlineValue", { time })} />
      </MailFacts>
      <MailNote>{t("bankTransfer.deadlineNote")}</MailNote>
      <MailButton href={orderURL}>{t("bankTransfer.action")}</MailButton>
    </MailDocument>
  );
}
