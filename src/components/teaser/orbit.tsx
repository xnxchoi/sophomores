"use client";

import { useRef } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent
} from "motion/react";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";
import type { ChapterId } from "@/lib/teaser/choreography";
import {
  beatLocks,
  chapterStepTokens,
  orbitCompletion,
  orbitRotationTokens,
  orbitTextTiming,
  sectionLengths
} from "@/lib/motion-tokens";
import { lockBeat } from "@/components/shell/site-scroll";
import { cn } from "@/lib/utils";
import { useTeaserChapters, useTeaserContent } from "./content-provider";
import { useCompletionHold, useSectionSteps, useDisplayedStep } from "./section-steps";

/** The stage line's enter and exit, flipped by the step direction (custom: 1 forward, -1 back). */
const orbitLineVariants = {
  enter: (direction: 1 | -1) => ({ opacity: 0, y: orbitTextTiming.enterY * direction }),
  shown: { opacity: 1, y: 0 },
  exit: (direction: 1 | -1) => ({ opacity: 0, y: orbitTextTiming.exitY * direction, transition: orbitTextTiming.exit })
};

/** One stage's marker and number, a third of the way round the ring from the one before. */
function OrbitPoint({
  index,
  number,
  color
}: {
  index: number;
  number: number;
  color: string;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0",
        index === 1 && "rotate-[120deg]",
        index === 2 && "rotate-[240deg]"
      )}
    >
      <div className="absolute -top-2 left-[calc(50%-8px)] size-4">
        <span
          className="block size-4"
          style={{ background: color }}
          aria-hidden="true"
        />
        <p className="absolute bottom-[136px] left-1/2 w-[85vw] -translate-x-1/2 text-center font-sans text-teaser-caption text-muted-foreground tabular-nums md:w-[360px] short:max-md:bottom-[100px]">
          {number}
        </p>
      </div>
    </div>
  );
}

/**
 * The orbit (Blink SectionHow mechanics):
 * Section height is 300vh with a sticky 100dvh stage.
 * Equal slices across the 3 stages. Blink's extra return step is dropped (owner, 2 Dec: the numbering went back to 1 at
 * the end "instead of remaining on the last item"), so the ring stops on the last stage.
 * Step advances one at a time on the step clock (chapterStepTokens.orbit).
 * Ring rotates -120 deg per stage with Blink's cubic-bezier(.33,1,.68,1) ease, slower than Blink (owner: "It spins too
 * fast"; orbitRotationTokens).
 * Last step holds the page with Blink's 3s beat lock, unless the completion hold below already holds it there.
 */
export function Orbit({ onActive }: { onActive: (id: ChapterId) => void }) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  const chapterLabel = useTeaserChapters().find(
    (chapter) => chapter.id === "orbit"
  )?.label;
  const stages = content.orbitStages.slice(0, 3);
  const steps = stages.length;

  const { scrollYProgress: activityProgress } = useLenisScrollProgress(ref, ["start 40%", "end 40%"]);
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive("orbit");
  });

  const { step: scrollStep, active, progressMotion, scrollYForStep } = useSectionSteps(ref, steps);

  const { shown: displayedStep, direction, skipWait } = useDisplayedStep(
    scrollStep,
    active,
    { duration: chapterStepTokens.orbit, steps },
    () => lockBeat(beatLocks.orbit.last)
  );

  // The page holds at an end stage until the stage has caught up and the ring has settled (orbitCompletion).
  useCompletionHold({
    progressMotion,
    steps,
    shown: displayedStep,
    scrollYForStep,
    stepMs: chapterStepTokens.orbit,
    settleMs: orbitCompletion.settleMs,
    gestureGraceMs: orbitCompletion.gestureGraceMs,
    wheelGapMs: orbitCompletion.wheelGapMs,
    skipWait
  });

  const rotateDeg = (-360 * displayedStep) / Math.max(1, stages.length);

  return (
    <section
      ref={ref}
      id="orbit"
      className="bg-transparent"
      style={{
        minHeight: `${sectionLengths.orbitVh}vh`
      }}
      aria-label={chapterLabel}
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        <div
          className="absolute top-[calc(50%-64px)] left-1/2 h-32 border-l border-dashed border-l-muted-foreground"
          aria-hidden="true"
        />
        <motion.div
          className="absolute top-1/2 -left-[32vw] size-[164vw] rounded-full border border-foreground"
          animate={{ rotate: rotateDeg }}
          transition={{
            duration: orbitRotationTokens.duration,
            ease: orbitRotationTokens.ease
          }}
        >
          {stages.map((stage, index) => (
            <OrbitPoint
              key={index}
              index={index}
              number={index + 1}
              color={stage.color}
            />
          ))}
        </motion.div>
        <div className="absolute top-[calc(50%+120px)] left-[7.5vw] grid w-[85vw] md:left-[calc(50%-180px)] md:w-[360px] short:max-md:top-[calc(50%+80px)]">
          {/* The line follows the ring: forward it leaves up and the next rises from below; scrolling back, the reverse. */}
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            {stages[displayedStep] && (
              <motion.p
                key={displayedStep}
                className="text-center font-sans text-teaser-body [text-wrap:balance] [word-break:keep-all] uppercase [grid-area:1/1] short:max-md:text-base short:max-md:leading-[1.1]"
                custom={direction}
                variants={orbitLineVariants}
                initial="enter"
                animate="shown"
                exit="exit"
                transition={orbitTextTiming.enter}
              >
                {stages[displayedStep]?.body}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
