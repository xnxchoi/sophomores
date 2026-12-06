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
import { MorphHeight } from "@/components/core/MorphHeight/MorphHeight";
import { shippingAddressSchema, type ShippingAddress } from "@/lib/commerce/contracts";
import { watchPrivateView } from "@/lib/member-auth/private-view";
import { watchMemberSessionChange } from "@/lib/member-auth/session-change";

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
/** A request whose answer no longer belongs to the current view (a conceal, a session change or a newer request). */
class Superseded extends Error {}

const blank: ShippingAddress = { country: "KR", recipientName: "", phone: "", postalCode: "", addressLine1: "" };
const addressOf = ({ country, recipientName, phone, postalCode, addressLine1, addressLine2, deliveryInstructions }: Saved): ShippingAddress =>
  ({ country, recipientName, phone, postalCode, addressLine1, addressLine2, deliveryInstructions });
/** Optional lines left empty are sent as absent, which the shared schema expects. */
const cleaned = (address: ShippingAddress): ShippingAddress => ({ ...address,
  addressLine2: address.addressLine2?.trim() || undefined, deliveryInstructions: address.deliveryInstructions?.trim() || undefined });

/**
 * Saved addresses (owner, 6 Dec: "adding addresses"; C-20 (b)). Read in the browser for the signed-in member only, with
 * no address id in the URL. Every request carries a ticket: a conceal (hide, back/forward restore), a member session
 * change, an unmount or a newer request retires it, so a late answer never repaints a hidden, newer or other member's view.
 */
