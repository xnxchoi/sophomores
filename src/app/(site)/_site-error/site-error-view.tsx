"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { InlineRetry } from "@/components/core/InlineRetry/InlineRetry";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";

/**
 * The site's route-error page. error.tsx renders it; loading.tsx renders it too, pending, while a retry
 * started here is still streaming the page back, so the page and its busy action stay in one place.
 * `focus` picks what takes focus on mount: the heading on a fresh failure, the retry action when the
 * page is coming back from (or still in) a retry.
 */
export function SiteErrorView({ retryable, pending, onRetry, focus }: {
  retryable: boolean;
  pending: boolean;
  onRetry: () => void;
  focus: "heading" | "retry";
}) {
  const t = useTranslations("System");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const retryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focus === "retry") retryRef.current?.querySelector("button")?.focus();
    else headingRef.current?.focus();
  }, [focus]);

  return (
    <PageInset as="main" className="relative flex min-h-[70svh] flex-col justify-center py-24 text-foreground">
      <h1 ref={headingRef} tabIndex={-1} className="max-w-[35rem] font-display text-4xl leading-tight font-normal tracking-tight focus:outline-none md:text-6xl">
        {t("routeErrorTitle")}
      </h1>
      {retryable ? (
        // The failure line and its retry share one space: plain text, then a plain refresh action.
        <div ref={retryRef} className="contents">
          <InlineRetry
            className="mt-6 max-w-[35rem] text-base leading-relaxed text-foreground/70"
            message={t("routeErrorRetryDescription")}
            onRetry={onRetry}
            pending={pending}
            label={t("routeErrorRetry")}
            pendingLabel={t("routeErrorRetrying")}
          />
        </div>
      ) : (
        <p className="mt-6 max-w-[35rem] text-base leading-relaxed text-foreground/70">{t("routeErrorDescription")}</p>
      )}
      <div className="mt-8 flex max-w-[35rem] flex-wrap items-center gap-x-6 gap-y-3">
        <nav aria-label={t("notFoundNavigation")} className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Recovery must bypass the failed client route. */}
          <a href="/" className="group/focus inline-flex min-h-12 items-center underline underline-offset-4">
            <FocusShape className="outline-offset-4 group-focus-visible/focus:outline-current">{t("returnHome")}</FocusShape>
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Recovery must bypass the failed client route. */}
          <a href="/help" className="group/focus inline-flex min-h-12 items-center underline underline-offset-4">
            <FocusShape className="outline-offset-4 group-focus-visible/focus:outline-current">{t("routeErrorHelp")}</FocusShape>
          </a>
        </nav>
      </div>
    </PageInset>
  );
}
