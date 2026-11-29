"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import { Button } from "@/components/core/Button";
import { spreadLabel, type Folios } from "./_shared/folios";

/**
 * Their control bar while a book is open (LookInsideControlBar, 06w9:8661-8996): "[ < ]", the spread, "[ > ]" and
 * "[ X ]"; across the width on the home, under the book (left of the details) in the details. Set in Geist Mono (owner,
 * 26 Nov: "The book's page turn bar should use Geist Mono"). It stands 16 px above the site frame's foot (--frame-bottom, or the
 * phone bar's row) and starts right of the floating Help pill, which sits in that corner (owner, 27 Nov: the bar had gone
 * under the frame).
 *
 * While it is up, their measurement loop (LookInsideControlBar, 06w9:8685-8710, `detail.controlBar`) moves it with the
 * page each frame. From 900 px it follows the details' praise as that scrolls in: their eased praise exit (rate 24/s,
 * steps capped at 50 ms), smoothstepped, lifts the bar by up to (2.6 + 32 / canvas) / 2 × the canvas height, and the bar
 * leaves once that is a third of the way. Below 900 px it stays put and fades over the first 300 px the visitor scrolls
 * down (counted from where their own wheel, touch or keyboard scrolling began, so the shop's own scrolling never fades
 * it), and leaves at nothing.
 */
/**
 * Their magnifier glyph (pages__FloatingMagnifier and LookInsideControlBar__MagnifierGlyph): on, the lens grows 1.35×,
 * the cross turns to an × and the handle goes; pointing at it does the lens and handle part.
 */
export function MagnifierGlyph({ active, className }: { active: boolean; className?: string }) {
  return <svg viewBox="0 0 18 18" fill="none" aria-hidden="true" className={cn("overflow-visible", className)}>
    <g className={cn("origin-[0px_0px] transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover/mag:scale-[1.35]", active && "scale-[1.35]")}>
      <path d="M6.31 12.78C9.66 12.78 12.37 10.07 12.37 6.72C12.37 3.37 9.66 0.66 6.31 0.66C2.96 0.66 0.25 3.37 0.25 6.72C0.25 10.07 2.96 12.78 6.31 12.78Z" stroke="currentColor" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" />
      <g className={cn("origin-[6.3px_6.85px] transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]", active && "rotate-45 scale-[1.3]")}>
        <path d="M6.29 3.08V10.63" stroke="currentColor" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d="M2.51 6.85H10.06" stroke="currentColor" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </g>
    </g>
    <path d="M17.07 17.45L10.6 11.04" stroke="currentColor" strokeWidth="1.2" strokeMiterlimit="10" strokeLinecap="round"
      className={cn("origin-[10.6px_11.04px] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] group-hover/mag:scale-0 group-hover/mag:opacity-0", active && "scale-0 opacity-0")} />
  </svg>;
}

/** Their highlighter inks (module 47525 `u`, the swatch's body colour). */
const INKS = [{ id: "pink", body: "#ff5fa8" }, { id: "yellow", body: "#f4e400" }] as const;

/**
 * Their copy-link button inside the spread readout (LookInsideControlBar__LinkButton, F: 06w9 pretty 8705-8745): the link
 * glyph writes the spread's address to the clipboard and turns to a check for 2 s; pointing at it shows the tooltip
 * above it (theirs: "Copy a link to this page spread"), hidden while it shows the check. Ours copies the address the
 * reading address hook computed (theirs copies location.href) and shows the check only once the write succeeded.
 */
