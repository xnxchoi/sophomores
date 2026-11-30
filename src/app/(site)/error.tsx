"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { SiteErrorView } from "./_site-error/site-error-view";
import { consumeRetryAttempt, leaveRetryAttempt, retryAttemptFor, startRetryAttempt, type RetryAttempt } from "./_site-error/retry-handoff";

// Pages that only read published content: re-fetching them repeats no purchase, sign-in, session or
// account work, so they offer Try again in place. Every other page keeps navigation-only recovery
// (ADR-0021). Essays, setlists and music read the session; the shop mounts cart and checkout state.
const retryablePaths = [/^\/$/, /^\/the-team$/, /^\/help(\/shipping)?$/, /^\/(privacy|refund|terms)$/];

/** Descendant route errors only; the owning layout keeps its existing providers. */
export default function SiteError({ error, reset }: { error: unknown; reset: () => void }) {
  const pathname = usePathname();
  const retryable = pathname !== null && retryablePaths.some((path) => path.test(pathname));
  const router = useRouter();
  // Next's retry() refreshes and resets at once, so the segment remounts and the route's loading.tsx
  // replaces this page before "Trying again…" can show. Here the refresh runs first while this page
  // stays up with the action busy in place; when it settles, reset() hands the segment back before the
  // next paint (layout effect, so the idle label never flashes). If the page is still streaming, the
  // loading state holds the attempt and shows this same page, still busy (retry-handoff).
  const [refreshing, startRefresh] = useTransition();
  const refreshStarted = useRef(false);
  const attempt = useRef<RetryAttempt | null>(null);
  // Each failure this page shows, and whether it is a retry's failure: that one focuses the retry action again, a fresh
  // failure the heading. A retry that fails without suspending comes back to this same instance with a new error, so
  // this follows the error, not the mount; `shown` remounts the view so focus moves for every failure.
  const [failure, setFailure] = useState(() => ({ error, retried: retryAttemptFor(pathname), shown: 0 }));
  if (failure.error !== error) setFailure({ error, retried: retryAttemptFor(pathname), shown: failure.shown + 1 });

  // A retry's failure is where that attempt ends.
  useEffect(() => {
    if (failure.retried) consumeRetryAttempt(failure.retried);
  }, [failure]);

  // This page no longer shows the attempt it started; a loading state that rendered it holds it from here.
  useLayoutEffect(() => () => {
    if (attempt.current) leaveRetryAttempt(attempt.current);
  }, []);

  useLayoutEffect(() => {
    if (refreshing) {
      refreshStarted.current = true;
      return;
    }
    if (!refreshStarted.current) return;
    refreshStarted.current = false;
    if (pathname !== null) attempt.current = startRetryAttempt(pathname);
    reset();
  }, [pathname, refreshing, reset]);

  return (
    <SiteErrorView
      key={failure.shown}
      retryable={retryable}
      pending={refreshing}
      onRetry={() => startRefresh(() => router.refresh())}
      focus={failure.retried ? "retry" : "heading"}
    />
  );
}
