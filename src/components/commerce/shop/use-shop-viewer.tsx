"use client";

import { useSyncExternalStore } from "react";
import { readSignedInMemberID, watchPrivateView } from "@/lib/member-auth/private-view";
import { watchMemberSessionChange } from "@/lib/member-auth/session-change";

/**
 * Who is viewing the shop, for the browser-cart selections it shows outside the private cart page (the details' add row
 * and the stack's counts). Auth-editions, 28 Nov (Review-B HOLD on 0336e57b): one shared state read through Auth's
 * client boundary (readSignedInMemberID, no-store) and kept fresh by watchPrivateView, never a read per product.
 * - a string: the verified signed-in member;
 * - null: verified signed out (the plain browser cart);
 * - undefined: checking or unavailable. Scoped selections are hidden and nothing is changed; there is no silent fallback
 *   to the guest cart.
 * Concealing (page hidden, frozen or restored) and every lifecycle recheck drop back to undefined; an answer from before
 * the latest one is ignored.
 */
type Viewer = string | null | undefined;

const unknown = { viewer: undefined as Viewer, revision: 0 };
let snapshot = unknown;
let epoch = 0;
let stop: (() => void) | null = null;
const listeners = new Set<() => void>();

function set(viewer: Viewer, revision = snapshot.revision) {
  if (viewer === snapshot.viewer && revision === snapshot.revision) return;
  snapshot = { viewer, revision };
  for (const listener of listeners) listener();
}

function invalidate() {
  epoch += 1;
  set(undefined, snapshot.revision + 1);
}

/**
 * A fresh read. It resolves to the answer and the generation that read it, only if no later read or conceal superseded
 * it; otherwise undefined. The generation is this read's own (Auth-editions HOLD on 84156a131), never one taken later.
 */
async function read(): Promise<{ viewer: string | null; generation: number } | undefined> {
  const mine = ++epoch;
  const next = await readSignedInMemberID();
  if (mine !== epoch) return undefined;
  set(next, next === snapshot.viewer ? snapshot.revision : snapshot.revision + 1);
  return next === undefined ? undefined : { viewer: next, generation: mine };
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void read();
    // A lifecycle recheck (visible again, focus, restore) drops the viewer to unknown first, so nothing scoped to the
    // previous viewer stays shown or answers while the server is asked again (Review-B/Auth-editions HOLD on ef2e63eac).
    // An action's own check (verifyShopViewer) does not: it confirms the viewer it already shows.
    const recheck = () => {
      invalidate();
      if (document.visibilityState === "visible") void read();
    };
    const stopView = watchPrivateView({ conceal: invalidate, reveal: recheck, recheckOnFocus: true });
    const stopSession = watchMemberSessionChange(recheck);
    // Better Auth's storage broadcast is same-origin. Check the server in a
    // visible tab as a fallback for shared-cookie changes on the other host,
    // OAuth redirects, and browsers with storage disabled.
    let probing = false;
    const interval = window.setInterval(async () => {
      if (probing || typeof snapshot.viewer !== "string" || document.visibilityState !== "visible") return;
      probing = true;
      const started = epoch;
      try {
        const next = await readSignedInMemberID();
        if (started === epoch && next !== snapshot.viewer) {
          invalidate();
          set(next);
        }
      } finally { probing = false; }
    }, 15_000);
    stop = () => { stopView(); stopSession(); window.clearInterval(interval); };
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stop?.();
    stop = null;
    epoch += 1;
    snapshot = { viewer: undefined, revision: snapshot.revision + 1 };
  };
}

/** The shop's current viewer (see above), shared by every caller. */
export function useShopViewer(): Viewer {
  return useSyncExternalStore(subscribe, currentShopViewer, () => undefined);
}

export function useShopViewerSnapshot() {
  return useSyncExternalStore(subscribe, currentShopViewerSnapshot, () => unknown);
}

export const currentShopViewerSnapshot = () => snapshot;

export function recheckShopViewer() {
  invalidate();
  return read();
}

export const currentShopViewer = () => snapshot.viewer;

/**
 * Verify the viewer afresh before a change. Undefined means it could not be confirmed: change nothing. Otherwise the
 * confirmed viewer with its generation; `isCurrent` stays true only while that same check is the latest one (no later
 * read, conceal or lifecycle recheck), so a recheck that lands on the same member still retires a queued action.
 */
export async function verifyShopViewer(): Promise<{ viewer: string | null; isCurrent: () => boolean } | undefined> {
  const checked = await read();
  if (!checked) return undefined;
  const { viewer: confirmed, generation } = checked;
  return { viewer: confirmed, isCurrent: () => epoch === generation && snapshot.viewer === confirmed };
}
