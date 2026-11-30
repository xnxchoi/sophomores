"use client";

import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type ReactNode } from "react";

gsap.registerPlugin(ScrollTrigger);
// The iOS toolbar showing or hiding changes the viewport height on every scroll; the teaser's sections are sized in
// svh, so nothing needs re-measuring then (ScrollTrigger docs, ignoreMobileResize).
ScrollTrigger.config({ ignoreMobileResize: true });

// Holders of the scroll lock. The root scroller is shared, so a surface that needs the page held still
// (the menu, a focused portrait, a modal dialog) takes a hold instead of calling lenis.stop()/start()
// itself: scrolling resumes only when the last hold is released, whatever order they close in.
const scrollHolds = new Set<symbol>();

/** Holds the root smooth scroll still while `active` is true (S6: one writer for Lenis). */
export function useScrollLock(active: boolean) {
  const lenis = useLenis();
  useEffect(() => {
    if (!active || !lenis) return;
    const hold = Symbol("scroll-hold");
    scrollHolds.add(hold);
    lenis.stop();
    return () => {
      scrollHolds.delete(hold);
      if (scrollHolds.size === 0) lenis.start();
    };
  }, [active, lenis]);
}

/** ScrollTrigger reads Lenis's scroll in the same tick (Lenis README, React + GSAP: `useLenis(ScrollTrigger.update)`). */
function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

/**
 * Root scroller: Lenis on GSAP's ticker, the setup in Lenis's README ("GSAP ScrollTrigger"). gsap.ticker is the page's
 * one clock: each frame Lenis moves the scroll first (it is added at the front), ScrollTrigger updates from Lenis's
 * scroll event, then tweens render and canvases that use `TickerFrameloop` (components/gl) draw.
 *
 * Options are Lenis's standard ones: the wheel is smoothed (lerp 0.1, no duration), touch is the browser's own scroll
 * (`syncTouch: false`, the default, as on Mersi and stripe.press). While the page is stopped Lenis itself cancels touch
 * scrolling and honours `data-lenis-prevent`.
 */
export function SiteScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    // Lenis measures in milliseconds; the ticker gives seconds. Added at the front so the scroll moves before any
    // tween or canvas reads it in the same tick.
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update, false, true);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <ReactLenis
      ref={lenisRef}
      root
      options={{
        autoRaf: false,
        anchors: true,
        lerp: 0.1,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1,
        touchMultiplier: 1
      }}
    >
      <ScrollTriggerSync />
      {children}
    </ReactLenis>
  );
}
