"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  // "none": the order has no delivery to show, so the slot closes. Otherwise the slot stays: a skeleton until the first
  // read, then the height it last had while concealed, so hiding and re-reading private data never moves the receipt.
  const [slot, setSlot] = useState<{ kind: "pending" } | { kind: "none" } | { kind: "kept"; height: number }>({ kind: "pending" });
  const shown = useRef<HTMLElement>(null);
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
        if (!response.ok) {
          if (pending === request) setSlot((current) => current.kind === "pending" ? { kind: "none" } : current);
          return;
        }
        const parsed = receiptDeliverySchema.safeParse(await response.json());
        if (parsed.success && pending === request && document.visibilityState === "visible") setDelivery(parsed.data);
      } catch {
        // No private data is shown after a failed or abandoned read; a first read that failed closes the skeleton.
        if (pending === request && !request.signal.aborted) setSlot((current) => current.kind === "pending" ? { kind: "none" } : current);
      } finally {
        if (pending === request) pending = undefined;
      }
    };
    const conceal = () => {
      discard();
      // Clear before the browser can freeze a document in its back/forward cache.
      const height = shown.current?.offsetHeight;
      flushSync(() => {
        if (height) setSlot({ kind: "kept", height });
        setDelivery(null);
      });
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

  if (!delivery) {
    if (slot.kind === "none") return null;
    // Holds the receipt still: the measured height after a conceal, else a compact skeleton. Nothing private is in it.
    if (slot.kind === "kept") return <div aria-hidden="true" style={{ "--delivery-slot": `${slot.height}px` } as CSSProperties} className="h-(--delivery-slot)" />;
    return <div aria-hidden="true" className="grid min-h-64 content-start gap-3">
      <div className="h-6 w-28 animate-pulse rounded-sm bg-muted" /><div className="h-8 w-full max-w-md animate-pulse rounded-sm bg-muted" />
      <div className="mt-4 h-4 w-40 animate-pulse rounded-sm bg-muted" /><div className="h-4 w-56 animate-pulse rounded-sm bg-muted" />
    </div>;
  }
  const { address, fulfillment } = delivery;
  const status = fulfillment?.status ?? null;
  const carrier = fulfillment?.carrier?.trim() || null;
  const trackingNumber = fulfillment?.trackingNumber?.trim() || null;
  // The link matches the recorded courier name exactly, untrimmed; trimming is for display only.
  const tracking = fulfillment?.carrier && trackingNumber ? trackingHref(fulfillment.carrier, trackingNumber) : null;
  const returning = status === "return-requested" || status === "returned";
  const shipping = SHIPPING.indexOf(status as (typeof SHIPPING)[number]);
  const stepperCopy = {
    statusLabels: { complete: t("progress.statusComplete"), current: "", upcoming: t("progress.statusUpcoming"), error: t("progress.statusError") },
    announce: (position: number, count: number, label: string) => t("progress.announce", { position, count, label }),
  };
  return <section ref={shown} className="grid gap-8">
    {(status || carrier || trackingNumber) && <div>
      <h3 className="text-xl">{t("progress.title")}</h3>
      {/* The recorded state, in words on every width (a narrow stepper folds to its markers). */}
      {status && <p className="mt-3 text-base font-medium">{t(`fulfillment.${status}`)}</p>}
      {/* A return shows only its own steps: the record says a return was asked for, not that the parcel arrived. */}
      {returning ? <Stepper className="mt-5" label={t("progress.returnLabel")} completeLabel={t("fulfillment.returned")} {...stepperCopy}
          current={status === "returned" ? 2 : 0}
          steps={[{ id: "return-requested", label: t("fulfillment.return-requested") }, { id: "returned", label: t("fulfillment.returned") }]} />
        : shipping >= 0 && <Stepper className="mt-5" label={t("progress.label")} completeLabel={t("fulfillment.delivered")} {...stepperCopy}
          current={status === "delivered" ? SHIPPING.length : shipping}
          steps={SHIPPING.map((step) => ({ id: step, label: t(`progress.${step}`) }))} />}
      {/* The courier facts show whenever either is recorded, timeline or not. */}
      {(carrier || trackingNumber) && <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <p className="tabular-nums [overflow-wrap:anywhere]">{[carrier, trackingNumber].filter(Boolean).join(" · ")}</p>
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
 * Carrier tracking pages, keyed by the exact Korean courier name staff record in the order's fulfillment (carrier is free
 * text there). Only these five names link; anything else stays plain text, since a guessed courier would send the
 * customer to the wrong tracker. Each page was checked to load on 6 Dec 2026.
 */
const CARRIERS: ReadonlyMap<string, (number: string) => string> = new Map([
  ["CJ대한통운", (n: string) => `https://trace.cjlogistics.com/next/tracking.html?wblNo=${n}`],
  ["우체국택배", (n: string) => `https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=${n}`],
  ["한진택배", (n: string) => `https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=${n}`],
  ["롯데택배", (n: string) => `https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=${n}`],
  ["로젠택배", (n: string) => `https://www.ilogen.com/web/personal/trace/${n}`],
]);

function trackingHref(carrier: string, trackingNumber: string): string | null {
  const link = CARRIERS.get(carrier);
  const number = trackingNumber.replace(/[\s-]/g, "");
  return link && /^\d{8,15}$/.test(number) ? link(number) : null;
}
