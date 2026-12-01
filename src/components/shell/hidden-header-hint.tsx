"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { ToastStack, ToastStackProvider, useToastStack } from "@/components/arc/toast-stack/toast-stack";
import { ArcRoles } from "@/components/commerce/arc-roles";
import { whenCurtainUp } from "@/components/UX/FirstCurtain/first-curtain";
import { useRPStore } from "@/providers/RP_Pro";

const SEEN_KEY = "sophomores.hidden-header-hint";

/**
 * A quiet tip while the header is held hidden (the Teaser's warp; owner, 2 Dec: "you could always show like a bit of
 * like a subtle help toast"): how to bring the menu back, once per visit, after the curtain has lifted.
 */
export function HiddenHeaderHint() {
  const t = useTranslations("Customer.components_shell_header_actions");
  return (
    <ArcRoles>
      <ToastStackProvider duration={5000}>
        <ShowHint />
        <ToastStack label={t("hints")} position="bottom-center" />
      </ToastStackProvider>
    </ArcRoles>
  );
}

function ShowHint() {
  const t = useTranslations("Customer.components_shell_header_actions");
  const { toast } = useToastStack();
  // Arriving under the route curtain (a long load), wait for it to open as well.
  const wipe = useRPStore((state) => state.isTransitioningWipe);
  useEffect(() => {
    if (wipe) return;
    let cancelled = false;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
    } catch {
      // Storage unavailable: show it, once for this mount.
    }
    const touch = window.matchMedia("(hover: none)").matches;
    whenCurtainUp().then(() => {
      // A beat after the page opens, so it doesn't arrive with the opening itself.
      window.setTimeout(() => {
        if (cancelled) return;
        toast({ type: "info", title: t(touch ? "hiddenMenuTouch" : "hiddenMenuPointer") });
        try {
          sessionStorage.setItem(SEEN_KEY, "1");
        } catch {
          // Storage unavailable: nothing to remember.
        }
      }, 1200);
    });
    return () => {
      cancelled = true;
    };
  }, [t, toast, wipe]);
  return null;
}
