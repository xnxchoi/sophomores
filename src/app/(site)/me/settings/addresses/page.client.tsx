"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { Badge } from "@/components/arc/badge/badge";
import { Button as ArcButton } from "@/components/arc/button/button";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { ConfirmMorph } from "@/components/arc/confirm-morph/confirm-morph";
import { ShippingAddressForm } from "@/components/commerce/shipping-address";
import { Button } from "@/components/core/Button";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { LoadFailure } from "@/components/core/LoadFailure/LoadFailure";
import { shippingAddressSchema, type ShippingAddress } from "@/lib/commerce/contracts";
import { watchPrivateView } from "@/lib/member-auth/private-view";

/** The commerce lane's saved-address route (contract msg_0a78dcb03b2e): GET lists, POST acts and returns the same list. */
const ENDPOINT = "/api/commerce/saved-addresses";
/** The same cap the server holds. */
const LIMIT = 10;
const savedListSchema = z.object({
  docs: z.array(z.object({ ...shippingAddressSchema.shape, id: z.string().min(1), isDefault: z.boolean(), updatedAt: z.string() })).max(LIMIT),
});
type Saved = z.infer<typeof savedListSchema>["docs"][number];
type View = { kind: "loading" } | { kind: "error" } | { kind: "ready"; docs: Saved[] };
type Action = { action: "create"; address: ShippingAddress; makeDefault?: boolean } | { action: "update"; id: string; address: ShippingAddress }
  | { action: "delete"; id: string } | { action: "set-default"; id: string };

const blank: ShippingAddress = { country: "KR", recipientName: "", phone: "", postalCode: "", addressLine1: "" };
const addressOf = ({ country, recipientName, phone, postalCode, addressLine1, addressLine2, deliveryInstructions }: Saved): ShippingAddress =>
  ({ country, recipientName, phone, postalCode, addressLine1, addressLine2, deliveryInstructions });
/** Optional lines left empty are sent as absent, which the shared schema expects. */
const cleaned = (address: ShippingAddress): ShippingAddress => ({ ...address,
  addressLine2: address.addressLine2?.trim() || undefined, deliveryInstructions: address.deliveryInstructions?.trim() || undefined });

/**
 * Saved addresses (owner, 6 Dec: "adding addresses"; C-20 (b)). Read in the browser for the signed-in member only, with
 * no address id in the URL; dropped from memory whenever the page is hidden or restored, then read afresh (the
 * private-view mechanism the receipt's delivery address uses).
 */