export function SavedAddresses({ principal }: { principal: string }) {
  const t = useTranslations("Customer.app_site_me_settings_addresses_page");
  const [view, setView] = useState<View>({ kind: "loading" });
  const [editing, setEditing] = useState<"new" | string | null>(null);
  const [draft, setDraft] = useState<ShippingAddress>(blank);
  const [makeDefault, setMakeDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // A failed "make default" keeps the list and says so on its own row, so focus stays on the control that was pressed.
  const [defaultFailed, setDefaultFailed] = useState<string | null>(null);
  const ticket = useRef(0);
  const reading = useRef<AbortController | null>(null);
  const form = useRef<HTMLFormElement>(null);
  // Where focus goes after an editor closes or an action changes the list: the first of these triggers ("new" is Add,
  // else an address's own Edit) that is still there and enabled; failing all, the list (or the empty line) itself.
  const returnTo = useRef<string[] | null>(null);
  // Focus was inside the controls a conceal discarded; once the list is read again it goes to the list, never elsewhere.
  const restoreFocus = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  const request = useCallback(async (body?: Action, signal?: AbortSignal) => {
    const mine = ++ticket.current;
    // Every exit checks the ticket first: an answer, a failed fetch or an unreadable body that no longer belongs to the
    // current view is Superseded, so no caller touches the view for it.
    try {
      const response = await fetch(ENDPOINT, {
        method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", signal,
        headers: { "x-receipt-principal": principal, ...(body ? { "content-type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (mine !== ticket.current) throw new Superseded();
      if (!response.ok) throw new Error("saved addresses " + response.status);
      const docs = savedListSchema.parse(await response.json()).docs;
      if (mine !== ticket.current) throw new Superseded();
      return docs;
    } catch (error) {
      if (error instanceof Superseded || mine !== ticket.current) throw new Superseded();
      throw error;
    }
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
        setView({ kind: "ready", docs });
      } catch (error) {
        if (!(error instanceof Superseded)) setView({ kind: "error" });
      }
    };
    const conceal = () => {
      ticket.current++;
      reading.current?.abort();
      reading.current = null;
      // A pending focus target belongs to the view that is being hidden; a later reveal must not move focus to it.
      returnTo.current = null;
      // Kept across repeated conceals (hide, then pagehide): the first one sees the focus, the later ones see the body.
      restoreFocus.current = restoreFocus.current || (root.current?.contains(document.activeElement) ?? false);
      // Drop the list, any half-typed address and any pending save before the browser can keep the page in its cache.
      flushSync(() => { setView({ kind: "loading" }); setEditing(null); setDraft(blank); setSaving(false); setSaveFailed(false); setDefaultFailed(null); });
    };
    reload.current = () => { void load(); };
    const stop = watchPrivateView({ conceal, reveal: () => { void load(); } });
    // Another tab signed in, out or as someone else: drop everything, then read again as whoever is signed in now.
    const stopSession = watchMemberSessionChange(() => { conceal(); void load(); });
    void load();
    return () => { ticket.current++; reading.current?.abort(); stop(); stopSession(); };
  }, [request]);

  // Focus follows the editor and the list: into the editor's first field when it opens; after it closes or an action
  // removes or disables the focused control, to the nearest trigger still there, never to the page body.
  useEffect(() => {
    let watch: MutationObserver | undefined;
    const stop = () => watch?.disconnect();
    if (editing !== null) {
      form.current?.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus();
      return stop;
    }
    // A focus lost to a conceal returns once the verified list is interactive: the page guard lifts its inert after its own
    // check, so focus waits for that and never lands on an inert node. Focus something else has taken stays where it is.
    const restoreFocusOnce = (): boolean => {
      if (!restoreFocus.current) return true;
      const node = root.current;
      if (!node || node.closest("[inert]")) return false;
      restoreFocus.current = false;
      if (!document.activeElement || document.activeElement === document.body) {
        node.querySelector<HTMLElement>("[data-address-fallback]")?.focus();
      }
      return true;
    };
    if (view.kind === "ready" && restoreFocus.current) {
      if (!restoreFocusOnce()) {
        watch = new MutationObserver(() => { if (restoreFocusOnce()) stop(); });
        watch.observe(document.body, { attributes: true, subtree: true, attributeFilter: ["inert", "data-concealed"] });
      }
      return stop;
    }
    const targets = returnTo.current;
    if (targets === null || view.kind !== "ready") return stop;
    returnTo.current = null;
    const usable = targets.map((target) => root.current?.querySelector<HTMLButtonElement>(`[data-address-trigger="${CSS.escape(target)}"]`))
      .find((node) => node && !node.disabled);
    (usable ?? root.current?.querySelector<HTMLElement>("[data-address-fallback]"))?.focus();
    return stop;
  }, [editing, view]);

  const act = async (body: Action) => {
    try {
      setView({ kind: "ready", docs: await request(body) });
    } catch (error) {
      if (error instanceof Superseded) return;
      throw error;
    }
  };
  const open = (target: "new" | Saved) => {
    setSaveFailed(false);
    setDefaultFailed(null);
    setMakeDefault(false);
    returnTo.current = target === "new" ? ["new"] : [target.id];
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
      await request(editing === "new" ? { action: "create", address: parsed.data, ...(makeDefault ? { makeDefault: true } : {}) }
        : { action: "update", id: editing, address: parsed.data }).then((docs) => setView({ kind: "ready", docs }));
      close();
      setSaving(false);
    } catch (error) {
      // A superseded save was already cleared by its conceal or session change; only a real failure shows.
      if (error instanceof Superseded) return;
      setSaveFailed(true);
      setSaving(false);
    }
  };

  let body;
  if (view.kind === "loading") body = <div aria-busy="true" className="divide-y divide-border border-y border-border">
    {[0, 1].map((row) => <div key={row} className="grid gap-2 py-5"><div className="h-4 w-32 animate-pulse rounded-sm bg-muted" /><div className="h-3 w-56 animate-pulse rounded-sm bg-muted" /></div>)}
  </div>;
  else if (view.kind === "error") body = <LoadFailure size="section" titleAs="h2" title={t("loadFailed")} retry={() => { setView({ kind: "loading" }); reload.current(); }}
    retryLabel={t("retry")} pendingLabel={t("retrying")} />;
  else {
    const { docs } = view;
    const editor = <form ref={form} onSubmit={save} className="grid gap-6">
      <ShippingAddressForm value={draft} onChange={setDraft} disabled={saving} />
      {editing === "new" && docs.length > 0 && <Checkbox label={t("useAsDefault")} checked={makeDefault} disabled={saving}
        onCheckedChange={(checked) => setMakeDefault(checked === true)} />}
      <p role="status" className="min-h-5 text-sm leading-5 empty:hidden">{saveFailed ? t("saveFailed") : null}</p>
      <div className="flex flex-wrap items-center gap-3">
        <ArcButton type="button" variant="ghost" onClick={close} disabled={saving}>{t("cancel")}</ArcButton>
        <ArcButton type="submit" variant="primary" loading={saving}>{saving ? t("saving") : t("save")}</ArcButton>
      </div>
    </form>;
    body = <div className="grid gap-6">
      {docs.length > 0 ? <ul aria-label={t("listLabel")} tabIndex={-1} data-address-fallback="" className="divide-y divide-border border-y border-border outline-none">
        {docs.map((saved) => <li key={saved.id} className="py-5">
          {editing === saved.id ? editor : <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <address className="grid gap-0.5 text-sm leading-relaxed not-italic [overflow-wrap:anywhere]">
              <span className="flex flex-wrap items-center gap-2 text-base font-medium">{saved.recipientName}{saved.isDefault && <Badge size="sm">{t("default")}</Badge>}</span>
              <span className="text-muted-foreground">{saved.phone}</span>
              <span>{saved.addressLine1}</span>
              {saved.addressLine2 && <span>{saved.addressLine2}</span>}
              <span className="tabular-nums text-muted-foreground">{saved.postalCode}</span>
            </address>
            <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1">
              <TextAction label={t("edit")} trigger={saved.id} disabled={editing !== null} onClick={() => open(saved)} />
              {!saved.isDefault && <TextAction label={t("makeDefault")} disabled={editing !== null}
                onClick={() => {
                  setDefaultFailed(null);
                  returnTo.current = [saved.id];
                  void act({ action: "set-default", id: saved.id }).catch(() => { returnTo.current = null; setDefaultFailed(saved.id); });
                }} />}
              <ConfirmMorph label={t("delete")} prompt={t("deletePrompt")} confirmLabel={t("delete")} cancelLabel={t("cancel")} pendingLabel={t("deleting")}
                doneLabel={t("deleted")} errorLabel={t("deleteFailed")} retryLabel={t("retry")} disabled={editing !== null}
                onConfirm={() => {
                  // The row goes away with its control: focus moves to the next row, else the previous one, else Add.
                  const at = docs.findIndex(({ id }) => id === saved.id);
                  returnTo.current = [docs[at + 1]?.id, docs[at - 1]?.id, "new"].filter((id): id is string => Boolean(id));
                  // A failed delete keeps the row and its state; the focus target it set is dropped, not left for a later list change.
                  return act({ action: "delete", id: saved.id }).catch((error: unknown) => { returnTo.current = null; throw error; });
                }} />
            </div>
            {defaultFailed === saved.id && <p role="status" className="text-sm leading-5 sm:basis-full">{t("makeDefaultFailed")}</p>}
          </div>}
        </li>)}
      </ul> : editing !== "new" && <p tabIndex={-1} data-address-fallback="" className="text-base text-muted-foreground outline-none">{t("empty")}</p>}
      {editing === "new" ? <div className="border-t border-border pt-5">{editor}</div>
        : <div className="grid justify-items-start gap-2">
          <ArcButton type="button" variant="secondary" data-address-trigger="new" disabled={editing !== null || docs.length >= LIMIT} onClick={() => open("new")}>{t("add")}</ArcButton>
          {docs.length >= LIMIT && <p className="text-sm text-muted-foreground">{t("limit")}</p>}
        </div>}
    </div>;
  }
  // Opening, closing and filling in ease the outer height; the private clear itself is immediate.
  return <div ref={root}><MorphHeight>{body}</MorphHeight></div>;
}

function TextAction({ label, onClick, disabled, trigger }: { label: string; onClick: () => void; disabled?: boolean; trigger?: string }) {
  return <Button variant="bare" type="button" onClick={onClick} disabled={disabled} data-address-trigger={trigger}
    className="group/focus inline-flex min-h-11 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current disabled:opacity-40">
    <FocusShape className="outline-offset-4">{label}</FocusShape>
  </Button>;
}
