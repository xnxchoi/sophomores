"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, IdCard, Package, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/arc/button/button";
import { PhoneVerificationModal } from "@/components/Authentication/phone-verification/phone-verification-modal";
import { announceMemberSessionChange } from "@/lib/member-auth/session-change";
import { createMemberClient } from "@/lib/member-auth/client";
import { leaveAfterSignOut } from "@/lib/member-auth/browser-copies";
import { memberSignInHref } from "@/lib/member-auth/paths";
import { SettingsPage as SettingsShell, type SettingsSection } from "@/components/arc/blocks/settings-page/settings-page";

/** Copy comes from the server page (getTranslations("AccountSettings")), so no client namespace is needed. */
export interface AccountSettingsLabels {
  title: string;
  accountLabel: string;
  accountDescription: string;
  name: string;
  email: string;
  membership: string;
  member: string;
  notMember: string;
  phoneLabel: string;
  phoneDescription: string;
  phoneVerified: string;
  phoneNotVerified: string;
  verifyPhone: string;
  ordersLabel: string;
  ordersDescription: string;
  viewOrders: string;
  securityLabel: string;
  securityDescription: string;
  signOut: string;
  switchAccount: string;
  signingOut: string;
  signOutFailed: string;
  registrationLabel: string;
  registrationDescription: string;
  registrationTier: string;
  notProvided: string;
}

/** Personal data the server page reads with currentUser and readHeaderMemberState. Rendered as-is; never cached client-side. */
export interface AccountSettingsData {
  name: string;
  email: string;
  phoneNumber: string | null;
  phoneNumberVerified: boolean;
  /** null when the membership check is unavailable: the row is left out rather than guessed. */
  member: boolean | null;
  /** The member's ticket tier from their record, or null when none is set. */
  ticketTier: string | null;
}

/** Shows the last four digits only, so the full number is not shown on screen. */
function maskedPhone(phone: string) {
  return `•••• ${phone.replace(/\D/g, "").slice(-4)}`;
}

export function AccountSettings({ labels, data }: { labels: AccountSettingsLabels; data: AccountSettingsData }) {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [busy, setBusy] = useState<"signOut" | "switch" | null>(null);
  const [failed, setFailed] = useState(false);

  // Sign-out uses the member client's existing call, then the existing browser-copy clearing. A failure keeps the page and says so.
  async function leave(target: "signOut" | "switch") {
    if (busy) return;
    setBusy(target);
    setFailed(false);
    try {
      await createMemberClient().signOut();
      announceMemberSessionChange();
      await leaveAfterSignOut((url) => window.location.replace(target === "switch" ? memberSignInHref("/account") : url));
    } catch {
      setBusy(null);
      setFailed(true);
    }
  }

  const sections: SettingsSection[] = [
    {
      id: "account",
      label: labels.accountLabel,
      description: labels.accountDescription,
      icon: UserRound,
      content: (
        <dl className="m-0 grid grid-cols-[120px_minmax(0,1fr)] gap-x-6 gap-y-4 border-t border-border-subtle pt-4 text-sm max-md:grid-cols-1 max-md:gap-y-1">
          <dt className="text-text-muted">{labels.name}</dt>
          <dd className="m-0 min-w-0 break-words">{data.name}</dd>
          <dt className="text-text-muted">{labels.email}</dt>
          <dd className="m-0 min-w-0 break-all">{data.email}</dd>
        </dl>
      ),
    },
    {
      id: "registration",
      label: labels.registrationLabel,
      description: labels.registrationDescription,
      icon: IdCard,
      content: (
        <dl className="m-0 grid grid-cols-[120px_minmax(0,1fr)] gap-x-6 gap-y-4 border-t border-border-subtle pt-4 text-sm max-md:grid-cols-1 max-md:gap-y-1">
          <dt className="text-text-muted">{labels.registrationTier}</dt>
          <dd className="m-0 min-w-0 break-words uppercase">{data.ticketTier ?? labels.notProvided}</dd>
          {data.member !== null && <>
            <dt className="text-text-muted">{labels.membership}</dt>
            <dd className="m-0">{data.member ? labels.member : labels.notMember}</dd>
          </>}
        </dl>
      ),
    },
    {
      id: "phone",
      label: labels.phoneLabel,
      description: labels.phoneDescription,
      icon: ShieldCheck,
      content: (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4 text-sm">
          <span className="min-w-0">
            {data.phoneNumber && data.phoneNumberVerified ? <>{labels.phoneVerified} · {maskedPhone(data.phoneNumber)}</> : labels.phoneNotVerified}
          </span>
          {!data.phoneNumberVerified && (
            <Button type="button" variant="secondary" size="sm" onClick={() => setPhoneOpen(true)}>{labels.verifyPhone}</Button>
          )}
          <PhoneVerificationModal open={phoneOpen} onOpenChange={setPhoneOpen} />
        </div>
      ),
    },
    {
      id: "orders",
      label: labels.ordersLabel,
      description: labels.ordersDescription,
      icon: Package,
      content: (
        <div className="border-t border-border-subtle pt-4 text-sm">
          <Link href="/shop/orders" className="inline-flex min-h-11 items-center underline underline-offset-4">{labels.viewOrders}</Link>
        </div>
      ),
    },
    {
      id: "security",
      label: labels.securityLabel,
      description: labels.securityDescription,
      icon: CreditCard,
      content: (
        <div className="flex flex-col gap-4 border-t border-border-subtle pt-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="md" loading={busy === "signOut"} disabled={!!busy} onClick={() => leave("signOut")}>
              {busy === "signOut" ? labels.signingOut : labels.signOut}
            </Button>
            <Button type="button" variant="ghost" size="md" loading={busy === "switch"} disabled={!!busy} onClick={() => leave("switch")}>
              {labels.switchAccount}
            </Button>
          </div>
          {failed && <p role="alert" className="m-0 text-sm text-danger">{labels.signOutFailed}</p>}
        </div>
      ),
    },
  ];

  return <SettingsShell title={labels.title} sections={sections} />;
}
