"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";
import { holdForCompletion, isNavigating } from "@/components/shell/site-scroll";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";

export type SectionStepsResult = {
  progressMotion: MotionValue<number>;
  step: number;
  active: boolean;
  scrollYForStep: (stepIndex: number) => number;
};

/**
 * Blink's section progress and step hook F (tToSm3dq.js @3230).
 * Splits a pinned/sticky section's scroll travel into equal slices, one per step.
 * - progressMotion: continuous 0..1 through the section (a motion value, never React state)
 * - step: integer 0..steps - 1 (equal slices: clamp(floor(progress * steps), 0, steps - 1))
 * - active: true while progress is strictly inside (0, 1)
 * The position comes from Lenis in the frame it moves (useLenisScrollProgress), not from the window's scroll event a
 * frame later. "start start" to "end end" is Blink's travel: the element's top to its bottom minus one viewport.
 */
export function useSectionSteps(
  ref: React.RefObject<HTMLElement | null>,
  steps: number = 1
): SectionStepsResult {
  // No continuous progress state: a state set every scroll frame re-rendered the whole caller (all of <Warp> through
  // the hero) once per frame. Callers that need the position read `progressMotion`.
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(false);
  const { scrollYProgress: progressMotion, range } = useLenisScrollProgress(ref, ["start start", "end end"]);

  const update = (value: number) => {
    const computedStep = Math.min(Math.max(Math.floor(value * steps), 0), steps - 1);
    const isActive = value > 0 && value < 1;
    setStep((prev) => (prev !== computedStep ? computedStep : prev));
    setActive((prev) => (prev !== isActive ? isActive : prev));
  };
  useMotionValueEvent(progressMotion, "change", update);
  // The change event only fires on a new value; read the current one on mount and when the step count changes.
  const updateRef = useRef(update);
  updateRef.current = update;
  useEffect(() => updateRef.current(progressMotion.get()), [progressMotion, steps]);

  const scrollYForStep = (stepIndex: number) =>
    range.current.from + (range.current.to - range.current.from) * ((stepIndex + 0.5) / steps);

  return { progressMotion, step, active, scrollYForStep };
}

/**
 * Blink's displayed-step hook X (tToSm3dq.js @6548).
 * Advances one step at a time on its own clock (at most once every `duration` ms).
 * More than one step behind (a flick), it turns straight to the scroll step instead of queueing each step on the clock.
 * Off-section: jumps immediately to match the scroll step (no queue, no lock).
 * Reaching the last step forward triggers `onLastStep` (Blink's 3s beat lock).
 * `direction` is the sign of the last change (1 forward, -1 back), for exits that follow it; `skipWait` ends what is
 * left of the clock's wait and advances now (a completion hold's new gesture).
 */
export function useDisplayedStep(
  scrollStep: number,
  sectionActive: boolean,
  { duration, steps }: { duration: number; steps: number },
  onLastStep?: () => void
): { shown: number; direction: 1 | -1; skipWait: () => void } {
  const [state, setState] = useState<{ shown: number; direction: 1 | -1 }>({ shown: scrollStep, direction: 1 });
  const shownRef = useRef(scrollStep);
  const targetRef = useRef(scrollStep);
  const onLastStepRef = useRef(onLastStep);
  const timerRef = useRef<number | null>(null);
  const advanceRef = useRef<() => void>(() => {});

  useEffect(() => {
    targetRef.current = scrollStep;
    onLastStepRef.current = onLastStep;
  });

  useEffect(() => {
    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
    const show = (next: number) => {
      const direction = next >= shownRef.current ? 1 : -1;
      shownRef.current = next;
      setState({ shown: next, direction });
    };

    if (!sectionActive) {
      clearTimer();
      if (shownRef.current !== scrollStep) show(scrollStep);
      return;
    }

    const advance = () => {
      if (timerRef.current !== null) return;
      if (shownRef.current === targetRef.current) return;

      const behind = targetRef.current - shownRef.current;
      const next = Math.abs(behind) > 1 ? targetRef.current : shownRef.current + Math.sign(behind);
      show(next);

      if (!isNavigating() && next === steps - 1 && behind > 0) {
        onLastStepRef.current?.();
      }

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advance();
      }, duration);
    };
    advanceRef.current = () => {
      clearTimer();
      advance();
    };

    // Several steps behind: don't wait out the clock for each, turn straight to the scroll step.
    if (Math.abs(scrollStep - shownRef.current) > 1) clearTimer();
    advance();
  }, [scrollStep, sectionActive, duration, steps]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const skipWait = useCallback(() => advanceRef.current(), []);
  return { shown: state.shown, direction: state.direction, skipWait };
}

