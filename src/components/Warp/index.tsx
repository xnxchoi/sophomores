"use client";
import { useTranslations } from "next-intl";

import dynamic from "next/dynamic";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type MouseEvent
} from "react";
import { useLenis } from "lenis/react";
import type { LenisOptions } from "lenis";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";
import { clamp, cubicBezier, transform as mapValues } from "motion";
import { MathUtils } from "three";
import {
  AnimatePresence,
  animate,
  type AnimationPlaybackControls,
  type MotionValue,
  motion,
  stagger,
  transform,
  useAnimate,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useMotionTemplate,
  useTransform
} from "motion/react";
import { Orbit } from "@/components/teaser/orbit";
import { useSectionSteps } from "@/components/teaser/section-steps";
import { TeaserContinuation } from "@/components/teaser/continuation";
import { ChapterNav } from "@/components/teaser/chapter-nav";
import { Hero } from "@/components/teaser/hero";
import { useTeaserContent } from "@/components/teaser/content-provider";
import { BlurText } from "@/components/blur-text";
import { navigateHome } from "@/lib/teaser/home-navigation";
import {
  auroraProblemLook,
  beatLocks,
  sectionLengths,
  siteScroll,
  warpReversedTiming,
  warpScroll
} from "@/lib/motion-tokens";
import { lockBeat, useScrollStops } from "@/components/shell/site-scroll";
import { type ChapterId } from "@/lib/teaser/choreography";
import {
  analogueRunwayHeightVh,
  reversedWarpRunwayHeightVh,
  reversedWarpTravelVh
} from "@/lib/teaser/step-motion";
import {
  serverSnapshot,
  subscribeVisibility
} from "@/utils/browser/visibility";
import { createSequenceMappers, getWarpFrame, HANDOFF, TOR } from "./sequence";
import {
  createDefaultSequence,
  validateSequenceDraft,
  type SequenceDomain,
  type SequenceDraft
} from "./_shared/sequence-editor";
import Link from "next/link";
import {
  coronaRestoreBlend,
  DEFAULT_WARP_TUNING,
  type WarpTuning
} from "./_shared/tuning";
import { useRPStore } from "@/providers/RP_Pro";

/** Nothing to subscribe to: a snapshot that only differs between the server and the client. */
const noSubscription = () => () => {};

const WarpField = dynamic(() => import("./warp-field"), { ssr: false });
const WarpControls = dynamic(() => import("./dev-controls"), { ssr: false });
const SequenceEditorPanel = dynamic(() => import("./editor/sequence-editor"), {
  ssr: false
});
const tourProgress = transform([...TOR.seconds], [...TOR.progress]);
const tourTime = transform([...TOR.progress], [...TOR.seconds]);

const TOTAL_WARP_TRAVEL = reversedWarpTravelVh();
const REVERSE_END = warpReversedTiming.reverseTravelVh / TOTAL_WARP_TRAVEL;
const REVEAL_END =
  (warpReversedTiming.reverseTravelVh + warpReversedTiming.revealTravelVh) /
  TOTAL_WARP_TRAVEL;

// The reversed run starts where the orb hands over (warp progress 0.74) and ends at the point (0). Its ease is applied
// to the field's streaming travel, which is what reads as motion, then mapped back to progress through the travel
// curve's inverse (monotonic, so a sampled lookup through Motion's transform).
const REVERSE_FIELD_START = warpReversedTiming.reverseFieldStart;
const reverseFieldSamples = Array.from(
  { length: warpReversedTiming.reverseInverseSamples },
  (_, i) => REVERSE_FIELD_START * (i / (warpReversedTiming.reverseInverseSamples - 1)) ** 2
);
const reverseFieldAtTravel = mapValues(
  reverseFieldSamples.map((field) => getWarpFrame(field).travel),
  reverseFieldSamples
);
const reverseStartTravel = getWarpFrame(REVERSE_FIELD_START).travel;
const reverseEase = cubicBezier(...warpReversedTiming.reverseEase);

const windowProgress = (value: number, [lo, hi]: readonly [number, number]) =>
  clamp(0, 1, (value - lo) / Math.max(0.0001, hi - lo));

// Precise editor clock samples must not recommit the projected Warp scene:
// Motion's projection update can synchronously flush animation samples again.
function SequenceEditor({
  opening,
  progress,
  ...props
}: {
  opening: MotionValue<number>;
  progress: MotionValue<number>;
} & Omit<
  ComponentProps<typeof SequenceEditorPanel>,
  "openingTime" | "scrollProgress"
>) {
  const [openingPosition, setOpeningPosition] = useState(opening.get());
  const [scrollPosition, setScrollPosition] = useState(progress.get());
  useMotionValueEvent(opening, "change", setOpeningPosition);
  useMotionValueEvent(progress, "change", setScrollPosition);
  return (
    <SequenceEditorPanel
      {...props}
      openingTime={openingPosition * props.draft.openingDuration}
      scrollProgress={scrollPosition * 100}
    />
  );
}

