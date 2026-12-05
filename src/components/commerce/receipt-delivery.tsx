"use client";

import { useEffect, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { Stepper } from "@/components/arc/stepper/stepper";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { MorphHeight } from "@/components/core/MorphHeight/MorphHeight";
import { cn } from "@/lib/utils";
import { receiptDeliverySchema } from "@/lib/commerce/receipt/delivery";
import { watchPrivateView } from "@/lib/member-auth/private-view";

type Delivery = ReturnType<typeof receiptDeliverySchema.parse>;

/**
 * Which parts the delivery block has, from the server's own receipt and with nothing personal in it. The block is laid
 * out from this at first paint, so reading, hiding and re-reading the private details fills the same boxes and never
 * moves the receipt.
 */
export type DeliveryShape = Readonly<{ timeline: "shipping" | "return" | null; status: boolean; facts: boolean; line2: boolean }>;

export function ReceiptDelivery({ orderID, principal, shape }: { orderID: string; principal: string; shape: DeliveryShape }) {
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
        // No private data is shown after a failed or abandoned read; the block keeps its placeholders and its size.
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

  // Laid out from the data once read, else from the server's shape: the same boxes either way.
  const fulfillment = delivery?.fulfillment;
  const status = delivery ? fulfillment?.status ?? null : null;
  const carrier = fulfillment?.carrier?.trim() || null;
  const trackingNumber = fulfillment?.trackingNumber?.trim() || null;
  // The link matches the recorded courier name exactly, untrimmed; trimming is for display only.
  const tracking = fulfillment?.carrier && trackingNumber ? trackingHref(fulfillment.carrier, trackingNumber) : null;
  const timeline = delivery ? (status === "return-requested" || status === "returned" ? "return" : status ? "shipping" : null) : shape.timeline;
  const hasStatus = delivery ? status !== null : shape.status;
  const hasFacts = delivery ? Boolean(carrier || trackingNumber) : shape.facts;
  const address = delivery?.address;
  const hasLine2 = address ? Boolean(address.addressLine2) : shape.line2;
  const shipping = SHIPPING.indexOf(status as (typeof SHIPPING)[number]);
  const stepperCopy = {
    statusLabels: { complete: t("progress.statusComplete"), current: "", upcoming: t("progress.statusUpcoming"), error: t("progress.statusError") },
    announce: (position: number, count: number, label: string) => t("progress.announce", { position, count, label }),
  };
  const stepper = timeline === "return"
    ? <Stepper label={t("progress.returnLabel")} completeLabel={t("fulfillment.returned")} {...stepperCopy} current={status === "returned" ? 2 : 0}
        steps={[{ id: "return-requested", label: t("fulfillment.return-requested") }, { id: "returned", label: t("fulfillment.returned") }]} />
    : timeline === "shipping" ? <Stepper label={t("progress.label")} completeLabel={t("fulfillment.delivered")} {...stepperCopy}
        current={status === "delivered" ? SHIPPING.length : Math.max(shipping, 0)} steps={SHIPPING.map((step) => ({ id: step, label: t(`progress.${step}`) }))} />
    : null;
  // The placeholders hold the block's shape; a value that wraps longer than its placeholder eases the height instead of
  // jumping (Courtney's ruling on #48, AGENTS: one coordinated transition for longer content).
  return <MorphHeight><section className="grid gap-8" aria-busy={delivery ? undefined : true}>
    {(hasStatus || hasFacts) && <div>
      <h3 className="text-xl">{t("progress.title")}</h3>
      {/* The recorded state, in words on every width (a narrow stepper folds to its markers). */}
      {hasStatus && <p className="mt-3 text-base font-medium">{status ? t(`fulfillment.${status}`) : <Pending />}</p>}
      {/* A return shows only its own steps: the record says a return was asked for, not that the parcel arrived. Until
          the read, the same stepper holds its place unseen. */}
      {stepper && <div className={cn("mt-5", !delivery && "invisible")} aria-hidden={delivery ? undefined : true}>{stepper}</div>}
      {/* The courier facts show whenever either is recorded, timeline or not; one row height with or without a link. */}
      {hasFacts && <div className="mt-6 flex min-h-12 flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <p className="tabular-nums [overflow-wrap:anywhere]">{delivery ? [carrier, trackingNumber].filter(Boolean).join(" · ") : <Pending wide />}</p>
        {tracking && <a href={tracking} target="_blank" rel="noopener noreferrer" className="group/focus inline-flex min-h-12 items-center gap-1 underline decoration-current/40 underline-offset-4 hover:decoration-current">
          <FocusShape className="inline-flex items-center gap-1 outline-offset-4">{t("progress.track")}<ArrowUpRightIcon aria-hidden="true" className="size-3.5" /></FocusShape>
        </a>}
      </div>}
    </div>}
    <div>
      <h3 className="text-xl">{t("delivery")}</h3>
      <address className="mt-3 space-y-1 text-sm leading-relaxed not-italic [overflow-wrap:anywhere]">
        <Line>{address?.recipientName}</Line><Line>{address?.phone}</Line><Line wide>{address?.addressLine1}</Line>
        {hasLine2 && <Line>{address?.addressLine2}</Line>}
        <Line>{address ? `${address.postalCode}, ${address.country}` : undefined}</Line>
      </address>
    </div>
  </section></MorphHeight>;
}

/** One line of the address: its value, or a placeholder of the same line height until the private read arrives. */
function Line({ children, wide = false }: { children?: ReactNode; wide?: boolean }) {
  return <p>{children ?? <Pending wide={wide} />}</p>;
}

function Pending({ wide = false }: { wide?: boolean }) {
  return <span aria-hidden="true" className={cn("inline-block h-[1em] max-w-full animate-pulse rounded-sm bg-muted align-middle", wide ? "w-64" : "w-32")} />;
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
