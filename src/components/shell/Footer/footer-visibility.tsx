"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useInView, useIsPresent } from "motion/react";
import { create } from "zustand";
import { useMenu, useRPStore } from "@/providers/RP_Pro";
import { useHostRole } from "@/components/shell/shop-host";

/**
 * Where the site footer shows, ported from The Hideaway's footer visibility (its
 * `components/Shells/Footer/footer-visibility.ts` and `LegalFooterGate`). A layout can't read the pathname on
 * the server, so a client gate wraps the server-rendered footer (Next 16: `usePathname`).
 *
 * The Hideaway hid the footer on sign-in, account, reading, checkout and ticket routes. Here every commercial
 * page keeps it, along with the front page (owner, 19 Nov: "anything that is commercial needs to display the
 * footer. and, of course, the very front-page of the site as well"): it carries the seller disclosure.
 * The Hideaway's page override hook isn't ported: no page here needs one.
 */
export const FOOTER_HIDDEN_PATTERNS: ReadonlyArray<RegExp> = [
  /^\/the-team(\/|$)/,
  // The account pages, except the purchase step (account/continue), which is commerce and keeps the footer.
  /^\/account(?!\/continue(\/|$))(\/|$)/,
  // The account home and settings; order history is commercial and keeps the footer.
  /^\/me$/,
  /^\/me\/settings(\/|$)/,
  // A single essay; the archive and the paged listing (/essays/in, /essays/in/N) keep it.
  /^\/essays\/(?!in$)[^/]+$/
];

/**
 * Where the footer sits in the page's flow, straight after it: no pinned footer, no cover sliding off it, no tuck under
 * the page's end. Sign-in (owner, 29 Nov: "this should all be visible, even in the mobile, without having to scroll
 * down. So no scrolls"): the header, the sign-in and the footer with the seller facts fill one screen together.
 */
export const FOOTER_IN_FLOW_PATTERNS: ReadonlyArray<RegExp> = [/^\/sign-in(\/|$)/];

export function pathFooterInFlow(pathname: string): boolean {
  return FOOTER_IN_FLOW_PATTERNS.some((pattern) => pattern.test(pathname));
}

/** Pages with no footer on any host, even where every other page has one (owner, 30 Nov: "Team page should NOT have
 * the footer"). */
export const FOOTERLESS_EVERYWHERE: ReadonlyArray<RegExp> = [/^\/the-team(\/|$)/];

/**
 * Whether this page goes without the footer. Owner, 30 Nov: "the main site does not need the footer now; we should display
 * the footer everywhere on the shop subdomain". So: none on the main host; every page on the shop host; one host showing
 * everything (SHOP_HOST unset) keeps the hidden list above. The team page has none on any host.
 */
export function footerHidden(pathname: string, host: "single" | "shop" | "main"): boolean {
  if (host === "main" || FOOTERLESS_EVERYWHERE.some((pattern) => pattern.test(pathname))) return true;
  return host === "single" && pathHidesFooter(pathname);
}

export function pathHidesFooter(pathname: string): boolean {
  return FOOTER_HIDDEN_PATTERNS.some((pattern) => pattern.test(pathname));
}

/**
 * Whether the pinned footer is showing under the page. The Help pill steps aside while it is, since the footer's
 * strip sits where the pill floats.
 *
 * `pageEnd` is where the page's own content ends, in document pixels (Infinity where no footer shows). From md up the
 * header's scroll scrub stops there, so the scroll that only reveals the footer never changes the header (owner, 21 Nov:
 * "only footer scrolls should not make the header, change"; md and up, 24 Nov). Pages with 50 px or less of their own
 * scroll aren't capped (site-header capHeaderScroll).
 */
export const useFooterReveal = create<{
  revealed: boolean;
  setRevealed: (revealed: boolean) => void;
  pageEnd: number;
  setPageEnd: (pageEnd: number) => void;
}>((set) => ({
  revealed: false,
  setRevealed: (revealed) => set({ revealed }),
  pageEnd: Number.POSITIVE_INFINITY,
  setPageEnd: (pageEnd) => set({ pageEnd })
}));

/**
 * Pages that keep the FXFrame band off (owner, 23 Nov: "Switch it off on certain page", the product page first): its
 * contrast(500%) saturate(1500%) filter turns art under the viewport's foot into red and yellow flames. A count, not
 * a flag: PageCover still writes the band's own on/off for the footer (below), and this sits on top of it, so neither
 * overwrites the other, and an arriving page and a leaving one can both hold it during the curtain.
 */
export const useFXFrameOff = create<{
  held: number;
  hold: () => void;
  release: () => void;
  kept: number;
  keep: () => void;
  letGo: () => void;
}>((set) => ({
  held: 0,
  hold: () => set((state) => ({ held: state.held + 1 })),
  release: () => set((state) => ({ held: Math.max(0, state.held - 1) })),
  kept: 0,
  keep: () => set((state) => ({ kept: state.kept + 1 })),
  letGo: () => set((state) => ({ kept: Math.max(0, state.kept - 1) }))
}));

