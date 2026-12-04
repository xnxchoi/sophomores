"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/core/Button";
import { locales, writeLocaleCookie, type Locale } from "@/i18n/locales";
import { useRouter } from "next/navigation";

/**
 * The footer's language switch, ported from The Hideaway's footer LocaleSwitch (Shells/Footer/LocaleSwitch.tsx).
 * It writes the NEXT_LOCALE cookie for both hosts (writeLocaleCookie) and refreshes the route, so the page comes back in
 * the new language in place. The earlier server action left the shop host unchanged on preview (Hamlet's pass, 4 Dec).
 * Nothing changes until a visitor picks a language, so a choice saved in Settings stays until they pick again.
 * Core Button (owner, 27 Nov: buttons go through it, so the cursor reacts), styled as The Hideaway's small text; each is a
 * 44 px target around the label.
 */
export function FooterLocaleSwitch() {
  const t = useTranslations("Interface.seller");
  return (
    <div role="group" aria-label={t("language")} className="flex items-center">
      {locales.map((locale, index) => (
        <span key={locale} className="flex items-center">
          {index > 0 && (
            <span aria-hidden="true" className="text-[9px] text-gris-200">
              /
            </span>
          )}
          <LocaleButton locale={locale} />
        </span>
      ))}
    </div>
  );
}

function LocaleButton({ locale }: { locale: Locale }) {
  const t = useTranslations("Interface.seller");
  const current = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const active = current === locale;
  return (
    <Button
      type="button"
      variant="ghost"
      lang={locale}
      aria-pressed={active}
      disabled={pending || active}
      onClick={() => {
        writeLocaleCookie(locale);
        startTransition(() => router.refresh());
      }}
      className={cn(
        // bg-transparent holds through Arc's ghost hover and press grounds, which would show as grey chips on the footer.
        // 9 px: the footer's floor (owner, 28 Nov: about a third of its size). No ground-coloured halo: it was cut from
        // the old footer colour and would outline the small letters on the gunmetal ground.
        "min-h-11 min-w-11 rounded-none bg-transparent px-0 font-sans text-[9px] font-normal tracking-widest uppercase",
        // The pick shows by an underline, not by dimming the other (Review-B: 40 % ink on the footer ground was
        // 2.87:1). Nothing dims while a change is pending either (Santa review, 28 Nov): the button is disabled, its
        // 9 px label stays at full Singer Stone (10.4:1 on the flat gunmetal).
        active
          ? "text-foreground disabled:text-foreground"
          : "text-gris-200 transition-colors hover:text-foreground disabled:text-gris-200 disabled:opacity-100"
      )}
    >
      {/* The underline sits on the label: Arc's label slots are inline-flex, so a decoration on the button stops there. */}
      <span className={cn(active && "underline decoration-1 underline-offset-4")}>
        {t(locale === "en" ? "languageEn" : "languageKo")}
      </span>
    </Button>
  );
}
