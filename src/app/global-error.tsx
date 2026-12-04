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
 * The root boundary: shown only when the root layout itself fails, so it renders its own document (Next 16
 * global-error: own <html>/<body>, props error and retry) and mounts only the providers its Try again button reads
 * (device, cursor, motion), not the site stack. It is the same page as (site)/error.tsx: one
 * title, Try again and plain links home and to Help, no apology text (owner, 1 Dec). The copy is the catalogue's
 * System namespace, read by the NEXT_LOCALE cookie and loaded only when this page shows, so no catalogue enters the
 * normal bundle. It holds dark like the 404.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  const [copy, setCopy] = useState<Copy | null>(null);

  useEffect(() => {
    const korean = /(?:^|;\s*)NEXT_LOCALE=ko(?:;|$)/.test(document.cookie);
    void Promise.all([import("../../messages/en.json"), korean ? import("../../messages/ko.json") : null]).then(([en, ko]) => {
      // An empty Korean value shows the English (owner, 13 Nov fallback).
      const system = Object.fromEntries(
        Object.entries(en.default.System).map(([key, value]) => {
          const translated = ko ? (ko.default.System as Record<string, unknown>)[key] : undefined;
          return [key, typeof translated === "string" && translated !== "" ? translated : value];
        })
      );
      setCopy({ locale: korean ? "ko" : "en", messages: { System: system } as AbstractIntlMessages });
    });
  }, []);

  return (
    <html
      lang={copy?.locale ?? "en"}
      data-theme="dark"
      className={cn("dark", message.variable, NarcissianNectare.variable, Pretendard.variable)}
    >
      <body className="bg-background text-foreground">
        {copy ? (
          <NextIntlClientProvider locale={copy.locale} messages={copy.messages}>
            <DeviceProvider>
              <CursorProvider>
                <LazyMotion features={domAnimation}>
                  <SiteErrorView retryable pending={false} onRetry={retry} focus="heading" />
                </LazyMotion>
              </CursorProvider>
            </DeviceProvider>
          </NextIntlClientProvider>
        ) : null}
      </body>
    </html>
  );
}
