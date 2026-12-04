"use client";

import "@/styles/globals.css";
import "@/styles/sphmrs.scss";
import { useEffect, useState } from "react";
import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import { LazyMotion, domAnimation } from "motion/react";
import { CursorProvider, DeviceProvider } from "@/providers/RP_Pro";
import { SiteErrorView } from "./(site)/_site-error/site-error-view";
import { cn } from "@/lib/utils";
import { message, NarcissianNectare, Pretendard } from "../../fonts";

type Copy = { locale: "en" | "ko"; messages: AbstractIntlMessages };

/**
 * Shown before the catalogue chunk arrives and kept if it fails to load, so the page always has its title, Try again
 * and links (Review-A, 4 Dec). Plain English, the same keys and wording as messages/en.json › System; the catalogue
 * stays the source and replaces this as soon as it loads.
 */
const fallbackCopy: Copy = {
  locale: "en",
  messages: {
    System: {
      routeErrorTitle: "We couldn’t load this page.",
      routeErrorRetry: "Try again",
      routeErrorRetrying: "Trying again…",
      notFoundNavigation: "Page recovery",
      returnHome: "Return to home",
      routeErrorHelp: "Open Help",
    },
  },
};

/**
 * The root boundary: shown only when the root layout itself fails, so it renders its own document (Next 16
 * global-error: own <html>/<body>, props error and retry) and mounts only the providers its Try again button reads
 * (device, cursor, motion), not the site stack. It is the same page as (site)/error.tsx: one
 * title, Try again and plain links home and to Help, no apology text (owner, 1 Dec). The copy is the catalogue's
 * System namespace, read by the NEXT_LOCALE cookie and loaded only when this page shows, so no catalogue enters the
 * normal bundle; until it arrives, or if it fails, the page shows the English fallback below. It holds dark like the 404.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const [copy, setCopy] = useState<Copy>(fallbackCopy);

  useEffect(() => {
    const korean = /(?:^|;\s*)NEXT_LOCALE=ko(?:;|$)/.test(document.cookie);
    Promise.all([import("../../messages/en.json"), korean ? import("../../messages/ko.json") : null]).then(([en, ko]) => {
      // An empty Korean value shows the English (owner, 13 Nov fallback).
      const system = Object.fromEntries(
        Object.entries(en.default.System).map(([key, value]) => {
          const translated = ko ? (ko.default.System as Record<string, unknown>)[key] : undefined;
          return [key, typeof translated === "string" && translated !== "" ? translated : value];
        })
      );
      setCopy({ locale: korean ? "ko" : "en", messages: { System: system } as AbstractIntlMessages });
    }, () => {
      // The catalogue chunk didn't load: the English fallback above stays on screen.
    });
  }, []);

  return (
    <html
      lang={copy.locale}
      data-theme="dark"
      className={cn("dark", message.variable, NarcissianNectare.variable, Pretendard.variable)}
    >
      <body className="bg-background text-foreground">
        <NextIntlClientProvider locale={copy.locale} messages={copy.messages}>
          <DeviceProvider>
            <CursorProvider>
              <LazyMotion features={domAnimation}>
                <SiteErrorView retryable pending={false} onRetry={retry} focus="heading" />
              </LazyMotion>
            </CursorProvider>
          </DeviceProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
