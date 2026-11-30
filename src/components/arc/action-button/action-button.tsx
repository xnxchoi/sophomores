"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, MouseEvent, ReactNode, Ref, RefObject } from "react";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import type { TargetAndTransition, Variants } from "motion/react";
import { ArrowRight } from "lucide-react";
import { motionTokens } from "../_shared/motion-tokens";
import styles from "./action-button.module.css";
import { MotionButton } from "@/components/core/Button/base";

export type ActionButtonStatus = "idle" | "pending" | "success" | "error";

export interface ActionButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onDrag" | "onDragEnd" | "onDragStart" | "onAnimationStart"> {
  label: string;
  successLabel?: string;
  pendingLabel?: string;
  /** Sophomores: the label after a failed action, with a drawn cross. Without it a failure shows the idle label. */
  errorLabel?: string;
  /** Arc's own mode: the button runs this and follows its promise (idle, pending, success). */
  onAction?: () => void | Promise<void>;
  resetAfterMs?: number;
  onActionError?: (error: unknown) => void;
  /**
   * Sophomores: the caller's own state drives the button instead (a form submit, a state machine's busy flag), so the
   * caller's handlers and mechanism stay as they are. The caller's onClick runs; while pending a press is cancelled
   * (no click, no form submit), so a repeated press never sends twice.
   */
  status?: ActionButtonStatus;
  /** Sophomores: the idle icon. Arc's arrow by default; null for none, and the icon slot then folds away. */
  idleIcon?: ReactNode | null;
  /** Sophomores: false when the caller already announces the pending/result text in its own live region. */
  announce?: boolean;
  /** Sophomores: classes for the visible content (label + icon), so a text-style button can draw its focus ring on it. */
  contentClassName?: string;
  ref?: Ref<HTMLButtonElement>;
}

const pressVariants: Variants = {
  pressed: (button: RefObject<HTMLButtonElement | null>) => ({ scale: (button.current?.offsetWidth ?? 0) > 220 ? .985 : .97, transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] } }),
};
const rest: TargetAndTransition = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
const labelIn = { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] } as const;
const labelOut: TargetAndTransition = { opacity: 0, transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] } };
const iconIn: TargetAndTransition = { opacity: 0, scale: .6, filter: `blur(${motionTokens.blur.subtle}px)` };
const iconOut: TargetAndTransition = { ...iconIn, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] } };
/** The arrow leaves in the direction of the action and returns from behind once the button resets. */
const arrowIn: TargetAndTransition = { opacity: 0, x: -6, filter: `blur(${motionTokens.blur.subtle}px)` };
const arrowOut: TargetAndTransition = { opacity: 0, x: 8, filter: `blur(${motionTokens.blur.subtle}px)`, transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] } };
const iconRest: TargetAndTransition = { ...rest, x: 0 };
/** Scale rides the spring; opacity and blur tween so blur never overshoots below zero. */
const iconEnter = { ...motionTokens.spring.snappy, opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] }, filter: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] } } as const;
/** Sophomores: the icon slot opens and folds on the same spring as the label's width, so both move as one. */
const slotOpen: TargetAndTransition = { width: 17, marginInlineStart: 0 };
const slotFolded: TargetAndTransition = { width: 0, marginInlineStart: "calc(var(--space-2) * -1)" };
const atRest: TargetAndTransition = { opacity: 1 };

/** Springs the wrapper to the natural width of its content when the text changes, so new text never snaps the layout.
 *  Other resizes (a late web font, a parent reflow) jump straight to the new width, so nothing wobbles on first paint. */
function useMorphWidth(content: RefObject<HTMLElement | null>, key: string) {
  const width = useMotionValue<number | "auto">("auto");
  const lastKey = useRef(key), armedUntil = useRef(0);
  useLayoutEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    armedUntil.current = performance.now() + 700;
  }, [key]);
  useEffect(() => {
    const node = content.current, slot = node?.parentElement;
    if (!node || !slot || typeof ResizeObserver === "undefined") return;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const next = entry.contentRect.width;
      if (!next || !measured || performance.now() > armedUntil.current) { measured = next > 0; width.jump(next || "auto"); delete slot.dataset.morphing; return; }
      slot.dataset.morphing = "";
      animate(width, next, { ...motionTokens.spring.morph, onComplete: () => { delete slot.dataset.morphing; } });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [content, width]);
  return width;
}

const drawn = { pathLength: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter], delay: .05 }, opacity: { duration: .05, delay: .05 } } as const;
const drawnSecond = { pathLength: { ...drawn.pathLength, delay: .12 }, opacity: { ...drawn.opacity, delay: .12 } } as const;

/** The success tick draws itself from its short stroke, the way a hand would write it. */
function DrawnCheck() {
  return <svg className={styles.statusIcon} width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <motion.path d="M4 12l5 5L20 6" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={drawn} />
  </svg>;
}