export function SavedAddresses({ principal }: { principal: string }) {
  const t = useTranslations("Customer.app_site_me_settings_addresses_page");
  const [view, setView] = useState<View>({ kind: "loading" });
  const [editing, setEditing] = useState<"new" | string | null>(null);
  const [draft, setDraft] = useState<ShippingAddress>(blank);
  const [makeDefault, setMakeDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const reading = useRef<AbortController | null>(null);

  const request = useCallback(async (body?: Action, signal?: AbortSignal) => {
    const response = await fetch(ENDPOINT, {
      method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", signal,
      headers: { "x-receipt-principal": principal, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error("saved addresses " + response.status);
    return savedListSchema.parse(await response.json()).docs;
  }, [principal]);

  // The retry press reads again through the effect's own reader.
  const reload = useRef<() => void>(() => {});
  useEffect(() => {
    // Reads only; the loading state is shown by the first render, a conceal, or a retry press.
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      reading.current?.abort();
      const controller = new AbortController();
      reading.current = controller;
      try {
        const docs = await request(undefined, controller.signal);
        if (reading.current === controller) setView({ kind: "ready", docs });
      } catch {
        if (reading.current === controller && !controller.signal.aborted) setView({ kind: "error" });
      }
    };
    const conceal = () => {
      reading.current?.abort();
      reading.current = null;
      // Drop the list and any half-typed address before the browser can keep the page in its back/forward cache.
      flushSync(() => { setView({ kind: "loading" }); setEditing(null); setDraft(blank); setSaveFailed(false); });
    };
    reload.current = () => { void load(); };
    const stop = watchPrivateView({ conceal, reveal: () => { void load(); } });
    void load();
    return () => { reading.current?.abort(); stop(); };
  }, [request]);

  const act = async (body: Action) => {
    const docs = await request(body);
    setView({ kind: "ready", docs });
    return docs;
  };
  const open = (target: "new" | Saved) => {
    setSaveFailed(false);
    setMakeDefault(false);
    setEditing(target === "new" ? "new" : target.id);
    setDraft(target === "new" ? blank : addressOf(target));
  };
  const close = () => { setEditing(null); setDraft(blank); setSaveFailed(false); };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = shippingAddressSchema.safeParse(cleaned(draft));
    if (!parsed.success || !editing) { setSaveFailed(true); return; }
    setSaving(true);
    setSaveFailed(false);
    try {
      await act(editing === "new" ? { action: "create", address: parsed.data, ...(makeDefault ? { makeDefault: true } : {}) }
        : { action: "update", id: editing, address: parsed.data });
      close();
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  if (view.kind === "loading") return <div aria-busy="true" className="divide-y divide-border border-y border-border">
    {[0, 1].map((row) => <div key={row} className="grid gap-2 py-5"><div className="h-4 w-32 animate-pulse rounded-sm bg-muted" /><div className="h-3 w-56 animate-pulse rounded-sm bg-muted" /></div>)}
  </div>;
  if (view.kind === "error") return <LoadFailure size="section" titleAs="h2" title={t("loadFailed")} retry={() => { setView({ kind: "loading" }); reload.current(); }}
    retryLabel={t("retry")} pendingLabel={t("retrying")} />;

  const { docs } = view;
  const editor = <form onSubmit={save} className="grid gap-6">
    <ShippingAddressForm value={draft} onChange={setDraft} disabled={saving} />
    {editing === "new" && docs.length > 0 && <Checkbox label={t("useAsDefault")} checked={makeDefault} disabled={saving}
      onCheckedChange={(checked) => setMakeDefault(checked === true)} />}
    <p role="status" className="min-h-5 text-sm leading-5 empty:hidden">{saveFailed ? t("saveFailed") : null}</p>
    <div className="flex flex-wrap items-center gap-3">
      <ArcButton type="button" variant="ghost" onClick={close} disabled={saving}>{t("cancel")}</ArcButton>
      <ArcButton type="submit" variant="primary" loading={saving}>{saving ? t("saving") : t("save")}</ArcButton>
    </div>
  </form>;

  return <div className="grid gap-6">
    {docs.length > 0 ? <ul aria-label={t("listLabel")} className="divide-y divide-border border-y border-border">
      {docs.map((saved) => <li key={saved.id} className="py-5">
        {editing === saved.id ? editor : <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <address className="grid gap-0.5 text-sm leading-relaxed not-italic [overflow-wrap:anywhere]">
            <span className="flex flex-wrap items-center gap-2 text-base font-medium">{saved.recipientName}{saved.isDefault && <Badge size="sm">{t("default")}</Badge>}</span>
            <span className="text-muted-foreground">{saved.phone}</span>
            <span>{saved.addressLine1}</span>
            {saved.addressLine2 && <span>{saved.addressLine2}</span>}
            <span className="tabular-nums text-muted-foreground">{saved.postalCode}</span>
          </address>
          <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1">
            <TextAction label={t("edit")} disabled={editing !== null} onClick={() => open(saved)} />
            {!saved.isDefault && <TextAction label={t("makeDefault")} disabled={editing !== null}
              onClick={() => { void act({ action: "set-default", id: saved.id }).catch(() => setView({ kind: "error" })); }} />}
            <ConfirmMorph label={t("delete")} prompt={t("deletePrompt")} confirmLabel={t("delete")} cancelLabel={t("cancel")} pendingLabel={t("deleting")}
              doneLabel={t("deleted")} errorLabel={t("deleteFailed")} retryLabel={t("retry")} disabled={editing !== null}
              onConfirm={() => act({ action: "delete", id: saved.id })} />
          </div>
        </div>}
      </li>)}
    </ul> : editing !== "new" && <p className="text-base text-muted-foreground">{t("empty")}</p>}
    {editing === "new" ? <div className="border-t border-border pt-5">{editor}</div>
      : <div className="grid justify-items-start gap-2">
        <ArcButton type="button" variant="secondary" disabled={editing !== null || docs.length >= LIMIT} onClick={() => open("new")}>{t("add")}</ArcButton>
        {docs.length >= LIMIT && <p className="text-sm text-muted-foreground">{t("limit")}</p>}
      </div>}
  </div>;
}

function TextAction({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return <Button variant="bare" type="button" onClick={onClick} disabled={disabled}
    className="group/focus inline-flex min-h-11 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current disabled:opacity-40">
    <FocusShape className="outline-offset-4">{label}</FocusShape>
  </Button>;
}
