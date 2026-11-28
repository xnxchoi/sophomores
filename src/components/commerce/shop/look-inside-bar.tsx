"use client";

import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { GeistMono } from "geist/font/mono";
import { cn } from "@/lib/utils";
import { Button } from "@/components/core/Button";

/**
 * Their control bar while a book is open (LookInsideControlBar, 06w9:8661-8996): "[ < ]", the spread, "[ > ]" and
 * "[ X ]"; across the width on the home, under the book (left of the details) in the details. Set in Geist Mono (owner,
 * 26 Nov: "The book's page turn bar should use Geist Mono"). It stands 16 px above the site frame's foot (--frame-bottom, or the
 * phone bar's row) and starts right of the floating Help pill, which sits in that corner (owner, 27 Nov: the bar had gone
 * under the frame).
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

export function LookInsideBar({ shown, wide, page, leaves, labels, highlighter, magnifier, onBack, onForward, onClose }: { shown: boolean; wide: boolean; page: number; leaves: number;
  labels: { previousPage: string; nextPage: string; closeBook: string; highlighter: string; pinkHighlighter: string; yellowHighlighter: string };
  /** The highlighter swatches (theirs, LookInsideControlBar__HighlighterSwatch): the colour in hand, or none. */
  highlighter?: { active: string | null; onPick: (color: string) => void };
  /** The magnifier toggle (theirs, before the swatches): its state, its toggle and its two names. */
  magnifier?: { active: boolean; onToggle: () => void; on: string; off: string };
  onBack: () => void; onForward: () => void; onClose: () => void }) {
  const left = Math.max(1, 2 * page - 1), right = Math.min(2 * leaves, 2 * page);
  return <div data-look-inside-bar aria-hidden={!shown} inert={!shown}
    className={cn(GeistMono.className, "fixed bottom-[calc(var(--frame-bottom,0px)+1rem)] left-[calc(1rem+2.75rem+0.5rem)] z-30 flex h-9 items-center justify-between text-xs uppercase tracking-[-0.02em] transition-opacity duration-300 pointer-coarse:h-11 max-[900px]:bottom-[calc(max(var(--bar-target,42px),var(--frame-bottom,0px))+env(safe-area-inset-bottom)+0.75rem)] max-[900px]:h-11",
      wide ? "right-4" : "right-[calc(40%+16px)] max-[900px]:right-4", shown ? "opacity-100" : "pointer-events-none opacity-0")}>
    <Button variant="bare" type="button" aria-label={labels.previousPage} disabled={page <= 0} onClick={(event) => { event.stopPropagation(); onBack(); }}
      className="group/focus min-h-9 px-2 transition-opacity hover:opacity-70 disabled:opacity-30 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11"><FocusShape>[ &lt; ]</FocusShape></Button>
    <span className="tabular-nums">{page <= 0 ? "" : left === right ? left : left + "–" + right}</span>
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
  </div>;
}