/** Sophomores: the failure mark draws its two strokes the same way, in the text colour (monochrome: no red). */
function DrawnCross() {
  return <svg className={styles.statusIcon} width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <motion.path d="M7 7l10 10" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={drawn} />
    <motion.path d="M17 7L7 17" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={drawnSecond} />
  </svg>;
}

/** Swaps one label for the next with a single crossfade: the old text fades out fast, the new one fades in, and the width follows without overshoot. */
function SwapText({ text }: { text: string }) {
  const sizerRef = useRef<HTMLSpanElement>(null);
  const width = useMorphWidth(sizerRef, text);
  return <motion.span className={styles.morph} style={{ width }} aria-hidden="true">
    <span ref={sizerRef} className={styles.sizer}>{text}</span>
    <AnimatePresence initial={false}>
      <motion.span key={text} className={styles.label} initial={{ opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={labelOut} transition={labelIn}>{text}</motion.span>
    </AnimatePresence>
  </motion.span>;
}

export function ActionButton({ label, successLabel = "Saved", pendingLabel = "Saving", errorLabel, onAction, resetAfterMs = 2400, onActionError, status, idleIcon, announce = true, contentClassName, className, disabled, onClick, ref, ...props }: ActionButtonProps) {
  const [ownState, setOwnState] = useState<"idle" | "pending" | "success">("idle");
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const state: ActionButtonStatus = status ?? ownState;
  const failed = state === "error" && Boolean(errorLabel);
  const text = state === "pending" ? pendingLabel : state === "success" ? successLabel : failed ? errorLabel! : label;
  // Sophomores: Arc's spread dropped the caller's ref; the caller's ref and the press-depth ref share the node.
  const setRefs = useCallback((node: HTMLButtonElement | null) => {
    buttonRef.current = node;
    if (typeof ref === "function") ref(node); else if (ref) ref.current = node;
  }, [ref]);

  useEffect(() => () => { if (resetTimer.current) clearTimeout(resetTimer.current); }, []);

  async function run() {
    if (ownState === "pending" || !onAction) return;
    if (resetTimer.current) clearTimeout(resetTimer.current);
    setOwnState("pending");
    try {
      await onAction();
      setOwnState("success");
      if (resetAfterMs > 0) resetTimer.current = setTimeout(() => setOwnState("idle"), resetAfterMs);
    } catch (error) {
      setOwnState("idle");
      onActionError?.(error);
    }
  }

  const pending = state === "pending";
  const arrow = state === "idle";
  const icon = pending ? <span className={styles.spinner} />
    : state === "success" ? <DrawnCheck />
    : failed ? <DrawnCross />
    : idleIcon === undefined ? <ArrowRight className={styles.arrow} width={17} height={17} /> : idleIcon;

  function press(event: MouseEvent<HTMLButtonElement>) {
    // Pending: no second press, and no second submit of the caller's form.
    if (pending) { event.preventDefault(); return; }
    onClick?.(event);
    if (status === undefined && !event.defaultPrevented) void run();
  }

  // Pending stays focusable (aria-disabled instead of disabled), so a keyboard user keeps focus through the whole save.
  // Sophomores: at rest from the first byte. MotionButton fades in on mount unless given initial/animate, which
  // server-rendered it at opacity 0 (hidden until hydration, after the first-load curtain lifts) and replayed the fade
  // on every remount; the only motion is the state change.
  return <MotionButton {...props} initial={atRest} animate={atRest} ref={setRefs} tabIndex={props.tabIndex ?? 0} type={props.type ?? "button"} className={[styles.button, className].filter(Boolean).join(" ")} disabled={disabled} aria-disabled={pending ? true : props["aria-disabled"]} aria-busy={pending} data-state={state} onClick={press} custom={buttonRef} variants={pressVariants} whileTap={disabled || pending ? undefined : "pressed"} transition={motionTokens.spring.snappy}>
    <span className={[styles.content, contentClassName].filter(Boolean).join(" ")} aria-hidden="true">
      <SwapText text={text} />
      {/* Sophomores: the slot folds away when the state has no icon, so a label-only button stays centred. */}
      <motion.span className={styles.iconSlot} initial={false} animate={icon ? slotOpen : slotFolded} transition={motionTokens.spring.morph}>
        <AnimatePresence initial={false}>{icon ? <motion.span key={state} className={styles.phase} initial={arrow ? arrowIn : iconIn} animate={iconRest} exit={arrow ? arrowOut : iconOut} transition={iconEnter}>{icon}</motion.span> : null}</AnimatePresence>
      </motion.span>
    </span>
    <span className={styles.visuallyHidden}>{label}</span>
    {announce && <span className={styles.visuallyHidden} role="status">{pending ? pendingLabel : state === "success" ? successLabel : failed ? errorLabel : ""}</span>}
  </MotionButton>;
}

export default ActionButton;
