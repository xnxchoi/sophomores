"use client";
import { useMemo, useRef } from "react";
import { motion, type MotionValue, useTransform } from "motion/react";
import type { ReactNode } from "react";
import {
  createTimeline,
  scrollChapters,
  type ChapterId
} from "@/lib/teaser/choreography";
import {
  chapterGeometry,
  chapterScrub,
  equalStepPose,
  sectionHeightScale
} from "@/lib/teaser/step-motion";
import { cn } from "@/lib/utils";
import { useTeaserChapters, useTeaserContent } from "./content-provider";
import { useChapterActivity, useChapterPose, useScrollProgress } from "./use-scroll-progress";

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
 * One stage's line under the ring. Its pose follows the ring's position: it rises in from below as the ring turns its
 * stage to the top, holds there, and lifts away as the next one turns in. After the last stage the ring returns to
 * stage 1 with no line.
 */
function OrbitLine({
  index,
  position,
  current,
  children
}: {
  index: number;
  position: MotionValue<number>;
  current: boolean;
  children: ReactNode;
}) {
  const opacity = useTransform(position, [index - 0.6, index, index + 0.6], [0, 1, 0]);
  const y = useTransform(position, [index - 1, index, index + 1], [40, 0, -60]);
  return (
    <motion.p
      aria-hidden={!current}
      className="text-center font-sans text-teaser-body [text-wrap:balance] [word-break:keep-all] uppercase [grid-area:1/1] short:max-md:text-base short:max-md:leading-[1.1]"
      style={{ opacity, y }}
    >
      {children}
    </motion.p>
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
  useChapterActivity(ref, "orbit", onActive);
  const scrollYProgress = useScrollProgress(ref, { scrub: chapterScrub });
  // Equal shares of the run, one per step; each move spans the chapter's transition distance.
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
  const { position, step } = useChapterPose(scrollYProgress, pose, steps);

  // A third of a turn per step: after the last stage the ring completes the circle.
  const rotate = useTransform(
    position,
    (value) => (-360 * value) / Math.max(1, stages.length)
  );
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
          {stages.map((stage, index) => (
            <OrbitLine key={index} index={index} position={position} current={index === step}>
              {stage.body}
            </OrbitLine>
          ))}
        </div>
      </div>
    </section>
  );
}
