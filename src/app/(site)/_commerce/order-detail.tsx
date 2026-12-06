import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createLocalReq } from "payload";
import { isReviewCopyRequest, staffAuthOrigin } from "@/lib/auth/review-editor-policy";
import { getPayload } from "@/payload";
import { readOrderDetail, receiptPrincipal } from "@/lib/commerce/receipt/http";
import { expireOwnedTransfer } from "@/lib/commerce/bank-transfer";
import { receiptWithoutDelivery, type OrderReceipt } from "@/lib/commerce/receipt/order-receipt";
import { authenticateCommerceMember, eligibleCommerceCustomer } from "@/lib/commerce/access";
import { getPayloadMemberRuntime } from "@/lib/member-auth/payload-runtime";
import { SiteHostLink } from "@/components/shell/shop-host";
import { Link } from "@/components/core/Link/Link";
import { PageFrame } from "@/components/commerce/page-frame";
import { InvoiceCertificate, OrderRecordView, TransferInstructions } from "@/components/commerce/receipt";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { OrderAfterSale } from "@/components/commerce/order-after-sale";
import { shopOrigin } from "@/lib/site-host/shop-host";
import { memberSignInHref } from "@/lib/member-auth/paths";

export async function OrderDetail({ id, purchase = false }: { id: string; purchase?: boolean }) {
  const result = z.uuid().safeParse(id);
  if (!result.success) notFound();
  if (isReviewCopyRequest()) notFound();
  const payload = await getPayload();
  const requestHeaders = await headers();
  const ordersHref = purchase && shopOrigin() ? staffAuthOrigin() + "/me/orders" : "/me/orders";
  const user = await authenticateCommerceMember(payload, requestHeaders);
  if (!user) redirect(memberSignInHref("/me/orders"));
  const transfer = await expireOwnedTransfer(await createLocalReq({ req: { headers: requestHeaders }, user }, payload), result.data);
  const detail = await readOrderDetail({ payload, user }, result.data, purchase ? undefined : async () => {
    const runtime = getPayloadMemberRuntime();
    return runtime ? eligibleCommerceCustomer(new Request(runtime.config.origin, { headers: requestHeaders })) : null;
  });
  // An order this account can't show goes back to its order list, never an "unavailable" page (owner, 2 Dec: an
  // unshowable book goes "back to the book list page"; same rule for a record).
  if (!detail) redirect(ordersHref);
  const t = await getTranslations("Customer.app_site_me_orders_id_page");
  const invitations = await getTranslations("Customer.app_site_shop_invitations_page");
  const orders = await getTranslations("Customer.components_commerce_orders");
  const payment = await getTranslations("Customer.components_commerce_payment");
  const orderHref = ordersHref + "/" + result.data;
  return <PageFrame title={t("title")} displayTitle>
    <Link href={ordersHref} target="_self" prefetch={false} className="group/focus mb-6 inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current"><FocusShape className="outline-offset-4">{orders("backToOrders")}</FocusShape></Link>
    {detail.kind === "record" && detail.record.status === "awaiting-transfer" && transfer ? <TransferInstructions transfer={transfer} /> :
      detail.kind === "receipt" ? <InvoiceCertificate orderHref={orderHref} purchase={purchase} receipt={receiptWithoutDelivery(detail.receipt)} principal={receiptPrincipal(user)} deliveryShape={deliveryShape(detail.receipt)} /> :
      <OrderRecordView record={detail.record} />}
    {purchase && detail.kind === "receipt" && <Link href={orderHref} target="_self" prefetch={false} className="group/focus mt-6 inline-flex min-h-12 items-center text-sm underline underline-offset-4"><FocusShape className="outline-offset-4">{payment("viewOrder")}</FocusShape></Link>}
    {!purchase && detail.kind === "receipt" && detail.guestTickets === "ready" && <SiteHostLink site="shop" href="/shop/invitations" prefetch={false} className="group/focus mt-6 inline-flex min-h-12 items-center text-sm underline underline-offset-4"><FocusShape className="outline-offset-2">{invitations("title")}</FocusShape></SiteHostLink>}
    {/* Eligible, but Guest Pay can't start now: the same entry, shown disabled with the reason (owner: never fail after a click). */}
    {!purchase && detail.kind === "receipt" && detail.guestTickets === "closed" && <div data-receipt-guest-tickets="closed" className="mt-6 grid gap-1">
      <span aria-disabled="true" aria-describedby="receipt-guest-tickets-closed" className="inline-flex min-h-12 items-center text-sm underline decoration-current/40 underline-offset-4 opacity-60">{invitations("title")}</span>
      <p id="receipt-guest-tickets-closed" className="m-0 text-xs leading-5 text-muted-foreground">{invitations("paymentsClosed")}</p>
    </div>}
    {!purchase && detail.kind === "receipt" && <OrderAfterSale key={receiptPrincipal(user) + ":" + result.data} orderID={result.data} principal={receiptPrincipal(user)} />}
    <section className="mt-10 border-t border-border pt-8">
      <h2 className="text-xl">{orders("support")}</h2>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">{orders("requestHelpDetail")}</p>
      <div className="mt-3 flex flex-wrap gap-6">
        <Link href="/help" className="group/focus inline-flex min-h-12 items-center text-sm underline underline-offset-4"><FocusShape className="outline-offset-4">{orders("contactSupport")}</FocusShape></Link>
        <Link href="/refund" className="group/focus inline-flex min-h-12 items-center text-sm underline underline-offset-4"><FocusShape className="outline-offset-4">{orders("returnPolicy")}</FocusShape></Link>
      </div>
    </section>
  </PageFrame>;
}

/** The delivery block's parts, without its private values: the client lays the block out from this at first paint. */
function deliveryShape({ address, fulfillment }: OrderReceipt) {
  const status = fulfillment?.status ?? null;
  return {
    timeline: status === "return-requested" || status === "returned" ? "return" as const : status ? "shipping" as const : null,
    status: status !== null,
    facts: Boolean(fulfillment?.carrier?.trim() || fulfillment?.trackingNumber?.trim()),
    line2: Boolean(address.addressLine2),
  };
}