/**
 * Holds the page at a chapter's end step until the displayed step has caught up and settled (site-scroll
 * holdForCompletion). The display runs on its own clock, slower than a scroll crosses the section: without this a
 * normal wheel left the orbit mid-turn on stage 2 and the texts on text 3 of 4, and a flick skipped the last step.
 * When the scroll reaches an end step (the last going down, the first going up) before the display has, the page holds
 * there; a new gesture skips what is left of the clock's wait (`skipWait`), and the hold ends `settleMs` after the
 * display reaches the step (or after the longest the clock could take).
 */
export function useCompletionHold({
  progressMotion,
  steps,
  shown,
  scrollYForStep,
  stepMs,
  settleMs,
  gestureGraceMs,
  wheelGapMs,
  skipWait
}: {
  progressMotion: MotionValue<number>;
  steps: number;
  shown: number;
  scrollYForStep: (stepIndex: number) => number;
  stepMs: number;
  settleMs: number;
  gestureGraceMs: number;
  wheelGapMs: number;
  skipWait: () => void;
}) {
  const shownRef = useRef(shown);
  const previous = useRef<number | null>(null);
  const hold = useRef<{ target: number; release: () => void; timer: number | null } | null>(null);
  const endHold = useCallback(() => {
    const current = hold.current;
    hold.current = null;
    if (!current) return;
    if (current.timer !== null) window.clearTimeout(current.timer);
    current.release();
  }, []);

  useMotionValueEvent(progressMotion, "change", (value) => {
    const before = previous.current;
    previous.current = value;
    if (hold.current || steps < 2) return;
    // A fast flick can cross the whole end slice between two frames; crossing out of the section counts as reaching
    // that end step, so the hold still catches it (and snaps back into the slice).
    const crossedOut =
      before !== null && ((value >= 1 && before < 1 && before > 0) || (value <= 0 && before > 0 && before < 1));
    if (!crossedOut && (value <= 0 || value >= 1)) return;
    const step = crossedOut
      ? value >= 1 ? steps - 1 : 0
      : Math.min(Math.max(Math.floor(value * steps), 0), steps - 1);
    const atEnd = step === 0 || step === steps - 1;
    if (!atEnd || shownRef.current === step) return;
    const entry: { target: number; release: () => void; timer: number | null } = {
      target: step,
      release: () => {},
      timer: null
    };
    const release = holdForCompletion({
      snapTo: scrollYForStep(step),
      // A key, a press or navigation can end the hold from outside; forget it then, so the next arrival holds again.
      onRelease: () => {
        if (entry.timer !== null) window.clearTimeout(entry.timer);
        if (hold.current === entry) hold.current = null;
      },
      onGesture: skipWait,
      gestureGraceMs,
      wheelGapMs
    });
    if (!release) return;
    entry.release = release;
    // The longest it can take: one clock wait (more than one step behind turns straight to the step), then the settle.
    entry.timer = window.setTimeout(endHold, stepMs + settleMs);
    hold.current = entry;
  });

  useEffect(() => {
    shownRef.current = shown;
    const current = hold.current;
    if (!current || shown !== current.target) return;
    if (current.timer !== null) window.clearTimeout(current.timer);
    current.timer = window.setTimeout(endHold, settleMs);
  }, [shown, settleMs, endHold]);

  useEffect(() => endHold, [endHold]);
}
