import { z } from "zod";
import { CART_EXPECTED_MEMBER_HEADER, CART_MERGE_BROWSER_HEADER, cartRefusalOf, type CartRefusal } from "./cart-refusal";
import { cartQuantityReceipt, quantityStateSchema, type QuantityIntent } from "./cart-quantity-intent";

// Older bundles write v1 without a lock. Never adopt that key into a signed-in transfer.
export const LEGACY_GUEST_CART_STORAGE_KEY = "sphmrs.cart.v1";
export const GUEST_CART_STORAGE_KEY = "sphmrs.cart.v2";
const revokedCartPrefix = "sphmrs.cart.revoked.";
export type GuestCartLine = Readonly<{ productID: string; quantity: number }>;
type CartStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const productIDSchema = z.string().min(1).max(64).refine((id) => id.trim() === id);
const quantitySchema = z.int().positive();
const memberIDSchema = z.string().min(1).max(64);
const stored = z.object({
  generation: z.uuid(), owner: memberIDSchema.optional(),
  lines: z.array(z.object({ productID: productIDSchema, quantity: quantitySchema, intent: z.uuid() }))
    .min(1).refine((lines) => new Set(lines.map((line) => line.productID)).size === lines.length),
});
type CartRecord = z.infer<typeof stored>;
let pageCart: CartRecord | null | undefined;
const listeners = new Set<() => void>();
const savedListeners = new Set<(memberID: string) => void>();

function storage(explicit?: CartStorage): CartStorage | undefined {
  if (explicit) return explicit;
  try { return globalThis.localStorage ?? undefined; } catch { return undefined; }
}

function readStoredRecord(store?: CartStorage): CartRecord | null | undefined {
  if (!store) return pageCart;
  try {
    const raw = store.getItem(GUEST_CART_STORAGE_KEY);
    if (raw === null) return null;
    const parsed = stored.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch { return undefined; }
}

/** Null is empty; undefined is unreadable. Snapshots never mutate storage. */
function readRecord(store?: CartStorage): CartRecord | null | undefined {
  const record = readStoredRecord(store);
  try {
    return record && store?.getItem(revokedCartPrefix + record.generation) != null ? null : record;
  } catch { return undefined; }
}

function writeRecord(store: CartStorage | undefined, record: CartRecord | null) {
  if (!store) pageCart = record;
  else if (record) store.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(record));
  else store.removeItem(GUEST_CART_STORAGE_KEY);
}

function notifyCart() { for (const listener of listeners) listener(); }

// Critical callbacks are synchronous. Wrap any dispatched fetch so release does not wait for the network.
async function withCartLock<T>(store: CartStorage | undefined, work: () => T): Promise<T | undefined> {
  try {
    if (!store) return work();
    const locks = globalThis.navigator?.locks;
    return locks ? await locks.request(GUEST_CART_STORAGE_KEY, { mode: "exclusive" }, work) : undefined;
  } catch { return undefined; }
}

function visibleRecord(record: CartRecord | null | undefined, memberID?: string) {
  return record?.owner && record.owner !== memberID ? null : record;
}

// Scope every projection independently of sign-out cleanup, which can fail or lag in another tab.
export function listGuestCart(target?: CartStorage, memberID?: string): GuestCartLine[] {
  return (visibleRecord(readRecord(storage(target)), memberID)?.lines ?? []).map(({ productID, quantity }) => ({ productID, quantity }));
}

/** A stable snapshot for deciding whether a refused browser selection was replaced or edited. */
export function readGuestCartIntentKey(memberID?: string): string {
  const record = visibleRecord(readRecord(storage()), memberID);
  return JSON.stringify(record?.lines.map(({ productID, intent }) => [productID, intent, record.generation]) ?? []);
}

export type GuestCartCount = "unknown" | number;
export function readGuestCartCount(target?: CartStorage, memberID?: string): GuestCartCount {
  const record = visibleRecord(readRecord(storage(target)), memberID);
  return record === undefined ? "unknown" : record?.lines.length ?? 0;
}

/** False means the selection was not saved. */
/**
 * `stillCurrent` (optional, synchronous; Review-B/Auth-editions HOLD on ef2e63eac): checked inside the lock, before the
 * record is read or changed. When it returns false the helper writes nothing, notifies nobody and returns false, so an
 * action queued behind the lock for a viewer who has since left changes nothing. Without it, nothing changes.
 */
type GuestQuantityOptions = { maximum?: number | null; memberID?: string; stillCurrent?: () => boolean };

