"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValue, type MotionValue } from "motion/react";
import { isNavigating } from "@/components/shell/site-scroll";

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
 */
export function useSectionSteps(
  ref: React.RefObject<HTMLElement | null>,
  steps: number = 1
): SectionStepsResult {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(false);
  const progressMotion = useMotionValue(0);

  const topRef = useRef(0);
  const travelRef = useRef(1);

  useEffect(() => {
    const update = () => {
      const element = ref.current;
      if (!element) return;
      const currentScroll = window.scrollY;
      const top = topRef.current;
      const travel = travelRef.current;
      const rawProgress = (currentScroll - top) / travel;
      const clamped = Math.min(Math.max(rawProgress, 0), 1);
      const computedStep = Math.min(
        Math.max(Math.floor(clamped * steps), 0),
        steps - 1
      );
      const isActive = rawProgress > 0 && rawProgress < 1;

      progressMotion.set(clamped);
      setProgress((prev) => (Math.abs(prev - clamped) > 0.001 ? clamped : prev));
      setStep((prev) => (prev !== computedStep ? computedStep : prev));
      setActive((prev) => (prev !== isActive ? isActive : prev));
    };

    const measure = () => {
      const element = ref.current;
      if (!element) return;
      topRef.current = element.getBoundingClientRect().top + window.scrollY;
      travelRef.current = Math.max(element.offsetHeight - window.innerHeight, 1);
      update();
    };

    measure();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
    };
  }, [ref, steps, progressMotion]);

  const scrollYForStep = (stepIndex: number) =>
    topRef.current + travelRef.current * ((stepIndex + 0.5) / steps);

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