/** The dev controls' percent readout, kept out of Warp so a scroll frame never re-renders the teaser. */
function WarpControlsBridge({
  progress,
  ...props
}: { progress: MotionValue<number> } & Omit<
  ComponentProps<typeof WarpControls>,
  "progress"
>) {
  const [percent, setPercent] = useState(() => Math.round(progress.get() * 100));
  useMotionValueEvent(progress, "change", (value) =>
    setPercent(Math.round(value * 100))
  );
  return <WarpControls {...props} progress={percent} />;
}

/** Analogue's word appear (main.js getTextEffect): from faint and 90% size, 0.5 s on [0.44,0,0,1], 0.05 s apart, once. */
const passageWordTransition = {
  duration: 0.5,
  ease: [0.44, 0, 0, 1],
  delay: stagger(0.05)
} as const;

/** One passage line as words that appear one after another (Analogue). */
function PassageWords({ text, line }: { text: string; line: 1 | 2 }) {
  const words = text.split(/\s+/).filter(Boolean);
  // Screen readers get the sentence once; the animated words are visual only.
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <Fragment key={index}>
            {index > 0 && " "}
            <motion.span
              className="inline-block"
              initial={{ opacity: 0.001, scale: 0.9 }}
              data-passage-word={line}
            >
              {word}
            </motion.span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/** Single character of Text 1 that wipes in left-to-right from scroll during Part 4. */
function WipeChar({
  character,
  index,
  count,
  reveal
}: {
  character: string;
  index: number;
  count: number;
  reveal: MotionValue<number>;
}) {
  const span = Math.max(1, count);
  const start = (index / span) * 0.65;
  const end = start + 0.35;
  const opacity = useTransform(reveal, [start, end], [0, 1]);
  return (
    <motion.span
      className="inline-block whitespace-pre"
      style={{ opacity }}
      data-warp-char=""
    >
      {character}
    </motion.span>
  );
}

export const Warp = () => {
  const t = useTranslations("System");
  const lenis = useLenis();
  const copy = useTeaserContent();
  const left = copy.preludeTitleLeft ?? "The best questions";
  const right = copy.preludeTitleRight ?? "come from people you haven't met yet.";
  const leftChars = useMemo(() => Array.from(left), [left]);
  const rightChars = useMemo(() => Array.from(right), [right]);
  const characterCount = leftChars.length + rightChars.length;
  const sequenceDefaults = useMemo(
    () => createDefaultSequence(characterCount),
    [characterCount]
  );
  const [sequenceDraft, setSequenceDraft] = useState(sequenceDefaults);
  const initialMappers = useMemo(
    () => createSequenceMappers(sequenceDefaults),
    [sequenceDefaults]
  );
  const sequenceMappers = useMotionValue(initialMappers);
  const draftRef = useRef(sequenceDraft);
  const sequenceEdited = useRef(false);
  const [tuning, setTuning] = useState<WarpTuning>(DEFAULT_WARP_TUNING);

  const problemRef = useRef<HTMLDivElement>(null);
  const orbToWarpRef = useRef<HTMLElement>(null);
  const runway = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const { progressMotion: heroProgress, step: heroStep } = useSectionSteps(
    heroRef,
    3
  );

  const previousHeroStep = useRef(heroStep);
  useEffect(() => {
    const prev = previousHeroStep.current;
    previousHeroStep.current = heroStep;
    // SectionHero locks only on a one-step advance (`b === S - 1`): a jump of two steps does not lock.
    if (heroStep === prev + 1) {
      if (heroStep === 2) {
        lockBeat(beatLocks.hero.last);
      } else if (heroStep === 1) {
        lockBeat(beatLocks.hero.advance);
      }
    }
  }, [heroStep]);

  // False in the server render and hydration, true once on the client: the opening plays in the browser only.
  const mounted = useSyncExternalStore(noSubscription, () => true, () => false);
  // Arriving by a link, the route curtain covers the page until it has loaded (owner, 2 Dec); the opening waits for
  // the curtain's wipe to end (RP_Ui isTransitioningWipe, cleared once the curtain has opened).
  const wipe = useRPStore((state) => state.isTransitioningWipe);
  const openingActive = mounted && !wipe;

  const ready = useMotionValue(0);
  const headlineScope = useRef<HTMLDivElement>(null);
  const jumpControl = useRef<AnimationPlaybackControls | null>(null);
  const jumpGeneration = useRef(0);
  const playbackIntent = useRef({ scroll: false });
  const [editorPlaying, setEditorPlaying] = useState<SequenceDomain | null>(
    null
  );
  const [editorReady, setEditorReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const writePhase = useCallback((phase: string) => {
    if (mainRef.current && mainRef.current.dataset.phase !== phase)
      mainRef.current.setAttribute("data-phase", phase);
  }, []);

  const [current, setCurrent] = useState<ChapterId>("orbit");
  const [inWarp, setInWarp] = useState(false);
  const visible = useSyncExternalStore(
    subscribeVisibility,
    () => !document.hidden,
    serverSnapshot
  );

  const problemInView = useInView(problemRef);
  const orbToWarpInView = useInView(orbToWarpRef);
  const preludeInView = useInView(runway);
  const coronaInView = useInView(heroRef);
  const inView =
    problemInView || orbToWarpInView || preludeInView || coronaInView;

  const { scrollYProgress: orbToWarpProgress, range: orbToWarpRange } = useLenisScrollProgress(orbToWarpRef, ["start start", "end end"]);
  const { scrollYProgress: runwayProgress, range: runwayRange } = useLenisScrollProgress(runway, ["start start", "end end"]);
  // One gesture, one beat (owner, 5 Dec): a gesture stops at the hand-over into the warp, at the end of the reversed run,
  // at the end of the reveal, and at the end of the runway.
  useScrollStops(() => {
    const handover = orbToWarpRange.current;
    const { from, to } = runwayRange.current;
    const stops = handover.to - handover.from > 1 ? [handover.from] : [];
    if (to - from > 1) stops.push(from + (to - from) * REVERSE_END, from + (to - from) * REVEAL_END, to);
    return stops;
  });
  const coronaProgress = useTransform(heroProgress, [0, 1], [0, 1]);

  // Overall forward study progress (0..0.7 in Part 5, 0.7..1.0 in Part 6 Hero).
  const overallProgress = useTransform(() => {
    const r = runwayProgress.get();
    if (r < REVEAL_END) return 0;
    if (r < 1) return ((r - REVEAL_END) / (1 - REVEAL_END)) * HANDOFF;
    return HANDOFF + heroProgress.get() * 0.3;
  });

  const studyFrame = useTransform(() =>
    sequenceMappers.get().frame(overallProgress.get())
  );

  // Reversed -> reveal -> forward warp progress (0..0.76).
  const warpProgress = useTransform(() => {
    const r = runwayProgress.get();
    if (r <= 0) {
      const handoff = orbToWarpProgress.get();
      return REVERSE_FIELD_START + warpReversedTiming.orbHandoffFieldSpan * (1 - handoff);
    }
    if (r < REVERSE_END) {
      return reverseFieldAtTravel(reverseStartTravel * (1 - reverseEase(r / REVERSE_END)));
    }
    if (r < REVEAL_END) {
      return 0;
    }
    return studyFrame.get().warpProgress;
  });

  // Aurora ring settlement: 1 in Part 1, 1 -> 0 in Part 2, 0 in Parts 3-4, 0 -> 1 in Part 5-6.
  const settlement = useTransform(() => {
    const r = runwayProgress.get();
    if (r <= 0) {
      return 1 - orbToWarpProgress.get();
    }
    if (r < REVEAL_END) {
      return 0;
    }
    return studyFrame.get().settlement;
  });

  // Scroll-driven opening lights (uOpening in warp-shaders): 1 before Part 4, 0 -> 1 in Part 4, 1 in Part 5+.
  const opening = useTransform(() => {
    const r = runwayProgress.get();
    if (r < REVERSE_END) return 1;
    if (r < REVEAL_END) {
      const local = (r - REVERSE_END) / (REVEAL_END - REVERSE_END);
      return windowProgress(local, warpReversedTiming.revealLightsWindow);
    }
    return 1;
  });

  // Fades rays down into a single point at the end of Part 3.
  const raysMask = useTransform(() => {
    const r = runwayProgress.get();
    if (r > 0 && r < REVERSE_END) {
      const local = r / REVERSE_END;
      const [lo, hi] = warpReversedTiming.reverseRaysFadeWindow;
      return 1 - MathUtils.smoothstep(local, lo, hi);
    }
    return 1;
  });

  // Quiet single point at the end of Part 3, then lights up in Part 4.
  // How far the streaks reach while the run narrows (fraction of the corner distance); unlimited elsewhere.
  const raysReach = useTransform(() => {
    const r = runwayProgress.get();
    if (r > 0 && r < REVERSE_END) {
      const [from, to] = warpReversedTiming.reverseRaysReach;
      return MathUtils.lerp(from, to, reverseEase(r / REVERSE_END));
    }
    return warpReversedTiming.raysReachUnlimited;
  });
  // The point's pixel floor eases in with the reversed run and stays through the hold and reveal; none in the forward warp.
  const pointFloor = useTransform(() => {
    const r = runwayProgress.get();
    if (r <= 0) return 0;
    return r < REVERSE_END ? reverseEase(r / REVERSE_END) : 1;
  });

  // The point's core gain eases in with the same run, so the held point reads white, not grey: at the hold its core
  // (pointBrightness .51 × the .55 dim, plus bloom) peaked at alpha ~.38, 97/255 on phone and desktop alike.
  const pointGain = useTransform(() => {
    const weight = pointFloor.get();
    return MathUtils.lerp(1, warpReversedTiming.reversePointGain, weight);
  });

  const pointIntensity = useTransform(() => {
    const r = runwayProgress.get();
    if (r > 0 && r < REVERSE_END) {
      const local = r / REVERSE_END;
      return MathUtils.lerp(
        1,
        warpReversedTiming.reversePointIntensity,
        MathUtils.smoothstep(local, ...warpReversedTiming.reversePointDimWindow)
      );
    }
    if (r >= REVERSE_END && r < REVEAL_END) {
      const local = (r - REVERSE_END) / (REVEAL_END - REVERSE_END);
      const [lo, hi] = warpReversedTiming.revealPointWindow;
      return MathUtils.lerp(
        warpReversedTiming.reversePointIntensity,
        1,
        MathUtils.smoothstep(local, lo, hi)
      );
    }
    return 1;
  });

  // Static & subdued aurora in Part 1–2; live & bright at the turn into Part 6.
  const auroraMotion = useTransform((): number =>
    runwayProgress.get() < REVEAL_END ? auroraProblemLook.motionSpeed : 1
  );
  const ringBrightnessScale = useTransform((): number =>
    runwayProgress.get() < REVEAL_END ? auroraProblemLook.brightness : 1
  );
  const ringSaturationScale = useTransform((): number =>
    runwayProgress.get() < REVEAL_END ? auroraProblemLook.saturation : 1
  );

  // Motion updates the existing scene node, never React state or a second loop.
  const sceneFilter = useTransform(() => {
    const blur = MathUtils.lerp(
      tuning.blur,
      0,
      coronaRestoreBlend(settlement.get())
    );
    return blur > 0 ? `blur(${blur}px)` : "none";
  });
  const coronaOpacity = useTransform(heroProgress, [0.7, 1], [1, 0]);
  const sceneOpacity = useTransform(
    () => ready.get() * coronaOpacity.get()
  );

  const orbShrinkOpacity = useTransform(() => {
    const v = orbToWarpProgress.get();
    return MathUtils.smoothstep(v, 0.02, 0.16) * (1 - MathUtils.smoothstep(v, 0.8, 0.94));
  });

  const reverseLineOpacity = useTransform(() => {
    const r = runwayProgress.get();
    if (r <= 0 || r >= REVERSE_END) return 0;
    const local = r / REVERSE_END;
    return (
      MathUtils.smoothstep(local, 0.05, 0.22) *
      (1 - MathUtils.smoothstep(local, 0.78, 0.95))
    );
  });

  // Scroll-driven character wipe for Beat 7 (Text 1) during Part 4.
  const text1Reveal = useTransform(() => {
    const r = runwayProgress.get();
    if (r < REVERSE_END) return 0;
    if (r < REVEAL_END) {
      const local = (r - REVERSE_END) / (REVEAL_END - REVERSE_END);
      return windowProgress(local, warpReversedTiming.revealTextWindow);
    }
    return 1;
  });

  const compact = useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia("(max-width: 767.98px)");
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia("(max-width: 767.98px)").matches,
    () => false
  );
  const compactHeadlineFade = useTransform(
    studyFrame,
    (value) => 1 - MathUtils.smoothstep(value.passageLift, 0.2, 0.34)
  );
  const headlineOpacity = useTransform(() => {
    const r = runwayProgress.get();
    if (r < REVERSE_END) return 0;
    if (r < REVEAL_END) return ready.get();
    return (
      studyFrame.get().headlineOpacity *
      ready.get() *
      (compact ? compactHeadlineFade.get() : 1)
    );
  });

  // Analogue's side words, stage 1 (main.js "Text Move Left/Right"): x 0 -> -/+320 px (tablet 190) with scale 1 -> 0.5,
  // linear on the scroll, no spring. Stage 2 (+/-310 on a 500/60 spring while its card shrinks) has no counterpart here:
  // our warp carries on into the corona instead of shrinking into a card (join, docs/qa/teaser-base-values-20261205.md).
  const headlineSplit = useTransform(studyFrame, (value) => value.headlineSplit);
  const headlineScale = useTransform(studyFrame, (value) => value.headlineScale);
  const headlineSpreadPx = useTransform(
    () => headlineSplit.get() * (typeof window !== "undefined" && window.innerWidth < 1200 ? 190 : 320)
  );
  const leftX = useTransform(headlineSpreadPx, (value) => `${-value}px`);
  const rightX = useTransform(headlineSpreadPx, (value) => `${value}px`);

  const passageOpacity = useTransform(() => {
    if (runwayProgress.get() < REVEAL_END) return 0;
    return studyFrame.get().passageOpacity * ready.get();
  });

  const passageLiftVh = useTransform(() => {
    const travel = draftRef.current.clips.passageTravel;
    const windowVh =
      (((travel.end - travel.start) / 100) * (analogueRunwayHeightVh() - 100)) /
      HANDOFF;
    const past = Math.max(
      0,
      (overallProgress.get() * 100 - travel.end) / (travel.end - travel.start)
    );
    return 100 - (studyFrame.get().passageLift + past) * windowVh;
  });
  // Analogue's headline box rides the page in normal flow (Lenis only): the lift follows the scroll directly, no spring.
  const passageLift = useMotionTemplate`${passageLiftVh}svh`;

  const [passageScope, animatePassage] = useAnimate<HTMLParagraphElement>();
  const passageShown = useRef({ 1: false, 2: false });
  const wordRuns = useRef<
    Partial<Record<1 | 2, AnimationPlaybackControls>>
  >({});
  const stopWordRun = (
    scope: { animations: AnimationPlaybackControls[] },
    line: 1 | 2
  ) => {
    const previous = wordRuns.current[line];
    if (!previous) return;
    previous.stop();
    const at = scope.animations.indexOf(previous);
    if (at !== -1) scope.animations.splice(at, 1);
    delete wordRuns.current[line];
  };
  useMotionValueEvent(overallProgress, "change", (value) => {
    if (!passageScope.current) return;
    const { passageLine1, passageLine2 } =
      draftRef.current.clips;
    // Analogue plays the words once (inView, once): scrolling back above them leaves them shown.
    for (const [line, clip] of [
      [1, passageLine1],
      [2, passageLine2]
    ] as const) {
      if (passageShown.current[line] || value < clip.start / 100) continue;
      passageShown.current[line] = true;
      stopWordRun(passageScope, line);
      wordRuns.current[line] = animatePassage(
        `[data-passage-word="${line}"]`,
        { opacity: 1, scale: 1 },
        passageWordTransition
      );
    }
  });

  // The warp runway scrolls on analogue's Lenis options, the rest of the teaser on the site's. They switch in the scroll
  // frame that crosses the boundary (was a React effect after the next render, at least a frame late, mid-gesture),
  // and the touch mode (syncTouch) only between touches, so a finger already on the glass keeps the behaviour it
  // started with (motion audit, 2 Dec).
  // Lenis's options object is Lenis's own, written in place (its API); held in a ref so the scroll frame can reach it.
  const lenisRef = useRef<typeof lenis>(undefined);
  const lenisMode = useRef<boolean | null>(null);
  const pendingTouchMode = useRef<boolean | null>(null);
  const touching = useRef(false);
  const applyScrollMode = useCallback(
    (warp: boolean) => {
      const target = lenisRef.current;
      if (!target || lenisMode.current === warp) return;
      lenisMode.current = warp;
      const options: Partial<LenisOptions> = warp
        ? warpScroll
        : {
            duration: siteScroll.duration,
            easing: siteScroll.easing,
            syncTouch: siteScroll.syncTouch,
            wheelMultiplier: siteScroll.wheelMultiplier
          };
      const { syncTouch, ...rest } = options;
      Object.assign(target.options, rest);
      if (syncTouch === undefined) return;
      if (touching.current) pendingTouchMode.current = syncTouch;
      else target.options.syncTouch = syncTouch;
    },
    []
  );
  useEffect(() => {
    if (!lenis) return;
    lenisRef.current = lenis;
    const target = lenis;
    const onTouchStart = () => {
      touching.current = true;
    };
    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length > 0) return;
      touching.current = false;
      if (pendingTouchMode.current === null) return;
      target.options.syncTouch = pendingTouchMode.current;
      pendingTouchMode.current = null;
    };
    // Capture phase, so a descendant stopping a touch can't leave the bookkeeping stuck mid-touch.
    window.addEventListener("touchstart", onTouchStart, { passive: true, capture: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true, capture: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true, capture: true });
    applyScrollMode(runwayProgress.get() > 0 && runwayProgress.get() < 1);
    return () => {
      window.removeEventListener("touchstart", onTouchStart, { capture: true });
      window.removeEventListener("touchend", onTouchEnd, { capture: true });
      window.removeEventListener("touchcancel", onTouchEnd, { capture: true });
      lenisMode.current = null;
      pendingTouchMode.current = null;
      if (lenisRef.current === target) lenisRef.current = undefined;
      Object.assign(target.options, {
        duration: siteScroll.duration,
        easing: siteScroll.easing,
        syncTouch: siteScroll.syncTouch,
        wheelMultiplier: siteScroll.wheelMultiplier
      });
    };
  }, [lenis, applyScrollMode, runwayProgress]);

  // Track the warp section boundary for the scroll mode (above, in this frame) and ChapterNav visibility.
  useMotionValueEvent(runwayProgress, "change", (value) => {
    const warp = value > 0 && value < 1;
    applyScrollMode(warp);
    setInWarp(warp);
    if (value < 0.5) {
      setCurrent((prev) => (prev === "hero" ? "orbit" : prev));
    }
  });
  useEffect(() => {
    const value = runwayProgress.get();
    setInWarp(value > 0 && value < 1);
  }, [runwayProgress]);

  const updatePhase = useCallback(() => {
    const r = runwayProgress.get();
    if (r <= 0) {
      writePhase(orbToWarpProgress.get() > 0 ? "Orb to warp" : "Problem");
      return;
    }
    if (r < REVERSE_END) {
      writePhase(r / REVERSE_END > 0.85 ? "Point" : "Warp reversed");
      return;
    }
    if (r < REVEAL_END) {
      writePhase("Opening reveal");
      return;
    }
    writePhase(sequenceMappers.get().frame(overallProgress.get()).phase);
  }, [orbToWarpProgress, overallProgress, runwayProgress, sequenceMappers, writePhase]);

  useMotionValueEvent(orbToWarpProgress, "change", updatePhase);
  useMotionValueEvent(runwayProgress, "change", updatePhase);
  useMotionValueEvent(overallProgress, "change", updatePhase);

  useEffect(() => {
    if (sequenceEdited.current || draftRef.current === sequenceDefaults) return;
    draftRef.current = sequenceDefaults;
    setSequenceDraft(sequenceDefaults);
    sequenceMappers.set(initialMappers);
  }, [sequenceDefaults, initialMappers, sequenceMappers]);

  const markReady = useCallback(() => {
    if (ready.get()) return;
    ready.set(1);
    setEditorReady(true);
    updatePhase();
  }, [ready, updatePhase]);

  useEffect(
    () => () => {
      jumpControl.current?.stop();
      ready.set(0);
    },
    [ready]
  );

  useEffect(() => {
    const control = jumpControl.current;
    if (!control) return;
    if (!visible && control.state === "running") control.pause();
    else if (
      visible &&
      control.state === "paused" &&
      playbackIntent.current.scroll
    )
      control.play();
  }, [visible]);

  const stopJump = () => {
    jumpGeneration.current += 1;
    playbackIntent.current.scroll = false;
    jumpControl.current?.stop();
    jumpControl.current = null;
    setPlaying(false);
    setEditorPlaying(null);
  };

  // Seek within the forward study (0..HANDOFF -> Part 5 in runway, HANDOFF..1 -> Hero).
  const seek = (value: number) => {
    if (!runway.current || !heroRef.current) return;
    const top = runway.current.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(
      0,
      runway.current.offsetHeight - window.innerHeight
    );
    const heroTop =
      heroRef.current.getBoundingClientRect().top + window.scrollY;
    const heroTravel = Math.max(
      0,
      heroRef.current.offsetHeight - window.innerHeight
    );
    const target =
      value <= HANDOFF
        ? top + travel * (REVEAL_END + (1 - REVEAL_END) * (value / HANDOFF))
        : heroTop + heroTravel * ((value - HANDOFF) / 0.3);
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: target, behavior: "instant" });
  };

  const scrollToRunwayFraction = (fraction: number) => {
    if (!runway.current) return;
    const top = runway.current.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(
      0,
      runway.current.offsetHeight - window.innerHeight
    );
    const target = top + travel * clamp(0, 1, fraction);
    if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: target, behavior: "instant" });
  };

  const onChapterHome = (event: MouseEvent<HTMLAnchorElement>) =>
    navigateHome(event, {
      updateHash: () => {
        if (window.location.hash !== "#hero")
          window.history.pushState(window.history.state, "", "#hero");
      },
      scrollTo: () => {
        const element = heroRef.current;
        if (!element) return;
        const top = element.getBoundingClientRect().top + window.scrollY;
        if (lenis) lenis.scrollTo(top);
        else window.scrollTo({ top, behavior: "instant" });
      }
    });

  const replay = () => {
    stopJump();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, behavior: "instant" });
  };

  const playJump = () => {
    if (playing) {
      stopJump();
      return;
    }
    if (!ready.get()) return;
    const start = overallProgress.get() >= HANDOFF ? 0 : overallProgress.get();
    if (start === 0) seek(0);
    setPlaying(true);
    playbackIntent.current.scroll = true;
    setEditorPlaying("scroll");
    const generation = ++jumpGeneration.current;
    const from = tourTime(start);
    jumpControl.current = animate(from, TOR.duration, {
      duration: TOR.duration - from,
      ease: "linear",
      onUpdate: (time) => seek(tourProgress(time)),
      onComplete: () => {
        if (generation !== jumpGeneration.current) return;
        playbackIntent.current.scroll = false;
        setPlaying(false);
        setEditorPlaying(null);
      }
    });
  };

  const pauseSequence = () => {
    stopJump();
    setEditorPlaying(null);
  };

  const seekSequence = (domain: SequenceDomain, value: number) => {
    if (!ready.get() || !Number.isFinite(value)) return;
    pauseSequence();
    const draft = draftRef.current;
    if (domain === "opening") {
      const fraction = clamp(0, 1, value / draft.openingDuration);
      scrollToRunwayFraction(
        REVERSE_END + fraction * (REVEAL_END - REVERSE_END)
      );
    } else {
      seek(MathUtils.clamp(value / 100, 0, 1));
    }
  };

  const playSequence = (domain: SequenceDomain) => {
    if (!ready.get()) return;
    pauseSequence();
    if (domain === "scroll") playJump();
    else {
      scrollToRunwayFraction(REVERSE_END);
    }
  };

  const changeSequence = (next: SequenceDraft) => {
    const parsed = validateSequenceDraft(next);
    if (!parsed.success) return;
    pauseSequence();
    const draft = parsed.data;
    const mappers = createSequenceMappers(draft);
    sequenceEdited.current = true;
    draftRef.current = draft;
    setSequenceDraft(draft);
    sequenceMappers.set(mappers);
    updatePhase();
  };

  useEffect(() => {
    const interrupt = (event?: Event) => {
      if (
        event?.target instanceof Element &&
        event.target.closest("[data-warp-controls]")
      )
        return;
      jumpGeneration.current += 1;
      playbackIntent.current.scroll = false;
      jumpControl.current?.stop();
      jumpControl.current = null;
      setPlaying(false);
      setEditorPlaying(null);
    };
    const touchInterrupt = (event: TouchEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-warp-controls]")
      )
        return;
      interrupt();
    };
    const keyInterrupt = (event: KeyboardEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-warp-controls]")
      )
        return;
      if (
        [
          "ArrowDown",
          "ArrowUp",
          "PageDown",
          "PageUp",
          "Home",
          "End",
          " "
        ].includes(event.key)
      )
        interrupt();
    };
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", touchInterrupt, { passive: true });
    window.addEventListener("keydown", keyInterrupt);
    return () => {
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", touchInterrupt);
      window.removeEventListener("keydown", keyInterrupt);
    };
  }, []);

  return (
    <main
      ref={mainRef}
      className={
        "teaser relative isolate flex h-min w-full flex-col items-start overflow-visible bg-card p-0 text-foreground [body:has(&)_nextjs-portal]:hidden"
      }
      data-warp-study=""
      data-sequence-clips="openingField warpApproach ringSettlement"
      data-phase="Problem"
    >
      <Link
        href="#orbit"
        className="fixed top-2 left-2 z-50 -translate-y-24 bg-foreground p-3 text-card focus:translate-y-0"
      >
        {copy.skipLabel || t("skipToStory")}
      </Link>

      {/* Fixed WebGL backdrop across Parts 1–6 (subdued static aurora -> shrink -> reversed warp -> opening lights -> living aurora). */}
      <div className="pointer-events-none fixed inset-0 -z-10 flex flex-none flex-col items-center gap-0 overflow-visible p-0">
        <div className="relative flex h-svh w-full flex-none flex-col items-center gap-2.5 overflow-visible p-0">
          <div className="relative flex h-full w-full flex-none flex-col items-center gap-0 overflow-hidden p-0">
            <motion.div
              className="relative flex h-svh min-h-svh w-full min-w-full flex-none flex-row items-center gap-2.5 overflow-visible bg-card p-0"
              style={{ opacity: sceneOpacity, filter: sceneFilter }}
              data-warp-scene=""
            >
              <motion.div className="relative flex h-full w-full shrink-0 grow">
                <WarpField
                  tuning={tuning}
                  progress={warpProgress}
                  settlement={settlement}
                  opening={opening}
                  pointIntensity={pointIntensity}
                  raysMask={raysMask}
                  raysReach={raysReach}
                  pointFloor={pointFloor}
                  pointGain={pointGain}
                  auroraMotion={auroraMotion}
                  ringBrightnessScale={ringBrightnessScale}
                  ringSaturationScale={ringSaturationScale}
                  coronaProgress={coronaProgress}
                  active={visible && inView}
                  onReady={markReady}
                />
              </motion.div>
            </motion.div>
          </div>
        </div>
        <motion.p
          className="absolute inset-x-4 top-0 block p-0 text-center font-sans text-[clamp(19px,2vw,26px)] leading-[1.3] tracking-[-.025em] text-foreground [text-shadow:0_2px_12px_color-mix(in_oklab,var(--background)_53%,transparent)] md:inset-x-[30vw]"
          ref={passageScope}
          style={{ opacity: passageOpacity, y: passageLift }}
          data-warp-passage=""
          data-sequence-clips="passageTravel passageFadeIn passageFadeOut"
        >
          <span
            data-warp-passage-line=""
            data-sequence-clips="passageLine1 passageTravel passageFadeIn passageFadeOut"
          >
            <PassageWords text={copy.warpPassageLine1} line={1} />
          </span>{" "}
          <span
            data-warp-passage-line=""
            data-sequence-clips="passageLine2 passageTravel passageFadeIn passageFadeOut"
          >
            <PassageWords text={copy.commentary[0]} line={2} />
          </span>
        </motion.p>
      </div>

      {/* Part 1: Orb (the problem) — static, subdued aurora behind Beats 1, 2, 3 (orbit), 4. */}
      <div ref={problemRef} className="w-full" data-problem-orb="">
        <section
          id="problem"
          className="flex w-full items-center justify-center px-3 py-16 md:px-6"
          style={{ minHeight: `${sectionLengths.problemOpeningVh}svh` }}
          aria-labelledby="problem-opening-heading"
        >
          <h1
            id="problem-opening-heading"
            className="max-w-300 text-center font-teaser-serif text-teaser-heading text-balance md:tall:text-teaser-display teaser-wide:tall:text-[80px]"
          >
            <BlurText text={copy.openingLine} active={openingActive} />
          </h1>
        </section>

        <section
          className="flex w-full items-center justify-center px-3 py-16 md:px-6"
          style={{ minHeight: `${sectionLengths.problemCaptionAVh}svh` }}
        >
          <p className="max-w-300 text-center font-teaser-serif text-teaser-heading md:tall:text-teaser-display">
            <BlurText text={copy.problemCaptionA} />
          </p>
        </section>

        <Orbit onActive={setCurrent} />

        <section
          className="flex w-full items-center justify-center px-3 py-16 md:px-6"
          style={{ minHeight: `${sectionLengths.problemCaptionBVh}svh` }}
        >
          <p className="max-w-300 text-center font-teaser-serif text-teaser-heading md:tall:text-teaser-display">
            <BlurText text={copy.problemCaptionB} />
          </p>
        </section>
      </div>

      {/* Part 2: Orb → warp — Beat 5 while the orb shrinks and hands into the warp. */}
      <section
        ref={orbToWarpRef}
        className="relative w-full"
        style={{ height: `${sectionLengths.orbToWarpVh}svh` }}
        data-orb-to-warp=""
      >
        <div className="sticky top-0 flex h-svh w-full items-center justify-center px-3 md:px-6">
          <motion.p
            className="max-w-300 text-center font-teaser-serif text-teaser-heading md:tall:text-teaser-display"
            style={{ opacity: orbShrinkOpacity }}
          >
            {copy.orbShrinkLine}
          </motion.p>
        </div>
      </section>

      {/* Parts 3, 4, 5: Reversed warp -> scroll-driven opening lights + Text 1 wipe -> Text 1 split + Text 2 roll-up. */}
      <section
        ref={runway}
        // The site header stays hidden until this section's end is reached (site-header.tsx holdsHeaderUntilPassed).
        data-header-hold=""
        className="relative -mt-[100svh] flex w-full flex-none flex-col items-center gap-0 overflow-visible p-0"
        style={{ height: `${reversedWarpRunwayHeightVh()}svh` }}
        aria-label={t("entrySequence")}
      >
        <div
          className="sticky top-0 z-10 flex h-svh w-full flex-none flex-row items-center justify-center gap-[.28em] overflow-hidden px-4 font-sans text-[clamp(11px,2.45vw,34px)] font-normal tracking-[-.035em]"
          aria-label={[left, right].filter(Boolean).join(" ")}
          ref={headlineScope}
        >
          <motion.p
            className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 text-center font-teaser-serif text-teaser-heading md:tall:text-teaser-display"
            style={{ opacity: reverseLineOpacity }}
            data-warp-reverse-line=""
          >
            {copy.warpReverseLine}
          </motion.p>
          <motion.div
            className="relative z-1 flex h-full w-min flex-none flex-row items-center gap-2.5 overflow-visible p-0"
            style={{ x: leftX, scale: headlineScale }}
          >
            <div className="relative h-auto w-auto flex-none whitespace-pre">
              <motion.h2
                style={{ opacity: headlineOpacity }}
                data-sequence-clips="openingText headlineSplit headlineScale headlineFade"
              >
                {leftChars.map((character, index) => (
                  <WipeChar
                    key={index}
                    character={character}
                    index={index}
                    count={characterCount}
                    reveal={text1Reveal}
                  />
                ))}
              </motion.h2>
            </div>
          </motion.div>
          <motion.div
            className="relative z-1 flex h-full w-min flex-none flex-row items-center gap-2.5 overflow-visible p-0"
            style={{ x: rightX, scale: headlineScale }}
          >
            <div className="relative h-auto w-auto flex-none whitespace-pre">
              <motion.h2
                style={{ opacity: headlineOpacity }}
                data-sequence-clips="openingText headlineSplit headlineScale headlineFade"
              >
                {rightChars.map((character, index) => (
                  <WipeChar
                    key={index}
                    character={character}
                    index={leftChars.length + index}
                    count={characterCount}
                    reveal={text1Reveal}
                  />
                ))}
              </motion.h2>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Part 6: The rest of the orb (purple messages, centre line, four texts, closing, flame, event summary, button). */}
      <div data-warp-handoff="" className="-mt-[100svh] w-full">
        <Hero
          sectionRef={heroRef}
          sectionStyle={{ minHeight: `${sectionLengths.heroVh}vh` }}
          step={heroStep}
          onActive={setCurrent}
        />
      </div>
      <TeaserContinuation onActive={setCurrent} />

      <AnimatePresence>
        {!inWarp && current !== "contacts" && (
          <ChapterNav
            key="chapter-nav"
            current={current}
            onHome={onChapterHome}
          />
        )}
      </AnimatePresence>

      {process.env.NODE_ENV === "development" && inView && (
        <WarpControlsBridge
          tuning={tuning}
          onChange={setTuning}
          progress={overallProgress}
          playing={playing}
          onSeek={(value) => {
            stopJump();
            seek(value);
          }}
          onReplay={replay}
          onPlay={() => playJump()}
        />
      )}
      {process.env.NODE_ENV === "development" && (
        <SequenceEditor
          draft={sequenceDraft}
          defaults={sequenceDefaults}
          onChange={changeSequence}
          opening={opening}
          progress={overallProgress}
          ready={editorReady}
          playing={editorPlaying}
          onSeek={seekSequence}
          onPlay={playSequence}
          onPause={pauseSequence}
          onReplay={replay}
        />
      )}
    </main>
  );
};
