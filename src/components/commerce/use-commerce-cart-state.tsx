"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useCart, useEcommerce } from "@payloadcms/plugin-ecommerce/client/react";
import { useTranslations } from "next-intl";
import { listGuestCart, readSavedQuantityCart, removeGuestCartLine, removeSavedCartLine, subscribeGuestCart, type GuestCartLine, updateGuestCartLineQuantity, updateSavedCartLineQuantity } from "@/lib/commerce/browser-cart";
import type { CartProduct } from "@/lib/commerce/cart-products";
import { quantityStateSchema, type QuantityIntent } from "@/lib/commerce/cart-quantity-intent";
import type { Cart } from "@/payload-types";
import { useHeaderCartRefresh } from "@/components/auth/header-cart-refresh";
import { currentShopViewer } from "./shop/use-shop-viewer";

type CartAction =
  | { kind: "local-remove-error" }
  | { kind: "removing" | "removed" | "removal-unconfirmed" | "remove-error"; itemID: string }
  | { kind: "refreshing" | "refreshed" | "refresh-error" }
  | null;

export type CartLine = Readonly<{
  id: string; productID: string; kind: "membership" | "edition" | "unknown"; title: string | null;
  image: CartProduct["image"]; unitPriceKRW: number | null; quantity: number; maxQuantity: number;
  available: boolean; quoted: boolean; productHref: string | null;
}>;

export type CheckoutReason = "checkout-held" | "loading" | "empty" | "busy" | "purchased" | "multiple-lines" | "not-quoted"
  | "quantity" | "variant" | "sold-out" | "edition-on-product-page";

// Auth's browser cart parses storage on every read, so keep one snapshot per content for useSyncExternalStore.
let guestSnapshot: { key: string; lines: readonly GuestCartLine[] } = { key: "[]", lines: [] };
const noGuestLines: readonly GuestCartLine[] = [];
type QuantityTarget = Readonly<{ memberID: string; cartID: string; itemID: string; observedQuantity: number; intent: QuantityIntent }>;
type QuantityRecovery = Readonly<{ target: QuantityTarget; phase: "writing" | "retry" | "read" | "removed"; revision?: number }>;
const noQuantityRecoveries: readonly QuantityRecovery[] = [];
let quantityRecoveries = noQuantityRecoveries;
const quantityListeners = new Set<() => void>();
const readQuantityRecoveries = () => quantityRecoveries;
const serverQuantityRecoveries = () => noQuantityRecoveries;
function subscribeQuantityRecoveries(listener: () => void) {
  quantityListeners.add(listener);
  return () => { quantityListeners.delete(listener); };
}
function sameQuantityLine(a: QuantityTarget, b: QuantityTarget) {
  return a.memberID === b.memberID && a.cartID === b.cartID && a.itemID === b.itemID;
}
function trackQuantity(target: QuantityTarget, phase?: QuantityRecovery["phase"], revision?: number) {
  const remaining = quantityRecoveries.filter((entry) => !sameQuantityLine(entry.target, target));
  const next = phase ? { target, phase, revision } : undefined;
  quantityRecoveries = next ? [...remaining, next] : remaining;
  for (const listener of quantityListeners) listener();
}
function isLatestQuantity(target: QuantityTarget) {
  return readQuantityRecoveries().some((entry) => entry.target === target);
}
function readGuestLines(memberID?: string) {
  const lines = listGuestCart(undefined, memberID);
  const key = JSON.stringify(lines);
  if (key !== guestSnapshot.key) guestSnapshot = { key, lines };
  return guestSnapshot.lines;
}

