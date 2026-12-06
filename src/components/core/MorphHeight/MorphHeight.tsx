"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

/**
 * One coordinated height change when a block's content grows or shrinks: the block eases to the content's measured height
 * instead of jumping (AGENTS: "prevent abrupt layout jumps, not intentional reflow"). The same pattern as the sign-in
 * page's MorphHeight (member-auth/account-view.tsx), without its content crossfade, for blocks whose content stays in
 * place and only fills in or wraps: a private read arriving, a conceal, a long value wrapping.
 */
export function MorphHeight({ children, className }: { children: ReactNode; className?: string }) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  // The first measured height is a baseline, applied as a snap; once it is set, later changes ease from it.
  const [eased, setEased] = useState(false);
  useLayoutEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    let baselined = false;
    const observer = new ResizeObserver(([entry]) => {
      // The first measurement sets the baseline without easing; every later one eases from it.
      if (baselined) setEased(true);
      baselined = true;
      setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The measured box carries the padding that keeps focus outlines inside the clip, so the height set on the clipping box
  // is exactly the height measured (border box, padding included); the negative margin cancels that padding outside.
  return <motion.div initial={false} animate={{ height }} transition={{ duration: eased ? motionTokens.duration.normal : 0, ease: motionTokens.easing.smooth }}
    className={cn("-m-1 overflow-hidden", className)}>
    <div ref={content} className="p-1">{children}</div>
  </motion.div>;
}
