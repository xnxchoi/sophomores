import { useTranslations } from "next-intl";
import { MotionPillButton } from "@/components/core/Button";
import { pillPressMotion } from "@/lib/motion-tokens";
import { EASING, SPRING_EASE } from "@/constants/animations";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/providers/MiddleMan";
import { useRPStore } from "@/providers/RP_Pro";
import { animate } from "motion";
import {
  HTMLMotionProps,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform
} from "motion/react";
import * as m from "motion/react-m";
import React, {
  ComponentPropsWithRef,
  MouseEventHandler,
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef
} from "react";
import { useShallow } from "zustand/shallow";

type MenuButtonProps = ComponentPropsWithRef<"button">;
export const MenuButton = ({
  style,
  className,
  ...props
}: HTMLMotionProps<"button">) => {
const t = useTranslations("Customer.menuButton");
  const toggleNav = useRPStore((store) => store.toggleMenu);
  const isNavOpen = useRPStore(useShallow((store) => store.navIsOpen));
  const navState = useMotionValue(isNavOpen);
  useEffect(() => {
    navState.set(isNavOpen);
  }, [isNavOpen, navState]);

  const menuTextRef: RefObject<null | HTMLElement> = useRef(null);
  // const [buttonPaddingPx, setButtonPaddingPx] = useState("16");
  const closeTextRef: RefObject<null | HTMLElement> = useRef(null);
  const menuIconRef: RefObject<null | HTMLElement> = useRef(null);
  const { ref: menuRef } = props;
  // const x = useRef(!1);
  const { isMobile, isTouch } = useIsMobile();
  const mobileState = useMotionValue(isMobile);
  const phoneState = useMotionValue(isMobile && isTouch);
  useEffect(() => {
    // setButtonPaddingPx(`${isMobile ? 14 : 16}`);
    mobileState.set(isMobile);
    phoneState.set(isMobile && isTouch);
  }, [isMobile, isTouch, mobileState, phoneState]);
  const px = useTransform(() => (phoneState.get() ? 12 : mobileState.get() ? 8 : (10 as number)));
  // "auto" until measured: the server-rendered pill takes its width from the hidden sizer label below, which is the
  // same sum the measure sets, so the pill doesn't jump at hydration.
  const wd = useMotionValue<number | "auto">("auto");
  // The pill's rest width is its label plus padding, the same sum the open/close animation targets, so the closed pill
  // is the same width on load as after a first open and close (was 64 px on load, then 53 px: motion audit, 2 Dec).
  // Measured again when the label's box changes (font load, locale).
  useLayoutEffect(() => {
    const menuText = menuTextRef.current;
    const closeText = closeTextRef.current;
    if (!menuText || !closeText) return;
    const measure = () => {
      if (navState.isAnimating() || wd.isAnimating()) return;
      // The padding as px gives it (read from the hook's values, which this layout effect sees before px's own sources).
      const padding = isMobile && isTouch ? 12 : isMobile ? 8 : 10;
      wd.set(padding * 2 + (navState.get() ? closeText.offsetWidth : menuText.offsetWidth));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(menuText);
    observer.observe(closeText);
    return () => observer.disconnect();
  }, [navState, wd, isMobile, isTouch]);
  const __iconY = useTransform(() => (navState.get() ? 0 : (50 as number)));
  const _iconY = useSpring(__iconY, {
    visualDuration: 0.6,
    ...SPRING_EASE.power3.out
  });
  const iconY = useMotionTemplate`${_iconY}%`;
  const openY = useMotionValue("0%"),
    closeY = useMotionValue("105%");

  useMotionValueEvent(navState, "change", (latestValue) => {
    if (!menuTextRef.current || !closeTextRef.current) return;
    animate(openY, latestValue ? "-105%" : "0%", {
      duration: 0.6,
      ease: EASING.power4.out
    });
    animate(closeY, latestValue ? "0%" : "105%", {
      duration: 0.6,
      ease: EASING.power4.out
    });
    const wdx = px.get() * 2;
    animate(
      wd,
      wdx +
        (latestValue
          ? closeTextRef.current.offsetWidth
          : menuTextRef.current.offsetWidth),
      {
        duration: 0.6,
        ease: EASING.power4.out
      }
    );
  });
  // const textSwitchCallback = useCallback(
  // 	(l: boolean) => {
  // 		if (
  // 			!menuTextRef.current ||
  // 			!closeTextRef.current ||
  // 			!menuIconRef.current ||
  // 			!menuRef
  // 		)
  // 			return;
  // 		const textWidth = isNavOpen
  // 			? closeTextRef.current.offsetWidth
  // 			: menuTextRef.current.offsetWidth + 2;
  // 		gsap.killTweensOf([
  // 			menuTextRef.current,
  // 			menuIconRef.current,
  // 			closeTextRef.current,
  // 			menuRef
  // 		]);
  // 		(gsap[l ? "set" : "to"](menuRef, {
  // 			width: parseInt(buttonPaddingPx, 10) * 4 + textWidth,
  // 			duration: 0.6,
  // 			ease: "power4.out"
  // 		}),
  // 			gsap[l ? "set" : "to"](menuTextRef.current, {
  // 				y: isNavOpen ? "-105%" : 0,
  // 				duration: 0.6,
  // 				ease: "power4.out"
  // 			}),
  // 			gsap[l ? "set" : "to"](closeTextRef.current, {
  // 				y: isNavOpen ? 0 : "105%",
  // 				duration: 0.6,
  // 				ease: "power4.out"
  // 			}),
  // 			gsap[l ? "set" : "to"](menuIconRef.current, {
  // 				y: isNavOpen ? 0 : "50%",
  // 				duration: 0.6,
  // 				ease: "power4.out",
  // 				delay: isNavOpen ? 0.075 : 0
  // 			}));
  // 	},
  // 	[isNavOpen]
  // );
  // useEffect(() => {
  // 	textSwitchCallback(false);
  // }, [textSwitchCallback]);
  // useEffect(() => {
  // 	x.current || ((x.current = !0), textSwitchCallback(true));
  // }, [textSwitchCallback]);
  const onClick: MouseEventHandler<HTMLButtonElement> = useCallback(
    (e) => {
      e.preventDefault();
      toggleNav();
    },
    [toggleNav]
  );
  return (
    // 24px tall, 32px below md as Metalab's phone controls are, and 28px on touch phones (owner, 22 Nov: the phone buttons
    // look too fat; shorter, with more side padding; mobile only). The header's wrapper gives it a 44px target.
    // Back's label and x sit in a centred flex row, so the x is level with the text. The ! marks win over the
    // unlayered legacy .rp_btn (height 24px) and .menu__button-close/-text (display block, 21px leading) rules.
    <MotionPillButton
      id="primary__nav"
      data-themed="border-color,background-color"
      onClick={onClick}
      ref={menuRef}
      className={cn(
        "rp_btn relative flex h-6 max-md:h-8! phone:h-7! items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs backdrop-blur-[var(--header-button-blur,24px)] outline-none",
        "leading-[140%] font-normal tracking-[-0.01em]",
        // A 44 px target around the pill without changing it (AGENTS touch rule; Hamlet's pass, 4 Dec: it measured 37 × 32).
        "after:absolute after:top-1/2 after:left-1/2 after:h-full after:min-h-11 after:w-full after:min-w-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
        "transition-[border-color,background-color] duration-300 ease-out-power3 hover:border-current! hover:bg-transparent! data-[state=true]:border-current! data-[state=true]:bg-transparent!",
        className
      )}
      style={{
        paddingLeft: px,
        paddingRight: px,
        width: wd,
        ...style
      }}
      data-state={isNavOpen}
      // A light dip while pressed (Motion's scale, so the legacy .rp_btn transition and the theme fade stay as they were).
      whileTap={{ scale: pillPressMotion.scale, transition: pillPressMotion.transition }}
      aria-label={isNavOpen ? t("closeMenu") : t("openMenu")}
      aria-expanded={isNavOpen}
      aria-controls="site-menu"
    >
      {/* Sizer: the rest label in flow (both labels below are absolute), so the pill's unmeasured width is its rest width. */}
      <span aria-hidden="true" className="invisible text-xs font-[350] tracking-[-0.01em] whitespace-nowrap">
        {t("menu")}
      </span>
      {/* The labels slide inside this clip; the pill itself no longer clips, so its ::after target can reach 44 px. */}
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden rounded-full">
      <m.span
        ref={menuTextRef}
        className="menu__button-text absolute block h-full whitespace-nowrap text-xs font-[350] leading-[21px] max-md:leading-[30px]! phone:leading-[26px]! tracking-[-0.01em] text-center"
        data-themed="color"
        aria-hidden="false"
        data-toggle="ON"
        style={{ y: openY }}
      >
        {t("menu")}
      </m.span>
      <m.span
        style={{ y: closeY }}
        ref={closeTextRef}
        className="menu__button-close absolute flex! h-full items-center whitespace-nowrap text-xs font-[350] leading-[21px] tracking-[-0.01em] text-center max-md:leading-[30px]! phone:leading-[26px]!"
        aria-hidden="true"
      >
        <span data-themed="color" data-toggle="OFF">
          {t("back")}
        </span>
        <m.span
          className="menu__button-icon-container inline-flex ml-1"
          ref={menuIconRef}
          style={{ y: iconY }}
        >
          <svg
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={"menu__button-icon w-3"}
          >
            <path
              data-themed="stroke"
              d="M2.625 2.625L9.375 9.375"
              stroke="currentColor"
            />
            <path
              data-themed="stroke"
              d="M2.625 9.375L9.375 2.625"
              stroke="currentColor"
            />
          </svg>
        </m.span>
      </m.span>
      </span>
    </MotionPillButton>
  );
};
