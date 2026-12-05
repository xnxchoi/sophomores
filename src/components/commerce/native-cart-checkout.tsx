"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useEcommerce } from "@payloadcms/plugin-ecommerce/client/react";
import { SAVED_ADDRESSES_PATH, savedAddressListSchema, shippingAddressSchema, type NativeCheckoutQuote, type ShippingAddress } from "@/lib/commerce/contracts";
import type { MemberCapabilities } from "@/lib/member-auth/contracts";
import { CommerceAccountGate } from "./checkout";
import { CommercePayment } from "./payment";
import { RefundTerms } from "./refund-terms";
import { ShippingAddressForm } from "./shipping-address";
import { flushSync } from "react-dom";
import { watchMemberSessionChange } from "@/lib/member-auth/session-change";
import { readSignedInMemberID, watchPrivateView } from "@/lib/member-auth/private-view";
import { Button } from "@/components/core/Button";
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
  /** The synthetic fixture's SDK stand-in (as CommercePayment's own seam); production uses Toss. */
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
          <NativeAddressSession key={viewerID} quote={quote} viewerID={viewerID} requestPayment={requestPayment} inspection={inspection} bankTransferAvailable={bankTransferAvailable} />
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
function NativeAddressSession(props: Pick<NativeCartCheckoutProps, "quote" | "viewerID" | "requestPayment" | "inspection" | "bankTransferAvailable">) {
  const { user } = useEcommerce();
  return user != null && String(user.id) === props.viewerID ? <NativePay {...props} /> : null;
}

