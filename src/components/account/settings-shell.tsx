"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { motionTokens } from "@/components/arc/_shared/motion-tokens";

/** One settings section: its nav entry and the content the caller renders for it. */
export interface SettingsSection {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  content: ReactNode;
}

type Shift = { direction: number; axis: "x" | "y" };

const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];
const standardEase = [...motionTokens.ease.standard] as [number, number, number, number];

/** A later section arrives from below (or the right on phones), an earlier one from above. */
const pane = {
  enter: (shift: Shift) => ({ opacity: 0, ...(shift.axis === "x" ? { x: shift.direction * 16 } : { y: shift.direction * 14 }), filter: `blur(${motionTokens.blur.subtle}px)` }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    filter: "blur(0px)",
    transition: {
      x: motionTokens.spring.smooth,
      y: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.standard, ease: enterEase },
      filter: { duration: motionTokens.duration.standard, ease: enterEase },
    },
  },
  exit: (shift: Shift) => ({ opacity: 0, ...(shift.axis === "x" ? { x: shift.direction * -10 } : { y: shift.direction * -8 }), filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.fast, ease: standardEase } }),
};

/** Sidebar nav with a gliding selection and a pane that swaps sections. Layout and spacing follow the settings block's measurements. */
export function SettingsShell({ title, sections, footer }: { title: string; sections: SettingsSection[]; footer?: ReactNode }) {
  const [sectionId, setSectionId] = useState(sections[0]?.id);
  const [shift, setShift] = useState<Shift>({ direction: 1, axis: "y" });
  const navList = useRef<HTMLUListElement>(null);
  const navButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const current = sections.find(item => item.id === sectionId) ?? sections[0];

  function go(next: string) {
    if (next === sectionId) return;
    const from = sections.findIndex(item => item.id === sectionId);
    const to = sections.findIndex(item => item.id === next);
    const list = navList.current;
    const horizontal = !!list && getComputedStyle(list).flexDirection === "row";
    setShift({ direction: to > from ? 1 : -1, axis: horizontal ? "x" : "y" });
    setSectionId(next);
    if (horizontal) navButtons.current[to]?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }

  function onNavKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const steps: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    const next = event.key in steps ? (index + steps[event.key] + sections.length) % sections.length : event.key === "Home" ? 0 : event.key === "End" ? sections.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    navButtons.current[next]?.focus();
    go(sections[next].id);
  }

  // Each section starts at the top and keeps focus on its heading, so keyboard users land on the new content.
  function settle() {
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }

  return (
    <section aria-label={title} className="mx-auto w-full max-w-[980px] min-w-0 text-foreground">
      <div className="relative grid h-[680px] grid-cols-1 overflow-hidden rounded-2xl border border-border bg-surface max-md:grid-rows-[auto_minmax(0,1fr)] md:h-[640px] md:grid-cols-[216px_minmax(0,1fr)]">
        <aside className="flex min-h-0 min-w-0 flex-col gap-4 border-border px-2 pt-4 pb-2 max-md:gap-2 max-md:border-b max-md:pt-3.5 md:border-r md:bg-[color-mix(in_oklab,var(--surface-muted)_50%,var(--surface))]">
          <h2 className="m-0 px-3 text-sm leading-6 font-medium max-md:px-5">{title}</h2>
          <LayoutGroup>
            <nav aria-label={title}>
              <motion.ul ref={navList} layoutScroll className="m-0 flex list-none flex-col gap-px p-0 max-md:flex-row max-md:overflow-x-auto max-md:px-2 max-md:py-0.5">
                {sections.map((item, index) => {
                  const Icon = item.icon;
                  const active = sectionId === item.id;
                  return (
                    <li key={item.id} className="max-md:shrink-0">
                      <button
                        ref={node => { navButtons.current[index] = node; }}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => go(item.id)}
                        onKeyDown={event => onNavKey(event, index)}
                        className="group relative isolate flex min-h-8 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm whitespace-nowrap text-text-secondary transition-colors duration-150 max-md:gap-1.5 aria-[current=page]:text-foreground hover:text-foreground focus-visible:text-foreground not-aria-[current]:focus-visible:bg-[color-mix(in_oklab,var(--surface-muted)_70%,transparent)] not-aria-[current]:hover:bg-[color-mix(in_oklab,var(--surface-muted)_70%,transparent)]"
                      >
                        {active && <motion.span layoutId="account-settings-section" layoutDependency={sectionId} transition={motionTokens.spring.morph} aria-hidden="true" className="absolute inset-0 -z-10 rounded-[inherit] border border-border bg-surface shadow-resting" />}
                        <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-text-muted group-aria-[current=page]:text-foreground max-md:hidden" />
                        <span className="min-w-0 flex-1">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            </nav>
          </LayoutGroup>
          {footer && <div className="mt-auto grid min-w-0 border-t border-border px-3 pt-3 pb-1 max-md:hidden">{footer}</div>}
        </aside>

        <div className="relative min-h-0 min-w-0">
          <div ref={scroller} data-lenis-prevent role="region" aria-label={current?.label} className="h-full overflow-y-auto overscroll-contain px-8 py-6 max-md:px-5 max-md:py-5">
            <AnimatePresence mode="wait" initial={false} custom={shift} onExitComplete={settle}>
              {current && (
                <motion.div key={current.id} custom={shift} variants={pane} initial="enter" animate="center" exit="exit" className="max-w-[600px]">
                  <header className="mb-6 max-md:mb-5">
                    <h3 ref={heading} tabIndex={-1} className="m-0 text-base leading-6 font-medium outline-none">{current.label}</h3>
                    <p className="mt-0.5 mb-0 text-sm leading-6 text-text-secondary">{current.description}</p>
                  </header>
                  {current.content}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
