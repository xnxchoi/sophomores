import { useEffect, useRef, useCallback } from "react";
import { sceneFolios, type SceneHub } from "./stripe-scene";
import { isFolio, spreadFolio, spreadOfFolio } from "./_shared/folios";

type Book = { id: string; href: string; pages?: string[]; pageCount?: number; romanCount?: number };
type Look = { open: boolean; home: boolean; homeIndex: number | null; page: number; setPage: (page: number) => void; openInDetail: () => void };
type DeepLinkHub = { bookOpenTransitionLiveRef?: { current: { active?: boolean } }; canvasShiftAnimatingUntilRef?: { current: number };
  detailBookAtRest?: (index: number) => boolean };

/** Page turns come in bursts (hold-to-repeat every 50 ms, J/K, drags): the address follows once they pause. Safari also
 * refuses more than ~100 history writes in 30 s, and each write re-syncs Next's pathname for whatever reads it. */
const WRITE_MS = 200;
/** How long a deep link waits for its book to settle in the details before it opens anyway (theirs: 10 s). */
const SETTLE_MS = 10000;

const replace = (path: string) => { try { window.history.replaceState(null, "", path); } catch { /* the browser's history cap */ } };

/**
 * stripe.press's reading address (factory-92209 `O`, 160-178, and `f`, 78-90; FEATURE_INDEX reading rows 37-38).
 * Theirs is /book/<slug>/page/<folio>. Our products have no slug (the product record exposes only its ID, which is
 * already the product address /shop/products/<id>), so ours is /shop/products/<id>/page/<folio> (route:
 * app/(site)/shop/products/[id]/page/[folio]).
 * - While a book's pages are open, its address carries the spread's folio, replaced in place (native replaceState,
 *   which Next keeps its router in sync with: next/dist/docs linking-and-navigating, "Native History API").
 * - Closing puts back the address it opened from: the product's in its details, the shop's on the home.
 * - Only while the shop holds the address: the details, the reading scroll and the cart write it too, so a path that is
 *   neither the base nor one of ours is left alone (theirs skips while the cart owns the path).
 * - A direct load opens the details (the product page does that), waits for the book to settle (theirs: at rest, no
 *   transition, the canvas shift done, at most 10 s), then opens its pages on the folio's spread. Without WebGL, or with a
 *   folio this book doesn't have, the address goes back to the product's.
 * Returns the open spread's address, for the reading bar's copy link.
 */
export function useReadingAddress({ hub, look, detailOpen, books, initialOpen, initialFolio, noWebgl }: { hub: SceneHub; look: Look;
  detailOpen: number | null; books: Book[]; initialOpen?: string; initialFolio?: string; noWebgl: boolean }) {
  const index = look.home ? look.homeIndex : detailOpen;
  const book = look.open && index != null ? books[index] : undefined;
  const address = book ? book.href + "/page/" + spreadFolio(sceneFolios(book.pages, book.pageCount, book.romanCount), look.page) : null;

  const owner = useRef<{ base: string; prefix: string } | null>(null), timer = useRef(0);
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!book || address == null) {
      const was = owner.current;
      owner.current = null;
      if (was && window.location.pathname.startsWith(was.prefix)) replace(was.base);
      return;
    }
    const prefix = book.href + "/page/";
    if (owner.current?.prefix !== prefix) owner.current = { base: look.home ? window.location.pathname : book.href, prefix };
    const { base } = owner.current;
    timer.current = window.setTimeout(() => {
      const path = window.location.pathname;
      if ((path === base || path.startsWith(prefix)) && path !== address) replace(address);
    }, WRITE_MS);
  }, [address]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Puts the reading's base back at once, before a caller that saves the current address (the C key's cart push) reads
  // it: the effect above would do it only after the closing render, by when the cart had saved the spread's address.
  const settle = useCallback(() => {
    window.clearTimeout(timer.current);
    const was = owner.current;
    owner.current = null;
    if (was && window.location.pathname.startsWith(was.prefix)) replace(was.base);
  }, []);

  const live = useRef({ look, detailOpen });
  useEffect(() => { live.current = { look, detailOpen }; });
  const pending = useRef(initialOpen && initialFolio ? { id: initialOpen, folio: initialFolio.toLowerCase() } : null);
  useEffect(() => {
    const want = pending.current;
    if (!want || detailOpen == null) return;
    // Cleared only once it settles one way or the other: a strict-mode remount re-runs this and must find it again.
    const done = () => { pending.current = null; };
    const at = books.findIndex((entry) => entry.id === want.id), target = books[at];
    if (!target || at !== detailOpen) { done(); return; }
    const back = () => { if (window.location.pathname.startsWith(target.href + "/page/")) replace(target.href); };
    const folios = sceneFolios(target.pages, target.pageCount, target.romanCount);
    const found = noWebgl || !isFolio(want.folio) ? null : spreadOfFolio(folios, want.folio);
    if (found == null) { done(); back(); return; }
    const spread = Math.min(Math.ceil(folios.lastFolio / 2), Math.max(0, found));
    const scene = hub as unknown as DeepLinkHub, start = performance.now();
    let frame = 0, taken = false;
    // The visitor scrolling first takes over, as theirs gives up on wheel or touch input.
    const take = () => { taken = true; };
    const stop = () => { cancelAnimationFrame(frame); window.removeEventListener("wheel", take); window.removeEventListener("touchmove", take); };
    const step = () => {
      if (taken || live.current.detailOpen !== at) { stop(); done(); back(); return; }
      const now = performance.now();
      const ready = !scene.bookOpenTransitionLiveRef?.current.active && now >= (scene.canvasShiftAnimatingUntilRef?.current ?? 0)
        && (scene.detailBookAtRest?.(at) ?? true);
      if (!ready && now - start < SETTLE_MS) { frame = requestAnimationFrame(step); return; }
      stop(); done();
      live.current.look.setPage(spread); live.current.look.openInDetail();
    };
    window.addEventListener("wheel", take, { passive: true }); window.addEventListener("touchmove", take, { passive: true });
    frame = requestAnimationFrame(step);
    return stop;
  }, [detailOpen, noWebgl]);   // eslint-disable-line react-hooks/exhaustive-deps

  return { address, settle };
}
