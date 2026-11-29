"use client";

import { createContext, use, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { currentShopViewer, recheckShopViewer, useShopViewer } from "@/components/commerce/shop/use-shop-viewer";
import type { HeaderCartSnapshot } from "@/lib/commerce/header-cart-count.server";

type Change = "cart" | "viewer" | "leaving";
type CountPromise = Promise<HeaderCartSnapshot>;
type Block = { baseline?: CountPromise } | "leaving" | null;
const Refresh = createContext<((change: Change, memberID?: string) => void) | null>(null);
const HideCount = createContext(false);
const Viewer = createContext<string | null | undefined>(undefined);

export const useHeaderCartRefresh = () => useContext(Refresh);
export const useHideHeaderCartCount = () => useContext(HideCount);
export const useHeaderCartViewer = () => useContext(Viewer);

/** The count and its viewer come from the same server read. A different layout promise is not proof of ownership. */
export function useVerifiedHeaderCart(cart: CountPromise, viewer: string | null): HeaderCartSnapshot {
  const snapshot = use(cart);
  return snapshot?.viewer === viewer ? snapshot : null;
}

/** Keep same-viewer refreshes in a transition; do not let Suspense preserve a prior viewer's count. */
export function HeaderCartRefresh({ cart, children }: { cart: CountPromise; children: ReactNode }) {
  const router = useRouter();
  const viewer = useShopViewer();
  const [previous, setPrevious] = useState<typeof viewer>(undefined);
  const [pending, startTransition] = useTransition();
  const [blocked, setBlocked] = useState<Block>(null);
  const queuedReceipts = useRef(new Set<string>());
  const leaving = useRef(false);
  const refresh = useCallback((change: Change, memberID?: string) => {
    if (leaving.current) return;
    if (change === "leaving") {
      leaving.current = true;
      queuedReceipts.current.clear();
      setBlocked("leaving");
      return;
    }
    if (change === "viewer") {
      setBlocked((current) => current === "leaving" ? current : {});
      void recheckShopViewer();
      return;
    }
    // A receipt can arrive after its panel unmounts. Never use it to refresh for an observed different viewer.
    const current = currentShopViewer();
    if (memberID !== undefined && current !== memberID) {
      if (current === undefined) queuedReceipts.current.add(memberID);
      return;
    }
    startTransition(() => router.refresh());
  }, [router]);
  if (viewer !== undefined && viewer !== previous) {
    setPrevious(viewer);
    if (previous !== undefined && blocked !== "leaving") setBlocked({});
  }
  useEffect(() => {
    if (viewer === undefined || leaving.current || currentShopViewer() !== viewer) return;
    const refresh = viewer !== null && queuedReceipts.current.has(viewer);
    queuedReceipts.current.clear();
    if (refresh) startTransition(() => router.refresh());
  }, [viewer, router]);
  useEffect(() => {
    if (viewer === undefined || pending || !blocked || blocked === "leaving" || blocked.baseline) return;
    // An earlier cart refresh must finish before we take the baseline for the viewer refresh.
    startTransition(() => {
      setBlocked((current) => current === blocked ? { baseline: cart } : current);
      router.refresh();
    });
  }, [blocked, cart, pending, router, viewer]);
  const replaced = blocked !== null && blocked !== "leaving" && blocked.baseline !== undefined &&
    blocked.baseline !== cart && !pending;
  if (replaced) setBlocked(null);
  const hide = viewer === undefined || (blocked !== null && !replaced);
  return <Refresh value={refresh}><Viewer value={viewer}><HideCount value={hide}>{children}</HideCount></Viewer></Refresh>;
}
