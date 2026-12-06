"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { z } from "zod";
import { Button as ArcButton } from "@/components/arc/button/button";
import { RadioCards } from "@/components/arc/radio-cards/radio-cards";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Textarea } from "@/components/arc/textarea/textarea";
import { MorphHeight } from "@/components/core/MorphHeight/MorphHeight";
import { watchPrivateView } from "@/lib/member-auth/private-view";
import { watchMemberSessionChange } from "@/lib/member-auth/session-change";

/** The commerce lane's request route (C-22; contracts msg_0a78dcb03b2e, msg_c033dbebb4b2). Support decides every request. */
const ENDPOINT = "/api/commerce/order-requests";
const REASONS = ["changed-mind", "damaged", "wrong-item", "late", "other"] as const;
const afterSaleSchema = z.object({
  action: z.enum(["cancel", "return"]).nullable(),
  defectOnly: z.literal(true).optional(),
  unavailable: z.enum(["shipped", "closed", "personalised-edition", "not-refundable-product"]).nullish(),
  returnUntil: z.string().nullish(),
  request: z.object({
    kind: z.enum(["cancel", "return", "exchange"]),
    state: z.enum(["requested", "approved", "declined", "completed", "withdrawn"]),
    reason: z.enum(REASONS),
    createdAt: z.string(),
    decidedAt: z.string().nullish(),
    refundAmount: z.number().nullish(),
    refundedAt: z.string().nullish(),
  }).nullable(),
});
type AfterSale = z.infer<typeof afterSaleSchema>;
type Kind = "cancel" | "return" | "exchange";
type Reason = (typeof REASONS)[number];

/**
 * Cancel before dispatch, return or exchange after delivery (owner, 14 Nov, C-22 (b); asked again 6 Dec). The server
 * decides which request is open and why one isn't; this only shows it, disabled with its reason when unavailable (owner:
 * unavailable actions are shown disabled up front, never failing after a press). Hidden and re-read on hide or restore.
 */
