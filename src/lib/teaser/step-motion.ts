import { transform } from "motion";
import {
  chapterExitHoldVh,
  createTimeline,
  scrollChapters,
  type PinnedChapter
} from "./choreography";

/**
 * Scroll distance through the analogue intro, in svh.
 * 100svh equals one viewport. 300svh is 3 viewports of scrolling, about
 * 3000–3900px on a screen 1000–1300px tall.
 */
export const analogueScrollTravelVh = 300;

/** Scroll distance, in svh, of every pinned Blink chapter plus the invitation. */
export function blinkScrollTravelVh() {
  const chapters = (Object.keys(scrollChapters) as PinnedChapter[]).reduce(
    (travel, id) => {
      const timeline = createTimeline(scrollChapters[id]);
      const geometry = chapterGeometry(
        timeline.travelVh,
        chapterExitHoldVh[id] ?? 0
      );
      return travel + geometry.heightVh - 100;
    },
    0
  );
  return chapters + sectionHeightVh(0) - 100;
}

/** Pinned runway: one viewport plus the analogue scroll distance. */
export function analogueRunwayHeightVh() {
  return analogueScrollTravelVh + 100;
}

/**
 * ScrollTrigger `scrub` for the pinned chapters: a pose follows the scroll and catches up within this many seconds, so
 * a flick reads as one smooth move and a slow drag stays under the finger. Scroll position alone sets the pose.
 */
export const chapterScrub = 0.5;

/**
 * A pose curve for a chapter cut into equal shares, one per step: each move runs over `share` of the chapter
 * just before its step's boundary, so the move ends where the next step's hold starts.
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

export const sectionHeightScale = 1.3;
export function sectionHeightVh(travelVh: number) {
  if (!Number.isFinite(travelVh) || travelVh < 0)
    throw new RangeError("Section travel must be finite and non-negative.");
  return (100 + travelVh) * sectionHeightScale;
}

/** Add reading room after the final pose without moving earlier scroll cues. */
export function chapterGeometry(travelVh: number, exitHoldVh = 0) {
  if (!Number.isFinite(exitHoldVh) || exitHoldVh < 0)
    throw new RangeError("Exit hold must be finite and non-negative.");
  const baseHeight = sectionHeightVh(travelVh);
  const baseTravel = baseHeight - 100;
  return {
    heightVh: baseHeight + exitHoldVh,
    motionEnd: baseTravel / (baseTravel + exitHoldVh),
  };
}

