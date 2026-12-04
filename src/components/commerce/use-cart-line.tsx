"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useHeaderCartRefresh } from "@/components/auth/header-cart-refresh";
import { addGuestCartLine, addSavedCartLine, listGuestCart, readSavedCart, removeGuestCartLine, removeSavedCartLine,
  subscribeGuestCart, subscribeSavedCart, type SavedCartSnapshot } from "@/lib/commerce/browser-cart";
import { watchPrivateView } from "@/lib/member-auth/private-view";
import { currentShopViewerSnapshot, useShopViewerSnapshot, verifyShopViewer } from "./shop/use-shop-viewer";

/** Guest selection is local; the same control reads and changes the saved cart for a verified member. */
export function useCartLine(productID: string, unavailable: boolean, onAdded?: () => void) {
  const { viewer, revision } = useShopViewerSnapshot();
  const refreshHeader = useHeaderCartRefresh();
  const local = useSyncExternalStore(subscribeGuestCart,
    () => viewer === null && listGuestCart().some((line) => line.productID === productID), () => false);
  const [saved, setSaved] = useState<{ revision: number; cart: SavedCartSnapshot }>();
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const [failed, setFailed] = useState<{ revision: number; productID: string; kind: "add" | "remove" } | null>(null);
  const ownCart = typeof viewer === "string" && saved?.revision === revision ? saved.cart : undefined;
  const known = viewer !== undefined;
  const inCart = viewer === null ? local : !!ownCart?.lines.some((line) => line.productID === productID);
  const failure = viewer !== undefined && failed?.revision === revision && failed.productID === productID ? failed.kind : null;

  useEffect(() => {
    setSaved(undefined);
    if (typeof viewer !== "string") return;
    let readID = 0;
    function conceal() { readID += 1; setSaved(undefined); }
    const memberID = viewer;
    function load() {
      const mine = ++readID;
      const stillCurrent = () => {
        const current = currentShopViewerSnapshot();
        return mine === readID && current.revision === revision && current.viewer === memberID &&
          document.visibilityState === "visible";
      };
      void readSavedCart(memberID, { stillCurrent }).then((cart) => {
        if (stillCurrent()) setSaved(cart ? { revision, cart } : undefined);
      });
    }
    const unsubscribe = subscribeSavedCart((owner) => { if (owner === memberID) load(); });
    const stopWatching = watchPrivateView({ conceal, reveal: () => { conceal(); load(); }, recheckOnFocus: true });
    load();
    return () => { readID += 1; unsubscribe(); stopWatching(); };
  }, [viewer, revision]);

  async function change(kind: "add" | "remove") {
    if (inFlight.current || !known || (unavailable && kind === "add")) return;
    inFlight.current = true;
    setPending(true);
    setFailed(null);
    let check: Awaited<ReturnType<typeof verifyShopViewer>>;
    try {
      check = await verifyShopViewer();
      if (!check || check.viewer !== viewer || currentShopViewerSnapshot().revision !== revision) return;
      let ok: boolean;
      if (check.viewer === null) {
        const options = { stillCurrent: check.isCurrent };
        ok = kind === "add" ? await addGuestCartLine(productID, undefined, options)
          : await removeGuestCartLine(productID, undefined, undefined, options);
      } else if (kind === "add") {
        const result = await addSavedCartLine(check.viewer, productID, { stillCurrent: check.isCurrent });
        ok = result.outcome === "written";
        if (result.outcome === "account-changed") refreshHeader?.("viewer");
      } else {
        const cart = await readSavedCart(check.viewer, { stillCurrent: check.isCurrent });
        const item = cart?.lines.find((line) => line.productID === productID);
        ok = !!(cart?.cartID && item && await removeSavedCartLine(check.viewer, cart.cartID, item.itemID, check.isCurrent));
      }
      // Deliver the verified receipt to the layout even if the product panel unmounted.
      if (ok && check.viewer !== null) refreshHeader?.("cart", check.viewer);
      if (!check.isCurrent()) return;
      if (!ok) { setFailed({ revision, productID, kind }); return; }
      if (kind === "add") onAdded?.();
    } catch {
      if (check?.isCurrent()) setFailed({ revision, productID, kind });
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }
  return { known, inCart, pending, failure, change };
}
