"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { MorphHeight } from "@/components/core/MorphHeight/MorphHeight";
import { LogOut } from "lucide-react";
import type { User } from "@/payload-types";
import { authClient } from "@/lib/auth/client";
import { signOutAndLeave } from "@/lib/member-auth/browser-copies";
import { readSignedInMemberID, watchPrivateView } from "@/lib/member-auth/private-view";
import { useHeaderCartRefresh } from "@/components/auth/header-cart-refresh";
import { SubRouteHeader } from "@/components/settings/SubRouteHeader";
import { ActionButton, Button } from "@/components/core/Button";

interface AccountSectionClientProps {
  user: User;
}

export default function AccountSectionClient({ user }: AccountSectionClientProps) {
  const t = useTranslations('Customer.app_site_me_settings_account_page_client');
  const accountHome = useTranslations("Customer.app_site_me_page");
  const [signingOut, setSigningOut] = useState(false);
  const refreshHeader = useHeaderCartRefresh();

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (!(await signOutAndLeave(() => authClient.signOut(), undefined, undefined, () => refreshHeader?.("leaving")))) setSigningOut(false);
    } catch {
      setSigningOut(false);
    }
  };

  const tier = user.ticketTier ?? t("notProvided");
  const membershipStatus = user.membershipStatus;

  return (
    <div className="dark flex w-full flex-col gap-8 text-foreground">
      <SubRouteHeader title={t("account")} />

      <section aria-labelledby="account-details-heading" className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-8 sm:py-8">
        <h2 id="account-details-heading" className="font-heading text-xl tracking-tight">{t("accountDetails")}</h2>
        <dl className="mt-5 divide-y divide-border">
          <div className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-8">
            <dt className="text-sm text-muted-foreground">{t("displayName")}</dt>
            <dd className="min-w-0"><NameField key={user.id} memberID={String(user.id)} name={user.name ?? ""} /></dd>
          </div>
          <div className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-8">
            <dt className="text-sm text-muted-foreground">{t("signInEmail")}</dt>
            <dd className="min-w-0 select-text text-base font-medium wrap-anywhere">{user.email || t("notProvided")}</dd>
          </div>
          <div className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] sm:gap-8">
            <dt className="text-sm text-muted-foreground">{t("phoneNumber")}</dt>
            <dd className="min-w-0 select-text text-base font-medium wrap-anywhere">{user.phone || t("notProvided")}</dd>
          </div>
        </dl>
        <Link href="/help" className="group/focus mt-4 inline-flex min-h-12 items-center text-sm underline underline-offset-4 hover:text-muted-foreground">
          <FocusShape className="outline-offset-4">{accountHome("help.link")}</FocusShape>
        </Link>
      </section>

      <section aria-labelledby="account-registration-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-8">
        <h2 id="account-registration-heading" className="font-heading text-xl tracking-tight">{t("ticketRegistration")}</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">{t("registrationTier")}</dt>
            <dd className="mt-3 font-sans text-sm uppercase wrap-anywhere">{tier}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-muted-foreground">{t("status")}</dt>
            <dd className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="wrap-anywhere">{membershipStatus ? t(`membershipStatus.${membershipStatus}`) : t("notProvided")}</span>
              {((Array.isArray(user.role) ? user.role.includes("staff") : (user.role as unknown) === "staff") || membershipStatus === "staff") ? (
                <span className="inline-flex rounded-full border border-border px-2.5 py-1 font-sans text-[11px] uppercase tracking-wider">{t("staff")}</span>
              ) : null}
            </dd>
          </div>
        </dl>
        <Link href="/me/orders" className="group/focus mt-6 inline-flex min-h-12 items-center text-sm underline underline-offset-4 hover:text-muted-foreground">
          <FocusShape className="outline-offset-4">{accountHome("orders.title")}</FocusShape>
        </Link>
      </section>

      <section aria-labelledby="account-signout-heading" className="flex flex-col gap-5 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="account-signout-heading" className="font-heading text-xl tracking-tight">{t("signOut")}</h2>
        <ActionButton variant="secondary" onClick={handleSignOut} status={signingOut ? "pending" : "idle"}
          label={t("signOut")} pendingLabel={t("signingOut")} idleIcon={<LogOut aria-hidden="true" size={14} />}
          className="w-full sm:w-auto sm:min-w-40" />
      </section>
    </div>
  );
}

/**
 * The display name, edited in place (owner, 6 Dec: "changing your account settings"; AMW's PATCH /api/member/profile).
 * Keyed by the rendered member: a draft or a late answer never outlives that member, and a save first checks the session
 * still belongs to them (the server chooses the target; this only refuses to send for someone else). One row height in
 * both modes, with the error in a reserved line underneath.
 */
