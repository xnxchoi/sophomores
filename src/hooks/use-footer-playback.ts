"use client";

import { useCallback, useState, useSyncExternalStore, type RefObject } from "react";
import { useTransform } from "motion/react";
import { useLenisScrollProgress } from "@/components/shell/use-lenis-scroll-progress";

const serverInactive = () => false;

/** Wake 25vh before either viewport edge. This controls GPU activity, not visibility. */
export function useFooterPlayback(ref: RefObject<HTMLElement | null>) {
  const { scrollYProgress } = useLenisScrollProgress(
    ref,
    // Motion's offset grammar (viewport-relative), unlike IO's width-relative root margins; read from Lenis.
    ["start 125%", "end -25%"]
  );
  const inRange = useTransform(scrollYProgress, value => value > 0 && value < 1);
  const subscribe = useCallback((notify: () => void) => inRange.on("change", notify), [inRange]);
  const snapshot = useCallback(() => inRange.get(), [inRange]);
  const active = useSyncExternalStore(subscribe, snapshot, serverInactive);
  const [visited, setVisited] = useState(false);
  if (active && !visited) setVisited(true);
  return { active, visited };
}
