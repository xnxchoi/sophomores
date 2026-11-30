"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  cancelFrame,
  frame,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useTransform
} from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import type { ChapterId } from "@/lib/teaser/choreography";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Motion renders every frame while a teaser section is mounted. Its batch otherwise sleeps between changes and, woken by
 * a value set from gsap.ticker, would draw a frame late and then only every other frame. Kept alive from inside a
 * ticker callback, Motion's frame is queued after the ticker's, so each frame the ticker moves the scroll and
 * ScrollTrigger, then Motion draws the result (Motion `frame.update(callback, keepAlive)`).
 */
let motionHolds = 0;
const keepDrawing = () => {};
function useMotionEveryFrame() {
  useEffect(() => {
    if (motionHolds++ === 0)
      gsap.ticker.add(() => {
        if (motionHolds > 0) frame.update(keepDrawing, true);
      }, true);
    return () => {
      if (--motionHolds === 0) cancelFrame(keepDrawing);
    };
  }, []);
}

type ProgressOptions = {
  /** ScrollTrigger `start`, e.g. "top top". */
  start?: string;
  /** ScrollTrigger `end`, e.g. "bottom bottom". */
  end?: string;
  /** ScrollTrigger `scrub`: `true` follows the scroll exactly; a number of seconds trails it that long, smoothly. */
  scrub?: true | number;
};

/**
 * A section's scroll progress (0…1) as a MotionValue, measured by GSAP ScrollTrigger on the page clock (gsap.ticker,
 * which also runs Lenis). The section stays CSS-sticky (no `pin`), so its height is the storyboard's. Motion maps the
 * value to styles.
 */
export function useScrollProgress(
  target: RefObject<HTMLElement | null>,
  { start = "top top", end = "bottom bottom", scrub = true }: ProgressOptions = {}
) {
  const progress = useMotionValue(0);
  useMotionEveryFrame();
  useGSAP(
    () => {
      const trigger = target.current;
      if (!trigger) return;
      const state = { progress: 0 };
      const tween = gsap.to(state, {
        progress: 1,
        ease: "none",
        onUpdate: () => progress.set(state.progress),
        scrollTrigger: { trigger, start, end, scrub }
      });
      // Start where the page already is (a restored or linked scroll position), never from 0.
      if (tween.scrollTrigger) tween.progress(tween.scrollTrigger.progress);
    },
    { dependencies: [target, start, end, scrub] }
  );
  return progress;
}

/**
 * A pinned chapter's pose position (0 … steps − 1) straight from its scrubbed progress through the storyboard's pose
 * curve, and `step`, the whole pose reached (React state, set only when it changes).
 */
export function useChapterPose(
  progress: MotionValue<number>,
  pose: (progress: number) => number,
  steps: number
) {
  const position = useTransform(progress, (value) =>
    Math.min(steps - 1, Math.max(0, pose(value)))
  );
  const [step, setStep] = useState(() => Math.floor(position.get() + 1e-6));
  useMotionValueEvent(position, "change", (value) => {
    const reached = Math.floor(value + 1e-6);
    setStep((current) => (current === reached ? current : reached));
  });
  return { position, step };
}

/** Reports `id` as the current chapter while the section crosses 40% of the viewport. */
export function useChapterActivity(
  target: RefObject<HTMLElement | null>,
  id: ChapterId,
  onActive: ((id: ChapterId) => void) | undefined
) {
  const report = useRef(onActive);
  useEffect(() => {
    report.current = onActive;
  }, [onActive]);
  useGSAP(
    () => {
      const trigger = target.current;
      if (!trigger) return;
      ScrollTrigger.create({
        trigger,
        start: "top 40%",
        end: "bottom 40%",
        onToggle: (self) => {
          if (self.isActive) report.current?.(id);
        }
      });
    },
    { dependencies: [target, id] }
  );
}
