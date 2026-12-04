"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { MotionPillButton } from "@/components/core/Button";
import { writeLocaleCookie, type Locale } from "@/i18n/locales";
import { pillPressMotion } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

/**
 * Switching to the other language from anywhere (owner, 4 Dec: "language should be much better accessible"). The
 * control shows the language it switches to, in that language (한국어 on an English page, English on a Korean one), and
 * its accessible name is in that language too, so someone who can't read the page still finds it. It writes the shared
 * NEXT_LOCALE cookie and refreshes in place, as the footer switch does. The controlbar renders its own bar button
 * around this hook.
 */
export function useLocaleToggle() {
  const t = useTranslations("Customer.localeToggle");
  const current = useLocale() === "ko" ? "ko" : "en";
  const target: Locale = current === "ko" ? "en" : "ko";
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return {
    target,
    name: target === "ko" ? t("korean") : t("english"),
    label: target === "ko" ? t("toKorean") : t("toEnglish"),
    pending,
    // While the refresh is on its way the control stays focusable (aria-disabled, presses ignored), as ActionButton
    // does, so keyboard focus isn't dropped to the page.
    toggle: () => {
      if (pending) return;
      writeLocaleCookie(target);
      startTransition(() => router.refresh());
    }
  };
}

/** The header's pill, beside the theme switch: the same 24 px pill, ink and press. */
export function LocaleToggle({ className }: { className?: string }) {
  const { target, name, label, pending, toggle } = useLocaleToggle();
  return (
    <MotionPillButton
      type="button"
      lang={target}
      aria-label={label}
      aria-busy={pending}
      aria-disabled={pending}
      onClick={toggle}
      whileTap={{ scale: pillPressMotion.scale, transition: pillPressMotion.transition }}
      data-themed="background-color,border-color,color"
      className={cn(
        "relative h-6 rounded-full border border-transparent bg-(--button-background) px-2.5 text-[11px] leading-none font-normal tracking-[-0.01em] whitespace-nowrap text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] backdrop-blur-[var(--header-button-blur,24px)] transition-[border-color,opacity] duration-200 hover:border-current! hover:bg-transparent! aria-disabled:opacity-60 max-md:h-6 max-md:px-2.5",
        className
      )}
    >
      {name}
    </MotionPillButton>
  );
}
