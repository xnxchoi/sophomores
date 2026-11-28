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
/** Their highlighter inks (module 47525 `u`, the swatch's body colour). */
const INKS = [{ id: "pink", body: "#ff5fa8" }, { id: "yellow", body: "#f4e400" }] as const;

export function LookInsideBar({ shown, wide, page, leaves, labels, highlighter, onBack, onForward, onClose }: { shown: boolean; wide: boolean; page: number; leaves: number;
  labels: { previousPage: string; nextPage: string; closeBook: string; highlighter: string; pinkHighlighter: string; yellowHighlighter: string };
  /** The highlighter swatches (theirs, LookInsideControlBar__HighlighterSwatch): the colour in hand, or none. */
  highlighter?: { active: string | null; onPick: (color: string) => void };
  onBack: () => void; onForward: () => void; onClose: () => void }) {
  const left = Math.max(1, 2 * page - 1), right = Math.min(2 * leaves, 2 * page);
  return <div data-look-inside-bar aria-hidden={!shown} inert={!shown}
    className={cn(GeistMono.className, "fixed bottom-[calc(var(--frame-bottom,0px)+1rem)] left-[calc(1rem+2.75rem+0.5rem)] z-30 flex h-9 items-center justify-between text-xs uppercase tracking-[-0.02em] transition-opacity duration-300 pointer-coarse:h-11 max-[900px]:bottom-[calc(max(var(--bar-target,42px),var(--frame-bottom,0px))+env(safe-area-inset-bottom)+0.75rem)] max-[900px]:h-11",
      wide ? "right-4" : "right-[calc(40%+16px)] max-[900px]:right-4", shown ? "opacity-100" : "pointer-events-none opacity-0")}>
    <Button variant="bare" type="button" aria-label={labels.previousPage} disabled={page <= 0} onClick={(event) => { event.stopPropagation(); onBack(); }}
      className="group/focus min-h-9 px-2 transition-opacity hover:opacity-70 disabled:opacity-30 pointer-coarse:min-h-11 pointer-coarse:min-w-11 max-[900px]:min-h-11 max-[900px]:min-w-11"><FocusShape>[ &lt; ]</FocusShape></Button>
    <span className="tabular-nums">{page <= 0 ? "" : left === right ? left : left + "–" + right}</span>
    <div className="flex items-center gap-2">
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
