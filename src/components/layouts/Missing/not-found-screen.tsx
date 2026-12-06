"use client";

import { useTranslations } from "next-intl";
import { LinkUnderlined } from "@/components/core/Link/Link";
import { VoyageurProvider } from "@/stores/Routing/RP_Voyageur";
import { Missing } from "./Missing";
import { MissingLayout } from "./lays.client";

/** Hideaway's 404 page. Our layout doesn't mount the routing store, so this page scopes its own provider (the 404 scene reads it). */
export function NotFoundPage() {
  const t = useTranslations("System");
  return (
    <VoyageurProvider>
      {/* w-full, not w-screen: inside the page frame's 10 px inset, a viewport-wide box ran 10 px past the window and the
          404 scrolled sideways from 768 px up (responsive sweep, 7 Dec). The fixed layers below are unaffected. */}
      <div className="min-h-screen w-full">
      <div className="relative flex min-h-screen w-full flex-col justify-start">
      <h1 className="sr-only">{t("notFoundDescription")}</h1>
      <div className="title-wrapper fixed h-full w-full">
        <MissingLayout />
      </div>
      <Missing />
      <div className="fixed z-1 flex h-full w-full items-center justify-center px-6">
        <nav aria-label={t("notFoundNavigation")} className="relative bottom-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
          <LinkUnderlined className="inline-flex min-h-12 items-center bg-transparent hover:text-rouge-600" href="/">
            {t("returnHome")}
          </LinkUnderlined>
        </nav>
      </div>
      {/* Everything above is fixed, so the page had no height of its own and the pinned footer (FooterGate) showed at
          once, across the top of the screen (live check, 25 Nov). One screen of page keeps it under the page until a
          scroll reveals it, as everywhere else. */}
      <div aria-hidden="true" className="h-dvh" />
      </div>
      </div>
    </VoyageurProvider>
  );
}
