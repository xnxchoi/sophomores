/* Arc Pro source (uiarc.dev/license), kept with its Arc Pro notice. Not covered by this repository's open-source licence. */
/*
 * Adapted from the registry block settings-page (Arc Pro): the shell, nav, highlight and pane transition are the block's.
 * The demo sections, save bar and select/switch parts are removed; sections come in as props. Select and Switch are not
 * installed in this repository, and the four Arc primitives it shares with us are kept as they are.
 */
"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { ArcRoles } from "@/components/commerce/arc-roles";
import { motionTokens } from "../../lib/motion-tokens";
import styles from "./settings-page.module.css";

export interface SettingsSection {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  content: ReactNode;
}

export interface SettingsPageProps {
  title: string;
  sections: SettingsSection[];
  /** Shown at the foot of the nav on wide layouts, such as the signed-in member's name. */
  footer?: ReactNode;
}

type Shift = { direction: number; axis: "x" | "y" };

const blur = (px: number) => `blur(${px}px)`;
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number];
const standardEase = [...motionTokens.ease.standard] as [number, number, number, number];

/** A later section arrives from below (or the right on phones), an earlier one from above. */
const pane = {
  enter: (shift: Shift) => ({ opacity: 0, ...(shift.axis === "x" ? { x: shift.direction * 16 } : { y: shift.direction * 14 }), filter: blur(motionTokens.blur.subtle) }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    filter: blur(0),
    transition: {
      x: motionTokens.spring.smooth,
      y: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.standard, ease: enterEase },
      filter: { duration: motionTokens.duration.standard, ease: enterEase },
    },
  },
  exit: (shift: Shift) => ({ opacity: 0, ...(shift.axis === "x" ? { x: shift.direction * -10 } : { y: shift.direction * -8 }), filter: blur(motionTokens.blur.subtle), transition: { duration: motionTokens.duration.fast, ease: standardEase } }),
};

export function SettingsPage({ title, sections, footer }: SettingsPageProps) {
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
    <ArcRoles>
      <section className={styles.root} aria-label={title}>
        <div className={styles.settings}>
          <aside className={styles.sidebar}>
            <div className={styles.sidebarHead}>
              <h2>{title}</h2>
            </div>
            <LayoutGroup>
              <nav aria-label={title}>
                <motion.ul ref={navList} className={styles.navList} layoutScroll>
                  {sections.map((item, index) => {
                    const Icon = item.icon;
                    const active = sectionId === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          ref={node => { navButtons.current[index] = node; }}
                          type="button"
                          className={styles.navItem}
                          aria-current={active ? "page" : undefined}
                          onClick={() => go(item.id)}
                          onKeyDown={event => onNavKey(event, index)}
                        >
                          {active && <motion.span layoutId="settings-section" layoutDependency={sectionId} className={styles.highlight} transition={motionTokens.spring.morph} aria-hidden="true" />}
                          <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                          <span className={styles.navLabel}>{item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </motion.ul>
              </nav>
            </LayoutGroup>
            {footer && <div className={styles.account}>{footer}</div>}
          </aside>

          <div className={styles.main}>
            <div ref={scroller} className={styles.scroller} data-lenis-prevent role="region" aria-label={current?.label}>
              <AnimatePresence mode="wait" initial={false} custom={shift} onExitComplete={settle}>
                {current && (
                  <motion.div key={current.id} className={styles.pane} custom={shift} variants={pane} initial="enter" animate="center" exit="exit">
                    <header className={styles.paneHead}>
                      <h3 ref={heading} tabIndex={-1}>{current.label}</h3>
                      <p>{current.description}</p>
                    </header>
                    {current.content}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>
    </ArcRoles>
  );
}

export default SettingsPage;
