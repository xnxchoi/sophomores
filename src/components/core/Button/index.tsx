"use client";
import { CursorStatus, DomCursorOptions, useDomCursor } from "@/components/core/cursorWrapper";
import { cn } from "@/lib/utils";
import { HTMLMotionProps } from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type ComponentPropsWithRef,
  MouseEventHandler,
  type RefAttributes,
  useCallback
} from "react";
import { CopyButton as ArcCopyButton } from "@/components/arc/copy-button/copy-button";
import {ActionButton as ArcActionButton} from "@/components/arc/action-button/action-button";
type MotionBtnProps = HTMLMotionProps<"button">;

export { Button, MotionButton } from "./base";

export const MotionPillButton = ({
  size = "sm",
  inverted = false,
  hover = false,
  leaveCondition: lc,
  enterCondition: ec,
  ...props
}: {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  hover?: boolean;
} & Partial<
  Pick<DomCursorOptions<HTMLButtonElement>, "enterCondition" | "leaveCondition">
> &
  MotionBtnProps) => {
  const {
    onClick,
    disabled,
    onMouseLeave: doML,
    onMouseEnter: doME,
    className,
    ...rest
  } = props;
  const { onMouseEnter, onMouseLeave } = useDomCursor<HTMLButtonElement>({
    onEnter: (e) => {
      doME?.(e);
    },
    enterCondition: (e) =>
      (!!ec && ec(e)) || (disabled ? null : ("FOCUS" as CursorStatus)),

    onLeave: (e) => {
      doML?.(e);
    },
    ...(!lc
      ? {}
      : {
          leaveCondition: lc
        })
  });

  return (
    // Native disabled, so a disabled pill takes no clicks and callers' disabled: variants apply; aria-disabled
    // stays for its existing readers (the cursor wrapper, aria-disabled selectors).
    <m.button
      disabled={disabled}
      aria-disabled={disabled}
      className={cn(
        `flex appearance-none items-center justify-center overflow-hidden border-[1px] border-transparent px-[1.2rem] text-sm leading-[2] font-light tracking-[-0.01em] backdrop-blur-[2.4rem] outline-none [text-decoration:none] hover:bg-transparent data-[hover=true]:bg-transparent max-md:px-[1.4rem]`,
        size === "sm"
          ? "h-[2.4rem] rounded-[2.4rem] max-md:h-[2rem] max-md:rounded-[2rem]"
          : size === "md"
            ? "h-[3.2rem] rounded-[3.2rem] max-md:h-[2.56rem] max-md:rounded-[2.56rem]"
            : "h-[3.6rem] rounded-[3.6rem] text-3xl max-md:h-[2.56rem] max-md:rounded-[2.88rem]",
        className
      )}
      data-hover={hover}
      onClick={onClick}
      {...rest}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
};
export const MotionPill = ({
  size = "sm",
  inverted = false,
  hover = false,
  disabled = false,
  className,
  onClick: onClickProp,
  onMouseEnter: doME,
  onMouseLeave: doML,
  ...props
}: HTMLMotionProps<"div"> & {
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
  hover?: boolean;
}) => {
  const { onMouseEnter, onMouseLeave } = useDomCursor<HTMLDivElement>({
    onEnter: (e) => {
      doME?.(e);
    },
    enterCondition: () => (disabled ? null : "FOCUS"),
    onLeave: (e) => {
      doML?.(e);
    }
  });
  const onClick: MouseEventHandler<HTMLDivElement> = useCallback(
    (e) => {
      const t = e.currentTarget as HTMLDivElement;
      const isD = t.getAttribute("data-disabled");
      if (isD === null || isD === "true") return;
      onClickProp?.(e);
    },
    [onClickProp]
  );
  return (
    <m.div
      className={cn(className)}
      data-disabled={disabled}
      data-hover={hover}
      onClick={onClick}
      {...props}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
};
export const PillButton = ({
  size = "sm",
  inverted = false,
  className,
  ...props
}: {
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
} & ComponentPropsWithRef<"button">) => {
  const {
    onClick,
    disabled,
    onMouseLeave: doML,
    onMouseEnter: doME,
    ref,
    ...rest
  } = props;
  const { onMouseEnter, onMouseLeave } = useDomCursor<HTMLButtonElement>({
    onEnter: doME,
    enterCondition: () => (disabled ? null : "FOCUS"),
    onLeave: doML
  });
  return (
    <button
      disabled={disabled}
      className={cn(
        `flex appearance-none items-center justify-center overflow-hidden border border-solid px-[1.4rem] text-sm leading-[2] font-light tracking-[-0.01em] backdrop-blur-[2.4rem] transition-[border-color,background-color,padding] duration-200 outline-none [text-decoration:none] md:px-[1.2rem]`,

        {
          "h-[2rem] rounded-[2rem] md:h-[2.4rem] md:rounded-[2.4rem]":
            size === "sm"
        },
        {
          "h-[2.56rem] rounded-[2.56rem] md:h-[3.2rem] md:rounded-[3.2rem]":
            size === "md"
        },
        {
          "h-[2.88rem] rounded-[2.88rem] text-3xl md:h-[3.6rem] md:rounded-[3.6rem]":
            size === "lg"
        },
        inverted ? "text-background/90" : "text-foreground/90",
        className
      )}
      onClick={onClick}
      ref={ref as RefAttributes<HTMLButtonElement>["ref"]}
      {...rest}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    />
  );
};
export function CopyButton({
  variant = "outline",
  className,
  ...props
}: ComponentProps<typeof ArcCopyButton>) {
  return (
    <ArcCopyButton
      variant={variant}
      {...props}

      // The same keyboard ring as Button's filled variants: 2 px, 2 px out, the text colour of the page.
      className={cn("focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground", className)}
    />
  );
}

/**
 * The site's status button (owner, 30 Nov: every button with states, "sending.." and so on, is Arc's status button,
 * adopted to our style). Arc's Action button is the skeleton: the label crossfades in place while the width follows
 * on a spring, and one icon slot carries the state (a spinner while pending, a drawn tick on success, a drawn cross on
 * failure). The look is ours: the control radius, a 48 px target, no idle arrow unless asked, no hover shadow, and
 * the states read through the label and mark only, in the text colour (no green or red), so the auth and
 * verification surfaces stay monochrome.
 *
 * - `status` lets the caller's own state drive it (a submit, a state machine's busy flag); `onAction` is Arc's
 *   promise mode. While pending the button keeps focus and cancels presses and submits, so it never sends twice.
 * - Disabled (and not pending) it turns muted up front, so an unavailable action reads as off before anyone presses it.
 * - `primary` is filled, `secondary` outlined, `text` a quiet label whose focus ring sits on the text, not the hit box.
 */
export function ActionButton({
  variant = "primary",
  size = "md",
  className,
  contentClassName,
  idleIcon = null,
  disabled,
  status,
  ...props
}: ComponentProps<typeof ArcActionButton> & {
  variant?: "primary" | "secondary" | "text";
  size?: "sm" | "md";
}) {
  return (
    <ArcActionButton
      {...props}
      status={status}
      idleIcon={idleIcon}
      // Pending keeps focus (aria-disabled, presses cancelled) instead of dropping it with the native disabled.
      disabled={status === "pending" ? false : disabled}
      contentClassName={cn(
        variant === "text" && "rounded-sm outline-offset-4 group-focus-visible/focus:outline-2 group-focus-visible/focus:outline-current",
        contentClassName
      )}
      className={cn(
        "rounded-md tracking-[-0.01em] hover:shadow-none disabled:opacity-100",
        size === "sm" ? "min-h-9 px-3.5 text-xs pointer-coarse:min-h-11" : "min-h-12 px-5 text-sm",
        variant === "primary" && "border-foreground bg-foreground text-background enabled:hover:bg-foreground/90 disabled:border-transparent disabled:bg-muted disabled:text-muted-foreground",
        variant === "secondary" && "border-border bg-transparent text-foreground enabled:hover:bg-muted disabled:bg-transparent disabled:text-muted-foreground",
        variant === "text" ? "group/focus min-h-11 overflow-visible border-transparent bg-transparent px-0 text-[13px] text-muted-foreground outline-none enabled:hover:text-foreground disabled:opacity-40"
          : "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        className
      )}
    />
  );
}