/**
 * The route's loading screen keeps the band as it is while the next page loads: the leaving page has let go by then
 * and the short loading screen reads as "footer revealed", so without this the band flashed on between two opted-out
 * pages and dipped on the way back to a default one. The arriving page decides, in one fade.
 */
export function FXFrameKeep() {
  const keep = useFXFrameOff((state) => state.keep);
  const letGo = useFXFrameOff((state) => state.letGo);
  useLayoutEffect(() => {
    keep();
    return letGo;
  }, [keep, letGo]);
  return null;
}

/**
 * Drop `<FXFrameOff />` anywhere in a page to keep the band off while the page is mounted. It holds in a layout
 * effect, so the band starts its fade-out in the same commit that mounts the page and never lingers (Review-B P2; the
 * owner accepts the brief filtered moment while it fades). It lets go when the page unmounts (the site swaps a pathname-keyed page, so
 * unmounting is the page's exit), and the next page gets the band back unless it holds it too. Where a presence
 * boundary does wrap a page, it also lets go as that exit starts.
 */
export function FXFrameOff() {
  const isPresent = useIsPresent();
  const hold = useFXFrameOff((state) => state.hold);
  const release = useFXFrameOff((state) => state.release);
  useLayoutEffect(() => {
    if (!isPresent) return;
    hold();
    return release;
  }, [isPresent, hold, release]);
  return null;
}

/**
 * Renders the footer only where it shows. It is pinned under the page, which lifts off it (Osklen study, owner 20
 * Nov: "yes to the pinned footer"; phones too since 29 Nov): CSS `sticky` keeps it at the window's foot while the
 * page, one layer up with its own background, covers it until the page's end scrolls past. Sign-in keeps it in the
 * flow (one screen). This replaces the 19 Nov fade, rise and blur, so the footer never reveals twice. `sticky` keeps
 * working when RPage scales or moves its inner div for the menu; a `fixed` footer would not.
 */
export function FooterGate({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const host = useHostRole();
  if (footerHidden(pathname, host)) return null;
  // In the flow (sign-in): on the page's near-black ground, which also fills the footer's mt-1.5 gap, so the screen
  // reads as one surface. data-footer marks it for the footer's compact phone form (footer-shell, commerce-info).
  if (pathFooterInFlow(pathname)) return <div data-footer="in-flow" className="bg-noir [--footer-ground:var(--noir)]">{children}</div>;
  // Pinned under the page at every width (owner, 29 Nov: "the footer to look on mobile as it does on pc: it should look
  // like the page is sliding and revealing the footer"). It tucks the page's corner radius (--page-radius) under the
  // page's end, so the footer itself shows behind the page's rounded bottom corners and no other colour shows in them.
  // Its own top padding (pt-12) keeps the links' targets 10 px clear of the page. On touch phones the bottom bar's
  // spacer follows the page, so at the very end the footer rises the bar's height above it, with the scroll, no jump;
  // while pinned its foot is under the bar like any content.
  return <div className="sticky bottom-0 z-0 mt-[calc(var(--page-radius)*-1)]">{children}</div>;
}

/**
 * The page's layer above the pinned footer, only where the footer shows. Elsewhere the page renders as it did,
 * with no stacking context, so in-page overlays such as /team's profile dialogs (z-99/100) still rise above the
 * header and the canvas. Without `isolate` on the page, the cover (z-1) and the footer (z-0) stack in the root
 * context: under the shared canvas (z-1, later in the document) and the header (z-2), as the page did before.
 *
 * The cover ends with a marker: once the marker is in the window, the page's end has risen past the window's
 * foot and the footer shows. Then the FXFrame band turns off, as The Hideaway's DayNNight turns it off, so its
 * contrast filter doesn't distort the footer's small print. A page that is leaving (its curtain still running)
 * doesn't write: only the arriving page owns the flag.
 */
export function PageCover({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const host = useHostRole();
  // The page's inset (globals.css --page-inset) follows the frame: 0 while the frame is fullscreen.
  const fullscreen = useMenu((state) => state.fullscreen);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-frame-fullscreen", fullscreen);
  }, [fullscreen]);
  // Matches FooterGate.
  if (footerHidden(pathname, host)) return <FooterlessPage>{children}</FooterlessPage>;
  if (pathFooterInFlow(pathname)) return <InFlowPage>{children}</InFlowPage>;
  return <CoveredPage>{children}</CoveredPage>;
}

/**
 * A page with the footer in its flow (sign-in). The footer is always on screen, so the band stays off and the pill steps
 * aside, as on a covered page with its footer revealed. The page takes the screen's height less everything else in
 * the document (the footer, the bottom bar's room), measured, so the page and the footer fill one screen exactly and
 * nothing scrolls. It is a flex column, so the page's own main can grow into the space (flex-1) and centre its block.
 */
