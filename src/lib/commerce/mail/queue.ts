import type { PayloadRequest } from "payload";
import { localeFromCookieHeader } from "@/i18n/locales";
import { afterCommit } from "../_shared/transaction";
import type { CommerceMailKind } from "./ledger";

/**
 * Queues one customer email for after the payment transaction commits. Only plain values cross
 * into the task (never the request), and the sender loads on use, outside the Payload config graph.
 * The buyer's own request carries their site language; a webhook or staff request does not, so
 * the sender falls back to the account's saved language, then Korean.
 */
export function queueOrderMail(req: PayloadRequest, kind: CommerceMailKind, orderID: string, buyer: unknown): void {
  let locale: ReturnType<typeof localeFromCookieHeader> = null;
  try {
    const buyerID = typeof buyer === "string" || typeof buyer === "number" ? String(buyer) : null;
    if (buyerID && req.user?.collection === "users" && String(req.user.id) === buyerID) {
      locale = localeFromCookieHeader(req.headers?.get("cookie"));
    }
  } catch { locale = null; }
  const hint = locale ? { locale } : {};
  afterCommit(req, async (payload) => {
    const { deliverCommerceMail } = await import("./delivery");
    await deliverCommerceMail(payload, kind, orderID, hint);
  });
}