/**
 * The cart's state for any view of it (Cordy, 26 Nov: split from cart.tsx with no change in behaviour; Hamlet's cart
 * redesign renders from it). Signed in, the lines are the member's cart from CommerceProvider; signed out, Auth's
 * browser cart (src/lib/commerce/browser-cart.ts). Each line is named and priced from `products` (loadCartProducts).
 * Quantity edits use the server's saved cart when signed in. This hook never submits payment.
 *
 * `products` holds what the page loaded up front (the membership offer). A line whose product isn't there is named on
 * demand through `resolveProducts` (Review-B, 26 Nov: resolve only the edition IDs actually in the cart), asked once per
 * set of unknown IDs. Until it settles those lines are unknown and `resolvingDetails` is true, but the cart is not
 * loading: known rows and Remove stay usable (Review-B LOW); only checkout waits ("loading"). A failure leaves them
 * unknown. The shop's cart views pass resolveCartEditions (shop/cart/resolve-cart-editions.ts, the bounded server-side
 * loadCartEditionProducts), so edition lines are named and priced from the published catalogue (owner launch gap, 28 Nov).
 *
 * An edition line shows its price and a subtotal, never a guessed total: its shipping is set at checkout. One saved
 * native edition, named and priced at its saved quantity, with nothing kept only on this browser, links to `editionCheckoutHref`
 * (Auth-editions, 28 Nov: /shop/checkout, the account cart is authoritative, no product query or browser totals; the
 * link is not payment permission, the checkout decides), and only when (Review-A HOLD on 5147095f): the candidate
 * passes that href (its route works), the saved cart is active and the signed-in member's own, and nothing is unknown
 * or in progress (loading, resolving, removing, refreshing). Anything else keeps checkout closed.
 */
