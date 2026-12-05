"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";
import { isNavigating, useScrollStops } from "@/components/shell/site-scroll";
import { flickGesture } from "@/lib/motion-tokens";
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

  // One gesture, one beat (owner, 5 Dec): a gesture stops at this section's start and at the start of each step.
  useScrollStops(() => {
    const { from, to } = range.current;
    if (!(to - from > 1)) return [];
    return Array.from({ length: steps }, (_, step) =>
      step === 0 ? from : from + ((to - from) * step) / steps + flickGesture.stopMarginPx
    );
  });

  return { progressMotion, step, active, scrollYForStep };
}

/**
 * Blink's displayed-step hook X (tToSm3dq.js @6548), as written:
 * - while the section is active, each scroll-step change starts `advance`: if no clock is running and the shown step
 *   differs from the scroll step, move one step toward it, then wait `duration` ms and repeat. A flick steps through
 *   every stage on the clock; it never jumps.
 * - reaching the last step (not during keyboard or menu navigation) calls `onLastStep` (Blink's lock(3e3)).
 * - off-section, the shown step snaps to the scroll step. As in Blink, a running clock is left to finish.
 */
export function useDisplayedStep(
  scrollStep: number,
  sectionActive: boolean,
  { duration, steps }: { duration: number; steps: number },
  onLastStep?: () => void
): number {
  const [shown, setShown] = useState(scrollStep);
  const shownRef = useRef(scrollStep);
  const targetRef = useRef(scrollStep);
  const onLastStepRef = useRef(onLastStep);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    targetRef.current = scrollStep;
    onLastStepRef.current = onLastStep;
  });

  useEffect(() => {
    const show = (next: number) => {
      shownRef.current = next;
      setShown(next);
    };

    if (!sectionActive) {
      if (shownRef.current !== scrollStep) show(scrollStep);
      return;
    }

    const advance = () => {
      if (timerRef.current !== null || shownRef.current === targetRef.current) return;
      const next = shownRef.current + Math.sign(targetRef.current - shownRef.current);
      show(next);
      if (!isNavigating() && next === steps - 1) onLastStepRef.current?.();
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advance();
      }, duration);
    };
    advance();
  }, [scrollStep, sectionActive, duration, steps]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return shown;
}
