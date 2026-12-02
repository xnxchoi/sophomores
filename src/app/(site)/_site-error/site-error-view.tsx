"use client";

import { useTranslations } from "next-intl";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { LoadFailure } from "@/components/core/LoadFailure/LoadFailure";

/**
 * The site's route-error page: the shared page-size LoadFailure (the one place nothing else can be shown).
 * error.tsx renders it; loading.tsx renders it too, pending, while a retry started here is still streaming the page
 * back, so the page and its busy action stay in one place. `focus` picks what takes focus on mount: the heading on a
 * fresh failure, the retry action when the page is coming back from (or still in) a retry. Only a fresh failure plays
 * the arrival beat; a retry hop remounts in place without replaying it.
 */
export function SiteErrorView({ retryable, pending, onRetry, focus }: {
  retryable: boolean;
  pending: boolean;
  onRetry: () => void;
  focus: "heading" | "retry";
}) {
  const t = useTranslations("System");
  return (
    <LoadFailure
      size="page"
      title={t("routeErrorTitle")}
      retry={retryable ? onRetry : undefined}
      pending={pending}
      retryLabel={t("routeErrorRetry")}
      pendingLabel={t("routeErrorRetrying")}
      focus={focus === "retry" && retryable ? "retry" : "title"}
      entrance={focus === "heading"}
      actions={
        <nav aria-label={t("notFoundNavigation")} className="flex flex-wrap items-center gap-x-6">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Recovery must bypass the failed client route. */}
          <a href="/" className="group/focus inline-flex min-h-12 items-center text-sm text-muted-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current">
            <FocusShape className="outline-offset-4">{t("returnHome")}</FocusShape>
          </a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Recovery must bypass the failed client route. */}
          <a href="/help" className="group/focus inline-flex min-h-12 items-center text-sm text-muted-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current">
            <FocusShape className="outline-offset-4">{t("routeErrorHelp")}</FocusShape>
          </a>
        </nav>
      }
    />
  );
}
