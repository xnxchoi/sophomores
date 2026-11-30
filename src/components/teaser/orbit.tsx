"use client";
import { useMemo, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform
} from "motion/react";
import {
  createTimeline,
  scrollChapters,
  type ChapterId
} from "@/lib/teaser/choreography";
import {
  chapterGeometry,
  sectionHeightScale,
  stepMotionTokens
} from "@/lib/teaser/step-motion";
import { cn } from "@/lib/utils";
import { useTeaserChapters, useTeaserContent } from "./content-provider";
import { equalStepPose, useChapterPosition } from "./use-chapter-position";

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
        <p className="absolute bottom-[136px] left-1/2 w-[85vw] -translate-x-1/2 text-center font-sans text-teaser-caption text-gris-200 tabular-nums md:w-[360px] short:max-md:bottom-[100px]">
          {number}
        </p>
      </div>
    </div>
  );
}

/**
 * The orbit (owner storyline, 30 Nov): the three stages of a cycle on one ring, each shown as its number and its line
 * (no stage names, owner 30 Nov). Each step turns the ring a third, so the next stage comes to the top; the last step
 * turns it the rest of the way, and stage 1's number coming back to the top is the whole return: no caption. The
 * CMS stage title and return line (`principles.title`, `orbitReturn`) stay editable but are not rendered.
 */
export function Orbit({ onActive }: { onActive: (id: ChapterId) => void }) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  const chapterLabel = useTeaserChapters().find(
    (chapter) => chapter.id === "orbit"
  )?.label;
  const stages = content.orbitStages.slice(0, 3);
  const steps = stages.length + 1;
  const { scrollYProgress: activityProgress } = useScroll({
    target: ref,
    offset: ["start 40%", "end 40%"]
  });
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive("orbit");
  });

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"]
  });

  // Equal shares of the run, one per step; on touch each move spans the chapter's transition distance.
  const heightVh = chapterGeometry(
    createTimeline({ ...scrollChapters.orbit, steps }).travelVh
  ).heightVh;
  const pose = useMemo(
    () =>
      equalStepPose(
        steps,
        (scrollChapters.orbit.transitionVh * sectionHeightScale) / (heightVh - 100)
      ),
    [steps, heightVh]
  );
  const { position, step } = useChapterPosition(
    scrollYProgress,
    pose,
    steps,
    stepMotionTokens.orbit
  );

  // A third of a turn per step: after the last stage the ring completes the circle.
  const rotate = useTransform(
    position,
    (value) => (-360 * value) / Math.max(1, stages.length)
  );
  const returning = step >= stages.length;
  return (
    <section
      ref={ref}
      id="orbit"
      className="bg-gris-900"
      style={{
        height: `${heightVh}svh`
      }}
      aria-label={chapterLabel}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          className="absolute top-[calc(50%-64px)] left-1/2 h-32 border-l border-dashed border-l-gris-200"
          aria-hidden="true"
        />
        <motion.div
          className="absolute top-1/2 -left-[32vw] size-[164vw] rounded-full border border-blanc"
          style={{ rotate }}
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
          <AnimatePresence mode="wait" initial={false}>
            {!returning && (
              <motion.p
                key={step}
                className="text-center font-sans text-teaser-body [text-wrap:balance] [word-break:keep-all] uppercase [grid-area:1/1] short:max-md:text-base short:max-md:leading-[1.1]"
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  y: -60,
                  transition: { duration: 0.6, delay: 0.2 }
                }}
                transition={{ duration: 1.2, ease: [0.5, 0, 0, 1] }}
              >
                {stages[step]?.body}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