function InFlowPage({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent();
  const setFXFrameVisibility = useRPStore((state) => state.setFXFrameVisibility);
  const setRevealed = useFooterReveal((state) => state.setRevealed);
  const setPageEnd = useFooterReveal((state) => state.setPageEnd);
  useEffect(() => {
    if (!isPresent) return;
    setFXFrameVisibility(false);
    setRevealed(true);
    setPageEnd(Number.POSITIVE_INFINITY);
  }, [isPresent, setFXFrameVisibility, setRevealed, setPageEnd]);
  const page = useRef<HTMLDivElement>(null);
  const [rest, setRest] = useState(0);
  useEffect(() => {
    const node = page.current;
    if (!isPresent || !node) return;
    // Everything but this page: the document's height less the page's own. Stable once the page fills the rest, since
    // the document is then exactly one screen and the difference stays the same.
    const measure = () => {
      const others = Math.max(0, document.documentElement.scrollHeight - node.offsetHeight);
      setRest((current) => (current === others ? current : others));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [isPresent]);
  return (
    // The same data-footer mark as FooterGate's wrapper, here an ancestor of the page's own main (Review-B, 29 Nov: the
    // page's in-data-[footer=in-flow] rules never reached through FooterGate, a sibling), so sign-in can drop its own
    // full-screen height inside this frame.
    <div
      ref={page}
      data-footer="in-flow"
      data-themed="background-color"
      className="relative z-1 mx-page-inset flex flex-col bg-noir"
      style={{ minHeight: `calc(100svh - ${rest}px)` }}
    >
      {children}
    </div>
  );
}

/** No footer here: the band stays on and the pill may show. */
function FooterlessPage({ children }: { children: ReactNode }) {
  const isPresent = useIsPresent();
  const setFXFrameVisibility = useRPStore((state) => state.setFXFrameVisibility);
  const setRevealed = useFooterReveal((state) => state.setRevealed);
  const setPageEnd = useFooterReveal((state) => state.setPageEnd);
  useEffect(() => {
    if (!isPresent) return;
    setFXFrameVisibility(true);
    setRevealed(false);
    setPageEnd(Number.POSITIVE_INFINITY);
  }, [isPresent, setFXFrameVisibility, setRevealed, setPageEnd]);
  // The same side inset as a covered page, so content width doesn't jump between pages with and without the footer.
  return <div className="mx-page-inset">{children}</div>;
}

function CoveredPage({ children }: { children: ReactNode }) {
  const end = useRef<HTMLDivElement>(null);
  const revealed = useInView(end);
  const isPresent = useIsPresent();
  const setFXFrameVisibility = useRPStore((state) => state.setFXFrameVisibility);
  const setRevealed = useFooterReveal((state) => state.setRevealed);
  const setPageEnd = useFooterReveal((state) => state.setPageEnd);
  useEffect(() => {
    if (!isPresent) return;
    setFXFrameVisibility(!revealed);
    setRevealed(revealed);
  }, [isPresent, revealed, setFXFrameVisibility, setRevealed]);
  // The page's end in document pixels, re-measured whenever the page's height changes (content loading, reflow on
  // resize). Its position above the end doesn't move, so a size observer is enough. Layout offsets, not the
  // bounding box: an arriving page can still be moved or scaled by the curtain or RPage when it first measures,
  // and offsets ignore transforms.
  const cover = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const page = cover.current;
    const marker = end.current;
    if (!isPresent || !page || !marker) return;
    const measure = () => {
      let top = 0;
      for (let node: HTMLElement | null = marker; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
      setPageEnd(top);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => observer.disconnect();
  }, [isPresent, setPageEnd]);
  return (
    // Rounded bottom corners (owner, 21 Nov: "And rounded corners it is"; 26 Nov: "It needs to be rounded wider so that it
    // doesn't look awkward"). --page-radius is the owner's 28 px (27 Nov), now that the
    // page edge meets the frame's window. The page runs under the side rails, so the arc enters from behind
    // the frame. A clip at the rails would also cut the shop's fixed scene and controls. Phones round it too, now that
    // the footer is pinned there as well (owner, 29 Nov). overflow-clip keeps a page's own full-width background (such as /shop's) inside
    // the rounding; unlike overflow-hidden it isn't a scroll container, so sticky children still work. No shadow (owner,
    // 28 Nov: "drop the shadow, keep the gap"): it showed as a grey band in the footer's mt-1.5 gap on phones.
    <div ref={cover} data-themed="background-color" className="relative z-1 mx-page-inset overflow-clip rounded-b-page bg-background">
      {children}
      <div ref={end} aria-hidden="true" />
    </div>
  );
}
