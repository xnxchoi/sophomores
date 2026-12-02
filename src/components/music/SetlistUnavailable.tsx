"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { LoadFailure } from "@/components/core/LoadFailure/LoadFailure";
import { PageInset } from "@/components/core/PageInset/PageInset";

export function SetlistLoadStatus({ failure, children }: {
  failure: "setlist" | "playlist" | null;
  children?: ReactNode;
}) {
  const t = useTranslations("Interface.radio");
  const system = useTranslations("System");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [attempted, setAttempted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const retryHadFocus = useRef(false);

  useEffect(() => {
    if (!attempted || pending || failure || !retryHadFocus.current) return;
    retryHadFocus.current = false;
    if (document.activeElement === document.body) {
      root.current?.querySelector("h1")?.focus();
    }
  }, [attempted, failure, pending]);

  const onRetry = () => {
    retryHadFocus.current = root.current?.contains(document.activeElement) ?? false;
    setAttempted(true);
    startTransition(() => router.refresh());
  };

  return (
    <div ref={root}>
      {/* The shared LoadFailure: the whole page when the setlist itself failed, one line above the setlist when only
          its playlist tracks did. The failure line stays the page's h1, which the focus return below needs. */}
      {failure === "setlist" ? (
        <LoadFailure size="page" title={t("setlistUnavailable")} retry={onRetry} pending={pending}
          retryLabel={t("retrySetlist")} pendingLabel={t("retryingSetlist")} entrance={!attempted}
          actions={<Link href="/" className="group/focus inline-flex min-h-12 items-center text-sm text-muted-foreground underline decoration-current/40 underline-offset-4 transition-colors hover:text-foreground hover:decoration-current">
            <FocusShape className="outline-offset-4">{system("returnHome")}</FocusShape>
          </Link>} />
      ) : failure === "playlist" ? (
        <PageInset className="pt-28 md:pt-32">
          <LoadFailure size="inline" title={t("playlistUnavailable")} retry={onRetry} pending={pending}
            retryLabel={t("retrySetlist")} pendingLabel={t("retryingSetlist")} entrance={!attempted} />
        </PageInset>
      ) : null}
      {/* The retry button announces the busy text; this line announces only the outcome. */}
      <p role="status" aria-atomic="true" className="sr-only">
        {attempted && !pending ? failure ? t("setlistStillUnavailable") : t("setlistLoaded") : null}
      </p>
      {children}
    </div>
  );
}