function NativePay({ quote, viewerID, requestPayment, inspection, bankTransferAvailable }: Pick<NativeCartCheckoutProps, "quote" | "viewerID" | "requestPayment" | "inspection" | "bankTransferAvailable">) {
  const router = useRouter();
  const t = useTranslations("Customer.components_commerce_shipping_address");
  const { user } = useEcommerce();
  const sameViewer = user != null && String(user.id) === viewerID;
  const [draft, setDraft] = useState<ShippingAddress | null>(null);
  const [privateReady, setPrivateReady] = useState(false);
  const scope = useRef<AbortController | null>(null);
  const savingNow = useRef(false);
  const [saved, setSaved] = useState<ReturnType<typeof savedAddressListSchema.parse>["docs"]>();
  const [selected, setSelected] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<"addressSaved" | "addressSaveFailed">();
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentLocked, setPaymentLocked] = useState(false);
  const endpoint = `/api/${SAVED_ADDRESSES_PATH}`;
  const principal = `users:${viewerID}`;

  useEffect(() => {
    if (!sameViewer) return;
    const discard = () => { scope.current?.abort(); scope.current = null; savingNow.current = false; };
    const conceal = () => {
      discard();
      flushSync(() => {
        setPrivateReady(false); setDraft(null); setSaved(undefined);
        setSelected(""); setFeedback(undefined); setSaving(false);
      });
    };
    const reveal = () => {
      if (document.visibilityState !== "visible" || scope.current) return;
      const controller = new AbortController();
      scope.current = controller;
      const current = () => scope.current === controller && !controller.signal.aborted && document.visibilityState === "visible";
      void (async () => {
        if (await readSignedInMemberID() !== viewerID || !current()) {
          if (current()) scope.current = null;
          return;
        }
        setPrivateReady(true);
        try {
          const response = await fetch(endpoint, { credentials: "same-origin", cache: "no-store",
            headers: { "x-receipt-principal": principal }, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) });
          if (!response.ok || !current()) return;
          const result = savedAddressListSchema.parse(await response.json());
          if (current() && await readSignedInMemberID() === viewerID && current()) setSaved(result.docs);
        } catch { /* Manual entry remains available after identity is confirmed. */ }
      })();
    };
    const stop = watchPrivateView({ conceal, reveal, concealOnBlur: true });
    const stopSession = watchMemberSessionChange(() => { conceal(); reveal(); });
    reveal();
    return () => { discard(); stopSession(); stop(); };
  }, [sameViewer, viewerID, principal, endpoint]);

  const addressOf = ({ id: _id, isDefault: _default, updatedAt: _updatedAt, ...address }: NonNullable<typeof saved>[number]) => address;
  const selectedAddress = selected === "new" ? undefined : saved?.find((address) =>
    selected ? address.id === selected : address.isDefault);
  const shippingAddress = sameViewer && privateReady ? draft ?? (selectedAddress ? addressOf(selectedAddress) : emptyAddress) : emptyAddress;
  const parsedAddress = shippingAddressSchema.safeParse(shippingAddress);
  const comparable = (address: ShippingAddress) => JSON.stringify({ ...shippingAddressSchema.parse(address),
    addressLine2: address.addressLine2?.trim() || undefined, deliveryInstructions: address.deliveryInstructions?.trim() || undefined });
  const alreadySaved = parsedAddress.success && saved?.some((entry) => comparable(addressOf(entry)) === comparable(parsedAddress.data));
  async function saveAddress() {
    const controller = scope.current;
    if (!sameViewer || !privateReady || !controller || !saved || !parsedAddress.success || alreadySaved || savingNow.current) return;
    const current = () => scope.current === controller && !controller.signal.aborted && document.visibilityState === "visible";
    savingNow.current = true;
    setSaving(true);
    setFeedback(undefined);
    try {
      if (await readSignedInMemberID() !== viewerID || !current()) return;
      const response = await fetch(endpoint, { method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "x-receipt-principal": principal, "content-type": "application/json" },
        body: JSON.stringify({ action: "create", address: parsedAddress.data }), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) });
      if (!response.ok) throw new Error("Save unavailable");
      const result = savedAddressListSchema.parse(await response.json());
      if (!current() || await readSignedInMemberID() !== viewerID || !current()) return;
      setSaved(result.docs);
      setFeedback("addressSaved");
    } catch { if (current()) setFeedback("addressSaveFailed"); }
    finally { if (current()) { savingNow.current = false; setSaving(false); } }
  }
  const shown = JSON.stringify(quote);
  const [refused, setRefused] = useState<string | null>(null);
  const addressFilled = parsedAddress.success;
  return <div className="grid min-w-0 gap-10">
    {sameViewer && privateReady && <div className="space-y-4">
      {sameViewer && !!saved?.length && <label className="grid gap-2 text-sm">
        {t("useSavedAddress")}
        <select className="min-h-11 border border-border bg-background px-3" value={selected || selectedAddress?.id || "new"}
          disabled={paymentBusy || paymentLocked || saving}
          onChange={(event) => { setSelected(event.target.value); setDraft(null); setFeedback(undefined); }}>
          {saved.map((address) => <option key={address.id} value={address.id}>{address.addressLine1} {address.addressLine2}</option>)}
          <option value="new">{t("enterNewAddress")}</option>
        </select>
      </label>}
      <ShippingAddressForm prominentHeading value={shippingAddress} onChange={(address) => { setDraft(address); setFeedback(undefined); }} disabled={paymentBusy || paymentLocked || !sameViewer} />
      {sameViewer && saved && saved.length < 10 && addressFilled && !alreadySaved && <Button type="button" variant="secondary"
        disabled={saving || paymentBusy || paymentLocked} onClick={() => void saveAddress()}>{t("saveAddress")}</Button>}
      {sameViewer && feedback && <p role="status" className="text-sm text-muted-foreground">{t(feedback)}</p>}
    </div>}
    <CommercePayment productID={quote.productID} shippingAddress={shippingAddress} nativeQuote={quote} requestPayment={requestPayment}
      inspection={inspection} bankTransferAvailable={bankTransferAvailable}
      disabled={!addressFilled || paymentLocked || !sameViewer || refused === shown} onBusyChange={setPaymentBusy} onAttemptChange={setPaymentLocked}
      onNativeQuoteChanged={() => { setRefused(shown); router.refresh(); }} />
  </div>;
}
