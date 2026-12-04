"use client";

import { Fragment } from "react";
import { motion } from "motion/react";
import { blinkTextMotion } from "@/lib/motion-tokens";

/**
 * Blink's word lift (text-animation-alt on its notices and strategy cards): the line is split on spaces and each word
 * rises out of transparent, word n starting n x 0.05 s in. It plays when mounted; a new `playKey` plays it again.
 */
export function WordLift({ text, playKey }: { text: string; playKey?: string | number }) {
  const words = text.split(" ");
  const { y, duration, perWordDelay, ease } = blinkTextMotion.wordLift;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, index) => (
          <Fragment key={`${playKey ?? ""}-${index}`}>
            {index > 0 && " "}
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration, delay: (index + 1) * perWordDelay, ease }}
            >
              {word}
            </motion.span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/** Blink's bounce-in-text on a sender label: scales 0 -> 1.25 -> 1 over 0.3 s after 0.1 s, when mounted. */
export function LabelPop({
  children,
  playKey,
  ease = blinkTextMotion.labelPop.ease
}: {
  children: React.ReactNode;
  playKey?: string | number;
  /** Blink's notices pop on ease-in-out, its strategy cards' senders on ease-out. */
  ease?: readonly [number, number, number, number];
}) {
  const { scale, duration, delay } = blinkTextMotion.labelPop;
  return (
    <motion.span
      key={playKey}
      className="inline-block"
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: [0, 1, 1], scale: [...scale] }}
      transition={{ duration, delay, ease }}
    >
      {children}
    </motion.span>
  );
}
