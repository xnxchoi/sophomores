"use client";

import { use, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { animate } from "motion/react";
import { useTranslations } from "next-intl";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { Spinner } from "@/components/ui/spinner";
import { FXFrameKeep } from "@/components/shell/Footer/footer-visibility";
import { PageHoldContext } from "@/components/UX/Transition";
import { SiteErrorView } from "./_site-error/site-error-view";
import { holdRetryAttempt, retryAttemptFor, subscribeRetryAttempts, type RetryAttempt } from "./_site-error/retry-handoff";

/**
 * One fade-in per page (owner, 26 Nov: "the next page should be mounted before fading in").
 * - A page a link faded to (PageHoldContext set) holds its layer at 0 while it loads. If it arrives within the status's
 *   own 400ms delay, the layer fades in once, with the page in it.
 * - If the wait runs on, the layer shows at once with no fade, and only the status fades in, on its own animation.
 *   When the page arrives, the layer starts at 0 and the page fades in once (Review-B: before, the layer's own
 *   reveal could still be running when the page restarted it from 0).
 * - A later navigation on an RPage that stays mounted (settings, the shop shelf: PageHoldContext "kept") leaves the
 *   layer, its layout and canvas as they are: no hold and no fade (Review-A).
 * - Any other arrival (first load, shelf, menu) keeps its own entrance, and the page fades in when it arrives, as
 *   before.
 */
function HoldPageLayer() {
  const hold = use(PageHoldContext);
  const marker = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const page = marker.current?.closest<HTMLElement>("[data-rp-page]");
    const fadeInPage = () => {
      if (page?.isConnected) animate(page, { opacity: [0, 1] }, { duration: 0.28, ease: "easeOut" });
    };
    if (hold === "kept") return;
    if (!hold) return fadeInPage;
    let shown = false;
    hold("waiting");
    // The status below waits 400ms (delay-400) before it fades in; the layer shows then, without a fade of its own.
    const reveal = window.setTimeout(() => { shown = true; hold("shown"); }, 400);
    return () => {
      window.clearTimeout(reveal);
      hold(null);
      if (shown) fadeInPage();
    };
  }, [hold]);
  return <span ref={marker} hidden />;
}

/**
 * A retry from the error page whose page is still streaming back: that page, busy in place, instead of the spinner
 * (error.tsx, retry-handoff). It holds the attempt while shown: the page arriving, the error page coming back, or the
 * visitor going elsewhere lets it go. No hold or fade here; the footer band stays off as on the spinner.
 */
function RetryInFlight({ attempt, pathname }: { attempt: RetryAttempt; pathname: string | null }) {
  useLayoutEffect(() => holdRetryAttempt(attempt, pathname), [attempt, pathname]);
  return (
    <>
      <FXFrameKeep />
      <SiteErrorView retryable pending onRetry={() => {}} focus="retry" />
    </>
  );
}

export default function SiteLoading() {
  const t = useTranslations("Common");
  const pathname = usePathname();
  // Follows the current path and the attempt: a loading state kept across a navigation, or one whose attempt ended,
  // shows the spinner. A fallback that first renders after the error page has left sees no live attempt and shows the
  // spinner too (the narrowed case; Review-A).
  const attempt = useSyncExternalStore(subscribeRetryAttempts, () => retryAttemptFor(pathname), () => null);

  if (attempt) return <RetryInFlight attempt={attempt} pathname={pathname} />;

  return (
    // At least the window's full height while the next page loads, so the page still covers the pinned footer and the
    // footer never rises into view between two pages (owner, 26 Nov: "the footer jumping up when the page is
    // transitioned out, and the next page is yet to transition in"). The status fades in only if the wait runs on,
    // so a quick load reads as one change: the page, then the next page's own fade-in.
    // data-route-loading: a route curtain stays shut while this shows (TransitionProvider routeArrived).
    <PageInset as="main" data-route-loading="" className="flex min-h-svh items-center pt-32 pb-24 text-foreground sm:pt-40">
      <FXFrameKeep />
      <HoldPageLayer />
      <div role="status" className="flex max-w-[35rem] animate-in fade-in fill-mode-backwards items-center gap-3 text-sm text-muted-foreground delay-400 duration-300">
        <Spinner aria-hidden="true" role="presentation" className="size-5 shrink-0" />
        <p>{t("loading")}</p>
      </div>
    </PageInset>
  );
}
