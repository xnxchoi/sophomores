"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";
import { isNavigating } from "@/components/shell/site-scroll";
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
