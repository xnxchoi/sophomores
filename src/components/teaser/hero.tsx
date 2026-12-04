"use client";

import { useEffect, useState, type RefObject } from "react";
import { AnimatePresence, motion, useMotionValueEvent } from "motion/react";
import { blinkTextMotion } from "@/lib/motion-tokens";
import { LabelPop, WordLift } from "./word-lift";
import { SenderText } from "./sender-text";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";
import { cn } from "@/lib/utils";
import { useTeaserContent } from "./content-provider";
import type { ChapterId } from "@/lib/teaser/choreography";
import { BlurText } from "../blur-text";

type Props = {
  sectionRef: RefObject<HTMLElement | null>;
  sectionStyle?: React.CSSProperties;
  step: number;
  onActive: (id: ChapterId) => void;
};

export function Hero({
  sectionRef,
  sectionStyle,
  step,
  onActive
}: Props) {
  const content = useTeaserContent();
  // SectionHero: the title shows 350 ms after the last step arrives and hides at once when the scroll leaves it.
  const [statementShown, setStatementShown] = useState(false);
  useEffect(() => {
    if (step < 2) {
      setStatementShown(false);
      return;
    }
    const timer = window.setTimeout(() => setStatementShown(true), blinkTextMotion.heroStatementDelayMs);
    return () => window.clearTimeout(timer);
  }, [step]);

  const { scrollYProgress: activityProgress } = useLenisScrollProgress(sectionRef, ["start 40%", "end 40%"]);
  // The notices arrive with the hero (its stage past 40 % of the viewport), not on page load far above it.
  const [arrived, setArrived] = useState(false);
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive?.("hero");
    setArrived(value > 0);
  });

  return (
    <motion.section
      ref={sectionRef}
      id="hero"
      className="relative"
      aria-label="Introduction"
      style={sectionStyle}
    >
      <div className="sticky top-0 h-dvh overflow-hidden">
        <header className="relative min-h-102.5 p-3 md:min-h-80">
          {/* Below the floating header on phones (spacing-header), so the first card never tucks under the pill. */}
          <div className="absolute top-header right-3 left-3 flex w-auto flex-col gap-2 md:top-20 md:left-auto md:w-(--notification-width)">
            {/* SectionHero: the notices fade out together when the title's step arrives (Vue "fade", 0.35 s); the first
                bounces in when the hero arrives (Blink: 5 s after load, at the top of its page), the second bounces in on
                step 1 and back out above it. */}
            <motion.div
              className="flex flex-col gap-2"
              initial={false}
              animate={{ opacity: step < 2 ? 1 : 0 }}
              transition={blinkTextMotion.fade}
              aria-hidden={step >= 2}
            >
              <AnimatePresence initial={false}>
                {arrived && (
                  <Notification key="notice-1" sender={content.notice1Sender} body={content.notice1Body} className="relative z-10" />
                )}
                {arrived && step >= 1 && (
                  <Notification key="notice-2" sender={content.notice2Sender} body={content.notice2Body} />
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </header>
        <h2
          data-hero-statement=""
          className="absolute inset-x-3 top-[calc(50%-100px)] text-center font-teaser-serif text-[40px] leading-[1.35] [text-wrap:balance] md:top-[calc(50%-90px)] md:text-teaser-display teaser-wide:text-[80px]"
        >
          <BlurText text={content.centerHeadline} active={statementShown} />
        </h2>
      </div>
    </motion.section>
  );
}

/**
 * A notice from Sophomores, in the site's own notice anatomy and ground (shell/site-notices: a dot, the sender, the
 * line; 14px radius; the muted surface at a quarter of its chroma, 75 %, over a strong blur; inks at 65 % and 90 %),
 * set in Sophomores Sans with Pretendard for Hangul and in sentence case (owner, 2 Dec). It moves as Blink's
 * notification does (blinkTextMotion): it bounces in and out (0 -> 1.1 -> 1 over 0.4 s), its sender pops, and its
 * words lift in one after another.
 */
function Notification({
  sender,
  body,
  className
}: {
  sender: string;
  body: string;
  className?: string;
}) {
  const { scale, opacity, duration, ease } = blinkTextMotion.bounce;
  return (
    <motion.div
      data-notification=""
      className={cn(
        "flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-[oklch(from_var(--muted)_l_calc(c*0.25)_h_/_0.75)] px-5 pt-4 pb-4.5 backdrop-blur-md md:min-w-(--notification-width)",
        className
      )}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: [...opacity], scale: [...scale], transition: { duration, ease } }}
      exit={{ opacity: [...opacity].reverse(), scale: [...scale].reverse(), transition: { duration, ease } }}
    >
      <div className="flex items-center gap-2 font-sans text-teaser-caption leading-none text-[oklch(from_var(--foreground)_l_c_h_/_0.65)]">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
        <span>
          <LabelPop>
            <SenderText text={sender} />
          </LabelPop>
        </span>
      </div>
      <p className="font-sans text-teaser-body leading-[1.45] tracking-[-0.01em] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] [text-wrap:pretty] [word-break:keep-all]">
        <WordLift text={body} />
      </p>
    </motion.div>
  );
}
