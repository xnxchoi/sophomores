"use client";
import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { LogOut } from "lucide-react";
import type { User } from "@/payload-types";
import { authClient } from "@/lib/auth/client";
import { signOutAndLeave } from "@/lib/member-auth/browser-copies";
import { useHeaderCartRefresh } from "@/components/auth/header-cart-refresh";
import { SubRouteHeader } from "@/components/settings/SubRouteHeader";
import { ActionButton, Button } from "@/components/core/Button";
import { Button as ArcButton } from "@/components/arc/button/button";
import { Input } from "@/components/arc/input/input";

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
            <dd className="min-w-0"><NameField name={user.name ?? ""} /></dd>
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

/** The display name, edited in place (owner, 6 Dec: "changing your account settings"; AMW's PATCH /api/member/profile). */
function NameField({ name }: { name: string }) {
  const t = useTranslations("Customer.app_site_me_settings_account_page_client");
  const router = useRouter();
  const [current, setCurrent] = useState(name.trim());
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = (draft ?? "").trim();
    if (next.length < 1 || next.length > 60) { setFailed(true); return; }
    setSaving(true); setFailed(false);
    try {
      const response = await fetch("/api/member/profile", { method: "PATCH", credentials: "same-origin", cache: "no-store",
        headers: { "content-type": "application/json" }, body: JSON.stringify({ name: next }) });
      const body = response.ok ? await response.json() as { success?: boolean; data?: { name?: unknown } } : null;
      if (!body?.success || typeof body.data?.name !== "string") { setFailed(true); return; }
      setCurrent(body.data.name);
      setDraft(null);
      // The header and other server-rendered places read the name again.
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };
  if (draft === null) return <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
    <span className="select-text text-base font-medium wrap-anywhere">{current || t("notProvided")}</span>
    <Button variant="bare" type="button" onClick={() => { setFailed(false); setDraft(current); }}
      className="group/focus inline-flex min-h-11 items-center text-sm underline decoration-current/40 underline-offset-4 hover:decoration-current">
      <FocusShape className="outline-offset-4">{t("editName")}</FocusShape>
    </Button>
  </div>;
  return <form onSubmit={save} className="grid gap-4">
    <Input label={t("displayName")} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={60} required autoComplete="name"
      disabled={saving} error={failed ? t("nameSaveFailed") : undefined} autoFocus />
    <div className="flex flex-wrap items-center gap-3">
      <ArcButton type="button" variant="ghost" disabled={saving} onClick={() => { setDraft(null); setFailed(false); }}>{t("cancelEdit")}</ArcButton>
      <ArcButton type="submit" variant="primary" loading={saving}>{saving ? t("savingName") : t("saveName")}</ArcButton>
    </div>
  </form>;
}
