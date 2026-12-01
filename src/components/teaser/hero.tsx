"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform
} from "motion/react";
import { SenderText } from "./sender-text";
import { useTeaserContent } from "./content-provider";
import { motionTokens } from "@/lib/motion-tokens";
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

  const { scrollYProgress: activityProgress } = useScroll({
    target: sectionRef,
    offset: ["start 40%", "end 40%"]
  });
  useMotionValueEvent(activityProgress, "change", (value) => {
    if (value > 0 && value < 1) onActive?.("hero");
  });

  const notice2Opacity = useTransform(position, [0.1, 0.9], [0, 1]);
  const notice2Scale = useTransform(
    position,
    [0.1, 0.9],
    [motionTokens.scale.hidden, 1]
  );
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
          <div className="absolute top-[calc(clamp(28px,8.2vw,48px)*0.85+36px)] right-3 left-3 flex w-auto flex-col gap-1 md:top-20 md:left-auto md:w-(--notification-width)">
            <motion.div
              data-notification=""
              className="flex min-w-0 flex-col gap-6 rounded-teaser-card bg-bleu-800 p-6 md:min-w-(--notification-width)"
              style={{ transformOrigin: "50% 50%" }}
            >
              <div className="font-sans text-teaser-caption leading-[1.1] text-os">
                <SenderText text={content.notice1Sender} />
              </div>
              <p className="font-message text-teaser-body uppercase">
                {content.notice1Body}
              </p>
            </motion.div>
            <motion.div
              data-notification=""
              className="flex min-w-0 flex-col gap-6 rounded-teaser-card bg-bleu-800 p-6 md:min-w-(--notification-width)"
              style={{
                opacity: notice2Opacity,
                scale: notice2Scale,
                transformOrigin: "50% 50%"
              }}
            >
              <div className="font-sans text-teaser-caption leading-[1.1] text-os">
                <SenderText text={content.notice2Sender} />
              </div>
              <p className="font-message text-teaser-body uppercase">
                {content.notice2Body}
              </p>
            </motion.div>
          </div>
        </motion.header>
        <h2
          data-hero-statement=""
          className="absolute inset-x-3 top-[calc(50%-100px)] text-center font-teaser-serif text-[40px] leading-[1.35] md:top-[calc(50%-90px)] md:text-teaser-display teaser-wide:text-[80px]"
        >
          <BlurText text={content.centerHeadline} active={statementActive} />
        </h2>
      </div>
    </motion.section>
  );
}
