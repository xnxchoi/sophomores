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
  // Set once the gesture has reached its stop or a beat lock has caught it: only then can a larger wheel (a second
  // flick) start a new gesture, so an accelerating swipe never re-opens its own stop.
  done: false,
  // A touch gesture's stop is found from where the finger first went down, on its first move.
  touchOrigin: null as number | null,
  exempt: false,
  exemptFor: null as Event | null
};

/** Per event, never cached: a ctrl-wheel (zoom) or a wheel another scroller has claimed is not the page's. */
function claimedElsewhere(event: WheelEvent | TouchEvent): boolean {
  return event.ctrlKey || Boolean((event as { lenisStopPropagation?: boolean }).lenisStopPropagation);
}

function classifyWheel(event: WheelEvent) {
  // A zoom wheel leaves the page gesture untouched, so letting go of ctrl mid-burst can't inherit an exemption.
  if (event.ctrlKey) return;
  const magnitude = Math.abs(event.deltaY);
  const direction = Math.sign(event.deltaY);
  const fresh =
    event.timeStamp - gesture.lastAt > flickGesture.tailGapMs ||
    (direction !== 0 && direction !== gesture.direction) ||
    (gesture.done && magnitude > gesture.lastMagnitude * flickGesture.riseRatio + flickGesture.riseFloor);
  gesture.lastAt = event.timeStamp;
  gesture.lastMagnitude = magnitude;
  if (direction !== 0) gesture.direction = direction;
  if (!fresh) return;
  // Eligibility first, once per gesture (it reads styles): a wheel Lenis leaves alone (zoom, a nested scroller, a
  // data-lenis-prevent surface) neither starts a page gesture nor releases a beat lock.
  gesture.exempt = beatLenis !== null && exempt(beatLenis, event, event.deltaY);
  gesture.exemptFor = event;
  gesture.freshEvent = gesture.exempt ? null : event;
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
 * Lenis runs virtualScroll before its own exemptions, so the same ones are honoured here: a ctrl-wheel (zoom), an
 * event another scroller has claimed, and anything over a data-lenis-prevent surface or a nested scroller that can
 * still scroll that way are left alone (lenis.mjs onVirtualScroll).
 */
function exempt(lenis: Lenis, event: WheelEvent | TouchEvent, deltaY: number): boolean {
  const isTouch = event.type.includes("touch");
  for (const node of event.composedPath()) {
    if (node === lenis.rootElement || node === document || node === window) break;
    // An SVG icon (or text) inside a button is not a scroller; keep walking up to the Lenis root.
    if (!(node instanceof HTMLElement)) continue;
    if (
      node.hasAttribute("data-lenis-prevent") ||
      node.hasAttribute("data-lenis-prevent-vertical") ||
      node.hasAttribute(isTouch ? "data-lenis-prevent-touch" : "data-lenis-prevent-wheel")
    )
      return true;
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === "auto" || overflow === "scroll") && node.scrollHeight > node.clientHeight) {
      const canScroll = deltaY > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 0;
      if (canScroll) return true;
    }
  }
  return false;
}

/**
 * Lenis's virtualScroll hook (runs before Lenis moves the page, also while it is stopped). A fresh gesture finds its
 * stop; a wheel, a finger's drag or a syncTouch release (inertia) that would carry the page past it is held at the
 * stop, and the rest of that gesture is dropped. The touch stop is set from where the finger went down.
 */
function limitGesture(lenis: Lenis, data: { deltaY: number; event: WheelEvent | TouchEvent }): boolean {
  const { event } = data;
  // Checked on every event, since a modifier or another scroller's claim can change mid-burst.
  if (claimedElsewhere(event)) return true;
  // A touch gesture's origin is recorded first, whatever the previous gesture's exemption was.
  if (event.type === "touchstart") {
    gesture.touchOrigin = lenis.targetScroll;
    return true;
  }
  // The exemption walk reads styles, so it runs once per gesture (its first event that moves), not on every
  // touchmove or wheel of the gesture; a phone fires touchmove every frame.
  if (event.type.includes("touch") && gesture.exemptFor !== gesture.freshEvent && data.deltaY !== 0) {
    gesture.exemptFor = gesture.freshEvent;
    gesture.exempt = exempt(lenis, event, data.deltaY);
  }
  if (gesture.exempt) return true;
  const isWheel = event.type === "wheel";
  const isTouch = event.type.includes("touch");
  if (isWheel && gesture.freshEvent === event) {
    gesture.done = false;
    const direction = Math.sign(data.deltaY);
    gesture.stop = direction === 0 ? null : nextStop(lenis.targetScroll, direction);
  }
  if (isTouch && gesture.stop === null && gesture.touchOrigin !== null && data.deltaY !== 0) {
    gesture.direction = Math.sign(data.deltaY);
    gesture.stop = nextStop(gesture.touchOrigin, gesture.direction);
  }
  if (lenis.isStopped || (isTouch && !lenis.options.syncTouch)) return true;
  if (!isWheel && !isTouch) return true;
  const drop = () => {
    if (event.cancelable) event.preventDefault();
    return false;
  };
  if (gesture.done) return drop();
  const delta =
    event.type === "touchend"
      ? Math.sign(data.deltaY) * Math.abs(lenis.velocity) ** lenis.options.touchInertiaExponent
      : data.deltaY;
  const target = lenis.targetScroll + delta;
  const capped = capToStop(target);
  if (capped === target) return true;
  gesture.done = true;
  // A finger is held exactly at the stop; a wheel or a release eases into it.
  lenis.scrollTo(capped, event.type === "touchmove" ? { immediate: true } : undefined);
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
  gesture.done = true;
  lenis.stop();
  document.documentElement.style.setProperty("overflow", "clip");
  let graceOver = false;
  const graceTimer = window.setTimeout(() => (graceOver = true), grace);
  const timer = window.setTimeout(releaseBeatLock, duration);
  const onWheel = (event: WheelEvent) => {
    // A flick's own tail never releases the lock; a new wheel gesture does (owner, 5 Dec).
    if (!graceOver || gesture.freshEvent !== event || gesture.exempt || claimedElsewhere(event)) return;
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
      gesture.touchOrigin = null;
      gesture.exempt = false;
      gesture.exemptFor = null;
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
