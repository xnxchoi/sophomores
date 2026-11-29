/**
 * Renders every Sophomores email in Korean and English to static files you can open in a browser:
 * .tmp/mail-preview/<email>.<locale>.html (+ .txt for the plain-text part). Sample data only; it
 * sends nothing and reads no database. Images load from public/mail on disk.
 * Run: python3 scripts/resource-guard.py --max-gib 2 --timeout 120 --log /tmp/sphmrs-mail-preview.log --
 *      node --import tsx scripts/mail-preview.tsx
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { render } from "react-email";
import { createTranslator } from "next-intl";
import { locales } from "../src/i18n/locales";
import { messagesByLocale } from "../src/i18n/messages";
import { TicketEmail } from "../src/components/mail/ticket-email";
import { renderSignInMail } from "../src/lib/member-auth/mail-content";
import { renderBankTransferMail, renderOrderConfirmationMail } from "../src/lib/commerce/mail/content";

const out = resolve(".tmp/mail-preview");
const origin = "https://sophomores.co";
// Local files so the preview shows the real PNGs without a running server.
const assets = { origin, assets: pathToFileURL(resolve("public/mail")).href };
const orderURL = `${origin}/me/orders/0193a4f2-7c1e-7d55-9a0b-3f6e2c8d4a11`;

async function main() {
  mkdirSync(out, { recursive: true });
  const written: string[] = [];
  const save = (name: string, body: string) => {
    writeFileSync(resolve(out, name), body);
    written.push(`${resolve(out, name)} ${Buffer.byteLength(body)} bytes`);
  };
  for (const locale of locales) {
    const mails = {
      "sign-in-code": await renderSignInMail({ kind: "code", code: "7KQ2ZD" }, locale, assets),
      "sign-in-link": await renderSignInMail({ kind: "link",
        url: `${origin}/api/auth/magic-link/verify?token=SAMPLEsampleSAMPLEsample00&callbackURL=%2Faccount` }, locale, assets),
      "order-confirmation": await renderOrderConfirmationMail(locale, assets, {
        id: "0193a4f2-7c1e-7d55-9a0b-3f6e2c8d4a11", createdAt: "2026-11-30T05:12:00.000Z",
        name: "Sophomores Membership", edition: "Edition I", quantity: 1, unitAmount: 55000, shippingAmount: 3000,
        totalAmount: 58000, currency: "KRW", receiptAttached: true,
        address: ["Sample Recipient", "010-0000-0000", "Sample-ro 1", "Unit 101", "00000, KR"],
      }, orderURL),
      "bank-transfer": await renderBankTransferMail(locale, assets, {
        amount: 58000, currency: "KRW", deadline: "2026-12-02T06:00:00.000Z", reference: "A1B2C3D4E5F6",
        bankName: "Sample Bank", holder: "Sample Holder", accountNumber: "000-000000-00-000",
      }, orderURL),
    };
    for (const [name, mail] of Object.entries(mails)) {
      save(`${name}.${locale}.html`, mail.html);
      save(`${name}.${locale}.txt`, `Subject: ${mail.subject}\n\n${mail.text}\n`);
    }
    save(`unlock-ticket.${locale}.html`, await render(<TicketEmail locale={locale} assets={assets} />));
  }
  // Unlock takes one Markdown body per lock (no per-recipient language): Korean first, then English.
  const body = locales.map((locale) => {
    const t = createTranslator({ locale, messages: messagesByLocale[locale], namespace: "Mail.ticket" });
    return `## ${t("heading")}\n\n${t("body")}`;
  }).join("\n\n---\n\n");
  save("unlock-ticket-body.md", `${body}\n`);
  console.log(written.join("\n"));
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
