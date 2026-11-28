"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { MemberAccountDialog } from "@/components/Authentication/member-auth/account-study";
import type { MemberCapabilities } from "@/lib/member-auth/contracts";
import type { MemberSnapshot } from "@/components/Authentication/member-auth/_shared/session";
import { createMemberClient, type MemberClient } from "@/lib/member-auth/client";
import { memberSignInNext } from "@/lib/member-auth/paths";
import { ActivePrivatePortal } from "./private-page-guard";
import { useHeaderCartRefresh } from "./header-cart-refresh";
import { AccountSheet, type AccountSheetFlow as Flow, type AccountSheetOpen as Open } from "./use-account-sheet";

type Sheet = { open: boolean; flow?: Flow; generation: number };
// A new generation remounts the dialog closed: whatever was typed into it (an email, a phone number, a code) is gone.
const sheetReturnKey = "sphmrs:auth-sheet-return";
const disposed = (current: Sheet): Sheet => ({ open: false, generation: current.generation + 1 });

/**
 * The in-place sign-in sheet (owner, 24 Nov: "Sign-in buttons should in general be modal-togglers"). One sheet per
 * layout. Sign-in buttons keep a real href to the sign-in page (memberSignInHref), so they work without JavaScript and
 * with a modifier-click; a plain click opens this sheet over the page instead. Once the member is confirmed the sheet
 * closes and the page refreshes in place, so its own state (an invitation) stays in the app; a page that can't carry
 * its state over a sign-in shows its own next step instead (onMember: the NFC tap). Social sign-in returns to a closed-list caller; its one-tab hint contains only the path, never an identity or credential.
 *
 * It follows the page it opened over (Review-A, 24 Nov): on a private page it portals into that page's guard host, so
 * the page's concealment hides and blocks it too (left, tab hidden, rechecking, a different member); a navigation or a
 * pagehide disposes it, so a typed email or phone is never shown again on another page or after a back-forward restore.
 */
export function AccountSheetProvider({ children, client: clientOverride, initialCapabilities }: {
  children: ReactNode; client?: MemberClient; initialCapabilities?: Readonly<MemberCapabilities>;
}) {
  const router = useRouter();
  const refreshHeader = useHeaderCartRefresh();
  const pathname = usePathname();
  const [sheet, setSheet] = useState<Sheet>({ open: false, generation: 0 });
  const [openedAt, setOpenedAt] = useState(pathname);
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setSheet((current) => (current.open ? disposed(current) : current));
  }
  const trigger = useRef<HTMLElement | null>(null);
  const confirmed = useRef(false);
  const onMember = useRef<(() => void) | undefined>(undefined);
  const next = memberSignInNext(pathname);
  const client = useMemo((): MemberClient => {
    if (clientOverride) return clientOverride;
    const source = createMemberClient(undefined, undefined, "sheet", next);
    return { ...source, signInSocial: async (provider) => {
      if (pathname === "/sign-in") {
        const origin = memberSignInNext(new URLSearchParams(window.location.search).get("next"));
        return createMemberClient(undefined, undefined, "sign-in", origin).signInSocial(provider);
      }
      try { window.sessionStorage.setItem(sheetReturnKey, next); }
      catch {
        // Without tab storage the sign-in page can still show cancellation or required setup, then return to the caller.
        return createMemberClient(undefined, undefined, "sign-in", next).signInSocial(provider);
      }
      try { await source.signInSocial(provider); }
      catch (error) {
        try { window.sessionStorage.removeItem(sheetReturnKey); } catch { /* No navigation or authorization depends on the hint. */ }
        throw error;
      }
    } };
  }, [clientOverride, next, pathname]);
  const open = useCallback<Open>((flow, from, member) => {
    trigger.current = from;
    confirmed.current = false;
    onMember.current = member;
    setSheet((current) => ({ open: true, flow, generation: current.generation + 1 }));
  }, []);
  useEffect(() => {
    // Synchronous, so the page is stored in the back-forward cache without the sheet or anything typed into it.
    const dispose = () => flushSync(() => setSheet((current) => (current.open ? disposed(current) : current)));
    const restored = (event: PageTransitionEvent) => { if (event.persisted) dispose(); };
    window.addEventListener("pagehide", dispose);
    window.addEventListener("pageshow", restored);
    return () => {
      window.removeEventListener("pagehide", dispose);
      window.removeEventListener("pageshow", restored);
    };
  }, []);
  useEffect(() => {
    let caller: string | null;
    try { caller = window.sessionStorage.getItem(sheetReturnKey); } catch { return; }
    if (caller !== pathname || caller !== next) return;
    let current = true;
    const finish = (needsSheet: boolean) => {
      if (!current) return;
      try { window.sessionStorage.removeItem(sheetReturnKey); } catch { /* The hint is not authority. */ }
      if (needsSheet) open("login", null);
    };
    if (new URLSearchParams(window.location.search).has("error")) finish(true);
    else void client.status().then(status => finish(!(status.registrationStep === "complete" ||
      (status.registrationStep === undefined && status.member))), () => finish(true));
    return () => { current = false; };
  }, [client, next, open, pathname]);
  const onSnapshot = useCallback((snapshot: MemberSnapshot) => {
    if (confirmed.current || snapshot.busy || snapshot.failure || snapshot.error || !snapshot.status ||
        !(snapshot.status.registrationStep === "complete" || (snapshot.status.registrationStep === undefined && snapshot.status.member))) return;
    confirmed.current = true;
    setSheet((current) => ({ ...current, open: false }));
    // The sheet can also discover a sign-in completed elsewhere during initialization.
    refreshHeader?.("viewer");
    if (onMember.current && snapshot.status.member) onMember.current();
    else router.refresh();
  }, [refreshHeader, router]);
  return (
    <AccountSheet.Provider value={open}>
      {children}
      <ActivePrivatePortal>
        <MemberAccountDialog
          key={sheet.generation}
          open={sheet.open}
          onOpenChange={(value) => setSheet((current) => ({ ...current, open: value }))}
          returnFocusRef={trigger}
          client={client}
          initialCapabilities={initialCapabilities}
          initialFlow={sheet.flow}
          onSnapshot={onSnapshot}
        />
      </ActivePrivatePortal>
    </AccountSheet.Provider>
  );
}
