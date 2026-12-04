"use client";
import { useState, useSyncExternalStore } from "react";
import { addGuestCartLine, listGuestCart, removeGuestCartLine, subscribeGuestCart } from "@/lib/commerce/browser-cart";
import { useShopViewer, verifyShopViewer } from "./shop/use-shop-viewer";

/**
 * One product's line in the shopper's cart, for an add control (the editions shelf's add row, the Osklen product page's
 * add-to-bag). Through Auth's browser cart (its exports only); a member's cart takes it at sign-in.
 * Scoped to the shop's viewer (Review-B HOLD on 0336e57b, Auth-editions' boundary): while it is unknown nothing shows as
 * selected and nothing changes; each add or remove first re-verifies the same viewer, passes that member to Auth's
 * helpers, and is awaited. `onAdded` runs only on a confirmed add for the viewer still looking; a refusal is `failure`,
 * shown only to the viewer it happened to. One action at a time. `unavailable` (sold out, or stock that can't be
 * confirmed) refuses an add up front (owner, 29 Nov: disabled and saying why, never refused after the click).
 */
export function useCartLine(productID: string, unavailable: boolean, onAdded?: () => void) {
  const viewer = useShopViewer();
  const known = viewer !== undefined;
  const inCart = useSyncExternalStore(subscribeGuestCart,
    () => known && listGuestCart(undefined, viewer ?? undefined).some((line) => line.productID === productID), () => false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState<{ viewer: string | null; kind: "add" | "remove" } | null>(null);
  const failure = failed && failed.viewer === viewer ? failed.kind : null;

  async function change(kind: "add" | "remove") {
    if (pending || !known || (unavailable && kind === "add")) return;
    const before = viewer;
    setPending(true);
    setFailed(null);
    try {
      const check = await verifyShopViewer();
      if (!check || check.viewer !== before) return;
      const memberID = check.viewer ?? undefined;
      // Checked inside the cart's lock too: an action queued there for a viewer who has since left writes nothing.
      const ok = kind === "add"
        ? await addGuestCartLine(productID, undefined, { memberID, stillCurrent: check.isCurrent })
        : await removeGuestCartLine(productID, undefined, memberID, { stillCurrent: check.isCurrent });
      // Any recheck since (a switch, or even the same member again): nothing is reported for it.
      if (!check.isCurrent()) return;
      if (!ok) { setFailed({ viewer: check.viewer, kind }); return; }
      if (kind === "add") onAdded?.();
    } finally { setPending(false); }
  }
  return { known, inCart, pending, failure, change };
}
