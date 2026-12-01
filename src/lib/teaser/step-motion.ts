import { warpReversedTiming } from "../motion-tokens";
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

/** Total scroll travel (svh) for the reversed warp runway (Parts 3–5). */
export function reversedWarpTravelVh() {
  return (
    warpReversedTiming.reverseTravelVh +
    warpReversedTiming.revealTravelVh +
    warpReversedTiming.forwardTravelVh
  );
}

/** Pinned runway height (svh) for the reversed warp runway (Parts 3–5). */
export function reversedWarpRunwayHeightVh() {
  return reversedWarpTravelVh() + 100;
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

