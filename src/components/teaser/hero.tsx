"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform
} from "motion/react";
import { noticeMotion } from "@/lib/motion-tokens";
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
  const position = useMotionValue(step);

  useEffect(() => {
    const controls = animate(position, step, {
      duration: 0.5,
      ease: [0.25, 1, 0.5, 1]
    });
    return () => controls.stop();
  }, [step, position]);

  const { scrollYProgress: activityProgress } = useLenisScrollProgress(sectionRef, ["start 40%", "end 40%"]);
  // The notices arrive with the hero (its stage past 40 % of the viewport), not on page load far above it.
  const [arrived, setArrived] = useState(false);
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive?.("hero");
    setArrived(value > 0);
  });

  // The notices come and go as the site's own notices do (shell/site-notices, noticeMotion): each drops in from above
  // on its step and both lift away together when the statement's step arrives, before it resolves. Blink scrubbed
  // them on the step position instead (a fade over 1.3-1.8 and a 0.1-0.9 slide).
  const statementActive = useTransform(position, (value) => value >= 1.7);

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
            {/* Above the second, so the second slides out from under it rather than over its text. */}
            <Notification sender={content.notice1Sender} body={content.notice1Body} shown={arrived && step < 2} order={0} className="relative z-10" />
            <Notification sender={content.notice2Sender} body={content.notice2Body} shown={arrived && step === 1} order={1} />
          </div>
        </header>
        <h2
          data-hero-statement=""
          className="absolute inset-x-3 top-[calc(50%-100px)] text-center font-teaser-serif text-[40px] leading-[1.35] [text-wrap:balance] md:top-[calc(50%-90px)] md:text-teaser-display teaser-wide:text-[80px]"
        >
          <BlurText text={content.centerHeadline} active={statementActive} />
        </h2>
      </div>
    </motion.section>
  );
}

/**
 * A notice from Sophomores, in the site's own notice anatomy and ground (shell/site-notices: a dot, the sender, the
 * line; 14px radius; the muted surface at a quarter of its chroma, 75 %, over a strong blur; inks at 65 % and 90 %),
 * set in Sophomores Sans with Pretendard for Hangul and in sentence case. It enters and leaves with the site notices'
 * motion (noticeMotion); `order` staggers a later card as theirs do.
 */
function Notification({
  sender,
  body,
  shown,
  order,
  className
}: {
  sender: string;
  body: string;
  shown: boolean;
  order: number;
  className?: string;
}) {
  return (
    <motion.div
      data-notification=""
      className={cn(
        "flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-[oklch(from_var(--muted)_l_calc(c*0.25)_h_/_0.75)] px-5 pt-4 pb-4.5 backdrop-blur-xl md:min-w-(--notification-width)",
        !shown && "pointer-events-none",
        className
      )}
      initial={{ opacity: 0, y: noticeMotion.enterY }}
      animate={
        shown
          ? {
              opacity: 1,
              y: 0,
              transition: {
                duration: noticeMotion.enter.duration,
                delay: noticeMotion.enter.delay + order * noticeMotion.enter.stagger,
                ease: noticeMotion.enter.ease
              }
            }
          : { opacity: 0, y: noticeMotion.exitY, transition: noticeMotion.exit }
      }
    >
      <div className="flex items-center gap-2 font-sans text-teaser-caption leading-none text-[oklch(from_var(--foreground)_l_c_h_/_0.65)]">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
        <span>
          <SenderText text={sender} />
        </span>
      </div>
      <p className="font-sans text-teaser-body leading-[1.45] tracking-[-0.01em] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] [text-wrap:pretty] [word-break:keep-all]">
        {body}
      </p>
    </motion.div>
  );
}
