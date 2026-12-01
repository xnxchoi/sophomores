export type ChapterTiming = {
  steps: number;
  holdVh: number;
  transitionVh: number;
  stepHoldsVh?: readonly number[];
};

// One unit is 1% of the viewport, so 100svh is one screen. Increase holdVh to
// give every pose about one viewport of scrolling before the next one begins.
// Transition distance stays independent: longer holds never make transitions sluggish.
export const scrollChapters = {
  hero: { steps: 3, holdVh: 33.3, transitionVh: 0 },
  orbit: { steps: 4, holdVh: 50, transitionVh: 0 },
  texts: { steps: 4, holdVh: 50, transitionVh: 0 }
} as const satisfies Record<string, ChapterTiming>;

export type PinnedChapter = keyof typeof scrollChapters;
// Extra scroll distance after blur headings resolve; earlier cues stay put.
/** Post-warp aurora zoom, in svh. 60% of the previous 940svh hero motion. */
export const heroAuroraZoomVh = 564;

export const chapterExitHoldVh: Partial<Record<PinnedChapter, number>> = {
  hero: 60,
};
export type ChapterId = PinnedChapter | "contacts";

// This constructs keyframe DATA only. Motion owns measurement, interpolation and playback.
export function createTimeline({
  steps,
  holdVh,
  transitionVh,
  stepHoldsVh
}: ChapterTiming) {
  if (
    !Number.isInteger(steps) ||
    steps < 1 ||
    ![holdVh, transitionVh].every((n) => Number.isFinite(n) && n > 0)
  )
    throw new RangeError(
      "Chapter timing requires a positive step count and scroll distances."
    );
  const holds =
    stepHoldsVh ?? Array.from({ length: steps }, () => holdVh);
  if (holds.length !== steps || holds.some((hold) => !Number.isFinite(hold) || hold <= 0))
    throw new RangeError(
      "Chapter timing requires one positive hold for every step."
    );
  let cursor = 0;
  const spans: number[] = [];
  for (let step = 0; step < steps; step++) {
    spans.push(cursor, cursor + holds[step]);
    cursor += holds[step];
    if (step < steps - 1) cursor += transitionVh;
  }
  const travelVh = cursor;
  const input = spans.map((distance) => distance / travelVh);
  const output = Array.from({ length: steps }, (_, i) => [i, i]).flat();
  return { input, output, travelVh };
}

/**
 * Each text's pose at every step of the conversation (keyframe DATA, Motion interpolates): below and hidden until its
 * turn, centred on its turn, then lifting, shrinking and fading as later texts arrive. The first three lifts keep the
 * earlier hand-tuned spacing; later ones carry on at the same pitch.
 */
const textLift = { desktop: [-50, -130, -260, -400], mobile: [-50, -130, -330, -530] } as const;
const textOpacity = [1, 0.55, 0.3, 0] as const;

export function conversationPose(index: number, count: number, layout: "desktop" | "mobile") {
  if (!Number.isInteger(index) || !Number.isInteger(count) || index < 0 || index >= count)
    throw new RangeError("A text's index must fall inside the conversation.");
  const steps = Array.from({ length: count }, (_, step) => step - index);
  const lift = textLift[layout];
  const at = <T,>(list: readonly T[], distance: number) => list[Math.min(distance, list.length - 1)];
  return {
    // One centred column on every layout: the thread climbs straight up. Blink's desktop texts drifted left a quarter
    // card per step and arrived from the right; that staircase is dropped.
    x: steps.map(() => "-50%"),
    y: steps.map((d) => (d < 0 ? "35%" : `${at(lift, d) - Math.max(0, d - lift.length + 1) * 140}%`)),
    scale: steps.map((d) => (d < 0 ? 0.3 : 0.85 ** d)),
    opacity: steps.map((d) => (d < 0 ? 0 : at(textOpacity, d)))
  };
}
