"use client";

import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { ReactTempus, useTempus } from "tempus/react";
import { processFrame } from "motion/react";
import type Lenis from "lenis";
import type { LenisOptions } from "lenis";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { siteScroll, navigationTiming, flickGesture, type BeatLockTiming } from "@/lib/motion-tokens";

/**
 * The page clock is Tempus (owner, 2 Dec: "that Lenis clock thing can just become a Tempus thing"), as on The
 * Hideaway (src/hideaway/components/UX/Scroll). Lenis and Tempus are made to run together: Lenis moves first in each
 * frame (order -10), and SiteScroll's <ReactTempus patch /> folds the other requestAnimationFrame loops (the canvases)
 * into the same flush at order 0, so nothing reads the scroll before it has moved. Tempus passes milliseconds, the unit
 * Lenis measures its easing in.
 * Motion is the exception: it keeps the native requestAnimationFrame it captured when it loaded, so the patch never
 * reaches it, and whether it ran before or after Lenis came down to registration order. Motion's own processFrame
 * (for driving it from another loop) now runs its frame from Tempus at order -1: after Lenis and the scroll reads at
 * -5 (use-lenis-scroll-progress), before the canvases. Motion's native loop still fires as well (Motion has no switch
 * for it), so a display frame can be processed twice: queued work runs once, but kept-alive jobs run in both passes,
 * each with its share of the elapsed time. Jobs therefore step by frameData.delta, never per call (site-header's
 * scrub). A job that throws now throws inside the Tempus flush.
 */
