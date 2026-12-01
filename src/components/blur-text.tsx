"use client";
import { useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import { motion, type MotionValue, useInView } from "motion/react";
import { blurWordTiming } from "@/lib/motion-tokens";

const hiddenWord = { opacity: 0, filter: `blur(${blurWordTiming.hiddenBlurPx}px)`, y: blurWordTiming.hiddenY };
const shownWord = { opacity: 1, filter: "blur(0px)", y: 0 };

/** Each word starts together; later words resolve more slowly (blurWordTiming). */
export function BlurWord({
  children,
  index,
  visible
}: {
  children: string;
  index: number;
  visible: boolean;
}) {
  return (
    <motion.span
      className="blur-word inline-block"
      initial={hiddenWord}
      animate={visible ? shownWord : hiddenWord}
      exit={hiddenWord}
      transition={{
        duration: visible
          ? Math.min((index + 1) * blurWordTiming.durationStep, blurWordTiming.maxDuration)
          : blurWordTiming.exitDuration,
        delay: 0,
        ease: blurWordTiming.ease
      }}
    >
      {children}
    </motion.span>
  );
}

export function BlurText({
  text,
  active
}: {
  text: string;
  active?: boolean | MotionValue<boolean>;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.25, once: true });
  const subscribe = useCallback(
    (notify: () => void) =>
      typeof active === "object" ? active.on("change", notify) : () => {},
    [active]
  );
  const snapshot = useCallback(
    () => (typeof active === "boolean" ? active : (active?.get() ?? false)),
    [active]
  );
  const textString = useMemo(() => text.split(/(\s+)/).filter(Boolean), [text]);
  const explicitActive = useSyncExternalStore(subscribe, snapshot, () => false);
  const visible = active === undefined ? inView : explicitActive;
  return (
    <span ref={ref} className="whitespace-pre-line">
      <span className="sr-only [clip-path:inset(50%)]">{text}</span>
      <span aria-hidden="true">
        {textString.map((part, index) => part.trim() === "" ? part : (
          <BlurWord key={index} index={Math.floor(index / 2)} visible={visible}>
            {part}
          </BlurWord>
        ))}
      </span>
    </span>
  );
}
