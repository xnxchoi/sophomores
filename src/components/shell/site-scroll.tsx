"use client";

import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import type Lenis from "lenis";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * Lenis's input target: the wheel only. Lenis registers touchstart/touchmove on its target as non-passive
 * listeners even with `syncTouch: false`, where it does nothing with them but hold a stopped page still. On a
 * phone, a non-passive root touch listener makes the start of every swipe wait for the main thread (the WebGL
 * frame, Motion, React), so the page hitches before it moves. Touch scrolling stays the browser's, passive, as on
 * stripe.press; `TouchHold` below keeps a stopped page still instead.
 */
const wheelOnly = {
  addEventListener(...args: Parameters<Window["addEventListener"]>) {
    if (args[0] === "wheel") window.addEventListener(...args);
  },
  removeEventListener(...args: Parameters<Window["removeEventListener"]>) {
    if (args[0] === "wheel") window.removeEventListener(...args);
  }
} as unknown as Element;

/** Touch never scrolls inside these while the page is held (Lenis's own opt-outs). */
const touchScrollable =
  "[data-lenis-prevent],[data-lenis-prevent-touch],[data-lenis-prevent-vertical]";

function holdTouch(event: TouchEvent) {
  if (!event.cancelable) return;
  if (event.target instanceof Element && event.target.closest(touchScrollable)) return;
  event.preventDefault();
}

function LenisClock({ lenisRef }: { lenisRef: RefObject<LenisRef | null> }) {
  useEffect(() => {
    let frame = 0;
    // While Lenis is stopped (a menu, a sheet, a focused portrait), touch must not scroll the page. Lenis used to do
    // this from its own touch listener; the hold listener exists only while the page is stopped, so free scrolling
    // never waits on script.
    let held: Lenis | null = null;
    const tick = (time: number) => {
      const lenis = lenisRef.current?.lenis ?? null;
      // Lenis measures the gap between calls in milliseconds, the same unit
      // Tempus passes on Hideaway. A seconds clock stretches the lerp.
      lenis?.raf(time);
      const stopped = lenis?.isStopped ? lenis : null;
      if (stopped !== held) {
        if (held) window.removeEventListener("touchmove", holdTouch);
        if (stopped) window.addEventListener("touchmove", holdTouch, { passive: false });
        held = stopped;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("touchmove", holdTouch);
    };
  }, [lenisRef]);

  return null;
}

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

/**
 * Root scroller. The wheel is smoothed (lerp 0.1, no duration, so no one-second easing curve). Touch is the
 * browser's own scroll, untouched and passive: Lenis never sees a touch event (`wheelOnly`), and every
 * scroll-linked effect reads the native position Lenis mirrors from the scroll event.
 */
export function SiteScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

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
        eventsTarget: wheelOnly,
        wheelMultiplier: 1,
        touchMultiplier: 1
      }}
    >
      <LenisClock lenisRef={lenisRef} />
      {children}
    </ReactLenis>
  );
}
