"use client";
import { useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform
} from "motion/react";
import {
  createTimeline,
  scrollChapters,
  type ChapterId
} from "@/lib/teaser/choreography";
import { chapterGeometry, stepMotionTokens } from "@/lib/teaser/step-motion";
import { cn } from "@/lib/utils";
import { useTeaserChapters, useTeaserContent } from "./content-provider";

/** One stage's marker and name, a third of the way round the ring from the one before. */
function OrbitPoint({
  index,
  number,
  title,
  color
}: {
  index: number;
  number: number;
  title: string;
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
        <span className="block size-4" style={{ background: color }} aria-hidden="true" />
        <h3 className="absolute bottom-[136px] left-1/2 flex w-[85vw] -translate-x-1/2 flex-col items-center gap-3 text-center md:w-[360px] short:max-md:bottom-[100px]">
          <span className="font-sans text-teaser-caption text-singer-stone tabular-nums">{number}</span>
          <span className="font-teaser-serif text-2xl leading-[1.4] whitespace-pre-line">{title}</span>
        </h3>
      </div>
    </div>
  );
}

/**
 * The orbit (owner storyline, 30 Nov): the three stages of a cycle on one ring. Each step turns the ring a third, so
 * the next stage comes to the top; the last step turns it the rest of the way, back to the first stage, with "and
 * back to the start".
 */
export function Orbit({ onActive }: { onActive: (id: ChapterId) => void }) {
  const ref = useRef<HTMLElement>(null);
  const content = useTeaserContent();
  const chapterLabel = useTeaserChapters().find((chapter) => chapter.id === "orbit")?.label;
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

  const [step, setStep] = useState(0);
  const position = useMotionValue(0);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    const next = Math.min(steps - 1, Math.max(0, Math.floor(progress * steps)));
    if (next !== step) {
      setStep(next);
      animate(position, next, stepMotionTokens.orbit);
    }
  });

  // A third of a turn per step: after the last stage the ring completes the circle.
  const rotate = useTransform(position, (value) => (-360 * value) / Math.max(1, stages.length));
  const returning = step >= stages.length;
  return (
    <section
      ref={ref}
      id="orbit"
      className="bg-black"
      style={{
        height: `${chapterGeometry(createTimeline({ ...scrollChapters.orbit, steps }).travelVh).heightVh}svh`
      }}
      aria-label={chapterLabel}
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <div
          className="absolute top-[calc(50%-64px)] left-1/2 h-32 border-l border-dashed border-l-singer-stone"
          aria-hidden="true"
        />
        <motion.div
          className="absolute top-1/2 -left-[32vw] size-[164vw] rounded-full border border-white"
          style={{ rotate }}
        >
          {stages.map((stage, index) => (
            <OrbitPoint key={index} index={index} number={index + 1} title={stage.title} color={stage.color} />
          ))}
        </motion.div>
        <div className="absolute top-[calc(50%+120px)] left-[7.5vw] grid w-[85vw] md:left-[calc(50%-180px)] md:w-[360px] short:max-md:top-[calc(50%+80px)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={step}
              className={cn(
                "text-center [grid-area:1/1] [word-break:keep-all] [text-wrap:balance]",
                returning
                  ? "font-teaser-serif text-2xl leading-[1.4] text-bone"
                  : "font-sans text-teaser-body uppercase short:max-md:text-base short:max-md:leading-[1.1]"
              )}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: -60,
                transition: { duration: 0.6, delay: 0.2 }
              }}
              transition={{ duration: 1.2, ease: [0.5, 0, 0, 1] }}
            >
              {returning ? content.orbitReturn : stages[step]?.body}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
