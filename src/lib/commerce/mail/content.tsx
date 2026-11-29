import { render } from "react-email";
import { createTranslator } from "next-intl";
import type { Locale } from "@/i18n/locales";
import { messagesByLocale } from "@/i18n/messages";
import type { MailAssets } from "@/components/mail/mail-document";
import { BankTransferEmail, type BankTransferInstructions } from "@/components/mail/bank-transfer-email";
import { OrderConfirmationEmail, type OrderConfirmationSummary } from "@/components/mail/order-confirmation-email";

const tagOf = (locale: Locale) => locale === "ko" ? "ko-KR" : "en-US";

export async function renderOrderConfirmationMail(locale: Locale, assets: MailAssets, order: OrderConfirmationSummary, orderURL: string) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail.orderConfirmation" });
  const money = new Intl.NumberFormat(tagOf(locale), { style: "currency", currency: order.currency });
  const date = new Intl.DateTimeFormat(tagOf(locale), { timeZone: "Asia/Seoul", dateStyle: "long" });
  const rows: Array<[string, string] | null> = [
    [t("orderNumber"), order.id], [t("date"), date.format(new Date(order.createdAt))],
    order.quantity !== null ? [t("quantity"), String(order.quantity)] : null,
    order.unitAmount !== null ? [t("unitPrice"), money.format(order.unitAmount)] : null,
    order.shippingAmount ? [t("shipping"), money.format(order.shippingAmount)] : null,
    [t("total"), money.format(order.totalAmount)],
  ];
  const text = [
    t("heading"), "", order.receiptAttached ? t("body") : t("bodyWithoutReceipt"), "",
    [order.name, order.edition && order.edition !== order.name ? order.edition : null].filter(Boolean).join(" / "),
    ...rows.filter((row): row is [string, string] => row !== null).map(([label, value]) => `${label}: ${value}`),
    ...(order.address?.length ? ["", `${t("deliverTo")}:`, ...order.address] : []),
    "", `${t("action")}: ${orderURL}`,
  ].join("\n");
  return {
    subject: t("subject"), text,
    html: await render(<OrderConfirmationEmail locale={locale} assets={assets} order={order} orderURL={orderURL} />),
  };
}

export async function renderBankTransferMail(locale: Locale, assets: MailAssets, transfer: BankTransferInstructions, orderURL: string) {
  const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail.bankTransfer" });
  const due = new Date(transfer.deadline);
  const day = new Intl.DateTimeFormat(tagOf(locale), { timeZone: "Asia/Seoul", month: "long", day: "numeric" }).format(due);
  const time = new Intl.DateTimeFormat(tagOf(locale), { timeZone: "Asia/Seoul", dateStyle: "long", timeStyle: "short" }).format(due);
  const money = new Intl.NumberFormat(tagOf(locale), { style: "currency", currency: transfer.currency });
  const text = [
    t("heading", { deadline: day }), "", t("body"), "",
    `${t("amount")}: ${money.format(transfer.amount)}`, `${t("bank")}: ${transfer.bankName}`,
    `${t("holder")}: ${transfer.holder}`, `${t("account")}: ${transfer.accountNumber}`,
    `${t("reference")}: ${transfer.reference}`, `${t("deadline")}: ${t("deadlineValue", { time })}`, "",
    t("deadlineNote"), "", `${t("action")}: ${orderURL}`,
  ].join("\n");
  return {
    subject: t("subject"), text,
    html: await render(<BankTransferEmail locale={locale} assets={assets} transfer={transfer} orderURL={orderURL} />),
  };
}
