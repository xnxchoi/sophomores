"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { DISCOVER } from "@/components/shell/header-panels";

/**
 * The bottom-left site menu, ported from stripe.press's BookmarkPanel (capture 06w9880t9_kp9.js, factory 43181, component
 * `o4` at 9343-9622, styles 9032-9333; readable copy in _reference/stripe-press-src/components/BookmarkPanel). A 30 px strip
 * at the bottom left; pointing at it (mouse), tapping it (touch) or its toggle (keyboard) raises the lists behind it:
 * every product A–Z, the shop's sections, and the site's other pages. One size and one case for every row (11 px,
 * uppercase, −0.02 em); a row inverts on hover and focus. Theirs also carries an audiobook transport in the strip and a
 * play cell per title; none of our products has audio yet, so both are left out until one does.
 */
export type SiteMenuEntry = { id: string; label: string; href: string; onSelect?: () => void; current?: boolean };

/** Their frame height: 61 px of heads and strip, one 25 px band per title, 10 px under (oI, 06w9:1934). */
const ROW_PX = 25;

/** A plain primary click; a modified click (new tab, etc.) keeps the link's own behaviour (their o1). */
const plainClick = (event: ReactMouseEvent) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0);
/** Library order (their oP): A–Z ignoring a leading "The", "An" or "A". */
const sortKey = (label: string) => label.replace(/^(the|an|a)\s+/i, "");