function LenisClock({ lenisRef }: { lenisRef: RefObject<LenisRef | null> }) {
  useTempus(({ time }) => lenisRef.current?.lenis?.raf(time), { order: -10, label: "lenis" });
  useTempus(() => processFrame(), { order: -1, label: "motion" });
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

// Scroll stops (owner, 5 Dec: "A single flick should not fucking skip over everything"; flickGesture). Sections
// register where a gesture must stop: their start and each step's start (useSectionSteps), the warp's phases.
const scrollStopSources = new Set<{ current: () => readonly number[] }>();

/** Registers scroll positions (px) that one gesture may not carry the page past. `read` is called once per gesture. */
export function useScrollStops(read: () => readonly number[]) {
  const source = useRef(read);
  source.current = read;
  useEffect(() => {
    scrollStopSources.add(source);
    return () => {
      scrollStopSources.delete(source);
    };
  }, []);
}

// The gesture the latest wheel or touch belongs to. `freshEvent` is the event that started it: a wheel after a gap, a
// wheel larger than the one before it, a change of direction, or a touchstart. Everything else is its tail.
const gesture = {
  freshEvent: null as Event | null,
  lastAt: Number.NEGATIVE_INFINITY,
  lastMagnitude: 0,
  direction: 0,
  stop: null as number | null,
  done: false
};

function classifyWheel(event: WheelEvent) {
  const magnitude = Math.abs(event.deltaY);
  const direction = Math.sign(event.deltaY);
  const fresh =
    event.timeStamp - gesture.lastAt > flickGesture.tailGapMs ||
    direction !== gesture.direction ||
    magnitude > gesture.lastMagnitude * flickGesture.riseRatio + flickGesture.riseFloor;
  gesture.lastAt = event.timeStamp;
  gesture.lastMagnitude = magnitude;
  if (direction !== 0) gesture.direction = direction;
  if (fresh) gesture.freshEvent = event;
}

function nextStop(from: number, direction: number): number | null {
  let best: number | null = null;
  for (const source of scrollStopSources)
    for (const stop of source.current()) {
      const ahead = (stop - from) * direction;
      if (ahead < flickGesture.minStopDistancePx) continue;
      if (best === null || ahead < (best - from) * direction) best = stop;
    }
  return best;
}

/** Where a scroll that started this gesture may go: `target`, or the gesture's stop if `target` passes it. */
function capToStop(target: number): number {
  const { stop, direction } = gesture;
  if (stop === null) return target;
  return (target - stop) * direction > 0 ? stop : target;
}

/**
 * Lenis's virtualScroll hook (runs before Lenis moves the page, also while it is stopped). A fresh gesture finds its
 * stop; a wheel or a syncTouch release (inertia) that would carry the page past it eases to the stop instead, and the
 * rest of that gesture is dropped. A finger dragging the page is never stopped.
 */
function limitGesture(lenis: Lenis, data: { deltaY: number; event: WheelEvent | TouchEvent }): boolean {
  const { event } = data;
  const fresh = gesture.freshEvent === event;
  if (fresh) {
    gesture.done = false;
    const direction = Math.sign(data.deltaY);
    gesture.stop = direction === 0 ? null : nextStop(lenis.targetScroll, direction);
  }
  if (lenis.isStopped) return true;
  const isWheel = event.type === "wheel";
  const isRelease = event.type === "touchend" && lenis.options.syncTouch;
  if (!isWheel && !isRelease) return true;
  const drop = () => {
    if (event.cancelable) event.preventDefault();
    return false;
  };
  if (gesture.done) return drop();
  const delta = isRelease
    ? Math.sign(data.deltaY) * Math.abs(lenis.velocity) ** lenis.options.touchInertiaExponent
    : data.deltaY;
  // A touch gesture's direction is known only at its release: its stop is found then.
  if (isRelease && gesture.stop === null && delta !== 0) {
    gesture.direction = Math.sign(delta);
    gesture.stop = nextStop(lenis.targetScroll, gesture.direction);
  }
  const target = lenis.targetScroll + delta;
  const capped = capToStop(target);
  if (capped === target) return true;
  gesture.done = true;
  lenis.scrollTo(capped);
  return drop();
}

// The beat lock (blink.capital's `lock(duration, grace)`, DuULU8RX.js). One at a time, like theirs.
let beatLenis: Lenis | null = null;
let releaseBeat: (() => void) | null = null;
// When Lenis last saw a wheel or touch, and when a link, button, or navigation key was last pressed. A pose reached within
// `gestureWindowMs` of a gesture is the visitor's scroll; one reached just after a press/jump is navigation
// (Blink's `navigating`, held 1400 ms), and keyboard scrolling never reaches Lenis, so neither locks.
let gestureAt = Number.NEGATIVE_INFINITY;
let navigatedAt = Number.NEGATIVE_INFINITY;
const gestureWindowMs = 2000;

function releaseBeatLock() {
  const release = releaseBeat;
  releaseBeat = null;
  release?.();
}

/** Check if the user is currently navigating via keyboard or link/button jump. */
export function isNavigating(): boolean {
  return performance.now() - navigatedAt < navigationTiming.keyboardNavigationMs;
}

/** Manually set navigating state for duration (e.g. menu teleport or keyboard jump). */
export function setNavigating(durationMs = navigationTiming.keyboardNavigationMs) {
  navigatedAt = performance.now() + (durationMs - navigationTiming.keyboardNavigationMs);
  releaseBeatLock();
}

/** Public API to unlock beat locks (Blink's `unlock()`). */
export function unlockBeat() {
  releaseBeatLock();
}

/**
 * Holds the page at a pose the visitor's wheel or touch just reached: Lenis stops for `duration`; after `grace`
 * a wheel releases it and carries on from Lenis's target by that wheel's delta, and a touch releases it immediately.
 * In Blink (DuULU8RX.js): Lenis stops plus `overflow: clip` on documentElement; touchstart releases at once.
 * A surface's scroll hold (useScrollLock) outlives it.
 */
export function lockBeat({ duration, grace }: BeatLockTiming) {
  const lenis = beatLenis;
  if (!lenis || lenis.isStopped) return;
  const now = performance.now();
  if (now - gestureAt > gestureWindowMs || isNavigating()) return;
  releaseBeatLock();
  lenis.stop();
  document.documentElement.style.setProperty("overflow", "clip");
  let graceOver = false;
  const graceTimer = window.setTimeout(() => (graceOver = true), grace);
  const timer = window.setTimeout(releaseBeatLock, duration);
  const onWheel = (event: WheelEvent) => {
    // A flick's own tail never releases the lock; a new wheel gesture does (owner, 5 Dec).
    if (!graceOver || gesture.freshEvent !== event) return;
    const target = capToStop((lenis.targetScroll ?? 0) + event.deltaY);
    releaseBeatLock();
    lenis.scrollTo(target);
  };
  const onTouch = () => {
    // Blink releases at once on any touchstart; grace gates only the wheel (DuULU8RX.js `s=()=>l()`)
    releaseBeatLock();
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchstart", onTouch, { passive: true });
  releaseBeat = () => {
    window.clearTimeout(graceTimer);
    window.clearTimeout(timer);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouch);
    document.documentElement.style.removeProperty("overflow");
    if (scrollHolds.size === 0) lenis.start();
  };
}

const NAV_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  " "
]);

