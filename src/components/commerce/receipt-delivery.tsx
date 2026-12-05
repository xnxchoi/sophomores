"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Stepper } from "@/components/arc/stepper/stepper";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { receiptDeliverySchema } from "@/lib/commerce/receipt/delivery";
import { watchPrivateView } from "@/lib/member-auth/private-view";

type Delivery = ReturnType<typeof receiptDeliverySchema.parse>;

export function ReceiptDelivery({ orderID, principal }: { orderID: string; principal: string }) {
  const t = useTranslations("Customer.components_commerce_orders");
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  useEffect(() => {
    let pending: AbortController | undefined;
    const discard = () => { pending?.abort(); pending = undefined; };
    const load = async () => {
      if (document.visibilityState !== "visible" || pending) return;
      const request = new AbortController();
      pending = request;
      try {
        const response = await fetch("/api/invoice/delivery?order=" + encodeURIComponent(orderID), {
          credentials: "same-origin", cache: "no-store", signal: request.signal,
          headers: { "x-receipt-principal": principal },
        });
        if (!response.ok) return;
        const parsed = receiptDeliverySchema.safeParse(await response.json());
        if (parsed.success && pending === request && document.visibilityState === "visible") setDelivery(parsed.data);
      } catch {
        // No private data is shown after a failed or abandoned read.
      } finally {
        if (pending === request) pending = undefined;
      }
    };
    const conceal = () => {
      discard();
      // Clear before the browser can freeze a document in its back/forward cache.
      flushSync(() => setDelivery(null));
    };
    // The shared private-view mechanism (src/lib/member-auth/private-view.ts): concealed on pagehide, while the tab
    // is hidden and while the window has no focus; read afresh on return and after a back-forward restore.
    const stop = watchPrivateView({ conceal, reveal: () => { void load(); }, concealOnBlur: true });
    void load();
    return () => {
      discard();
      stop();
    };
  }, [orderID, principal]);

  if (!delivery) return null;
  const { address, fulfillment } = delivery;
  const status = fulfillment?.status ?? null;
  const shipping = SHIPPING.indexOf(status as (typeof SHIPPING)[number]);
  const returning = status === "return-requested" ? 1 : status === "returned" ? 2 : null;
  const tracking = fulfillment?.carrier && fulfillment.trackingNumber ? trackingHref(fulfillment.carrier, fulfillment.trackingNumber) : null;
  return <section className="grid gap-8">
    {/* No status recorded: no progress is drawn, rather than a guessed step. */}
    {(shipping >= 0 || returning !== null) && <div>
      <h3 className="text-xl">{t("progress.title")}</h3>
      <Stepper className="mt-5" label={t("progress.label")} completeLabel={t("fulfillment.delivered")}
        current={returning !== null ? SHIPPING.length : status === "delivered" ? SHIPPING.length : shipping}
        steps={SHIPPING.map((step) => ({ id: step, label: t(`progress.${step}`) }))} />
      {returning !== null && <Stepper className="mt-6" label={t("progress.returnLabel")} completeLabel={t("fulfillment.returned")} current={returning}
        steps={[{ id: "return-requested", label: t("fulfillment.return-requested") }, { id: "returned", label: t("fulfillment.returned") }]} />}
      {fulfillment?.carrier && fulfillment.trackingNumber && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <p className="tabular-nums [overflow-wrap:anywhere]">{fulfillment.carrier} · {fulfillment.trackingNumber}</p>
        {tracking && <a href={tracking} target="_blank" rel="noopener noreferrer" className="group/focus inline-flex min-h-12 items-center gap-1 underline decoration-current/40 underline-offset-4 hover:decoration-current">
          <FocusShape className="inline-flex items-center gap-1 outline-offset-4">{t("progress.track")}<ArrowUpRightIcon aria-hidden="true" className="size-3.5" /></FocusShape>
        </a>}
      </div>}
    </div>}
    <div>
      <h3 className="text-xl">{t("delivery")}</h3>
      <address className="mt-3 space-y-1 text-sm leading-relaxed not-italic [overflow-wrap:anywhere]">
        <p>{address.recipientName}</p><p>{address.phone}</p><p>{address.addressLine1}</p>
        {address.addressLine2 && <p>{address.addressLine2}</p>}
        <p>{address.postalCode}, {address.country}</p>
      </address>
    </div>
  </section>;
}

const SHIPPING = ["pending", "packed", "shipped", "delivered"] as const;

/**
 * Carrier tracking pages, by the exact name staff type in the order's fulfillment (carrier is free text there). Anything
 * else stays plain text: a guessed courier would send the customer to the wrong tracker. Checked to load on 6 Dec 2026.
 */
const CARRIERS: Readonly<Partial<Record<string, (number: string) => string>>> = (() => {
  const cj = (n: string) => `https://trace.cjlogistics.com/next/tracking.html?wblNo=${n}`;
  const post = (n: string) => `https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=${n}`;
  const hanjin = (n: string) => `https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=${n}`;
  const lotte = (n: string) => `https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=${n}`;
  const logen = (n: string) => `https://www.ilogen.com/web/personal/trace/${n}`;
  return { "CJ대한통운": cj, "CJ Logistics": cj, "우체국택배": post, "우체국": post, "Korea Post": post, "한진택배": hanjin, "Hanjin": hanjin,
    "롯데택배": lotte, "롯데글로벌로지스": lotte, "Lotte": lotte, "로젠택배": logen, "Logen": logen };
})();

function trackingHref(carrier: string, trackingNumber: string): string | null {
  const link = CARRIERS[carrier.trim()];
  const number = trackingNumber.replace(/[\s-]/g, "");
  return link && /^\d{8,15}$/.test(number) ? link(number) : null;
}
