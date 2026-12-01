"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValueEvent, type MotionValue } from "motion/react";
import { isNavigating } from "@/components/shell/site-scroll";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";

export type SectionStepsResult = {
  progress: number;
  progressMotion: MotionValue<number>;
  step: number;
  active: boolean;
  scrollYForStep: (stepIndex: number) => number;
};

/**
 * Blink's section progress and step hook F (tToSm3dq.js @3230).
 * Splits a pinned/sticky section's scroll travel into equal slices, one per step.
 * - progress: continuous 0..1 through the section
 * - step: integer 0..steps - 1 (equal slices: clamp(floor(progress * steps), 0, steps - 1))
 * - active: true while progress is strictly inside (0, 1)
 * The position comes from Lenis in the frame it moves (useLenisScrollProgress), not from the window's scroll event a
 * frame later. "start start" to "end end" is Blink's travel: the element's top to its bottom minus one viewport.
 */
export function useSectionSteps(
  ref: React.RefObject<HTMLElement | null>,
  steps: number = 1
): SectionStepsResult {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(false);
  const { scrollYProgress: progressMotion, range } = useLenisScrollProgress(ref, ["start start", "end end"]);

  const update = (value: number) => {
    const computedStep = Math.min(Math.max(Math.floor(value * steps), 0), steps - 1);
    const isActive = value > 0 && value < 1;
    setProgress((prev) => (Math.abs(prev - value) > 0.001 ? value : prev));
    setStep((prev) => (prev !== computedStep ? computedStep : prev));
    setActive((prev) => (prev !== isActive ? isActive : prev));
  };
  useMotionValueEvent(progressMotion, "change", update);
  // The first measure can land before the change subscription; read it once on mount and when the step count changes.
  const updateRef = useRef(update);
  updateRef.current = update;
  useEffect(() => updateRef.current(progressMotion.get()), [progressMotion, steps]);

  const scrollYForStep = (stepIndex: number) =>
    range.current.from + (range.current.to - range.current.from) * ((stepIndex + 0.5) / steps);

  return { progress, progressMotion, step, active, scrollYForStep };
}

/**
 * Blink's displayed-step hook X (tToSm3dq.js @6548).
 * Advances one step at a time on its own clock (at most once every `duration` ms).
 * Off-section: jumps immediately to match the scroll step (no queue, no lock).
 * Reaching the last step forward triggers `onLastStep` (Blink's 3s beat lock).
 */
export function useDisplayedStep(
  scrollStep: number,
  sectionActive: boolean,
  { duration, steps }: { duration: number; steps: number },
  onLastStep?: () => void
): number {
  const [shown, setShown] = useState(scrollStep);
  const shownRef = useRef(scrollStep);
  shownRef.current = shown;

  const targetRef = useRef(scrollStep);
  targetRef.current = scrollStep;

  const onLastStepRef = useRef(onLastStep);
  onLastStepRef.current = onLastStep;

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!sectionActive) {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setShown(scrollStep);
      shownRef.current = scrollStep;
      return;
    }

    const advance = () => {
      if (timerRef.current !== null) return;
      if (shownRef.current === targetRef.current) return;

      const next = shownRef.current + Math.sign(targetRef.current - shownRef.current);
      setShown(next);
      shownRef.current = next;

      if (!isNavigating() && next === steps - 1) {
        onLastStepRef.current?.();
      }

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advance();
      }, duration);
    };

    advance();
  }, [scrollStep, sectionActive, duration, steps]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return shown;
}
