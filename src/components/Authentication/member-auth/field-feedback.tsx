"use client";

import { createContext, useContext, type ReactNode } from "react";
import { CircleAlert, Info } from "lucide-react";
import { cn } from "../../../lib/utils";

/**
 * True inside the /sign-in page (SignInShell provides it). The shared failure slots read it so the page gets the
 * designed row while the sheet keeps its current treatment (Courtney, 29 Nov: "Sheet stays unchanged").
 */
const SignInSurface = createContext(false);
export const SignInSurfaceProvider = SignInSurface.Provider;
export const useSignInSurface = () => useContext(SignInSurface);

/**
 * The visible mark of a failure on /sign-in (owner, 29 Nov: "I really hate the way we display the current error
 * labels"). Arc's field error row: it sits under the control that failed, starts on that control's left edge, and
 * reads as one short line with a small mark in front. Our ink, not a status colour (sign-in stays monochrome), no
 * shadow, no box. An alert gets the alert mark; a neutral outcome (a cancelled provider or passkey) gets the info mark.
 *
 * Announcing stays with the caller: this renders no live region, so the caller's existing role/aria-live wrapper
 * keeps deciding what is spoken, and when.
 */
export function FieldFeedback({
  tone = "alert",
  children,
  detail,
  action,
  markHidden = false,
  className
}: {
  tone?: "alert" | "neutral";
  /** The one-line message. */
  children: ReactNode;
  /** A second line under the message, such as a countdown. */
  detail?: ReactNode;
  /** A control that answers the failure in place (for example, Retry), kept on the message's row. */
  action?: ReactNode;
  /** Keeps the row mounted while it has nothing to show (the caller's live region stays the same node). */
  markHidden?: boolean;
  className?: string;
}) {
  const Mark = tone === "alert" ? CircleAlert : Info;
  return (
    <div data-field-feedback={tone} className={cn("mt-2 flex min-h-5 items-start gap-2 text-[13px] leading-5 text-foreground", className)}>
      <Mark aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", tone === "neutral" && "text-muted-foreground", markHidden && "hidden")} strokeWidth={1.5} />
      <div className="min-w-0 flex-1 text-pretty">
        {children}
        {detail && <div className="text-muted-foreground tabular-nums">{detail}</div>}
      </div>
      {action && <div className="-my-3 shrink-0">{action}</div>}
    </div>
  );
}