export function useCommerceCartState({ signedIn, products: loaded, resolveProducts, editionCheckoutHref }: {
  signedIn: boolean; products: readonly CartProduct[];
  resolveProducts?: (productIDs: string[]) => Promise<readonly CartProduct[]>;
  /** Where one saved edition checks out, given only by a candidate whose account-cart checkout route works (Auth's
   * editions-pay); without it the cart never links an edition to checkout (Review-A HOLD on 5147095f). */
  editionCheckoutHref?: string;
}) {
  const t = useTranslations("Customer.components_commerce_cart");
  const { cart, isLoading, refreshCart } = useCart();
  const { user, onLogin } = useEcommerce();
  const memberID = signedIn && user?.id != null ? String(user.id) : undefined;
  const refreshHeader = useHeaderCartRefresh();
  const guestLines = useSyncExternalStore(subscribeGuestCart, () => readGuestLines(memberID), () => noGuestLines);
  const guest = !signedIn;
  // A signed-in member's cart arrives after the provider reads the member; until then (or while the cart it named loads) it's loading, not empty.
  const savedCarts = (user as { cart?: { docs?: unknown[] } } | null | undefined)?.cart?.docs?.length ?? 0;
  const [action, setAction] = useState<CartAction>(null);
  // A quantity write in flight: every row and checkout is busy until it settles (no input is silently dropped).
  const [quantityPending, setQuantityPending] = useState(false);
  const [quantityFailed, setQuantityFailed] = useState(false);
  // A drawer may unmount before the request settles; keep the fence outside it.
  const recoveries = useSyncExternalStore(subscribeQuantityRecoveries, readQuantityRecoveries, serverQuantityRecoveries);
  const [quantityRead, setQuantityRead] = useState<{
    source: typeof cart; memberID: string; items: NonNullable<Cart["items"]>;
  }>();
  const changing = useRef(false);
  const mounted = useRef(false);
  const cartID = cart?.id == null ? undefined : String(cart.id);
  const inThisCart = ({ target }: QuantityRecovery) => target.memberID === memberID && target.cartID === cartID;
  const cartRecoveries = recoveries.filter(inThisCart);
  const quantityWriting = cartRecoveries.some(({ phase }) => phase === "writing");
  const quantityStale = cartRecoveries.some(({ phase }) => phase !== "writing");
  const writeInProgress = () => readQuantityRecoveries().some((entry) => inThisCart(entry) && entry.phase === "writing");
  const current = useRef({ memberID, cartID });
  useLayoutEffect(() => { current.current = { memberID, cartID }; }, [memberID, cartID]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const browserItems: NonNullable<Cart["items"]> = guestLines.map((line) => ({ id: line.productID, product: line.productID, quantity: line.quantity }));
  const items: NonNullable<Cart["items"]> = guest ? browserItems
    : quantityRead && quantityRead.source === cart && quantityRead.memberID === memberID ? quantityRead.items : cart?.items ?? [];
  // Signed in, what the browser's cart still holds is what its transfer kept back or the account's cart refused
  // (Review-B HOLD, 27 Nov): shown apart from the account's lines and removable here, never added to them by this view.
  const localItems: NonNullable<Cart["items"]> = guest ? [] : browserItems;
  const [named, setNamed] = useState<readonly CartProduct[]>([]);
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set());
  const asked = useRef(new Set<string>());
  const stockRead = useRef(0);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const products = named.length ? [...loaded, ...named.filter((r) => !loaded.some((known) => known.productID === r.productID))] : loaded;
  const lineProductID = (item: (typeof items)[number]) => String((typeof item.product === "object" ? item.product?.id : item.product) ?? "");
  const unknownIDs = [...new Set([...items, ...localItems].map(lineProductID))].filter((id) => id && !products.some((known) => known.productID === id)).sort();
  const unknownKey = resolveProducts && unknownIDs.length ? JSON.stringify(unknownIDs) : "";
  useEffect(() => {
    if (!resolveProducts || !unknownKey || asked.current.has(unknownKey)) return;
    asked.current.add(unknownKey);
    const version = stockRead.current;
    const ids = JSON.parse(unknownKey) as string[];
    resolveProducts(ids)
      // Only editions for the IDs asked about; a resolver never names the membership product.
      .then((found) => {
        if (version === stockRead.current) setNamed((prev) => [...prev, ...found.filter((product) => product.kind === "edition"
          && ids.includes(product.productID) && !prev.some((known) => known.productID === product.productID))]);
      }, () => {})
      .finally(() => { if (version === stockRead.current) setSettled((prev) => new Set(prev).add(unknownKey)); });
  }, [resolveProducts, unknownKey, refreshVersion]);
  const resolving = !!unknownKey && !settled.has(unknownKey);
  const pending = action?.kind === "removing" || action?.kind === "refreshing";
  const busy = pending || isLoading || quantityPending || quantityWriting;
  const purchased = !!cart?.purchasedAt || cart?.status === "purchased";
  // Bounded wait: a signed-in cart that never arrives (the member or cart read stays empty) becomes a retry state after
  // 8 s, never endless loading (Hamlet, 4 Dec). Both states keep checkout closed (checkoutReason "loading" while waiting).
  const awaiting = !guest && !cart && (isLoading || !user || savedCarts > 0);
  const [stalled, setStalled] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!awaiting) { setStalled(false); return; }
    const timer = window.setTimeout(() => setStalled(true), 8000);
    return () => window.clearTimeout(timer);
  }, [awaiting, attempt]);
  // Retry re-reads what the wait is for (the provider's member, then its cart): refresh needs both IDs, which a stalled
  // wait does not have. If the read fails again, the bound stalls the wait again, so the state is never silent.
  async function retryLoad() {
    setStalled(false);
    setAttempt((value) => value + 1);
    try { await onLogin(); await refreshCart(); }
    catch { setStalled(true); }
  }
  const waiting = awaiting && !stalled;
  const loadFailed = awaiting && stalled;

  const toLine = (item: (typeof items)[number]): CartLine => {
    const productID = lineProductID(item);
    const product = products.find((known) => known.productID === productID);
    const quantity = item.quantity;
    const validQuantity = Number.isSafeInteger(quantity) && quantity > 0 && quantity <= (product?.maxQuantity ?? 0);
    const variant = "variant" in item && item.variant != null;
    return { id: item.id ?? "", productID, kind: product?.kind ?? "unknown", title: product?.title ?? null, image: product?.image ?? null,
      unitPriceKRW: product?.unitPriceKRW ?? null, quantity, maxQuantity: product?.maxQuantity ?? 0,
      quoted: !!product && validQuantity && Number.isSafeInteger(product.unitPriceKRW * quantity),
      available: product?.kind === "membership" && validQuantity && !variant && !purchased && (product.availableQuantity ?? 0) >= quantity,
      productHref: product?.productHref ?? null };
  };
  // Account writes set an absolute quantity; guest writes stay in the browser cart.
  async function changeQuantity(line: CartLine, quantity: number): Promise<boolean> {
    if (changing.current || busy || writeInProgress() || purchased || !line.id || quantity === line.quantity) return false;
    if (!guest && (!ownActiveCart || !cartID || !memberID || !stillHere() || !items.some((item) => item.id === line.id))) return false;
    changing.current = true;
    setQuantityPending(true);
    let outcome: "saved" | "refused" | "unknown" = "refused";
    try {
      if (!guest && cartID && memberID) {
        const observed = quantityStateSchema.safeParse(items.find((item) => item.id === line.id)?.quantityIntent);
        outcome = await saveQuantity({ memberID, cartID, itemID: line.id, observedQuantity: line.quantity,
          intent: { quantity, operationID: crypto.randomUUID(), baseRevision: observed.success ? observed.data.revision : 0 } }, true);
      } else if (guest) {
        outcome = await updateGuestCartLineQuantity(line.productID, quantity, undefined, { maximum: line.maxQuantity, memberID, stillCurrent: () => mounted.current })
          ? "saved" : "refused";
      }
    } catch {
      outcome = "refused";
    } finally {
      changing.current = false;
      if (mounted.current) {
        setQuantityPending(false);
        if (guest || stillHere()) setQuantityFailed(outcome === "refused");
      }
    }
    return outcome === "saved";
  }

  async function saveQuantity(target: QuantityTarget, fresh: boolean): Promise<"saved" | "refused" | "unknown"> {
    const { memberID: owner, cartID: id, itemID } = target;
    const previous = readQuantityRecoveries().find((entry) => sameQuantityLine(entry.target, target));
    trackQuantity(target, "writing");
    let outcome = await updateSavedCartLineQuantity(owner, id, itemID, target.intent);
    let uncertain = !fresh;
    if (fresh && isLatestQuantity(target) && stillHere() && outcome.kind === "unknown") {
      uncertain = true;
      outcome = await updateSavedCartLineQuantity(owner, id, itemID, target.intent);
    } else if (fresh && outcome.kind === "conflict") {
      const saved = await confirmQuantityCart(owner, id, target, outcome.revision);
      const line = saved?.items.find((item) => item.id === itemID);
      // Rebase only a fresh edit, once, when its displayed starting quantity still applies.
      // A lost-response retry must never reassert an older edit against a newer one.
      if (line?.quantityIntent?.revision === outcome.revision && line.quantity === outcome.currentQuantity &&
          line.quantity === target.observedQuantity &&
          line.quantity !== target.intent.quantity && !previous && stillHere() && isLatestQuantity(target)) {
        target = { ...target, intent: { ...target.intent, operationID: crypto.randomUUID(), baseRevision: outcome.revision } };
        trackQuantity(target, "writing");
        outcome = await updateSavedCartLineQuantity(owner, id, itemID, target.intent);
      }
    }
    if (!isLatestQuantity(target)) return "unknown";
    if (outcome.kind === "unknown" || (outcome.kind === "refused" && uncertain)) {
      trackQuantity(target, "retry");
    } else if (outcome.kind === "refused") {
      trackQuantity(previous?.target ?? target, previous?.phase, previous?.revision);
    } else {
      const confirmed = stillHere() && await confirmQuantityCart(owner, id, target, outcome.revision);
      if (isLatestQuantity(target)) trackQuantity(target, confirmed ? undefined : "read", outcome.revision);
    }
    return outcome.kind === "saved" ? "saved" : outcome.kind === "unknown" ? "unknown" : "refused";
  }
  const lines: CartLine[] = items.map(toLine);
  const localLines: CartLine[] = localItems.map(toLine);

  // The cart-level quote and checkout: one membership line, exactly as cart.tsx had it.
  const line = items.length === 1 ? items[0] : undefined;
  const resolved = lines.length === 1 ? lines[0] : undefined;
  const membership = resolved?.kind === "membership" ? products.find((known) => known.productID === resolved.productID) : undefined;
  const quantity = line?.quantity ?? 0;
  const subtotal = membership ? membership.unitPriceKRW * quantity : 0;
  const total = membership ? subtotal + (membership.shippingKRW ?? 0) : 0;
  const quoted = !!membership && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= membership.maxQuantity
    && Number.isSafeInteger(subtotal) && Number.isSafeInteger(total) && !purchased;
  const variant = !!line && "variant" in line && line.variant != null;
  const edition = resolved?.kind === "edition" && resolved.quoted && resolved.unitPriceKRW !== null ? resolved : undefined;
  const savedVariant = typeof line?.variant === "object" ? line.variant?.id : line?.variant;
  const editionProduct = edition && products.find((known) => known.productID === edition.productID);
  const publishedSKU = editionProduct?.editionVariantID;
  const cartOwner = typeof cart?.customer === "object" ? cart?.customer?.id : cart?.customer;
  const ownActiveCart = !!cart && cart.status === "active" && memberID !== undefined && cartOwner != null && String(cartOwner) === memberID;
  const candidate = !quantityStale && !!editionCheckoutHref && !!publishedSKU && savedVariant === publishedSKU && !guest && !waiting && !resolving && !busy && !purchased
    && Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= editionProduct.maxQuantity
    && localItems.length === 0 && ownActiveCart;
  const stock = editionProduct?.availableQuantity;
  const editionStockReason = !candidate ? null : typeof stock !== "number" || !Number.isSafeInteger(stock)
    ? "editionAvailabilityUnknown" : stock < quantity ? "editionSoldOut" : null;
  const editionCheckout = candidate && !editionStockReason;
  const checkoutReason: CheckoutReason = waiting ? "loading" : quantityStale ? "busy"
    : items.length === 0 ? "empty"
    : purchased ? "purchased"
    : items.length > 1 ? "multiple-lines"
    : resolved?.kind === "edition" ? "edition-on-product-page"
    : resolving ? "loading"
    : !quoted ? "not-quoted"
    : busy ? "busy"
    : quantity !== 1 ? "quantity"
    : variant ? "variant"
    : (membership.availableQuantity ?? 0) < quantity ? "sold-out"
    : "checkout-held";

  let feedback = "";
  if (action?.kind === "removing") feedback = t("removing");
  else if (action?.kind === "remove-error" || action?.kind === "local-remove-error") feedback = t("removeFailed");
  else if (action?.kind === "removed") feedback = t("removed");
  else if (action?.kind === "removal-unconfirmed") feedback = t("removalUnconfirmed");
  else if (action?.kind === "refreshing") feedback = t("refreshing");
  else if (action?.kind === "refreshed") feedback = t("refreshed");
  else if (action?.kind === "refresh-error") feedback = t("refreshFailed");

  function stillHere() {
    const viewer = currentShopViewer();
    return mounted.current && current.current.memberID === memberID && current.current.cartID === cartID
      && (viewer === undefined || viewer === memberID);
  }

  async function remove(lineID: string) {
    if (guest) { await removeLocal(lineID); return; }
    if (changing.current || busy || writeInProgress() || !cartID || !memberID || !stillHere() || !items.some((item) => item.id === lineID)) return;
    changing.current = true;
    setAction({ kind: "removing", itemID: lineID });
    const recovery = readQuantityRecoveries().find((entry) => inThisCart(entry) && entry.target.itemID === lineID);
    if (recovery) trackQuantity(recovery.target, "writing");
    let removed = false;
    try {
      removed = await removeSavedCartLine(memberID, cartID, lineID);
      if (!removed) {
        if (stillHere()) setAction({ kind: "removal-unconfirmed", itemID: lineID });
        return;
      }
      // The layout can still use this receipt after the cart panel closes.
      refreshHeader?.("cart", memberID);
      if (!stillHere()) return;
      try {
        if (recovery) {
          if (!await confirmQuantityCart(memberID, cartID, recovery.target, 0, true)) {
            if (stillHere()) setAction({ kind: "refresh-error" });
            return;
          }
          if (isLatestQuantity(recovery.target)) trackQuantity(recovery.target);
        } else {
          await refreshCart();
        }
        if (stillHere()) {
          setAction({ kind: "removed", itemID: lineID });
        }
      } catch {
        if (stillHere()) setAction({ kind: "refresh-error" });
      }
    } catch { if (stillHere()) setAction({ kind: "remove-error", itemID: lineID }); }
    finally {
      if (recovery && readQuantityRecoveries().some((entry) => entry.target === recovery.target && entry.phase === "writing")) {
        trackQuantity(recovery.target, removed ? "removed" : recovery.phase, recovery.revision);
      }
      changing.current = false;
      if (mounted.current && !stillHere()) setAction(null);
    }
  }

  /** Takes a line off the browser's cart (signed in: one of `localLines`); it never touches the account's cart. */
  async function removeLocal(productID: string) {
    if (!await removeGuestCartLine(productID, undefined, memberID)) setAction({ kind: "local-remove-error" });
    else setAction(null);
  }

  async function refresh() {
    if (changing.current || busy || writeInProgress() || !cartID || !memberID || !stillHere()) return;
    changing.current = true;
    setAction({ kind: "refreshing" });
    refreshHeader?.("cart", memberID);
    try {
      const recovery = readQuantityRecoveries().find(inThisCart);
      if (recovery) {
        const { target, phase, revision } = recovery;
        if (phase === "retry") {
          const outcome = await saveQuantity(target, false);
          // A late removal can leave a stale row on screen. An update cannot recreate that exact row.
          if (readQuantityRecoveries().some((entry) => entry.target === target && entry.phase === "retry") && stillHere()) {
            await readQuantityRecovery(target, 0, true);
          }
          if (stillHere()) setQuantityFailed(outcome === "refused");
        } else {
          await readQuantityRecovery(target, revision, phase === "removed", phase);
        }
        if (readQuantityRecoveries().some((entry) => sameQuantityLine(entry.target, target))) {
          if (stillHere()) setAction(phase === "retry" ? null : { kind: "refresh-error" });
          return;
        }
      } else {
        await refreshCart();
      }
      // Manual refresh rechecks stock even for a line already named or a previous failed lookup.
      stockRead.current += 1;
      asked.current = new Set();
      setNamed([]);
      setSettled(new Set());
      setRefreshVersion(stockRead.current);
      if (stillHere()) {
        if (!recovery) setQuantityFailed(false);
        setAction({ kind: "refreshed" });
      }
    }
    catch { if (stillHere()) setAction({ kind: "refresh-error" }); }
    finally {
      changing.current = false;
      if (mounted.current && !stillHere()) setAction(null);
    }
  }

  async function readQuantityRecovery(target: QuantityTarget, revision = 0, mustBeAbsent = false,
    retryPhase: QuantityRecovery["phase"] = "retry") {
    trackQuantity(target, "writing");
    const confirmed = await confirmQuantityCart(target.memberID, target.cartID, target, revision, mustBeAbsent);
    if (isLatestQuantity(target)) trackQuantity(target, confirmed ? undefined : retryPhase, revision);
    return confirmed;
  }

  async function confirmQuantityCart(owner: string, id: string, target: QuantityTarget, revision: number, mustBeAbsent = false) {
    const saved = await readSavedQuantityCart(owner, id);
    if (!saved || !stillHere() || !isLatestQuantity(target)) return;
    const line = saved.items.find((item) => item.id === target.itemID);
    if (line && (mustBeAbsent || (line.quantityIntent?.revision ?? 0) < revision)) return;
    setQuantityRead({ source: cart, memberID: owner, items: saved.items });
    return saved;
  }

  return {
    lines, waiting, loadFailed, retryLoad, changeQuantity, quantityFailed, quantityStale, resolvingDetails: resolving, busy, feedback, purchased,
    subtotalKRW: quoted ? subtotal : edition ? (edition.unitPriceKRW ?? 0) * edition.quantity : null,
    shippingKRW: quoted ? membership.shippingKRW : null, totalKRW: quoted ? total : null,
    checkoutAvailable: editionCheckout, editionStockReason, checkoutReason, checkoutHref: editionCheckout ? editionCheckoutHref : null,
    removingLineID: action?.kind === "removing" ? action.itemID : null, refreshing: action?.kind === "refreshing",
    canRefresh: !!cart, retryingQuantity: cartRecoveries[0]?.phase === "retry",
    remove, refresh, localLines, removeLocal, memberID,
  };
}
