"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import {
  animate,
  motion,
  type MotionStyle,
  useMotionValue,
  useMotionValueEvent,
  useTransform
} from "motion/react";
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
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive?.("hero");
  });

  // The second notice drops in from above, as the site's own notices do (shell/site-notices), instead of Blink's
  // scale-up from 0.85.
  const notice2Opacity = useTransform(position, [0.1, 0.9], [0, 1]);
  const notice2Y = useTransform(position, [0.1, 0.9], ["-40%", "0%"]);
  const headerOpacity = useTransform(position, [1.3, 1.8], [1, 0]);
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
        <motion.header
          className="relative min-h-102.5 p-3 md:min-h-80"
          style={{ opacity: headerOpacity }}
        >
          {/* Below the floating header on phones (spacing-header), so the first card never tucks under the pill. */}
          <div className="absolute top-header right-3 left-3 flex w-auto flex-col gap-2 md:top-20 md:left-auto md:w-(--notification-width)">
            {/* Above the second, so the second slides out from under it rather than over its text. */}
            <Notification sender={content.notice1Sender} body={content.notice1Body} className="relative z-10" />
            <Notification
              sender={content.notice2Sender}
              body={content.notice2Body}
              style={{ opacity: notice2Opacity, y: notice2Y }}
            />
          </div>
        </motion.header>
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
 * A notice from Sophomores, in the site's own notice anatomy (shell/site-notices: a dot, the sender, the line; 14px
 * radius), set in Sophomores Sans with Pretendard for Hangul and in sentence case. The fill stays bleu-800 (colour hold).
 */
function Notification({
  sender,
  body,
  style,
  className
}: {
  sender: string;
  body: string;
  style?: MotionStyle;
  className?: string;
}) {
  return (
    <motion.div
      data-notification=""
      className={cn(
        "flex min-w-0 flex-col gap-2.5 rounded-[14px] bg-bleu-800 px-5 pt-4 pb-4.5 text-blanc md:min-w-(--notification-width)",
        className
      )}
      style={style}
    >
      <div className="flex items-center gap-2 font-sans text-teaser-caption leading-none text-os">
        <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
        <span>
          <SenderText text={sender} />
        </span>
      </div>
      <p className="font-sans text-teaser-body leading-[1.45] tracking-[-0.01em] [text-wrap:pretty] [word-break:keep-all]">
        {body}
      </p>
    </motion.div>
  );
}
