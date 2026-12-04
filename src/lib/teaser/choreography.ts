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
 * A text's place at a step: blink.capital's .strategy__card--position{index}{step} transforms (its CSS, read live
 * 5 Dec; owner, 5 Dec: port Blink exactly), as translate percentages of the card and a scale. `distance` is how many
 * steps back the text is (0 = the newest). Desktop climbs up and left in a staircase; phones (max-width 767px) climb
 * straight up the centre. Blink has three texts and stops moving them two steps back; ours has four, so a text three
 * steps back carries on one more stair (join alteration, marked below). Texts not yet reached are not shown.
 */
export function conversationPose(index: number, distance: number, layout: "desktop" | "mobile") {
  if (!Number.isInteger(index) || !Number.isInteger(distance) || index < 0 || distance < 0)
    throw new RangeError("A text's pose needs its index and a distance of zero or more steps back.");
  const scale = 0.85 ** Math.min(distance, 3);
  if (layout === "mobile") {
    const y = [-50, index === 0 ? -100 : -220, -260, /* join alteration */ -420][Math.min(distance, 3)];
    return { x: -50, y, scale };
  }
  const desktop: ReadonlyArray<readonly [number, number]> = [
    index === 0 ? [-50, -50] : index === 1 ? [-20, -20] : [-20, -50],
    index === 0 ? [-75, -105] : [-70, -265],
    [-115, -330],
    /* join alteration: Blink stops at two steps back */ [-155, -555]
  ];
  const [x, y] = desktop[Math.min(distance, 3)];
  return { x, y, scale };
}
