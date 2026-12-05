"use client";

import { useTranslations } from "next-intl";
import { SenderText } from "./sender-text";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";
import { useRef } from "react";
import { AnimatePresence, motion, useMotionValueEvent } from "motion/react";
import { useTeaserChapters, useTeaserContent } from "./content-provider";
import { conversationPose, type ChapterId } from "@/lib/teaser/choreography";
import {
  beatLocks,
  chapterStepTokens,
  sectionLengths,
  conversationTiming
} from "@/lib/motion-tokens";
import { lockBeat } from "@/components/shell/site-scroll";
import { useMobile } from "./use-device-flags";
import { useSectionSteps, useDisplayedStep } from "./section-steps";
import { LabelPop, WordLift } from "./word-lift";

/**
 * Every text keeps the dark card and white type; the active one is marked only by its sender dot, the one orange
 * accent (owner, 2 Dec: "good take on the active message thing"; replaces Blink's full orange card). As in Blink, the
 * first text is never the active one.
 */
export const dotVariants = {
  inactive: { backgroundColor: "var(--muted-foreground)" },
  active: { backgroundColor: "var(--orange-600)" }
};

/** Blink's typing dots: three marks pulsing in turn, 0.2 s apart (conversationTiming.typing.dots). */
export function TypingDots() {
  const { opacity, scale, times, duration, delays, ease } = conversationTiming.typing.dots;
  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      {delays.map((delay) => (
        <motion.span
          key={delay}
          className="size-1.5 rounded-full bg-current"
          animate={{ opacity: [...opacity], scale: [...scale] }}
          transition={{ duration, delay, times: [...times], ease, repeat: Infinity }}
        />
      ))}
    </span>
  );
}

function Message({
  text,
  sender,
  index,
  step,
  mobile,
  typingLabel
}: {
  text: string;
  sender: string;
  index: number;
  step: number;
  mobile: boolean;
  typingLabel?: string;
}) {
  const distance = step - index;
  const pose = conversationPose(index, distance, mobile ? "mobile" : "desktop");
  // Blink's strategy-card states: active (index > 0 on its own step), away (one or more steps back, text at 50 %) and
  // far away (two or more back, text at 20 %).
  const active = index > 0 && distance === 0;
  const ink = distance >= 2 ? 0.2 : distance === 1 ? 0.5 : 1;
  const { appear, move, colour, labelEase, typing } = conversationTiming;
  return (
    <motion.article
      className="absolute top-1/2 left-1/2 w-[calc(100vw-36px)] max-w-[396px] md:w-[396px]"
      initial={false}
      animate={{ x: `${pose.x}%`, y: `${pose.y}%`, scale: pose.scale }}
      transition={move}
    >
      <motion.div
        className="flex flex-col gap-3 rounded-[14px] bg-gris-700 text-foreground px-5 pt-4.5 pb-5 short:max-md:gap-2.5 short:max-md:px-4 short:max-md:pt-3.5 short:max-md:pb-4"
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: [...appear.opacity], scale: [...appear.scale], transition: { duration: appear.duration, ease: appear.ease } }}
        exit={{
          opacity: [...appear.opacity].reverse(),
          scale: [...appear.scale].reverse(),
          transition: { duration: appear.duration, ease: appear.ease }
        }}
      >
        <motion.div
          className="flex items-center gap-2 font-sans text-sm leading-none text-muted-foreground max-lg:text-xs"
          animate={{ opacity: distance >= 1 ? ink : 1 }}
          transition={colour}
        >
          <motion.span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full"
            initial={false}
            animate={dotVariants[active ? "active" : "inactive"]}
            transition={colour}
          />
          <LabelPop ease={labelEase}>
            <SenderText text={sender} />
          </LabelPop>
        </motion.div>
        <motion.p
          className="font-sans text-teaser-body leading-[1.45] tracking-[-0.01em] [text-wrap:pretty] [word-break:keep-all] md:text-[21px] md:leading-[1.4]"
          animate={{ opacity: ink }}
          transition={colour}
        >
          <WordLift text={text} />
        </motion.p>
      </motion.div>
      {typingLabel && (
        <motion.p
          role="img"
          aria-label={typingLabel}
          className="absolute top-[calc(100%+20px)] left-5 text-gris-500"
          initial={{ opacity: 0, y: typing.enter.y[0] }}
          animate={{ opacity: [...typing.enter.opacity], y: [...typing.enter.y] }}
          transition={{ duration: typing.enter.duration, times: [...typing.enter.times], ease: typing.enter.ease }}
        >
          <TypingDots />
        </motion.p>
      )}
    </motion.article>
  );
}

/**
 * The texts (Blink SectionStrategy, ported exactly; owner, 5 Dec):
 * Section height is 500vh (Blink 300vh for three texts; ours has four, owner 5 Dec) with a sticky 100dvh stage, equal
 * slices across the texts.
 * The shown step advances one at a time on Blink's 1.2 s clock; texts up to it are on the stage, each bouncing in on
 * its step and back out when the scroll returns. Each moves to its place over 0.8 s and dims as it falls back; its
 * words lift in when it appears. The active text (not the first) types the next one, unless it is the last.
 * Reaching the last text holds the page with Blink's 3 s beat lock, which a wheel after 200 ms releases.
 */
export function Conversation({
  onActive
}: {
  onActive: (id: ChapterId) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: activityProgress } = useLenisScrollProgress(ref, ["start 40%", "end 40%"]);
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive("texts");
  });
  const mobile = useMobile();

  const content = useTeaserContent();
  const t = useTranslations("PreLaunch");
  const chapterLabel = useTeaserChapters().find((chapter) => chapter.id === "texts")?.label;
  const texts = content.texts;
  const steps = Math.max(1, texts.length);

  const { step: scrollStep, active } = useSectionSteps(ref, steps);

  const displayedStep = useDisplayedStep(
    scrollStep,
    active,
    { duration: chapterStepTokens.texts, steps },
    () => lockBeat(beatLocks.texts.last)
  );

  return (
    <section
      ref={ref}
      id="texts"
      className="bg-card"
      style={{
        minHeight: `${sectionLengths.textsVh}vh`
      }}
      aria-label={chapterLabel}
    >
      <div className="sticky top-0 h-dvh overflow-hidden relative">
        <AnimatePresence initial={false}>
          {texts.slice(0, displayedStep + 1).map((text, index) => (
            <Message
              key={index}
              text={text}
              index={index}
              step={displayedStep}
              mobile={mobile}
              sender={content.notice1Sender}
              typingLabel={
                index > 0 && index === displayedStep && index < texts.length - 1 ? t("typing") : undefined
              }
            />
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