export function addGuestCartLine(productID: string, target?: CartStorage, options?: GuestQuantityOptions & { quantity?: number }): Promise<boolean> {
  return writeGuestQuantity(productID, target, options, false);
}

export function updateGuestCartLineQuantity(productID: string, quantity: number, target?: CartStorage, options?: GuestQuantityOptions): Promise<boolean> {
  return writeGuestQuantity(productID, target, { ...options, quantity }, true);
}

async function writeGuestQuantity(productID: string, target: CartStorage | undefined,
  options: (GuestQuantityOptions & { quantity?: number }) | undefined, existingOnly: boolean): Promise<boolean> {
  const id = productIDSchema.parse(productID);
  const quantity = quantitySchema.parse(options?.quantity ?? 1);
  if (options?.maximum != null && quantity > options.maximum) return false;
  const store = storage(target);
  const result = await withCartLock(store, () => {
    if (options?.stillCurrent && !options.stillCurrent()) return;
    const previous = readStoredRecord(store);
    const record = readRecord(store);
    if (record?.owner && record.owner !== options?.memberID) return;
    const lines = record?.lines ?? [];
    const existing = lines.find((line) => line.productID === id);
    if (existingOnly && !existing) return;
    if (existing && (options?.quantity === undefined || existing.quantity === quantity)) return "unchanged";
    const intent = { productID: id, quantity, intent: crypto.randomUUID() };
    writeRecord(store, { ...record, generation: record?.generation ?? crypto.randomUUID(),
      lines: existing ? lines.map((line) => line === existing ? intent : line) : [...lines, intent] });
    if (previous && record === null) {
      try { store?.removeItem(revokedCartPrefix + previous.generation); } catch { /* Superseded marker is harmless. */ }
    }
    return "changed";
  });
  if (result === "changed") notifyCart();
  return result !== undefined;
}

/** `stillCurrent`: as addGuestCartLine's. */
export async function removeGuestCartLine(productID: string, target?: CartStorage, memberID?: string, options?: { stillCurrent?: () => boolean }): Promise<boolean> {
  const store = storage(target);
  const result = await withCartLock(store, () => {
    if (options?.stillCurrent && !options.stillCurrent()) return;
    const record = readRecord(store);
    if (record?.owner && record.owner !== memberID) return;
    if (!record) return record === null ? "unchanged" : undefined;
    const lines = record.lines.filter((line) => line.productID !== productID);
    if (lines.length === record.lines.length) return "unchanged";
    writeRecord(store, lines.length ? { ...record, lines } : null);
    return "changed";
  });
  if (result === "changed") notifyCart();
  return result !== undefined;
}

export async function clearGuestCart(target?: CartStorage): Promise<boolean> {
  const store = storage(target);
  pageCart = null;
  const result = await withCartLock(store, () => {
    const generation = readStoredRecord(store)?.generation;
    writeRecord(store, null);
    if (generation) store?.removeItem(revokedCartPrefix + generation);
    return true;
  });
  notifyCart();
  return result === true;
}

/**
 * Sign-out revokes the existing generation, even in a tab that cannot take the lock.
 * This monotonic marker contains no member or product data and cannot write or repin a cart.
 */
export async function clearGuestCartAfterSignOut(target?: CartStorage): Promise<boolean> {
  const store = storage(target);
  const record = readStoredRecord(store);
  if (record && store) {
    try { store.setItem(revokedCartPrefix + record.generation, "1"); } catch { /* Viewer scoping still applies. */ }
  }
  pageCart = null;
  notifyCart();
  if (!store) return true;
  const cleared = await withCartLock(store, () => {
    const current = readStoredRecord(store);
    if (current?.generation !== record?.generation) return true;
    writeRecord(store, null);
    if (record) store.removeItem(revokedCartPrefix + record.generation);
    return true;
  });
  if (cleared) notifyCart();
  return cleared === true;
}

/** Same-tab changes and other tabs' storage events. Returns the unsubscribe function. */
export function subscribeGuestCart(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GUEST_CART_STORAGE_KEY || event.key.startsWith(revokedCartPrefix)) listener();
  };
  globalThis.window?.addEventListener("storage", onStorage);
  return () => { listeners.delete(listener); globalThis.window?.removeEventListener("storage", onStorage); };
}

export type WriteThroughOptions = { memberID: string; fetcher?: typeof fetch; storage?: CartStorage };
export type WriteThroughResult =
  | { outcome: "nothing" }
  | { outcome: "written"; cartID: string }
  | { outcome: "refused"; reason: CartRefusal | "rejected"; productID: string; changed: boolean }
  | { outcome: "retry"; productID: string; changed: boolean }
  | { outcome: "account-changed"; productID: string; changed: boolean };

