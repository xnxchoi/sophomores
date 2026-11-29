"use client";

import { useContext, useEffect } from "react";
import { CurContext } from "@/providers/RP_Pro";

/**
 * Everything a pointer cursor would have marked shows the site cursor's hover (owner, 30 Nov: "add hover cursor
 * activation for ALL places where cursor would have been pointer"). The site never shows the native cursor (sphmrs.scss:
 * `* { cursor: none !important }`), so a computed cursor can't tell; these are the elements browsers, Tailwind's
 * `cursor-pointer` and inline styles give a pointer. One listener on the document covers every page and every control,
 * including raw buttons and Arc items that never wired the cursor hooks (core/cursorWrapper.tsx).
 *
 * It only fills a gap: a hook-wired control's own state ("DRAG", a caption, or null for a disabled one) runs after this
 * (mouseenter follows pointerover) and wins. A disabled control gets no hover.
 */
const CLICKABLE = [
  "a[href]", "button", "summary", "select",
  'input:is([type="checkbox"],[type="radio"],[type="submit"],[type="button"],[type="reset"],[type="file"],[type="color"],[type="range"])',
  'label:has(input:is([type="checkbox"],[type="radio"]))',
  '[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]', '[role="menuitemradio"]',
  '[role="menuitemcheckbox"]', '[role="option"]', '[role="switch"]', '[role="checkbox"]', '[role="radio"]',
  ".cursor-pointer", '[style*="cursor: pointer"]', '[style*="cursor:pointer"]'
].join(",");
const DISABLED = ':disabled, [aria-disabled="true"], [data-disabled="true"], [data-disabled=""]';

function pointsAt(target: EventTarget | null): boolean {
  const clickable = target instanceof Element ? target.closest(CLICKABLE) : null;
  return clickable !== null && !clickable.matches(DISABLED);
}

export function usePointerTargets() {
  const store = useContext(CurContext);
  useEffect(() => {
    if (!store) return;
    // Whether the hover showing now is this listener's, so it only ever clears its own.
    let ours = false;
    const over = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { cursorState, setCursorState } = store.getState();
      if (pointsAt(event.target)) {
        if (cursorState === null) {
          setCursorState("FOCUS");
          ours = true;
        }
      } else if (ours) {
        if (cursorState === "FOCUS") setCursorState(null);
        ours = false;
      }
    };
    // Leaving the window over a control.
    const out = (event: PointerEvent) => {
      if (event.relatedTarget !== null || !ours) return;
      const { cursorState, setCursorState } = store.getState();
      if (cursorState === "FOCUS") setCursorState(null);
      ours = false;
    };
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerout", out, { passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
    };
  }, [store]);
}
