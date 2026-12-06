"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePointerTargets } from "./use-pointer-targets";

import { useInteractiveCursorHover } from "@/components/core/cursorWrapper";
import { cn } from "@/lib/utils";
import { cursorCaptionMotion } from "@/lib/motion-tokens";
import { useCursor, useDeviceInfo, useRPStore } from "@/providers/RP_Pro";
import { useTheme } from "@/providers/Theme";

import { useIsMobile } from "@/providers/MiddleMan";
import { clamp } from "@/utilities/mathUtilities";
import {
  AnimatePresence,
  useMotionValue,
  useSpring,
  type Variant
} from "motion/react";
import * as m from "motion/react-m";
import { useShallow } from "zustand/shallow";
import { EASING, TWEEN_EASE } from "@/constants/animations";

type FOCUS = "FOCUS";
type DRAG = "DRAG";
type DEFAULT = null;
export type CursorStates = FOCUS | DRAG | DEFAULT;
// Initialize cursor
export default function RP_Cursor() {
  const cursr = useRef<HTMLSpanElement>(null!);
  // Every clickable element shows the hover, not only the hook-wired ones (owner, 30 Nov).
  usePointerTargets();
  const { isMobile } = useIsMobile();
  const textWidth = useRef(12);
  const c = useMemo(
    () => ({
      LARGE: 48,
      MEDIUM: 17,
      SMALL: 6
    }),
    []
  );

  // Owner: "Why does the cursor feel... laggy". The position goes straight onto the root's transform in the
  // pointer handler instead of through Motion's frame batch, which waits for its next frame when idle. Motion
  // keeps the springs, and The Hideaway's look is unchanged.
  useEffect(() => {
    const root = cursr.current;
    const place = (x: number, y: number) => {
      root.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };
    place(window.innerWidth / 2, window.innerHeight / 2);
    const updatePosition = (e: PointerEvent) => place(e.clientX, e.clientY);
    document.addEventListener("pointermove", updatePosition, { passive: true });
    return () => document.removeEventListener("pointermove", updatePosition);
  }, []);
  // Above modals (owner, 6 Dec: in the Pre-register dialog "the cursor was behind the modal"). showModal() puts a
  // <dialog> in the browser's top layer, over every z-index, and the site hides the system cursor everywhere, so the
  // drawn cursor has to live in the top layer too: it is a manual popover, shown on mount and shown again (moved to the
  // top of the layer) whenever a modal dialog opens. Clicks still pass through (pointer-events: none).
  useEffect(() => {
    const root = cursr.current;
    if (typeof root.showPopover !== "function") return;
    const raise = () => {
      if (root.matches(":popover-open")) root.hidePopover();
      root.showPopover();
    };
    raise();
    const dialogs = new MutationObserver((records) => {
      if (records.some(({ target }) => target instanceof HTMLDialogElement && target.open && target.matches(":modal"))) raise();
    });
    dialogs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    return () => {
      dialogs.disconnect();
      if (root.matches(":popover-open")) root.hidePopover();
    };
  }, []);
  const isTouchDevice = useDeviceInfo(useShallow((r) => r.isTouchDevice));
  const [isTextCursor, setIsTextCursor] = useState(!1);
  const marquee = useCursor(useShallow((l) => l.marquee));
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr");
  const cursorState = useCursor(useShallow((l) => l.cursorState));
  const oCircle = useRef(null);
  const iCircle = useRef(null);
  const domEl = useRef<HTMLSpanElement>(null!);
  const [mqArr, setMqArr] = useState(
    Math.ceil(120 / ((cursorState?.length || 12) + 1))
  );
  const pageIsTransitioning = useRPStore(
    useShallow((l) => l.pageIsTransitioning)
  );
  const cursorTheme = useCursor(useShallow((l) => l.cursorTheme));

  const colors = useMemo(
    () => ({
      // The owner's palette (Palette r3): Deep Cinnabar for focus and drag, Carbon Darker -1 and Titanium per theme.
      rouge: "var(--rouge-600)",
      light: "var(--noir)",
      dark: "var(--blanc)"
    }),
    []
  );
  const { rouge } = colors;
  const [currentBase, setCurrentBase] = useState(colors[cursorTheme]);

  useEffect(() => {
    setCurrentBase(colors[cursorTheme]);
  }, [cursorTheme, colors]);
  const theme = useTheme((r) => r.theme);
  const navIsOpen = useRPStore(useShallow((l) => l.navIsOpen));

  const [isEnabled, setIsEnabled] = useState(!(isTouchDevice && isMobile));
  useEffect(() => {
    setIsEnabled(!(isTouchDevice && isMobile));
  }, [isTouchDevice, isMobile]);

  useInteractiveCursorHover(isEnabled);
  const lastTextCursor = useRef(isTextCursor);
  const easeLikeSpring = useMemo(
    () => ({
      visualDuration: 0.3,
      stiffness: 500,
      damping: 30
    }),
    []
  );
  const containerWidth = useMotionValue(100);
  const containerHeight = useMotionValue(40);
  const outerRad = useMotionValue(c.SMALL);
  const innerRad = useMotionValue(c.SMALL);

  const outerRadius = useSpring(outerRad, easeLikeSpring);
  const innerRadius = useSpring(innerRad, easeLikeSpring);

  const circleVariants = useMemo(
    () => ({
      hidden: {
        opacity: 0,
        visibility: "hidden",
        scale: 0
      },
      DRAG: {
        scale: 0.9,
        opacity: 1,
        visibility: "visible"
      },
      FOCUS: {
        opacity: 1,
        visibility: "visible",
        scale: 1
      },
      DEFAULT: {
        opacity: 1,
        visibility: "visible",
        scale: 1
      }
    }),
    []
  );
  const strokeColor = useMotionValue(currentBase);

  const outerVariants = useMemo(
    () => ({
      ...circleVariants
    }),
    [circleVariants]
  );
  const innerVariants = useMemo(
    () => ({ ...circleVariants }),
    [circleVariants]
  );

  type CircleKeys = keyof typeof circleVariants;

  const [circleVariant, setCircleVariant] = useState<CircleKeys>("hidden");

  useEffect(() => {
    const isFocus = cursorState === "FOCUS";
    const isDrag = cursorState === "DRAG";
    const isTC = !(isFocus || isDrag) && !!cursorState;
    const target = isFocus || isDrag ? rouge : currentBase;
    strokeColor.set(target);
    const rr = isFocus || isDrag ? c.MEDIUM : c.SMALL;
    const ii = isDrag ? 0 : isFocus ? 1 : rr;
    outerRad.set(rr);
    innerRad.set(ii);
    const width = !isTC
      ? 1
      : clamp(((cursorState.length * 5 + 7) / 4) * textWidth.current, 85, 120);
    const height = !isTC ? 1 : 40;
    const currentW = containerWidth.get();
    const currentH = containerHeight.get();
    if (width !== currentW) {
      containerWidth.set(width);
    }
    if (height !== currentH) {
      containerHeight.set(height);
    }
    lastTextCursor.current !== isTC && setIsTextCursor(isTC);
    setCircleVariant(isFocus ? "FOCUS" : isDrag ? "DRAG" : "DEFAULT");
    lastTextCursor.current = isTC;
  }, [
    cursorState,
    setCircleVariant,
    containerWidth,
    containerHeight,
    c,
    innerRad,
    outerRad,
    rouge,
    currentBase,
    strokeColor
  ]);
  const textCursorVariants = useMemo(
    () => ({
      // From a visible size, easing out (motion audit, 2 Dec, item 12): it grew from nothing on Motion's default spring.
      hidden: {
        opacity: 0,
        scale: cursorCaptionMotion.hiddenScale,
        transition: cursorCaptionMotion.exit,
        transitionEnd: { visibility: "hidden" }
      },
      animate: {
        opacity: 1,
        visibility: "visible",
        scale: 1,
        transition: cursorCaptionMotion.enter
      }
    }),
    []
  );

  // useGSAP(
  //   () => {
  //     const isFocus = cursorState === "FOCUS";
  //     const isTC = !!cursorState && !isFocus;

  //     const outerRad = isFocus ? c.MEDIUM : c.SMALL;
  //     const innerRad = isFocus ? 1 : outerRad;

  //     setIsTextCursor(isTC);
  //     if (!isTC) {
  //       gsap.killTweensOf([oCircle.current, iCircle.current, domEl.current]);
  //       lastTextCursor.current &&
  //         (gsap.set([oCircle.current, iCircle.current], {
  //           autoAlpha: 0,
  //           attr: {
  //             r: 0
  //           }
  //         }),
  //         gsap.to(domEl.current, {
  //           width: 1,
  //           height: 1,
  //           autoAlpha: 0,

  //           delay: 0.1,
  //           duration: 0.3,
  //           ease: "power3.out"
  //         }),
  //         gsap.to([oCircle.current, iCircle.current], {
  //           autoAlpha: 1,
  //           duration: 0.12,
  //           ease: "power3.out",
  //           delay: 0.1
  //         }));
  //       (gsap.to(oCircle.current, {
  //         attr: {
  //           r: outerRad
  //         },
  //         autoAlpha: 1,
  //         ease: "power3.out",
  //         duration: 0.3,
  //         delay: lastTextCursor.current ? 0.12 : 0
  //       }),
  //         gsap.to(iCircle.current, {
  //           attr: {
  //             r: innerRad
  //           },
  //           autoAlpha: 1,
  //           ease: "power3.out",
  //           duration: 0.3,
  //           delay: lastTextCursor.current ? 0.12 : 0
  //         }));
  //     } else {
  //       gsap.set(domEl.current, {
  //         autoAlpha: 1,
  //         delay: 0.1
  //       });
  //       const width =
  //         textWidth.current * cursorState.length +
  //         0.25 * textWidth.current * (cursorState.length - 1) +
  //         2 * textWidth.current;
  //       if (!lastTextCursor.current) {
  //         gsap.set(domEl.current, {
  //           width: outerRad,
  //           height: outerRad
  //         });

  //         gsap.set([oCircle.current, iCircle.current], {
  //           autoAlpha: 0,
  //           delay: 0.12
  //         });
  //         gsap.to(domEl.current, {
  //           duration: 0.3,

  //           height: 40,
  //           delay: 0.14,
  //           ease: "power3.out"
  //         });
  //       }
  //       gsap.to(domEl.current, {
  //         width: clamp(85, width, 120),
  //         delay: 0.14,
  //         duration: 0.3,
  //         ease: "power3.out"
  //       });
  //     }
  //     lastTextCursor.current = isTC;
  //   },
  //   { dependencies: [cursorState], scope: cursr }
  // );

  const baseTheme = useCursor(useShallow((l) => l.baseCursorTheme));
  const setBaseCursorTheme = useCursor((l) => l.setBaseCursorTheme);
  const resetCursorTheme = useCursor((l) => l.resetCursorTheme);

  useEffect(() => {
    if (!theme) return;

    setBaseCursorTheme(navIsOpen?(theme==='light'?'dark':'light'):theme);
     resetCursorTheme();
  }, [
    navIsOpen,
    resetCursorTheme,
    setBaseCursorTheme,
    theme,
    pageIsTransitioning
  ]);

  const [textMarq, setTextMarq] = useState(false);
  useEffect(() => {
    setTextMarq(Boolean(cursorState) && isTextCursor && marquee);
    setDirection((r) => (r === "ltr" ? "rtl" : "ltr"));
  }, [marquee, cursorState, isTextCursor]);

  return (
    <m.span
      popover="manual"
      // The popover's UA box (inset 0, auto margin, border, padding, Canvas colours, scrolling) is undone here; the
      // cursor keeps its own size and position.
      className={cn("cursor rp__cursor will-change-transform right-auto bottom-auto m-0 overflow-visible border-0 bg-transparent p-0 text-inherit", {
        text__cursor: isTextCursor,
        "show_cursor": isEnabled
      })}
      data-theme={cursorTheme}
      data-state={cursorState || "null"}
      ref={cursr}
      aria-hidden={!0}
    >
      <AnimatePresence mode="sync" propagate={true} initial={true}>
        {!isEnabled ? (
          <></>
        ) : (
          <>
            {(isTextCursor && (
              <m.span
                key={"wrap"}
                className={cn(
                  "pointer-events-none flex shrink-0 flex-col items-center justify-center overflow-hidden outline-none",
                  "rounded-[8px] font-dots backdrop-blur-xs perspective-distant"
                )}
                style={{ width: containerWidth, height: containerHeight }}
                variants={textCursorVariants}
                data-themed="color, border-color, background-color, outline-color,box-shadow"
                initial="hidden"
                animate={"animate"}
                exit="hidden"
              >
                <m.span
                  data-themed="color, background-color"
                  // The caption sits on near-clear glass; a soft shadow in the other ink keeps it readable over bright
                  // imagery without changing the glass.
                  className={cn(
                    "pointer-events-none relative inline-block w-full origin-[50%_50%_0] text-center font-dots text-sm leading-none font-bold tracking-[0.05rem] whitespace-nowrap mix-blend-difference",
                    cursorTheme === "dark"
                      ? "[text-shadow:0_0_2px_var(--noir),0_0_4px_color-mix(in_oklab,var(--noir)_60%,transparent)]"
                      : "[text-shadow:0_0_2px_var(--blanc),0_0_4px_color-mix(in_oklab,var(--blanc)_60%,transparent)]"
                  )}
                  key={cursorState}
                  style={{
                    fontFeatureSettings: "normal",
                    fontVariationSettings: "normal"
                  }}
                  data-theme={cursorTheme}
                  // The label arrives with its caption, easing out, where it waited 0.15 s on a slow-starting curve.
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { type: "tween", ...cursorCaptionMotion.enter } }}
                  exit={{ opacity: 0, transition: { type: "tween", ...cursorCaptionMotion.exit } }}
                >
                  {cursorState &&
                    ((textMarq && <Marquee caption={cursorState} />) ||
                      cursorState)}
                </m.span>
              </m.span>
            )) || (
              <m.svg
                key={"not_text"}
                viewBox="0 0 100 100"
                style={{ backgroundColor: "transparent" }}
                // Owner: "custom cursor only - we need to ensure we don't sacrifice visibility". Two soft shadows in the
                // cursor's other ink (no new colour) keep the ring and dot separable on mid-tone imagery. Resting dot
                // over the home glow (60 positions): worst 3.57:1, against 1.18:1 without. FOCUS there stays
                // 2.40-2.75:1 at 4 nav links; owner accepted for now, 20 Nov (.tmp/cursor-visibility-20261120).
                className={cn(
                  "absolute top-0 left-0 z-[999] h-full w-full",
                  cursorTheme === "dark"
                    ? "[filter:drop-shadow(0_0_1.5px_var(--noir))_drop-shadow(0_0_1.5px_var(--noir))]"
                    : "[filter:drop-shadow(0_0_1.5px_var(--blanc))_drop-shadow(0_0_1.5px_var(--blanc))]"
                )}
              >
                <m.circle
                  ref={oCircle}
                  className={"inline bg-transparent fill-transparent transition-[stroke] duration-150 ease-out-power3 data-[focus=true]:stroke-rouge-600"}
                  cx={50}
                  cy={50}
                  r={outerRadius}
                  strokeWidth={1}
                  {...((cursorState === "FOCUS" || cursorState === "DRAG") && {
                    "data-focus": true
                  })}
                  variants={outerVariants}
                  initial={"hidden"}
                  animate={circleVariant}
                  style={{ stroke: strokeColor }}
                  exit={{
                    opacity: 0,
                    visibility: "hidden",
                    scale: 0,
                    transition: {
                      type: "tween",
                      delay: 0.1,
                      duration: 0.2,
                      ease: TWEEN_EASE.power3.out
                    }
                  }}
                  fill="transparent"
                />
                <m.circle
                  ref={iCircle}
                  className="inline stroke-0"
                  cx={50}
                  cy={50}
                  variants={innerVariants}
                  initial={"hidden"}
                  animate={circleVariant}
                  exit={"hidden"}
                  r={innerRadius}
                  strokeWidth={0}
                  style={{ fill: strokeColor }}
                />
              </m.svg>
            )}
          </>
        )}
      </AnimatePresence>
    </m.span>
  );
}
const Marquee = ({
  caption,

  reverse = false,
  className
}: {
  caption: string;

  reverse?: boolean;
  className?: string;
}) => {
  const variants: Record<"initial" | "animate" | "exit", Variant> =
    useMemo(() => {
      return {
        initial: {
          opacity: 0
        },
        animate: {
          opacity: 1,
          transition: {
            type: "tween",
            duration: 0.225,
            ease: [0.55, 0.055, 0.675, 0.19],
            delay: 0.15
          }
        },
        exit: {
          opacity: 0,
          transition: {
            type: "tween",
            duration: 0.25
          }
        }
      };
    }, []);
  const mqArr = useMemo(() => {
    return [...Array(Math.ceil(120 / (caption.length + 1)))];
  }, [caption]);
  return (
    <m.span
      className={cn(
        "absolute flex h-full items-center justify-start text-nowrap whitespace-nowrap will-change-transform",
        !reverse ? "marquee-horizontal-ltr" : "marquee-horizontal-rtl",
        className
      )}
    >
      {mqArr.map((_, idex) => (
        <m.span
          key={idex + caption}
          className={cn(
            "mr-[12px] inline-block flex-[0_0_auto] font-dots text-[1.2rem] font-bold uppercase"
          )}
          variants={variants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{
            type: "tween",
            ease: [0.55, 0.055, 0.675, 0.19]
          }}
        >
          {caption}
        </m.span>
      ))}
    </m.span>
  );
};
