"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMotionValue, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { cn } from "@/lib/utils";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";

/**
 * The hero's caption: the edition's name and its way in, as frosted capsules in the page's own colours (Osklen's floating
 * glass), fading out as they near the floating header so they never slide under the wordmark (coordinator, 3 Dec).
 * Scroll-linked, from motion's useScroll: gone by the time the caption's top reaches the header's band (90 px), starting
 * 140 px before that. The fade sits on each capsule's glass and text, never on a wrapper: a faded ancestor would become
 * a backdrop root and the glass would lose its blur mid-fade (Santa review B and C, 3 Dec). Once faded out, its link is
 * inert, so it can't be tabbed to while it's invisible; the title stays the section's name.
 */
export function HeroCaption({ title, titleId, href, label }: { title: string; titleId: string; href: string; label: string }) {
  const own = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: own, offset: ["start 230px", "start 90px"] });
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0]);
  const [faded, setFaded] = useState(false);
  useMotionValueEvent(opacity, "change", (value) => setFaded(value < 0.05));
  return <div ref={own} className="flex max-w-full flex-col items-center gap-3">
    <span id={titleId} className="relative max-w-full rounded-[14px] px-3 py-1 text-xl leading-tight font-medium text-balance text-foreground [overflow-wrap:anywhere]">
      <m.span aria-hidden="true" style={{ opacity }} className="absolute inset-0 rounded-[14px] bg-background/55 backdrop-blur-[12px]" />
      <m.span style={{ opacity }} className="relative">{title}</m.span>
    </span>
    <Link href={href} inert={faded} className="group/focus inline-flex min-h-11 items-center">
      <FocusShape className="relative inline-flex h-7 items-center rounded-full px-3 text-[13px] text-foreground">
        <m.span aria-hidden="true" style={{ opacity }} className="absolute inset-0 rounded-full bg-background/55 backdrop-blur-[12px] transition-colors group-hover/focus:bg-background/75" />
        <m.span style={{ opacity }} className="relative">{label}<span className="sr-only">: {title}</span></m.span>
      </FocusShape>
    </Link>
  </div>;
}

/**
 * The editions rail with Osklen's scroll bar under it (their home rail: a grey track across the middle, the visible part
 * as a darker thumb). The bar shows only when the rail overflows, and only on wider windows, as theirs; the thumb is the
 * rail's visible share and moves (by transform) with the rail's own scroll (motion's useScroll on the container).
 */
export function EditionsRail({ children, count }: { children: ReactNode; count: number }) {
  const rail = useRef<HTMLUListElement>(null);
  const [share, setShare] = useState(1);
  const shareValue = useMotionValue(1);
  const { scrollXProgress } = useScroll({ container: rail });
  // The thumb travels the track less its own width: in its own widths, (1 - share) / share of them.
  const x = useTransform(() => scrollXProgress.get() * ((1 - shareValue.get()) / shareValue.get()) * 100 + "%");
  useLayoutEffect(() => {
    const element = rail.current;
    if (!element) return;
    const measure = () => {
      const next = element.scrollWidth > element.clientWidth + 1 ? element.clientWidth / element.scrollWidth : 1;
      shareValue.set(next);
      setShare((last) => Math.abs(last - next) < 0.001 ? last : next);
    };
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(element);
    for (const child of element.children) sized.observe(child);
    return () => sized.disconnect();
    // `count`: a refresh that changes the editions re-observes the new cards.
  }, [shareValue, count]);
  return <>
    <ul ref={rail} role="list"
      className="mt-5 flex snap-x snap-mandatory scroll-px-[30px] gap-[21px] overflow-x-auto overscroll-x-contain px-[30px] [scrollbar-width:none] max-md:mt-4 max-md:scroll-px-0 max-md:gap-0 max-md:px-0 [&::-webkit-scrollbar]:hidden">
      {children}
    </ul>
    <div aria-hidden="true" className={cn("relative mx-auto mt-9 h-1.5 w-[min(57.5%,52rem)] overflow-hidden rounded-full bg-foreground/10 max-md:hidden", share >= 1 && "hidden")}>
      <m.div className="absolute inset-y-0 left-0 rounded-full bg-foreground/40" style={{ x, width: share * 100 + "%" }} />
    </div>
  </>;
}