export function SiteMenu({ hidden, products, sections, labels }: {
  hidden: boolean;
  products: SiteMenuEntry[]; sections: SiteMenuEntry[];
  labels: { menu: string; toggle: string; products: string; sections: string; pages: string };
}) {
  const [open, setOpen] = useState(false);
  // The site's other pages: the header's Discover rows (header-panels.tsx), in the header's own words.
  const rowT = useTranslations("Customer.panelRows");
  const pages: SiteMenuEntry[] = DISCOVER.map((row) => ({ id: row.href, label: rowT(row.title), href: row.href }));
  const frame = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  /** The element that opened the menu from the keyboard; Escape returns focus there. */
  const opener = useRef<HTMLElement | null>(null);
  const tap = useRef<{ id: number; x: number; y: number } | null>(null);
  const pressing = useRef(false);
  const touched = useRef(false);
  const library = [...products].sort((a, b) => sortKey(a.label).localeCompare(sortKey(b.label), undefined, { sensitivity: "base" }));

  useEffect(() => { if (!open) opener.current = null; }, [open]);
  useEffect(() => { if (hidden) setOpen(false); }, [hidden]);
  // Touch: a press anywhere outside the open menu closes it (a mouse closes it by leaving instead).
  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => { if (event.pointerType !== "mouse" && !frame.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", down, { passive: true });
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);

  /** Opened from the keyboard: focus the current product's row, or the first. */
  const openFromKeyboard = () => {
    opener.current = toggle.current;
    setOpen(true);
    requestAnimationFrame(() => {
      const row = frame.current?.querySelector<HTMLElement>("[aria-current=\"true\"]") ?? frame.current?.querySelector<HTMLElement>("[data-menu-row]");
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest" });
    });
  };
  /** Every row: close, act, then leave focus somewhere sensible (their j). */
  const select = (entry: SiteMenuEntry, event: ReactMouseEvent) => {
    if (!entry.onSelect || !plainClick(event)) { setOpen(false); return; }
    event.preventDefault();
    const fromKeyboard = opener.current != null;
    setOpen(false);
    entry.onSelect();
    if (touched.current && frame.current?.contains(document.activeElement)) (document.activeElement as HTMLElement | null)?.blur();
    if (fromKeyboard) toggle.current?.focus({ preventScroll: true });
  };
  const keys = (event: ReactKeyboardEvent<HTMLElement>) => {
    touched.current = false;
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault(); event.stopPropagation();
      const back = opener.current;
      setOpen(false);
      if (back?.isConnected) back.focus({ preventScroll: true }); else (document.activeElement as HTMLElement | null)?.blur();
      return;
    }
    // Opened from the keyboard, Tab cycles inside the menu.
    if (event.key !== "Tab" || !opener.current || !frame.current) return;
    const stops = Array.from(frame.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"))
      .filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
    if (!stops.length) return;
    event.preventDefault();
    const at = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[at === -1 ? 0 : (at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length];
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
  };

  const rows = open ? 0 : -1;
  return <nav ref={frame} id="shop-site-menu" aria-label={labels.menu} hidden={hidden} data-site-menu={open ? "open" : "closed"}
    style={{ "--menu-h": `${61 + library.length * ROW_PX + 10}px` } as CSSProperties}
    onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(true); }}
    onPointerLeave={(event) => { if (event.pointerType === "mouse") setOpen(false); }}
    onPointerDownCapture={(event) => {
      touched.current = event.pointerType !== "mouse";
      pressing.current = true;
      const up = () => { pressing.current = false; window.removeEventListener("pointerup", up, true); window.removeEventListener("pointercancel", up, true); };
      window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
    }}
    // Focus entering the lists opens the menu; focus leaving it (not mid-press) closes it.
    onFocusCapture={(event) => { if (!(event.target as HTMLElement).closest("[data-menu-strip]")) setOpen(true); }}
    onBlurCapture={(event) => { if (!pressing.current && !event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false); }}
    onKeyDown={keys}
    className={cn("pointer-events-none fixed bottom-[-6px] left-[9px] flex h-[min(var(--menu-h),78vh)] w-[min(720px,calc(94vw-9px))] flex-col text-[11px] uppercase tracking-[-0.02em] text-foreground",
      "max-[899px]:bottom-0 max-[899px]:left-0 max-[899px]:h-[56vh] max-[899px]:w-screen",
      open ? "z-30" : "z-20")}>
    <div id="shop-site-menu-lists" className={cn("relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[8px] bg-background transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
      open ? "pointer-events-auto translate-y-0" : "pointer-events-none translate-y-full")}>
      <div className="grid min-h-0 flex-1 grid-cols-[1.35fr_1fr] grid-rows-[minmax(0,1fr)]">
        <MenuColumn heading={labels.products}>
          <div role="list" aria-label={labels.products} className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
            {library.map((entry) => <div role="listitem" key={entry.id}>
              <MenuRow entry={entry} tabIndex={rows} onSelect={select} />
            </div>)}
          </div>
        </MenuColumn>
        <MenuColumn heading={labels.sections}>
          {sections.map((entry) => <MenuRow key={entry.id} entry={entry} tabIndex={rows} onSelect={select} />)}
          {pages.length > 0 && <>
            <div className="mt-[7px] mb-[3px] px-1.5 opacity-50">{labels.pages}</div>
            {pages.map((entry) => <MenuRow key={entry.id} entry={entry} tabIndex={rows} onSelect={select} dim />)}
          </>}
        </MenuColumn>
      </div>
    </div>
    {/* The strip: a tap toggles it (under 8 px of travel, their o6); the full-size toggle under it is the keyboard's and a
        screen reader's. */}
    <div data-menu-strip={open ? "open" : "closed"}
      onPointerDown={(event) => { tap.current = event.pointerType === "mouse" ? null : { id: event.pointerId, x: event.clientX, y: event.clientY }; }}
      onPointerUp={(event) => {
        const start = tap.current; tap.current = null;
        if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
        setOpen((value) => !value);
      }}
      onPointerCancel={() => { tap.current = null; }}
      className={cn("pointer-events-auto relative z-[1] flex h-[30px] shrink-0 basis-[30px] items-center gap-3 border-t bg-background pt-0 pr-2.5 pb-2 pl-1.5 transition-[border-radius,border-color] duration-200 ease-[ease]",
        "pointer-coarse:h-11 pointer-coarse:basis-11 max-[899px]:pl-[15px]",
        open ? "rounded-none border-foreground/50" : "rounded-t-[8px] border-transparent")}>
      <button ref={toggle} type="button" aria-label={labels.toggle} aria-expanded={open} aria-controls="shop-site-menu-lists"
        onClick={(event) => { if (event.detail === 0) { if (open) setOpen(false); else openFromKeyboard(); } }}
        className="pointer-events-none absolute inset-0 z-[2] m-0 border-0 bg-transparent p-0 text-inherit outline-none focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-current" />
      <span aria-hidden="true" className="pointer-events-none">[ {labels.menu} ]</span>
    </div>
  </nav>;
}

function MenuColumn({ heading, children }: { heading: string; children: ReactNode }) {
  return <section className="flex min-h-0 min-w-0 flex-col border-r border-foreground/50 pt-2 pb-2.5 last:border-r-0">
    <h2 className="m-0 mb-[5px] border-b border-foreground/50 px-1.5 pb-1 [font:inherit] opacity-70">{heading}</h2>
    {children}
  </section>;
}

/** One row (their BookmarkPanel__Row): a link with its band, inverted on hover and keyboard focus. */
function MenuRow({ entry, tabIndex, onSelect, dim = false }: { entry: SiteMenuEntry; tabIndex: number; dim?: boolean;
  onSelect: (entry: SiteMenuEntry, event: ReactMouseEvent) => void }) {
  return <a href={entry.href} tabIndex={tabIndex} data-menu-row aria-current={entry.current ? "true" : undefined}
    onClick={(event) => onSelect(entry, event)}
    className={cn("box-border block w-full overflow-hidden border-b border-dotted border-foreground/50 px-1.5 pt-1.5 pb-[5px] text-left leading-[1.18] text-ellipsis whitespace-nowrap text-inherit no-underline outline-none",
      "hover:bg-foreground hover:text-background focus-visible:bg-foreground focus-visible:text-background", dim && "opacity-[0.78]")}>
    {entry.label}
  </a>;
}