function CopySpreadLink({ href, copy, copied: done }: { href: string; copy: string; copied: string }) {
  const [copied, setCopied] = useState(false), timer = useRef(0);
  // The Clipboard API covers every origin we serve (https, and localhost previews); where it's missing (a page off a
  // secure origin) the button shows disabled from the start rather than failing after a click (owner, 29 Nov).
  const [canCopy, setCanCopy] = useState(true);
  useEffect(() => { setCanCopy(window.isSecureContext && typeof navigator.clipboard?.writeText === "function"); }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return <Button variant="bare" type="button" aria-label={copied ? done : copy} disabled={!canCopy}
    onClick={(event) => {
      event.stopPropagation();
      const url = new URL(href, window.location.origin).href;
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true); window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), 2000);
      }, () => undefined);
    }}
    className="group/focus group/link relative mx-1 flex min-h-9 items-center justify-center disabled:opacity-30 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11">
    {/* The hover fade sits on the glyph, so the tooltip (a child of the button) keeps its full strength. */}
    <FocusShape className="transition-opacity group-hover/link:opacity-70">{copied
      ? <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="relative top-px block size-3"><path d="M2 8.5L6 12.5L14 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      : <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="relative top-px block size-3">
        <path d="M6.5 9.5L9.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8.5 10.5L7 12C5.9 13.1 4.1 13.1 3 12V12C1.9 10.9 1.9 9.1 3 8L4.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M7.5 5.5L9 4C10.1 2.9 11.9 2.9 13 4V4C14.1 5.1 14.1 6.9 13 8L11.5 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>}</FocusShape>
    {!copied && <span aria-hidden="true"
      className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-sm bg-foreground/90 px-2.5 py-1 text-[10px] normal-case tracking-[0.02em] text-background opacity-0 transition-opacity duration-150 group-hover/link:opacity-100 pointer-coarse:hidden">{copy}</span>}
  </Button>;
}

export function LookInsideBar({ shown, wide, page, leaves, folios, link, labels, highlighter, magnifier, measure, onBack, onForward, onClose }: { shown: boolean; wide: boolean; page: number; leaves: number;
  /** The open book's folios (sceneFolios): the readout prints them, Roman for the front matter, as theirs (`x`). */
  folios: Folios;
  /** The open spread's address (use-reading-address.tsx), which the copy link writes; null while none is open. */
  link: string | null;
  labels: { previousPage: string; nextPage: string; closeBook: string; highlighter: string; pinkHighlighter: string; yellowHighlighter: string;
    copySpreadLink: string; spreadLinkCopied: string };
  /** The highlighter swatches (theirs, LookInsideControlBar__HighlighterSwatch): the colour in hand, or none. */
  highlighter?: { active: string | null; onPick: (color: string) => void };
  /** The magnifier toggle (theirs, before the swatches): its state, its toggle and its two names. */
  magnifier?: { active: boolean; onToggle: () => void; on: string; off: string };
  /** What the scroll loop reads each frame: the details' praise exit (their detailPraiseExitProgressLiveRef; 0 on the
   * home) and the scene canvas's height in px (their viewportScroll `$`). */
  measure?: { exit: () => number; canvasHeight: () => number };
  onBack: () => void; onForward: () => void; onClose: () => void }) {
  // Their readout split (oM: /–|, /): the first folio, the separator (read, not shown), the link, the second.
  const spread = page <= 0 ? "" : spreadLabel(folios, page), cut = /–|, /.exec(spread);
  const first = cut ? spread.slice(0, cut.index) : spread, second = cut ? spread.slice(cut.index + cut[0].length) : "";
  const morph = useScrollMorph(shown, measure);
  const up = shown && !morph.hidden;
  return <div ref={morph.bar} data-look-inside-bar aria-hidden={!up} inert={!up}
    className={cn(GeistMono.className, "fixed bottom-[calc(var(--frame-bottom,0px)+1rem)] left-[calc(1rem+2.75rem+0.5rem)] z-30 h-9 text-xs uppercase tracking-[-0.02em] transition-opacity duration-300 pointer-coarse:h-11 max-[900px]:bottom-[calc(max(var(--bar-target,42px),var(--frame-bottom,0px))+env(safe-area-inset-bottom)+0.75rem)] max-[900px]:h-11",
      wide ? "right-4" : "right-[calc(40%+16px)] max-[900px]:right-4", up ? "opacity-100" : "pointer-events-none opacity-0")}>
    {/* The row carries the phone's scroll fade (their BarInner opacity); the bar's own fade is the 300 ms one above. */}
    <div ref={morph.row} className="flex size-full items-center justify-between">
    <Button variant="bare" type="button" aria-label={labels.previousPage} disabled={page <= 0} onClick={(event) => { event.stopPropagation(); onBack(); }}
      className="group/focus min-h-9 px-2 transition-opacity hover:opacity-70 disabled:opacity-30 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11"><FocusShape>[ &lt; ]</FocusShape></Button>
    <span data-readout="spread" className="flex items-center normal-case tabular-nums">
      {first}{cut && first && second && <span className="sr-only">{cut[0]}</span>}
      {link && page > 0 && <CopySpreadLink href={link} copy={labels.copySpreadLink} copied={labels.spreadLinkCopied} />}
      {second}
    </span>
    <div className="flex items-center gap-2">
      {magnifier && <Button variant="bare" type="button" aria-pressed={magnifier.active} aria-label={magnifier.active ? magnifier.off : magnifier.on}
        onClick={(event) => { event.stopPropagation(); magnifier.onToggle(); }}
        className="group/focus group/mag flex min-h-9 items-center px-2 transition-opacity hover:opacity-70 pointer-coarse:hidden max-[900px]:hidden">
        <FocusShape><MagnifierGlyph active={magnifier.active} className="block size-[15px]" /></FocusShape>
      </Button>}
      {/* Two halves of one square (theirs): filled with the ink until picked; picked shows the outline struck through. */}
      {highlighter && <div role="group" aria-label={labels.highlighter} className="flex items-center">
        {INKS.map((ink, index) => {
          const picked = highlighter.active === ink.id;
          return <Button key={ink.id} variant="bare" type="button" aria-pressed={picked}
            aria-label={ink.id === "pink" ? labels.pinkHighlighter : labels.yellowHighlighter}
            onClick={(event) => { event.stopPropagation(); highlighter.onPick(ink.id); }}
            className={cn("group/focus flex min-h-9 items-center transition-opacity hover:opacity-70 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11",
              index === 0 ? "pl-2" : "pr-2")}>
            <FocusShape><svg viewBox="0 0 14.35 14.95" aria-hidden="true" className="block size-3.5" style={{ color: ink.body }}>
              <rect x={index === 0 ? 0.6 : 0} y="0.6" width="13.75" height="13.75" stroke="currentColor" strokeWidth="1.2" fill={picked ? "none" : "currentColor"} />
              {picked && <line x1={index === 0 ? 0.6 : 0} y1="14.35" x2={(index === 0 ? 0.6 : 0) + 13.75} y2="0.6" stroke="#e5322d" strokeWidth="1.2" strokeLinecap="round" />}
            </svg></FocusShape>
          </Button>;
        })}
      </div>}
      <Button variant="bare" type="button" aria-label={labels.nextPage} disabled={page >= leaves} onClick={(event) => { event.stopPropagation(); onForward(); }}
        className="group/focus min-h-9 px-2 transition-opacity hover:opacity-70 disabled:opacity-30 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11"><FocusShape>[ &gt; ]</FocusShape></Button>
      <Button variant="bare" type="button" aria-label={labels.closeBook} onClick={(event) => { event.stopPropagation(); onClose(); }}
        className="group/focus min-h-9 px-2 transition-opacity hover:opacity-70 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11"><FocusShape>[ X ]</FocusShape></Button>
    </div>
    </div>
  </div>;
}

/** Their bar's rAF loop (see LookInsideBar): writes the lift and the phone fade straight to the bar and its row, and
 * reports only whether the bar has left (their `S > 0 && E > 0`), so React renders once per change, not per frame. */
function useScrollMorph(shown: boolean, measure?: { exit: () => number; canvasHeight: () => number }) {
  const bar = useRef<HTMLDivElement>(null), row = useRef<HTMLDivElement>(null), live = useRef(measure);
  const [hidden, setHidden] = useState(false);
  useLayoutEffect(() => { live.current = measure; });
  useEffect(() => {
    const outer = bar.current, inner = row.current;
    if (!shown || !outer || !inner) return;
    let frame = 0, last = 0, eased = 0, base = window.scrollY, scrolled = false, gone: boolean | null = null;
    const own = () => { scrolled = true; };
    // A narrow desktop window scrolls by keyboard too; those keys are the visitor's own scrolling as much as a wheel is.
    const ownKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key)) scrolled = true;
    };
    const leave = (next: boolean) => { if (next !== gone) { gone = next; setHidden(next); } };
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const exit = live.current?.exit() ?? 0;
      if (window.innerWidth <= 900) {
        eased = exit;
        if (!scrolled) base = window.scrollY;
        const fade = Math.max(0, 1 - Math.max(0, window.scrollY - base) / 300);
        outer.style.transform = ""; inner.style.opacity = String(fade);
        leave(fade <= 0);
      } else {
        inner.style.opacity = "";
        eased += (exit - eased) * (1 - Math.exp(-24 * dt));
        const a = Math.min(1, Math.max(0, eased)), lift = a * a * (3 - 2 * a);
        const height = live.current?.canvasHeight() || window.innerHeight, travel = (2 + 32 / height + 0.6) / 2 * height;
        outer.style.transform = lift > 0 ? "translateY(" + -lift * travel + "px)" : "";
        leave(1 - 3 * lift <= 0);
      }
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener("wheel", own, { passive: true });
    window.addEventListener("touchmove", own, { passive: true });
    window.addEventListener("keydown", ownKey);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", own); window.removeEventListener("touchmove", own); window.removeEventListener("keydown", ownKey);
      outer.style.transform = ""; inner.style.opacity = "";
    };
  }, [shown]);
  return { bar, row, hidden: shown && hidden };
}
