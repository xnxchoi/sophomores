"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { MorphLoader } from "@/components/arc/morph-loader/morph-loader";
import { ActionButton } from "@/components/core/Button";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { cn } from "@/lib/utils";

/**
 * The site's one "we couldn't load it" state, for a whole page, a section of one, or a single line. Used only where
 * nothing else works: a page or record with something better to show redirects or 404s instead (owner, 1-2 Dec).
 *
 * Fusion of Arc Pro Morph loader (owner, 28 Nov: Arc as skeleton, our look): its four strokes arrive as a waiting row
 * of dots and fold into a cross a frame after mount, so the state reads "we tried, and it didn't load" in one
 * beat, with the title and its actions rising after it. The mark stays monochrome (tone off) in the text tokens, so
 * both modes follow. It never spins beside the retry: the retry button keeps the busy state in its own slot (AGENTS.md,
 * "busy feedback in the same space") and the mark only dims while it runs.
 *
 * Retry is an in-place action, never a link: `retry="refresh"` re-runs the server render (router.refresh in a
 * transition); a function is the caller's own retry, with `pending` from the caller. `entrance={false}` skips the
 * arrival beat for a remount that is not a fresh failure (the route error page after a retry hop).
 * Checked first: Arc empty-state / empty-states (no-results and 404 illustrations with tabs, not a failure with a
 * retry), Arc alert (a banner inside a page, the boxed look the owner rejected on 22 Nov) and the existing InlineRetry
 * (kept for its own callers; this reuses the same ActionButton and labels).
 */
export function LoadFailure({
  size = "section",
  title,
  titleAs,
  titleId,
  titleRole,
  detail,
  actions,
  retry,
  pending: callerPending = false,
  retryLabel,
  pendingLabel,
  focus,
  entrance = true,
  className
}: {
  /** page: the whole page (its own main and inset). section: a block inside a page. inline: one line in a row. */
  size?: "page" | "section" | "inline";
  /** One short line, actor-led ("We couldn't load …"). */
  title: ReactNode;
  titleAs?: "h1" | "h2" | "h3" | "p";
  titleId?: string;
  titleRole?: "alert" | "status";
  /** At most one more line, only when the reader must do something the actions don't already show. */
  detail?: ReactNode;
  /** Links to somewhere better (home, help, sign in). */
  actions?: ReactNode;
  retry?: "refresh" | (() => void);
  pending?: boolean;
  retryLabel?: string;
  pendingLabel?: string;
  /** What takes focus on mount. */
  focus?: "title" | "retry";
  entrance?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const pending = retry === "refresh" ? refreshing : callerPending;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  // The first render (the server's too) draws the dots; a frame after mount the strokes fold into the cross.
  const [settled, setSettled] = useState(!entrance);
  useEffect(() => {
    if (settled) return;
    const frame = requestAnimationFrame(() => setSettled(true));
    return () => cancelAnimationFrame(frame);
  }, [settled]);

  useEffect(() => {
    if (focus === "retry") retryRef.current?.focus();
    else if (focus === "title") titleRef.current?.focus();
  }, [focus]);

  const Title = titleAs ?? (size === "page" ? "h1" : size === "section" ? "h2" : "p");
  const onRetry = retry === "refresh" ? () => startRefresh(() => router.refresh()) : retry;
  const retryControl = onRetry && retryLabel ? (
    <ActionButton
      ref={retryRef}
      variant={size === "page" ? "secondary" : "text"}
      size={size === "inline" ? "sm" : "md"}
      status={pending ? "pending" : "idle"}
      label={retryLabel}
      pendingLabel={pendingLabel ?? retryLabel}
      idleIcon={<RotateCw aria-hidden className="size-4" />}
      onClick={() => {
        if (!pending) onRetry();
      }}
      className={cn(size !== "page" && "-ml-px")}
    />
  ) : null;

  // The loader draws in currentColor (its own CSS sets color: currentColor), so the tone comes from this wrapper. The
  // shade is the wrapper's opacity, not an alpha colour, so the strokes don't darken where they cross.
  const mark = (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 text-foreground opacity-45 transition-opacity duration-300", pending && "opacity-20")}>
      <MorphLoader
        decorative
        tone={false}
        variant="dots"
        status={settled ? "error" : "loading"}
        size={size === "page" ? 56 : size === "section" ? 28 : 16}
        strokeWidth={size === "inline" ? 3 : 2}
      />
    </span>
  );

  if (size === "inline") {
    return (
      <div className={cn("flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-foreground", className)}>
        {mark}
        <Title ref={titleRef} id={titleId} role={titleRole} tabIndex={focus === "title" ? -1 : undefined}
          className="m-0 min-w-0 leading-6 text-pretty break-keep outline-none">
          {title}
        </Title>
        {retryControl}
        {actions}
      </div>
    );
  }

  if (size === "section") {
    return (
      <div className={cn("flex items-start gap-4 border-t border-border pt-6 text-foreground sm:gap-5", className)}>
        <div className="pt-0.5 sm:pt-1">{mark}</div>
        <div className={cn("min-w-0 flex-1", entrance && "animate-in fade-in slide-in-from-bottom-1 fill-mode-both [animation-timing-function:var(--ease-standard)] animation-duration-[var(--duration-spring)] delay-150")}>
          <Title ref={titleRef} id={titleId} role={titleRole} tabIndex={focus === "title" ? -1 : undefined}
            className="m-0 text-xl leading-snug font-normal tracking-[-0.015em] text-balance break-keep outline-none sm:text-2xl">
            {title}
          </Title>
          {detail ? <div className="mt-2 max-w-[48rem] text-sm leading-relaxed text-muted-foreground text-pretty">{detail}</div> : null}
          {retryControl || actions ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1">
              {retryControl}
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <PageInset as="main" className={cn("flex min-h-svh flex-col justify-end pt-36 pb-12 text-foreground sm:pt-44 sm:pb-16", className)}>
      {mark}
      <Title ref={titleRef} id={titleId} role={titleRole} tabIndex={focus === "title" ? -1 : undefined}
        className={cn(
          "mt-8 text-[clamp(2.75rem,8vw,8.5rem)] leading-[0.94] font-normal tracking-[-0.045em] text-balance break-keep outline-none sm:mt-10",
          entrance && "animate-in fade-in slide-in-from-bottom-3 fill-mode-both [animation-timing-function:var(--ease-standard)] animation-duration-[var(--duration-spring)] delay-150"
        )}>
        {title}
      </Title>
      {detail ? (
        <div className={cn("mt-5 max-w-[48rem] text-base leading-relaxed text-muted-foreground text-pretty",
          entrance && "animate-in fade-in fill-mode-both [animation-timing-function:var(--ease-standard)] animation-duration-[var(--duration-spring)] delay-200")}>
          {detail}
        </div>
      ) : null}
      <div className={cn(
        "mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-border pt-5 sm:mt-14",
        entrance && "animate-in fade-in fill-mode-both [animation-timing-function:var(--ease-standard)] animation-duration-[var(--duration-spring)] delay-300"
      )}>
        {retryControl ?? <span aria-hidden="true" />}
        {actions ? <div className="flex flex-wrap items-center gap-x-6 gap-y-1">{actions}</div> : null}
      </div>
    </PageInset>
  );
}
