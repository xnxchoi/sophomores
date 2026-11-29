import { Text } from "react-email";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import { MailDocument, type MailAssets } from "./mail-document";
import { MailBlock, MailButton, MailFact, MailFacts, MailHeading, MailText } from "./mail-parts";

/** Stored order facts only; the sender projects them from the order, never from today's catalogue. */
export type OrderConfirmationSummary = {
  id: string; createdAt: string; name: string; edition: string | null; quantity: number | null;
  unitAmount: number | null; shippingAmount: number | null; totalAmount: number; currency: "KRW" | "USD";
  address: string[] | null; receiptAttached: boolean;
};

export function OrderConfirmationEmail({ locale, assets, order, orderURL }: {
  locale: Locale; assets: MailAssets; order: OrderConfirmationSummary; orderURL: string;
}) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail" });
  const tag = locale === "ko" ? "ko-KR" : "en-US";
  const money = new Intl.NumberFormat(tag, { style: "currency", currency: order.currency });
  const date = new Intl.DateTimeFormat(tag, { timeZone: "Asia/Seoul", dateStyle: "long" });
  return (
    <MailDocument locale={locale} preview={order.receiptAttached ? t("orderConfirmation.preview") : t("orderConfirmation.bodyWithoutReceipt")}
      assets={assets} wordmark={t("common.wordmark")}>
      <MailHeading>{t("orderConfirmation.heading")}</MailHeading>
      <MailText>{order.receiptAttached ? t("orderConfirmation.body") : t("orderConfirmation.bodyWithoutReceipt")}</MailText>
      <Text className="m-0 mt-8 text-center font-serif text-[22px] leading-[28px] text-ink">{order.name}</Text>
      {order.edition && order.edition !== order.name
        ? <Text className="m-0 mt-1 text-center font-serif text-[16px] leading-[22px] text-quiet italic">{order.edition}</Text>
        : null}
      <Text className="m-0 mt-3 text-center font-sans text-[11px] leading-[18px] tracking-[0.12em] break-all text-quiet uppercase">
        {t("orderConfirmation.orderNumber")} {order.id}
      </Text>
      <MailFacts>
        <MailFact label={t("orderConfirmation.date")} value={date.format(new Date(order.createdAt))} />
        {order.quantity !== null ? <MailFact label={t("orderConfirmation.quantity")} value={String(order.quantity)} /> : null}
        {order.unitAmount !== null ? <MailFact label={t("orderConfirmation.unitPrice")} value={money.format(order.unitAmount)} /> : null}
        {order.shippingAmount ? <MailFact label={t("orderConfirmation.shipping")} value={money.format(order.shippingAmount)} /> : null}
        <MailFact label={t("orderConfirmation.total")} value={money.format(order.totalAmount)} strong />
      </MailFacts>
      {order.address?.length ? <MailBlock label={t("orderConfirmation.deliverTo")} lines={order.address} /> : null}
      <MailButton href={orderURL}>{t("orderConfirmation.action")}</MailButton>
    </MailDocument>
  );
}
