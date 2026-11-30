"use client";

import { advance, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect } from "react";

/**
 * Draws its canvas from gsap.ticker, the page clock that also moves Lenis (components/shell/site-scroll), so the
 * canvas renders in the same tick as the scroll it reads instead of on its own requestAnimationFrame.
 *
 * Mount it inside the `<Canvas>` and give the Canvas `frameloop={active ? "never" : "demand"}`: while `active`, R3F's
 * own loop is off and this advances only this root (R3F `advance(timestamp, runGlobalEffects, state)`); otherwise the
 * canvas keeps R3F's on-demand rendering, so `invalidate()` still works. The timestamp is the root's own clock plus the
 * ticker's frame delta, in seconds, so `useFrame` gets the ticker's real frame time.
 */
export function TickerFrameloop({ active }: { active: boolean }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    if (!active) return;
    // In "never" R3F stops the clock and sets its time from `advance`; a stopped THREE.Clock that auto-starts would
    // restart itself inside `advance` and add its own millisecond time on top, so the clock only runs when R3F starts
    // it (for "demand").
    get().clock.autoStart = false;
    const tick = (_time: number, deltaMs: number) => {
      const state = get();
      if (state.frameloop !== "never") return;
      advance(state.clock.elapsedTime + deltaMs / 1000, false, state);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [active, get]);
  return null;
}