function BeatLockInput() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    beatLenis = lenis;
    const offGesture = lenis.on("virtual-scroll", () => {
      gestureAt = performance.now();
    });
    // A press on a link or button is navigation (chapter nav, HOME, anchors, replay): it ends a lock at once, since
    // Lenis ignores scrollTo while stopped.
    const onPress = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("a[href],button")) return;
      navigatedAt = performance.now();
      releaseBeatLock();
    };
    // Keyboard navigation (Blink's keydown handler in app.vue): ArrowDown, PageDown, etc. jump and never lock.
    const onKeyDown = (event: KeyboardEvent) => {
      if (NAV_KEYS.has(event.key)) {
        navigatedAt = performance.now();
        releaseBeatLock();
      }
    };
    const onTouchStart = (event: TouchEvent) => {
      gesture.freshEvent = event;
      gesture.direction = 0;
      gesture.stop = null;
      gesture.done = false;
    };
    window.addEventListener("wheel", classifyWheel, { capture: true, passive: true });
    window.addEventListener("touchstart", onTouchStart, { capture: true, passive: true });
    lenis.options.virtualScroll = (data) => limitGesture(lenis, data);
    document.addEventListener("click", onPress, true);
    window.addEventListener("keydown", onKeyDown, { passive: true });
    return () => {
      offGesture();
      window.removeEventListener("wheel", classifyWheel, { capture: true });
      window.removeEventListener("touchstart", onTouchStart, { capture: true });
      lenis.options.virtualScroll = undefined;
      document.removeEventListener("click", onPress, true);
      window.removeEventListener("keydown", onKeyDown);
      releaseBeatLock();
      if (beatLenis === lenis) beatLenis = null;
    };
  }, [lenis]);

  return null;
}

/**
 * Root scroller: blink.capital's Lenis (`siteScroll`): the wheel eases over 1.2 s, and touch is Lenis's own
 * (syncTouch, ×2, with its inertia), so a flick carries on as smoothly as a wheel and a beat lock can hold it.
 * Ours on top: Tempus drives raf (LenisClock), anchors, nested horizontal scrollers keep native touch (Blink has none), and
 * no reduced-motion switch (full motion; Blink's Lenis 1.3.16 has none). Warp swaps in Analogue's until its handoff.
 */
const siteScrollOptions: LenisOptions = {
  ...siteScroll,
  autoRaf: false,
  anchors: true,
  allowNestedScroll: true,
  respectReducedMotion: false
};

export function SiteScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  return (
    <ReactLenis ref={lenisRef} root options={siteScrollOptions}>
      <ReactTempus patch />
      <LenisClock lenisRef={lenisRef} />
      <BeatLockInput />
      {children}
    </ReactLenis>
  );
}
