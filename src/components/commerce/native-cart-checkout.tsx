"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEcommerce } from "@payloadcms/plugin-ecommerce/client/react";
import { shippingAddressSchema, type NativeCheckoutQuote, type ShippingAddress } from "@/lib/commerce/contracts";
import type { MemberCapabilities } from "@/lib/member-auth/contracts";
import { CommerceAccountGate } from "./checkout";
import { CommercePayment } from "./payment";
import { RefundTerms } from "./refund-terms";
import { ShippingAddressForm } from "./shipping-address";
import { PurchaseNotOpen } from "./book-offer";

const emptyAddress: ShippingAddress = { country: "KR", recipientName: "", phone: "", postalCode: "", addressLine1: "" };

type NativeCartCheckoutProps = {
  quote: NativeCheckoutQuote; productName: string; editionLabel: string;
  /** The verified member the server read this quote for (the page's session). Pay is offered only to that member. */
  viewerID: string;
  payOpen: boolean;
  inspection?: boolean;
  bankTransferAvailable?: boolean;
  initialCapabilities: Readonly<MemberCapabilities>; signInOffInReview: boolean;
  /** The synthetic fixture's SDK stand-in (as CommercePayment's own seam); production uses PortOne's. */
  requestPayment?: ComponentProps<typeof CommercePayment>["requestPayment"];
};

/** /shop/checkout for the member's saved cart: one edition SKU, its server quote, then the address and Pay. */
export function NativeCartCheckout({ quote, productName, editionLabel, viewerID, payOpen, inspection = false, bankTransferAvailable = false, initialCapabilities, signInOffInReview, requestPayment }: NativeCartCheckoutProps) {
  const t = useTranslations("Customer.components_commerce_checkout");
  const cart = useTranslations("Customer.components_commerce_cart");
  const locale = useLocale();
  const money = (amount: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "KRW", maximumFractionDigits: 0 }).format(amount);
  return <div className="grid min-w-0 items-start gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:gap-x-16 xl:grid-cols-[minmax(0,1fr)_28rem] xl:gap-x-24">
    <section aria-labelledby="native-order-heading" className="min-w-0 border-t-2 border-foreground pt-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
      <h2 id="native-order-heading" className="text-xs font-medium uppercase tracking-[0.08em]">{t("yourOrder")}</h2>
      <p className="mt-5 text-balance text-[clamp(1.65rem,2.8vw,2.5rem)] leading-[1.06] tracking-[-0.04em] [overflow-wrap:anywhere]">{productName}</p>
      <p className="mt-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{editionLabel}</p>
      <dl className="mt-6 grid gap-2 border-t border-border pt-4 text-sm tabular-nums">
        <div className="flex justify-between gap-4"><dt>{cart("subtotal")}</dt><dd>{money(quote.unitAmount * quote.quantity)}</dd></div>
        <div className="flex justify-between gap-4"><dt>{cart("shipping")}</dt><dd>{money(quote.shippingAmount)}</dd></div>
        <div className="mt-2 flex items-baseline justify-between gap-4 border-t border-foreground pt-3"><dt className="font-medium">{t("total")}</dt><dd className="text-[clamp(1.75rem,3vw,2.5rem)] leading-none tracking-[-0.045em]">{money(quote.totalAmount)}</dd></div>
      </dl>
      {/* The refund rule beside Pay, before any press (owner, 25 Nov; Review-B r2). */}
      <RefundTerms terms={quote.refundTerms} className="mt-4" />
    </section>
    <div className="min-w-0 lg:col-start-1 lg:row-start-1">
      {payOpen
        ? <CommerceAccountGate signInOffInReview={signInOffInReview} initialCapabilities={initialCapabilities} returnTo="shop-checkout">
          <NativePay quote={quote} viewerID={viewerID} requestPayment={requestPayment} inspection={inspection} bankTransferAvailable={bankTransferAvailable} />
        </CommerceAccountGate>
        : <PurchaseNotOpen priceKRW={quote.totalAmount} />}
    </div>
  </div>;
}

/**
 * The address and Pay for this quote. Prepare refusing the quote fences Pay for that quote: the page re-reads, and Pay
 * opens again only when a different quote arrives (a failed or unchanged refresh keeps it fenced). Pay is offered only
 * to the member the quote was read for, so an account switch in this tab can't pay with another member's quote.
 */
function NativePay({ quote, viewerID, requestPayment, inspection, bankTransferAvailable }: Pick<NativeCartCheckoutProps, "quote" | "viewerID" | "requestPayment" | "inspection" | "bankTransferAvailable">) {
  const router = useRouter();
  const { user } = useEcommerce();
  const [shippingAddress, setShippingAddress] = useState<ShippingAddress>(emptyAddress);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentLocked, setPaymentLocked] = useState(false);
  // Another account in this tab never sees or pays with the last one's address.
  const customer = useRef<unknown>(undefined);
  useEffect(() => {
    if (!user) return;
    if (customer.current !== undefined && customer.current !== user.id) { setShippingAddress(emptyAddress); setPaymentLocked(false); }
    customer.current = user.id;
  }, [user]);
  const shown = JSON.stringify(quote);
  const [refused, setRefused] = useState<string | null>(null);
  const sameViewer = user != null && String(user.id) === viewerID;
  const addressFilled = shippingAddressSchema.safeParse(shippingAddress).success;
  return <div className="grid min-w-0 gap-10">
    <ShippingAddressForm prominentHeading value={shippingAddress} onChange={setShippingAddress} disabled={paymentBusy || paymentLocked || !user} />
    <CommercePayment productID={quote.productID} shippingAddress={shippingAddress} nativeQuote={quote} requestPayment={requestPayment}
      inspection={inspection} bankTransferAvailable={bankTransferAvailable}
      disabled={!addressFilled || paymentLocked || !sameViewer || refused === shown} onBusyChange={setPaymentBusy} onAttemptChange={setPaymentLocked}
      onNativeQuoteChanged={() => { setRefused(shown); router.refresh(); }} />
  </div>;
}