function NameField({ memberID, name }: { memberID: string; name: string }) {
  const t = useTranslations("Customer.app_site_me_settings_account_page_client");
  const router = useRouter();
  // A saved name shows until the server's fresh props for this member arrive; then the props lead again.
  const [saved, setSaved] = useState<{ from: string; value: string } | null>(null);
  // Fresh props for this member replace the saved value: once the server has the new name (or a different one), the
  // override is dropped, not just ignored.
  if (saved && saved.from !== name) setSaved(null);
  const shownName = (saved ? saved.value : name).trim();
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const edit = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const live = useRef(true);
  // Each save takes a token; a conceal, an unmount or a newer save moves it on, so an old answer never touches a newer draft.
  const saveToken = useRef(0);
  const returnFocus = useRef(false);
  useEffect(() => {
    live.current = true;
    // A hidden or restored page drops the draft with the rest of the private view.
    const stop = watchPrivateView({ conceal: () => { live.current = false; saveToken.current++; flushSync(() => { setDraft(null); setSaving(false); setFailed(false); }); },
      reveal: () => { live.current = true; } });
    return () => { live.current = false; saveToken.current++; stop(); };
  }, []);
  useEffect(() => {
    if (draft !== null) { input.current?.focus(); return; }
    if (returnFocus.current) { returnFocus.current = false; edit.current?.focus(); }
  }, [draft]);
  const close = () => { returnFocus.current = true; setDraft(null); setFailed(false); };
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = (draft ?? "").trim();
    if (next.length < 1 || next.length > 60) { setFailed(true); return; }
    const token = ++saveToken.current;
    const current = () => live.current && saveToken.current === token;
    setSaving(true); setFailed(false);
    try {
      // The session may have changed since this page rendered: send nothing for a different member.
      if (await readSignedInMemberID() !== memberID) {
        if (current()) { setDraft(null); router.refresh(); }
        return;
      }
      // Nothing is sent for a save that a conceal, an unmount or a newer save has already replaced.
      if (!current()) return;
      const response = await fetch("/api/member/profile", { method: "PATCH", credentials: "same-origin", cache: "no-store",
        headers: { "content-type": "application/json" }, body: JSON.stringify({ name: next, expectedUserId: memberID }) });
      // 409 ACCOUNT_CHANGED: the session now belongs to someone else and nothing was written; show the current account.
      if (response.status === 409) {
        if (current()) { setDraft(null); router.refresh(); }
        return;
      }
      const body = response.ok ? await response.json() as { success?: boolean; data?: { name?: unknown } } : null;
      if (!current()) return;
      if (!body?.success || typeof body.data?.name !== "string") { setFailed(true); return; }
      setSaved({ from: name, value: body.data.name });
      close();
      // The header and other server-rendered places read the name again.
      router.refresh();
    } catch {
      if (current()) setFailed(true);
    } finally {
      if (current()) setSaving(false);
    }
  };
  // A long name that wraps eases the row's height; the private clear above stays immediate.
  return <MorphHeight>
    {draft === null ? <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-5">
      <span className="select-text text-base font-medium wrap-anywhere">{shownName || t("notProvided")}</span>
      <Button ref={edit} variant="bare" type="button" onClick={() => { setFailed(false); setDraft(shownName); }}
        className="group/focus inline-flex min-h-11 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current">
        <FocusShape className="outline-offset-4">{t("editName")}</FocusShape>
      </Button>
    </div> : <form onSubmit={save} className="flex min-h-11 flex-wrap items-center gap-x-5">
      <input ref={input} aria-label={t("displayName")} aria-invalid={failed || undefined} aria-describedby={failed ? "account-name-error" : undefined}
        value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={60} required autoComplete="name" disabled={saving}
        className="h-11 min-w-0 flex-1 border-b border-border bg-transparent text-base font-medium outline-none focus-visible:border-foreground disabled:opacity-60" />
      <span className="flex items-center gap-x-5">
        <Button variant="bare" type="button" disabled={saving} onClick={close}
          className="group/focus inline-flex min-h-11 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current disabled:opacity-40">
          <FocusShape className="outline-offset-4">{t("cancelEdit")}</FocusShape>
        </Button>
        <Button variant="bare" type="submit" disabled={saving}
          className="group/focus inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 disabled:opacity-40">
          <FocusShape className="outline-offset-4">{saving ? t("savingName") : t("saveName")}</FocusShape>
        </Button>
      </span>
    </form>}
    {/* Reserved in both modes, so a failure never moves the rows below. */}
    <p id="account-name-error" role="status" className="min-h-5 text-xs leading-5 text-muted-foreground">{failed ? t("nameSaveFailed") : null}</p>
  </MorphHeight>;
}
