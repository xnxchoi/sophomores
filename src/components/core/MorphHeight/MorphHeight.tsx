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
  useLayoutEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry?.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The negative margin and matching padding keep focus outlines inside the clip.
  return <motion.div initial={false} animate={{ height }} transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
    className={cn("-m-1 overflow-hidden p-1", className)}>
    <div ref={content}>{children}</div>
  </motion.div>;
}