export function OrderAfterSale({ orderID, principal }: { orderID: string; principal: string }) {
  const t = useTranslations("Customer.components_commerce_after_sale");
  const locale = useLocale();
  const [afterSale, setAfterSale] = useState<AfterSale | null>(null);
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("cancel");
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const attempt = useRef<string | null>(null);
  // Every read and send carries a ticket; a conceal, a member session change, an unmount or a newer request retires it,
  // so a late answer never repaints a hidden, newer or other member's view.
  const ticket = useRef(0);
  const form = useRef<HTMLFormElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const result = useRef<HTMLParagraphElement>(null);
  // Where focus goes once the form closes: back to its trigger after Close, to the new state after a send.
  const focusAfter = useRef<"trigger" | "result" | null>(null);

  useEffect(() => {
    let pending: AbortController | undefined;
    const load = async () => {
      if (document.visibilityState !== "visible" || pending) return;
      const request = new AbortController();
      pending = request;
      const mine = ++ticket.current;
      try {
        // A POST read keeps the order id out of the URL (and out of logs and history); the answer is the same { afterSale }.
        const response = await fetch(ENDPOINT + "/read", {
          method: "POST", credentials: "same-origin", cache: "no-store", signal: request.signal,
          headers: { "x-receipt-principal": principal, "content-type": "application/json" }, body: JSON.stringify({ orderID }),
        });
        if (!response.ok) return;
        const parsed = afterSaleSchema.safeParse(((await response.json()) as { afterSale?: unknown }).afterSale);
        if (parsed.success && pending === request && mine === ticket.current) setAfterSale(parsed.data);
      } catch {
        // Nothing is shown after a failed read: the support links below stay.
      } finally {
        if (pending === request) pending = undefined;
      }
    };
    const conceal = () => {
      ticket.current++;
      pending?.abort();
      pending = undefined;
      attempt.current = null;
      flushSync(() => { setAfterSale(null); setOpen(false); setNote(""); setReason(null); setSending(false); setFailed(false); });
    };
    const stop = watchPrivateView({ conceal, reveal: () => { void load(); } });
    // Another tab signed in, out or as someone else: drop everything, then read again as whoever is signed in now.
    const stopSession = watchMemberSessionChange(() => { conceal(); void load(); });
    void load();
    return () => { ticket.current++; pending?.abort(); stop(); stopSession(); };
  }, [orderID, principal]);

  // Focus follows the form: into its first control when it opens; back to the trigger or onto the new state when it closes.
  useEffect(() => {
    if (open) { form.current?.querySelector<HTMLElement>("button, input, [tabindex='0']")?.focus(); return; }
    const target = focusAfter.current;
    focusAfter.current = null;
    if (target === "trigger") trigger.current?.focus();
    else if (target === "result") result.current?.focus();
  }, [open]);

  // The section eases in on its first read and out on a conceal; the private clear itself is immediate.
  return <MorphHeight>{afterSale ? render(afterSale) : null}</MorphHeight>;

  function render(afterSale: AfterSale) {
  const date = (iso: string) => new Intl.DateTimeFormat(locale, { timeZone: "Asia/Seoul", dateStyle: "long" }).format(new Date(iso));
  const money = (amount: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "KRW" }).format(amount);
  const { request } = afterSale;
  const offered = afterSale.action;
  const defectOnly = offered === "return" && afterSale.defectOnly === true;
  const blocked = !offered && afterSale.unavailable ? afterSale.unavailable : null;
  const availabilityNote = defectOnly ? t("defectOnlyNote") : blocked ? t(`unavailable.${blocked}`) : null;
  if (!request && !offered && !blocked) return null;
  // A cancellation unless a return is offered or the item can't come back. "closed" is a passed cancellation cutoff
  // (guest tickets cancel only; Toss lane msg_0b8de686f0a7), so it stays on the cancellation side.
  const returnSide = offered === "return" || blocked === "personalised-edition" || blocked === "not-refundable-product";

  const start = () => {
    attempt.current = crypto.randomUUID();
    setKind(offered === "return" ? "return" : "cancel");
    setReason(null); setNote(""); setFailed(false); setOpen(true);
  };
  const close = (to: "trigger" | "result" = "trigger") => { focusAfter.current = to; setOpen(false); setFailed(false); attempt.current = null; };
  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason || !attempt.current) return;
    const mine = ++ticket.current;
    setSending(true); setFailed(false);
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "x-receipt-principal": principal, "content-type": "application/json" },
        body: JSON.stringify({ orderID, kind, reason, ...(note.trim() ? { note: note.trim() } : {}), idempotencyKey: attempt.current }),
      });
      const parsed = response.ok ? afterSaleSchema.safeParse(((await response.json()) as { afterSale?: unknown }).afterSale) : null;
      // A conceal or session change already cleared this form; its answer is not shown.
      if (mine !== ticket.current) return;
      setSending(false);
      if (!parsed?.success) { setFailed(true); return; }
      setAfterSale(parsed.data);
      close("result");
    } catch {
      if (mine !== ticket.current) return;
      setSending(false);
      setFailed(true);
    }
  };

  return <section aria-labelledby="after-sale-heading" className="mt-10 border-t border-border pt-8">
    <h2 id="after-sale-heading" className="text-xl">{request ? t(`heading.${request.kind}`) : returnSide ? t("heading.return") : t("heading.cancel")}</h2>
    {request && <div className="mt-4 grid gap-1 text-sm leading-relaxed">
      <p ref={result} tabIndex={-1} className="text-base font-medium outline-none">{t(`state.${request.state}`)}</p>
      <p className="text-muted-foreground">{t("requestedOn", { date: date(request.createdAt), reason: t(`reason.${request.reason}`) })}</p>
      {request.state === "requested" && <p className="text-muted-foreground">{t("reviewing")}</p>}
      {request.decidedAt && request.state !== "requested" && <p className="text-muted-foreground">{t("decidedOn", { date: date(request.decidedAt) })}</p>}
      {request.refundAmount != null && <p className="tabular-nums">{request.refundedAt
        ? t("refunded", { amount: money(request.refundAmount), date: date(request.refundedAt) }) : t("refundDue", { amount: money(request.refundAmount) })}</p>}
    </div>}
    {(!request || request.state === "declined" || request.state === "withdrawn") && (open && offered
      ? <form ref={form} onSubmit={send} className="mt-6 grid max-w-xl gap-6">
        {offered === "return" && !defectOnly && <SegmentedControl label={t("kindLabel")} value={kind} onValueChange={(value) => setKind(value as Kind)}
          options={[{ value: "return", label: t("kind.return") }, { value: "exchange", label: t("kind.exchange") }]} />}
        <RadioCards aria-label={t("reasonLabel")} layout="list" value={reason} onValueChange={(value) => setReason(value as Reason)} required
          options={REASONS.filter((item) => defectOnly ? item === "damaged" || item === "wrong-item" :
            offered === "return" || (item !== "damaged" && item !== "wrong-item"))
            .map((item) => ({ value: item, label: t(`reason.${item}`) }))} />
        <Textarea label={t("noteLabel")} maxLength={500} rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
        <p className="text-sm leading-relaxed text-muted-foreground">{t("supportDecides")}</p>
        <p role="status" className="min-h-5 text-sm leading-5 empty:hidden">{failed ? t("sendFailed") : null}</p>
        <div className="flex flex-wrap items-center gap-3">
          <ArcButton type="button" variant="ghost" onClick={() => close()} disabled={sending}>{t("cancel")}</ArcButton>
          <ArcButton type="submit" variant="primary" loading={sending} disabled={!reason}>{sending ? t("sending") : t("send")}</ArcButton>
        </div>
      </form>
      : <div className="mt-5 grid justify-items-start gap-2">
        <ArcButton ref={trigger} type="button" variant="secondary" disabled={!offered} aria-describedby={availabilityNote ? "after-sale-unavailable" : undefined} onClick={start}>
          {defectOnly ? t("reportItemProblem") : returnSide ? t("requestReturn") : t("requestCancel")}
        </ArcButton>
        {availabilityNote && <p id="after-sale-unavailable" className="text-sm leading-relaxed text-muted-foreground">{availabilityNote}</p>}
        {offered === "return" && afterSale.returnUntil && <p className="text-sm text-muted-foreground">{t("returnUntil", { date: date(afterSale.returnUntil) })}</p>}
      </div>)}
  </section>;
  }
}
