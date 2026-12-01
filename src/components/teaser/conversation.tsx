"use client";

import { useTranslations } from "next-intl";
import { SenderText } from "./sender-text";
import { useEffect, useRef, useSyncExternalStore } from "react";
import {
  animate,
  motion,
  type MotionValue,
  stagger,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform
} from "motion/react";
import { useTeaserChapters, useTeaserContent } from "./content-provider";
import {
  conversationPose,
  type ChapterId
} from "@/lib/teaser/choreography";
import {
  beatLocks,
  chapterStepTokens,
  sectionLengths
} from "@/lib/motion-tokens";
import { lockBeat } from "@/components/shell/site-scroll";
import { useMobile } from "./use-device-flags";
import { useSectionSteps, useDisplayedStep } from "./section-steps";
import {
  subscribeVisibility,
  serverSnapshot,
} from "@/utils/browser/visibility";

export const messageVariants = {
  inactive: { backgroundColor: "var(--gris-900)", color: "var(--blanc)" },
  first: { backgroundColor: "var(--gris-900)", color: "var(--blanc)" },
  active: { backgroundColor: "var(--orange-600)", color: "var(--noir)" }
};

export const metaVariants = {
  inactive: { color: "var(--gris-200)" },
  first: { color: "var(--gris-200)" },
  active: { color: "var(--prune-800)" }
};

export function TypingDots() {
  return (
    <span aria-hidden="true">
      {[0, 0.2, 0.4].map((delay) => (
        <motion.span
          key={delay}
          className="inline-block"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 0.8, delay, repeat: Infinity }}
        >
          .
        </motion.span>
      ))}
    </span>
  );
}

const isVisible = () => document.visibilityState === "visible";

function Message({
  text,
  sender,
  index,
  count,
  position,
  step,
  mobile,
  activeViewport,
  typingLabel
}: {
  text: string;
  sender: string;
  index: number;
  count: number;
  position: MotionValue<number>;
  step: number;
  mobile: boolean;
  activeViewport: boolean;
  typingLabel?: string;
}) {
  const pose = conversationPose(index, count, mobile ? "mobile" : "desktop");
  const input = pose.x.map((_, at) => at);
  const x = useTransform(position, input, pose.x);
  const y = useTransform(position, input, pose.y);
  const scale = useTransform(position, input, pose.scale);
  const opacity = useTransform(position, input, pose.opacity);
  const words = text.split(" ");
  const active = index === step;
  const variant = active ? (index === 0 ? "first" : "active") : "inactive";
  const reveal = active && activeViewport;
  return (
    <motion.article
      className="absolute top-1/2 left-1/2 flex w-[calc(100vw-36px)] max-w-[396px] flex-col gap-6 rounded-teaser-card bg-gris-900 p-6 md:w-[396px] short:max-md:gap-4 short:max-md:p-4.5"
      initial={false}
      animate={messageVariants[variant]}
      transition={{ duration: 0.45 }}
      style={{ x, y, scale, opacity }}
    >
      <motion.div
        className="font-sans text-sm leading-[1.1] text-gris-200 max-lg:text-xs"
        initial={false}
        animate={metaVariants[variant]}
        transition={{ duration: 0.35 }}
      >
        <SenderText text={sender} />
      </motion.div>
      <p
        className="font-message text-teaser-body uppercase md:text-[21px] md:leading-[1.25]"
        aria-label={text}
      >
        {words.map((word, wordIndex) => (
          <motion.span
            key={`${wordIndex}-${reveal}`}
            aria-hidden="true"
            className="inline-block whitespace-pre"
            initial={reveal ? { opacity: 0, y: 20 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.2,
              delay: stagger(0.05)(wordIndex, words.length)
            }}
          >
            {word}
            {wordIndex < words.length - 1 ? " " : ""}
          </motion.span>
        ))}
      </p>
      {typingLabel && (
        <p
          role="img"
          aria-label={typingLabel}
          className="text-teaser-caption absolute top-[calc(100%+32px)] left-0 font-sans leading-[1.1] text-gris-500"
        >
          <TypingDots />
        </p>
      )}
    </motion.article>
  );
}

/**
 * The texts (Blink SectionStrategy mechanics):
 * Section height is 300vh with a sticky 100dvh stage.
 * Equal slices across 4 messages.
 * Messages advance one by one on Blink's clock (1200 ms).
 * Last message holds the page with Blink's 3s beat lock.
 */
export function Conversation({
  onActive
}: {
  onActive: (id: ChapterId) => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: activityProgress } = useScroll({
    target: ref,
    offset: ["start 40%", "end 40%"]
  });
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive("texts");
  });
  const mobile = useMobile();
  const inView = useInView(ref);
  const visible = useSyncExternalStore(
    subscribeVisibility,
    isVisible,
    serverSnapshot,
  );
  const activeViewport = inView && visible;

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

  const position = useMotionValue(displayedStep);
  useEffect(() => {
    const controls = animate(position, displayedStep, {
      duration: 0.45,
      ease: [0.25, 1, 0.5, 1]
    });
    return () => controls.stop();
  }, [displayedStep, position]);

  const typing = activeViewport && displayedStep < texts.length - 1;

  return (
    <section
      ref={ref}
      id="texts"
      className="bg-gris-900"
      style={{
        minHeight: `${sectionLengths.textsVh}vh`
      }}
      aria-label={chapterLabel}
    >
      <div className="sticky top-0 h-dvh overflow-hidden relative">
        {texts.map((text, index) => (
          <Message
            key={index}
            {...{ text, index, position, step: displayedStep, mobile, activeViewport }}
            count={texts.length}
            sender={content.notice1Sender}
            typingLabel={typing && index === displayedStep ? t("typing") : undefined}
          />
        ))}
      </div>
    </section>
  );
}