const id = z.union([z.string().min(1), z.number()]);
const relation = z.union([id, z.object({ id })]).transform((value) => String(typeof value === "object" ? value.id : value));
const memberOpenCart = z.object({ user: z.object({ id, cart: z.object({ docs: z.array(relation) }) }).nullable() });
const savedCartLine = z.object({ product: relation, quantity: quantitySchema });
const savedCart = z.object({ doc: z.object({ id, customer: relation, items: z.array(savedCartLine) }) });
const savedCartRead = z.object({ id: id.transform(String), customer: relation, purchasedAt: z.string().nullish(),
  items: z.array(savedCartLine.extend({ id: id.transform(String) })).nullish() });
const activeQuantityCart = savedCartRead.extend({
  status: z.literal("active"),
  purchasedAt: z.null().optional(),
  items: z.array(savedCartLine.extend({ id: id.transform(String), variant: relation.nullish(), quantityIntent: quantityStateSchema.nullish() })),
});

/** Reload exactly the owned cart, with an independent deadline for headers and body. */
export async function readSavedQuantityCart(memberID: string, cartID: string) {
  try {
    const response = await fetch(`/api/carts/${encodeURIComponent(cartID)}?depth=0&select[customer]=true&select[status]=true&select[items]=true&select[purchasedAt]=true`, {
      credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return undefined;
    const cart = activeQuantityCart.safeParse(await response.json());
    if (cart.success && cart.data.id === cartID && cart.data.customer === memberID) return cart.data;
  } catch { return undefined; }
}
const refusalBody = z.object({ errors: z.array(z.object({ message: z.unknown().optional(), data: z.unknown().optional() })).optional() });

const removalReceipt = z.object({
  success: z.literal(true),
  cart: z.object({ id: relation, customer: relation, items: z.array(z.object({ id: id.transform(String) })) }),
});

const quantityRefusal = z.strictObject({ success: z.literal(false), error: z.object({ code: z.literal("COMMERCE_REJECTED") }) });

/** A stale reply or a reply for another cart/account is not an acknowledgement. */
export async function updateSavedCartLineQuantity(memberID: string, cartID: string, itemID: string, intent: QuantityIntent): Promise<
  | { kind: "saved"; revision: number; currentQuantity: number }
  | { kind: "conflict"; revision: number; currentQuantity: number }
  | { kind: "refused" }
  | { kind: "unknown" }
> {
  if (!quantitySchema.safeParse(intent.quantity).success) return { kind: "refused" };
  try {
    const response = await fetch(`/api/carts/${encodeURIComponent(cartID)}/update-item`, {
      method: "POST", credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json", [CART_EXPECTED_MEMBER_HEADER]: memberID },
      body: JSON.stringify({ itemID, ...intent }),
    });
    const body: unknown = await response.json();
    const parsed = cartQuantityReceipt.safeParse(body);
    if (parsed.success && parsed.data.cartID === cartID && parsed.data.owner === memberID &&
        parsed.data.itemID === itemID && parsed.data.operationID === intent.operationID &&
        parsed.data.baseRevision === intent.baseRevision && parsed.data.quantity === intent.quantity) {
      const { outcome, revision, currentQuantity } = parsed.data;
      if (response.status === 409 && outcome === "conflict" && revision > intent.baseRevision) return { kind: "conflict", revision, currentQuantity };
      if (response.ok && outcome !== "conflict" && revision > intent.baseRevision) return { kind: "saved", revision, currentQuantity };
    }
    return { kind: response.status === 409 && quantityRefusal.safeParse(body).success ? "refused" : "unknown" };
  } catch { return { kind: "unknown" }; }
}

/** The SDK discards this receipt; keep the installed Payload endpoint and verify its acknowledged row removal. */
export async function removeSavedCartLine(memberID: string, cartID: string, itemID: string,
  stillCurrent: () => boolean = () => true): Promise<boolean> {
  if (!stillCurrent()) return false;
  const response = await fetch(`/api/carts/${encodeURIComponent(cartID)}/remove-item`, {
    method: "POST", credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000),
    headers: { "Content-Type": "application/json", [CART_EXPECTED_MEMBER_HEADER]: memberID },
    body: JSON.stringify({ itemID }),
  });
  if (!response.ok) return false;
  const parsed = removalReceipt.safeParse(await response.json().catch(() => null));
  const removed = parsed.success && parsed.data.cart.id === cartID && parsed.data.cart.customer === memberID &&
    !parsed.data.cart.items.some((item) => item.id === itemID);
  if (removed) notifySavedCart(memberID);
  return removed;
}

async function findOpenCart(fetcher: typeof fetch, memberID: string): Promise<string | null | false | undefined> {
  try {
    const response = await fetcher("/api/users/me?depth=0&select[id]=true&select[cart]=true", { credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return undefined;
    const body = memberOpenCart.safeParse(await response.json());
    if (!body.success) return undefined;
    if (!body.data.user || String(body.data.user.id) !== memberID) return false;
    return body.data.user.cart.docs[0] ?? null;
  } catch { return undefined; }
}

function notifySavedCart(memberID: string) {
  for (const listener of savedListeners) listener(memberID);
}

export function subscribeSavedCart(listener: (memberID: string) => void) {
  savedListeners.add(listener);
  return () => { savedListeners.delete(listener); };
}

type SavedCartClientOptions = { fetcher?: typeof fetch; stillCurrent?: () => boolean };
export type SavedCartSnapshot = Readonly<{
  cartID: string | null;
  lines: readonly Readonly<{ itemID: string; productID: string; quantity: number }>[];
}>;

/** A verified empty join is empty; a stale viewer, failed read or mismatched cart is unknown. */
export async function readSavedCart(memberID: string, {
  fetcher = fetch, stillCurrent = () => true,
}: SavedCartClientOptions = {}): Promise<SavedCartSnapshot | undefined> {
  if (!memberIDSchema.safeParse(memberID).success || !stillCurrent()) return undefined;
  const cartID = await findOpenCart(fetcher, memberID);
  if (!stillCurrent() || cartID === undefined || cartID === false) return undefined;
  if (cartID === null) return { cartID, lines: [] };
  try {
    const response = await fetcher(`/api/carts/${encodeURIComponent(cartID)}?depth=0&select[customer]=true&select[items]=true&select[purchasedAt]=true`, {
      credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return undefined;
    const cart = savedCartRead.safeParse(await response.json());
    if (!stillCurrent() || !cart.success || cart.data.id !== cartID || cart.data.customer !== memberID || cart.data.purchasedAt) return undefined;
    return { cartID, lines: (cart.data.items ?? []).map(({ id: itemID, product: productID, quantity }) => ({ itemID, productID, quantity })) };
  } catch { return undefined; }
}

type PendingIntent = { response: Promise<Response | null> } | "account-changed" | "stale" | undefined;

/** An absolute minimum, not an increment: the existing server hook merges under the cart lock. */
async function writeCartQuantityIntent(memberID: string, line: GuestCartLine, cartID: string | null, fetcher: typeof fetch,
  dispatch: (send: () => Promise<Response>) => PendingIntent | Promise<PendingIntent>): Promise<WriteThroughResult> {
  const { productID, quantity } = line;
  const retry = { outcome: "retry", productID, changed: false } as const;
  const wrongMember = { outcome: "account-changed", productID, changed: false } as const;
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const target = cartID;
      const sent = await dispatch(() => fetcher(target ? `/api/carts/${encodeURIComponent(target)}` : "/api/carts", {
        method: target ? "PATCH" : "POST", credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(10_000),
        headers: { "Content-Type": "application/json", [CART_EXPECTED_MEMBER_HEADER]: memberID,
          ...(target ? { [CART_MERGE_BROWSER_HEADER]: "1" } : {}) },
        body: JSON.stringify({ items: [{ product: productID, quantity }], ...(target ? {} : { currency: "KRW" }) }),
      }));
      if (sent === "account-changed") return wrongMember;
      if (sent === "stale") return { outcome: "nothing" };
      if (!sent) return retry;
      const response = await sent.response;
      if (!response) return retry;
      const json: unknown = await response.json().catch(() => null);
      if (response.ok) {
        const saved = savedCart.safeParse(json);
        if (!saved.success || saved.data.doc.customer !== memberID ||
          (target !== null && String(saved.data.doc.id) !== target) ||
          !saved.data.doc.items.some((item) => item.product === productID && item.quantity >= quantity)) return retry;
        notifySavedCart(memberID);
        return { outcome: "written", cartID: String(saved.data.doc.id) };
      }
      if (response.status >= 500 || [401, 403, 429].includes(response.status)) return retry;
      const parsed = refusalBody.safeParse(json);
      const reason = parsed.success ? parsed.data.errors?.map((error) => cartRefusalOf(response.status, error)).find(Boolean) : undefined;
      if (reason === "account-changed") return wrongMember;
      if (reason !== "open-cart-exists" || target !== null || attempt !== 0) {
        return { outcome: "refused", reason: reason ?? "rejected", productID, changed: false };
      }
      const found = await findOpenCart(fetcher, memberID);
      if (!found) return found === false ? wrongMember : retry;
      cartID = found;
    }
  } catch { return retry; }
  return retry;
}

/** Save a signed-in add immediately without staging it in the guest record. */
export async function addSavedCartLine(memberID: string, productID: string, {
  fetcher = fetch, stillCurrent = () => true,
}: SavedCartClientOptions = {}): Promise<WriteThroughResult> {
  if (!memberIDSchema.safeParse(memberID).success || !stillCurrent()) {
    return { outcome: "account-changed", productID, changed: false };
  }
  if (!productIDSchema.safeParse(productID).success) return { outcome: "refused", reason: "rejected", productID, changed: false };
  const cartID = await findOpenCart(fetcher, memberID);
  if (!stillCurrent() || cartID === false) return { outcome: "account-changed", productID, changed: false };
  if (cartID === undefined) return { outcome: "retry", productID, changed: false };
  return writeCartQuantityIntent(memberID, { productID, quantity: 1 }, cartID, fetcher,
    (send) => stillCurrent() ? { response: send() } : "account-changed");
}

/**
 * Send one quantity intent at a time. Payload merges it into the locked current cart with max(saved, requested),
 * rather than replacing rows or adding twice on replay. Clear only the exact choice acknowledged for this member.
 */
export async function writeThroughGuestCart(options: WriteThroughOptions): Promise<WriteThroughResult> {
  const store = storage(options.storage);
  const record = readRecord(store);
  if (!record) return { outcome: "nothing" };
  const { lines, generation } = record;
  const first = lines[0]!;
  const memberID = options.memberID;
  const retry = { outcome: "retry", productID: first.productID, changed: false } as const;
  const wrongMember = { outcome: "account-changed", productID: first.productID, changed: false } as const;
  if (!memberIDSchema.safeParse(memberID).success) return wrongMember;
  if (record.owner && record.owner !== memberID) return { outcome: "nothing" };
  if (store && !globalThis.navigator?.locks) return retry;
  const fetcher = options.fetcher ?? fetch;
  let cartID = await findOpenCart(fetcher, memberID);
  if (cartID === false) return wrongMember;
  if (cartID === undefined) return retry;

  const claim = await withCartLock(store, () => {
    const current = readRecord(store);
    if (!current || current.generation !== generation) return "stale";
    if (current.owner && current.owner !== memberID) return "account-changed";
    if (!current.owner) writeRecord(store, { ...current, owner: memberID });
    return "claimed";
  });
  if (claim === "account-changed") return wrongMember;
  if (claim === "stale") return { outcome: "nothing" };
  if (claim !== "claimed") return retry;

  let changed = false;
  let refusal: Extract<WriteThroughResult, { outcome: "refused" }> | undefined;
  for (const line of lines) {
    const result = await writeCartQuantityIntent(memberID, line, cartID, fetcher, (send) => withCartLock(store, () => {
      const current = readRecord(store);
      if (current?.owner && current.owner !== memberID) return "account-changed";
      if (current?.owner !== memberID || current.generation !== generation ||
        !current.lines.some((item) => item.productID === line.productID && item.intent === line.intent)) return "stale";
      // Attach the rejection handler while still in the lock. The lock does not await the network.
      return { response: send().catch(() => null) };
    }));
    if (result.outcome === "nothing") continue;
    if (result.outcome === "refused") {
      if (result.reason === "payment-in-progress" || result.reason === "cart-locked") return { ...result, changed };
      refusal ??= result;
      continue;
    }
    if (result.outcome !== "written") return { ...result, changed };
    cartID = result.cartID;
    changed = true;
    const applied = await withCartLock(store, () => {
      const remaining = readRecord(store);
      if (remaining?.owner !== memberID || remaining.generation !== generation) return "stale";
      const next = remaining.lines.filter((item) => item.productID !== line.productID || item.intent !== line.intent);
      if (next.length === remaining.lines.length) return "stale";
      writeRecord(store, next.length ? { ...remaining, lines: next } : null);
      return "changed";
    });
    if (!applied) return { outcome: "retry", productID: line.productID, changed };
    if (applied === "changed") notifyCart();
  }
  if (refusal) return { ...refusal, changed };
  return cartID && changed ? { outcome: "written", cartID } : { outcome: "nothing" };
}
