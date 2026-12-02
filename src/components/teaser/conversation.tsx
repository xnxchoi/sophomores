"use client";

import { useTranslations } from "next-intl";
import { SenderText } from "./sender-text";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  animate,
  motion,
  type MotionValue,
  stagger,
  useInView,
  useMotionValue,
  useMotionValueEvent,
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
  sectionLengths,
  conversationTiming,
  conversationTyping,
  textsCompletion
} from "@/lib/motion-tokens";
import { lockBeat } from "@/components/shell/site-scroll";
import { useMobile } from "./use-device-flags";
import { useCompletionHold, useSectionSteps, useDisplayedStep } from "./section-steps";
import {
  subscribeVisibility,
  serverSnapshot,
} from "@/utils/browser/visibility";

/**
 * Every text keeps the dark card and white type; the active one is marked only by its sender dot, the one orange
 * accent (owner, 2 Dec: "good take on the active message thing"; replaces Blink's full orange card).
 */
export const dotVariants = {
  inactive: { backgroundColor: "var(--muted-foreground)" },
  active: { backgroundColor: "var(--orange-600)" }
};

/** Three drawn dots that breathe in turn (Blink typed three periods that blinked). */
export function TypingDots() {
  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      {[0, 0.16, 0.32].map((delay) => (
        <motion.span
          key={delay}
          className="size-1.5 rounded-full bg-current"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.2, delay, repeat: Infinity, ease: "easeInOut" }}
        />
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
  typed,
  typing,
  typingLabel
}: {
  text: string;
  sender: string;
  index: number;
  count: number;
  position: MotionValue<number>;
  step: number;
  mobile: boolean;
  /** This text has had its first forward reveal: it typed (or was passed over) and never types again. */
  typed: boolean;
  /** This is the text typing now, on its first forward reveal. */
  typing: boolean;
  typingLabel?: string;
}) {
  const pose = conversationPose(index, count, mobile ? "mobile" : "desktop");
  const input = pose.x.map((_, at) => at);
  const x = useTransform(position, input, pose.x);
  const y = useTransform(position, input, pose.y);
  const scale = useTransform(position, input, pose.scale);
  const opacity = useTransform(position, input, pose.opacity);
  // Characters, not words: the text types itself out on arrival, as the closing line does (narrative.tsx), in place of
  // Blink's word-by-word lift. Array.from keeps each Hangul syllable whole.
  const characters = Array.from(text);
  const active = index === step;
  const variant = active ? "active" : "inactive";
  // About 0.9 s for the whole line at most, so it finishes well inside the 1.2 s step clock.
  const perCharacter = Math.min(conversationTyping.perCharacterMax, conversationTyping.lineMax / Math.max(1, characters.length));
  return (
    <motion.article
      className="absolute top-1/2 left-1/2 flex w-[calc(100vw-36px)] max-w-[396px] flex-col gap-3 rounded-[14px] bg-gris-700 text-foreground px-5 pt-4.5 pb-5 md:w-[396px] short:max-md:gap-2.5 short:max-md:px-4 short:max-md:pt-3.5 short:max-md:pb-4"
      style={{ x, y, scale, opacity }}
    >
      <div className="flex items-center gap-2 font-sans text-sm leading-none text-muted-foreground max-lg:text-xs">
        {/* The dot hands over with the move: the arriving text's turns orange as the one before fades to neutral. */}
        <motion.span
          aria-hidden="true"
          className="size-1.5 shrink-0 rounded-full"
          initial={false}
          animate={dotVariants[variant]}
          transition={conversationTiming.dot}
        />
        <span>
          <SenderText text={sender} />
        </span>
      </div>
      <p
        className="font-sans text-teaser-body leading-[1.45] tracking-[-0.01em] [text-wrap:pretty] [word-break:keep-all] md:text-[21px] md:leading-[1.4]"
      >
        <span className="sr-only">{text}</span>
        {characters.map((character, characterIndex) => (
          <motion.span
            // The key changes once, on the text's first forward reveal: it types then, and never again (scrolling back
            // or handing over mid-line keeps what is on screen instead of retyping or popping it).
            key={`${characterIndex}-${typed}`}
            aria-hidden="true"
            initial={typing ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{
              duration: conversationTyping.characterFade,
              delay: stagger(perCharacter, { startDelay: conversationTyping.startDelay })(characterIndex, characters.length)
            }}
          >
            {character}
          </motion.span>
        ))}
      </p>
      {typingLabel && (
        <p
          role="img"
          aria-label={typingLabel}
          className="absolute top-[calc(100%+20px)] left-5 text-gris-500"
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
 * Last message holds the page with Blink's 3s beat lock, unless the completion hold already holds it there.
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

  const { step: scrollStep, active, progressMotion, scrollYForStep } = useSectionSteps(ref, steps);

  const { shown: displayedStep, skipWait } = useDisplayedStep(
    scrollStep,
    active,
    { duration: chapterStepTokens.texts, steps },
    () => lockBeat(beatLocks.texts.last)
  );

  // The page holds at the first and last text until the display has caught up and the text has typed out
  // (textsCompletion), as the orbit does.
  // The furthest text revealed while the stage is on screen: each text types once, on its first forward reveal.
  const [typedThrough, setTypedThrough] = useState(-1);
  if (activeViewport && displayedStep > typedThrough) setTypedThrough(displayedStep);

  useCompletionHold({
    progressMotion,
    steps,
    shown: displayedStep,
    scrollYForStep,
    stepMs: chapterStepTokens.texts,
    // A text typing on this arrival (the furthest revealed) waits for its typing; one already typed, only the re-pose.
    settleMs: displayedStep === typedThrough ? textsCompletion.settleMs : textsCompletion.moveMs,
    gestureGraceMs: textsCompletion.gestureGraceMs,
    wheelGapMs: textsCompletion.wheelGapMs,
    skipWait
  });

  const position = useMotionValue(displayedStep);
  useEffect(() => {
    const controls = animate(position, displayedStep, conversationTiming.move);
    return () => controls.stop();
  }, [displayedStep, position]);

  const typing = activeViewport && displayedStep < texts.length - 1;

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
        {texts.map((text, index) => (
          <Message
            key={index}
            {...{ text, index, position, step: displayedStep, mobile }}
            typed={index <= typedThrough}
            typing={index === typedThrough}
            count={texts.length}
            sender={content.notice1Sender}
            typingLabel={typing && index === displayedStep ? t("typing") : undefined}
          />
        ))}
      </div>
    </section>
  );
}
