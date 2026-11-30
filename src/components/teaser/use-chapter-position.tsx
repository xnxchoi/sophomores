"use client";

import { useEffect, useState } from "react";
import {
  animate,
  transform,
  useMotionValue,
  type AnimationPlaybackControls,
  type MotionValue,
  type ValueAnimationTransition
} from "motion/react";

/** Touch follows the scroll through a short critically damped spring: continuous, never a jump. */
const touchFollow = { type: "spring", visualDuration: 0.3, bounce: 0 } as const;

/**
 * A pose curve for a chapter cut into equal shares, one per step: each move runs over `share` of the chapter
 * just before its step's boundary, so the move ends where a wheel step starts.
 */
export function equalStepPose(steps: number, share: number) {
  const slice = 1 / Math.max(1, steps);
  const width = Math.min(Math.max(0, share), slice / 2);
  const input = [0];
  const output = [0];
  for (let step = 1; step < steps; step++) {
    input.push(step * slice - width, step * slice);
    output.push(step - 1, step);
  }
  input.push(1);
  output.push(steps - 1);
  return transform(input, output);
}

/**
 * A pinned chapter's pose position (0 … steps − 1) from its scroll progress.
 *
 * Wheel and trackpad: the scroll picks a step and Motion plays the move to it over `stepTransition`.
 * Touch (coarse pointer): the position follows the scroll through the same pose curve. A phone flick travels
 * several screens, so a step that plays on its own clock reads as nothing for a long stretch and then a burst
 * after the finger has stopped; following the scroll keeps each move under the finger, at the finger's speed.
 * `step` is the same on both: the step the pose has reached.
 */
export function useChapterPosition(
  progress: MotionValue<number>,
  pose: (progress: number) => number,
  steps: number,
  stepTransition: ValueAnimationTransition<number>
) {
  const position = useMotionValue(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    let playback: AnimationPlaybackControls | null = null;
    let target = -1;

    const seek = (value: number) => {
      const continuous = Math.min(steps - 1, Math.max(0, pose(value)));
      const destination = Math.floor(continuous + 1e-6);
      const initial = target === -1;
      const changed = destination !== target;
      target = destination;
      if (changed) setStep(destination);

      if (initial) {
        playback?.stop();
        playback = null;
        position.jump(coarse.matches ? continuous : destination);
      } else if (coarse.matches) {
        if (Math.abs(position.get() - continuous) < 1e-4) return;
        playback = animate(position, continuous, touchFollow);
      } else if (changed) {
        playback?.stop();
        playback = animate(position, destination, stepTransition);
        if (document.visibilityState === "hidden") playback.pause();
      }
    };

    const syncVisibility = () => {
      if (document.visibilityState === "hidden") playback?.pause();
      else playback?.play();
    };
    // A pointer change (a tablet's keyboard and trackpad) settles on the current pose under the new driver.
    const repose = () => {
      target = -1;
      seek(progress.get());
    };

    const unsubscribe = progress.on("change", seek);
    document.addEventListener("visibilitychange", syncVisibility);
    coarse.addEventListener("change", repose);
    seek(progress.get());

    return () => {
      playback?.stop();
      unsubscribe();
      document.removeEventListener("visibilitychange", syncVisibility);
      coarse.removeEventListener("change", repose);
    };
  }, [progress, pose, steps, stepTransition, position]);

  return { position, step };
}
