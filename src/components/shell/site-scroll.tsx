"use client";

import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import { ReactTempus, useTempus } from "tempus/react";
import { processFrame } from "motion/react";
import type Lenis from "lenis";
import type { LenisOptions } from "lenis";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { siteScroll, navigationTiming, type BeatLockTiming } from "@/lib/motion-tokens";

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

// A chapter's completion hold (holdForCompletion): one at a time; navigation ends it, as it ends a beat lock.
let releaseCompletion: (() => void) | null = null;

function releaseCompletionHold() {
  const release = releaseCompletion;
  releaseCompletion = null;
  release?.();
}

/**
 * Holds the page still until a stepped chapter has caught up with the scroll (`release` when its animation settles),
 * so a wheel or touch can't carry the visitor out before it completes. Like a beat lock it only follows the
 * visitor's own gesture (keyboard and navigation jumps never hold) and uses the same stop: Lenis stops and the root
 * is clipped. `snapTo` moves the page, while held, to a resting place inside the chapter (invisible: the stage is
 * sticky), so a flick's remaining travel can't carry it out. It is a scroll hold, so a beat lock ending doesn't
 * restart Lenis underneath it. `onRelease` runs however the hold ends (its own release, a key, a press, navigation).
 * `onGesture` runs for a touch, or a wheel after `wheelGapMs` of quiet, that starts after `gestureGraceMs`: the
 * chapter can hurry its display along, but the hold only ends through its release.
 * Returns the release, or null when no hold was taken.
 */
export function holdForCompletion({ snapTo, onRelease, onGesture, gestureGraceMs = 0, wheelGapMs = 0 }: {
  snapTo?: number;
  onRelease?: () => void;
  onGesture?: () => void;
  gestureGraceMs?: number;
  wheelGapMs?: number;
} = {}): (() => void) | null {
  const lenis = beatLenis;
  if (!lenis || isNavigating() || performance.now() - gestureAt > gestureWindowMs) return null;
  releaseCompletionHold();
  releaseBeatLock();
  const hold = Symbol("completion-hold");
  scrollHolds.add(hold);
  lenis.stop();
  if (snapTo !== undefined) lenis.scrollTo(snapTo, { immediate: true, force: true });
  document.documentElement.style.setProperty("overflow", "clip");
  const heldAt = performance.now();
  // A wheel counts as a new gesture only after a quiet gap: a trackpad flick keeps sending its own momentum for a
  // second or more, and that is the flick that made the hold, not a new one.
  let lastWheelAt = heldAt;
  const onWheel = () => {
    const now = performance.now();
    const quiet = now - lastWheelAt >= wheelGapMs;
    lastWheelAt = now;
    if (quiet && now - heldAt >= gestureGraceMs) onGesture?.();
  };
  const onTouch = () => {
    if (performance.now() - heldAt >= gestureGraceMs) onGesture?.();
  };
  if (onGesture) {
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
  }
  const release = () => {
    if (releaseCompletion === release) releaseCompletion = null;
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onTouch);
    if (!scrollHolds.delete(hold)) return;
    if (!releaseBeat) document.documentElement.style.removeProperty("overflow");
    if (scrollHolds.size === 0) lenis.start();
    onRelease?.();
  };
  releaseCompletion = release;
  return release;
}

/** Check if the user is currently navigating via keyboard or link/button jump. */
export function isNavigating(): boolean {
  return performance.now() - navigatedAt < navigationTiming.keyboardNavigationMs;
}

/** Manually set navigating state for duration (e.g. menu teleport or keyboard jump). */
export function setNavigating(durationMs = navigationTiming.keyboardNavigationMs) {
  navigatedAt = performance.now() + (durationMs - navigationTiming.keyboardNavigationMs);
  releaseBeatLock();
  releaseCompletionHold();
}

/** Public API to unlock beat locks (Blink's `unlock()`). */
export function unlockBeat() {
  releaseBeatLock();
  releaseCompletionHold();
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
    if (!graceOver) return;
    const target = (lenis.targetScroll ?? 0) + event.deltaY;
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
      releaseCompletionHold();
    };
    // Keyboard navigation (Blink's keydown handler in app.vue): ArrowDown, PageDown, etc. jump and never lock.
    const onKeyDown = (event: KeyboardEvent) => {
      if (NAV_KEYS.has(event.key)) {
        navigatedAt = performance.now();
        releaseBeatLock();
        releaseCompletionHold();
      }
    };
    document.addEventListener("click", onPress, true);
    window.addEventListener("keydown", onKeyDown, { passive: true });
    return () => {
      offGesture();
      document.removeEventListener("click", onPress, true);
      window.removeEventListener("keydown", onKeyDown);
      releaseBeatLock();
      releaseCompletionHold();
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
