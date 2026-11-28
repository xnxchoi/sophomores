"use client";

import type { ReactNode } from "react";
import { Fingerprint, LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { AccountTextButton } from "./account-controls";

export type AccountReadyPasskey = {
  /** A registration started but its result is unconfirmed; the action re-checks the session instead of adding. */
  pending: boolean;
  checking: boolean;
  disabled: boolean;
  notice: "added" | "interrupted" | null;
  /** Without it the action renders disabled: nothing looks active and does nothing. */
  onClick?: () => void;
};

/**
 * The signed-in account inside the sheet or the sign-in surface (owner, 29 Nov: "Yeah. Do that"): who is signed in,
 * one primary action back to the caller, a quiet passkey offer, and Sign out. Arc's Sign in block supplies the
 * shape (its final account state); the look stays ours. No setup copy: registration is complete here.
 */
export function AccountReady({
  email,
  completionAction,
  passkey,
  busy,
  onSignOut
}: {
  /** The session's own verified email. The row is omitted until the status response carries it. */
  email?: string;
  /** The caller's single primary action (for example, back to tickets). */
  completionAction?: ReactNode;
  passkey?: AccountReadyPasskey;
  busy: boolean;
  onSignOut: () => void;
}) {
  const t = useTranslations("MemberAuth");
  const passkeyNotice = passkey?.pending ? t("passkeyRegistrationUnconfirmed")
    : passkey?.notice === "added" ? t("passkeyAdded")
      : passkey?.notice === "interrupted" ? t("passkeyRegistrationInterrupted") : null;
  return (
    <div data-account-ready="" className="grid gap-5 [font-family:system-ui]">
      {email && (
        <div data-account-ready-identity="" className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium text-foreground">
            {email.charAt(0).toLocaleUpperCase("en")}
          </span>
          <span className="min-w-0 truncate text-sm leading-5 text-foreground" title={email}>{email}</span>
        </div>
      )}
      {completionAction}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4">
        {passkey ? (
          <AccountTextButton
            data-account-ready-passkey=""
            className="min-w-11 gap-2 no-underline hover:underline"
            type="button"
            disabled={busy || passkey.disabled || !passkey.onClick}
            aria-busy={passkey.checking}
            onClick={passkey.onClick}
          >
            {passkey.checking
              ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.5} />
              : <Fingerprint aria-hidden="true" className="size-4" strokeWidth={1.5} />}
            {t(passkey.pending ? "checkPasskeySession" : "addAPasskey")}
          </AccountTextButton>
        ) : <span aria-hidden="true" />}
        <AccountTextButton
          data-account-ready-sign-out=""
          className="min-w-11 no-underline hover:underline"
          type="button"
          disabled={busy}
          onClick={onSignOut}
        >
          {t("signOut")}
        </AccountTextButton>
      </div>
      <p role="status" className="m-0 text-[13px] leading-5 text-muted-foreground empty:sr-only">{passkeyNotice}</p>
    </div>
  );
}
