// One Try again from the error page (Review-A). error.tsx starts an attempt just before reset(); loading.tsx shows it,
// "Trying again…" on the same page instead of a spinner, while the page streams back; a failure it causes focuses the
// retry action. The attempt is live only while a view shows it: the error page that started it, still mounted, or a
// loading state holding it. Nothing infers that it succeeded. When neither shows it, it is over, so a later loading
// state or failure on the same path never sees it. A newer attempt replaces it, and a failure consumes it.
// A plain .ts module because both route files read it and neither can import values through the other (Next.js
// route entry points).

export type RetryAttempt = Readonly<{ pathname: string }>;

type Live = { attempt: RetryAttempt; starterMounted: boolean; holders: number; consumed: boolean };

let state: Live | null = null;
const listeners = new Set<() => void>();
const notify = () => { for (const listener of listeners) listener(); };

/** For useSyncExternalStore: a view's attempt changes when one starts, is held or let go, or ends. */
export function subscribeRetryAttempts(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** error.tsx, just before reset(). A newer attempt replaces any earlier one. */
export function startRetryAttempt(pathname: string): RetryAttempt {
  const attempt = { pathname };
  state = { attempt, starterMounted: true, holders: 0, consumed: false };
  notify();
  return attempt;
}

/** Read-only, so it is safe in a render: the live attempt on this path, if any. Stable between changes. */
export function retryAttemptFor(pathname: string | null): RetryAttempt | null {
  const live = state && !state.consumed && (state.starterMounted || state.holders > 0);
  return live && pathname !== null && state!.attempt.pathname === pathname ? state!.attempt : null;
}

/**
 * loading.tsx, in a layout effect, for an attempt it rendered while live: hold it while shown. Refused (a no-op) for an
 * attempt that was replaced, consumed by a failure, or isn't this path's. Returns the release.
 */
export function holdRetryAttempt(attempt: RetryAttempt, pathname: string | null): () => void {
  const held = state;
  if (!held || held.attempt !== attempt || held.consumed || attempt.pathname !== pathname) return () => {};
  held.holders += 1;
  notify();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    held.holders -= 1;
    notify();
  };
}

/** error.tsx, when the page that started the attempt unmounts. */
export function leaveRetryAttempt(attempt: RetryAttempt) {
  if (state?.attempt !== attempt) return;
  state.starterMounted = false;
  notify();
}

/** The failure page that read this attempt has shown it: the attempt is over. */
export function consumeRetryAttempt(attempt: RetryAttempt) {
  if (state?.attempt !== attempt || state.consumed) return;
  state.consumed = true;
  notify();
}
