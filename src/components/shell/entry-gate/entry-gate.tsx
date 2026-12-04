"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { animate } from "motion";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { BrandMark } from "@/components/core/BrandMark";
import { ActionButton } from "@/components/core/Button";
import { useScrollLock } from "@/components/shell/site-scroll";
import { siteLayer } from "@/constants/site-layers";
import { writeLocaleCookie, type Locale } from "@/i18n/locales";
import { enteredCookie, entryGateSkips } from "@/lib/content/entry-gate";
import { deviceTheme, readPick, type PortTheme } from "@/lib/content/theme";
import { cn } from "@/lib/utils";
import { useTheme } from "@/providers/Theme";
import { writeSharedCookie } from "@/utils/browser/shared-cookie";

/**
 * The entry gate (owner, 4 Dec: "we need a preloader: quiet, but edgy~intriguing, and enabling theme + language
 * setting before entering."). On a first visit it stands over the page with the mark, the two languages' names drifting
 * through The Hideaway preloader's grid (its TranslatingText: power3.inOut steps between grid cells), the theme and
 * language choices and Enter. It never advances by itself. Later visits skip it: the layout renders it only while the
 * shared `sphmrs_entered` cookie is missing, and never on the pages lib/content/entry-gate.ts skips.
 *
 * The page stays in the DOM under it (search engines and reviewers read it; nothing redirects), inert and unscrollable
 * while the gate is up. The theme previews on the whole document through the theme store's gate layer (setGateTheme),
 * above any page hold, so a page that holds its own theme (the Teaser holds dark) shows the visitor's choice on the gate
 * and returns to its hold when they enter; the pick itself applies everywhere else. Language switches in place (shared cookie, then a refresh).
 */
export function EntryGate({ show, children }: { show: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const [entered, setEntered] = useState(!show);
  // The route bypass applies on every render (Review-A, 4 Dec): a skipped route is never gated, even when the shared
  // layout stays mounted across a navigation, and the next ordinary page shows the gate until the visitor enters.
  const open = !entered && !entryGateSkips(pathname);
  useScrollLock(open);
  // Once the visitor has entered and the page is no longer inert, focus goes to the page itself (its main landmark,
  // else its first heading), not to the document body.
  const enteredAtStart = useRef(entered);
  useEffect(() => {
    if (!entered || enteredAtStart.current) return;
    enteredAtStart.current = true;
    const target = document.querySelector<HTMLElement>("main") ?? document.querySelector<HTMLElement>("h1");
    if (!target) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }, [entered]);
  return (
    <>
      <div className="contents" inert={open}>
        {children}
      </div>
      {open ? <Gate onEntered={() => setEntered(true)} /> : null}
    </>
  );
}

// The longest Enter waits for a language change on its way back before it enters anyway.
const languageWaitMs = 2500;
// The latest the exit can release the page, whatever its animations do (they take about 1.5 s).
const exitDeadlineMs = 2500;

function Gate({ onEntered }: { onEntered: () => void }) {
  const t = useTranslations("Customer.entryGate");
  const names = useTranslations("Customer.localeToggle");
  const locale: Locale = useLocale() === "ko" ? "ko" : "en";
  const router = useRouter();
  const [languagePending, startTransition] = useTransition();
  const pickTheme = useTheme((store) => store.pickTheme);
  const setGateTheme = useTheme((store) => store.setGateTheme);
  const [theme, setTheme] = useState<PortTheme>("dark");
  // The choices show once the theme the boot script painted is known, so neither segment is pressed in the wrong place
  // first; focus moves onto them then.
  const [resolved, setResolved] = useState(false);
  // The language last asked for, ahead of the refresh that brings it.
  const [requestedLocale, setRequestedLocale] = useState<Locale | null>(null);
  // While leaving, the surface keeps the colours it had (not the tokens), so the page's hold can come back under it.
  const [leaving, setLeaving] = useState<PortTheme | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLFormElement>(null);

  // Before the theme provider's own first pass (a child's layout effect runs first): preview the visitor's pick, or
  // their device's setting, as the boot script already painted it, so nothing flips on hydration.
  // It previews in the store's gate layer, above any page hold, and releases only that layer.
  useLayoutEffect(() => {
    const initial = readPick() ?? deviceTheme();
    setTheme(initial);
    setGateTheme(initial);
    setResolved(true);
    return () => setGateTheme(null);
  }, [setGateTheme]);

  // Focus starts on the first choice: the selected segment of the theme control.
  useEffect(() => {
    if (resolved) root.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus({ preventScroll: true });
  }, [resolved]);

  // Portalled layers (the controlbar, the menu's frame) sit outside the page's inert wrapper: hold them inert too.
  useEffect(() => {
    const gate = root.current;
    if (!gate) return;
    const held = new Set<Element>();
    const hold = () => {
      for (const child of Array.from(document.body.children)) {
        if (child.contains(gate) || child.hasAttribute("inert")) continue;
        child.setAttribute("inert", "");
        held.add(child);
      }
    };
    hold();
    const observer = new MutationObserver(hold);
    observer.observe(document.body, { childList: true });
    return () => {
      observer.disconnect();
      for (const child of held) child.removeAttribute("inert");
    };
  }, []);

  // A choice is saved when it is made. Entering without touching the theme keeps following the device; the language
  // the page already speaks is left as it is.
  const chooseTheme = (next: string) => {
    if (next !== "light" && next !== "dark") return;
    setTheme(next);
    pickTheme(next);
    setGateTheme(next);
  };

  const chooseLanguage = (next: string) => {
    if ((next !== "en" && next !== "ko") || next === (requestedLocale ?? locale)) return;
    setRequestedLocale(next);
    writeLocaleCookie(next);
    startTransition(() => router.refresh());
  };

  // Enter waits for a language change already on its way back, but never for long (Review-A, 4 Dec): after
  // `languageWaitMs` it enters anyway and the refresh lands under the page.
  const [queued, setQueued] = useState(false);
  // Releasing the page happens once, from whichever comes first: the end of the exit, or its deadline.
  const released = useRef(false);
  const release = () => {
    if (released.current) return;
    released.current = true;
    setGateTheme(null);
    onEntered();
  };
  const leave = async () => {
    // A deadline independent of the animations (Review-A, 4 Dec): an animation that never settles, or anything else
    // that stalls, cannot keep the visitor behind the gate.
    setTimeout(release, exitDeadlineMs);
    // Best effort: a blocked cookie write never stops the exit (the gate then shows again on the next full load).
    try {
      writeSharedCookie(enteredCookie, "1");
    } catch {
      /* cookies can be blocked */
    }
    setLeaving(theme);
    // Two beats: the choices step back, then the surface lifts away from the bottom up and shows the page. Between
    // them the page's own hold returns, unseen (the Teaser goes back to dark).
    try {
      if (controls.current) {
        await animate(controls.current, { opacity: 0, y: 10, filter: "blur(4px)" }, { duration: 0.28, ease: [0.7, 0, 0.84, 0] });
      }
      setGateTheme(null);
      await new Promise((resolve) => setTimeout(resolve, 220));
      if (root.current) {
        await animate(
          root.current,
          { clipPath: ["inset(0% 0% 0% 0%)", "inset(0% 0% 100% 0%)"] },
          { duration: 0.95, ease: [0.76, 0, 0.24, 1] }
        );
      }
    } finally {
      release();
    }
  };
  const enter = () => {
    if (leaving || queued) return;
    if (languagePending) setQueued(true);
    else void leave();
  };
  useEffect(() => {
    if (!queued) return;
    if (!languagePending) {
      setQueued(false);
      void leave();
      return;
    }
    const timer = setTimeout(() => {
      setQueued(false);
      void leave();
    }, languageWaitMs);
    return () => clearTimeout(timer);
    // leave() reads only refs and the current theme; re-running on its identity would restart the timer each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queued, languagePending]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Enter confirms from anywhere on the gate; Space and the arrow keys make the choices.
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    enter();
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={t("dialog")}
      onKeyDown={onKeyDown}
      data-themed="background-color,color"
      className={cn(
        "fixed inset-0 flex flex-col overflow-hidden [clip-path:inset(0%_0%_0%_0%)]",
        leaving === null && "bg-background text-foreground",
        leaving === "light" && "bg-(--blanc) text-(--noir)",
        leaving === "dark" && "bg-(--dark-ground) text-(--blanc)"
      )}
      style={{ zIndex: siteLayer.entryGate }}
    >
      {/* The mark where the header's stands, so entering leaves it in place. */}
      <div className="flex h-12 shrink-0 items-center justify-center lg:h-[54px]">
        <BrandMark className="h-[0.72em] text-[28px] max-md:text-[22px]" />
      </div>

      <DriftingWords current={locale} english={names("english")} korean={names("korean")} />

      <form
        ref={controls}
        inert={leaving !== null}
        onSubmit={(event) => {
          event.preventDefault();
          enter();
        }}
        className={cn(
          "flex shrink-0 flex-col items-stretch gap-3 px-6 pb-[max(2.5rem,calc(env(safe-area-inset-bottom)+1.5rem))] transition-opacity duration-700 ease-out sm:flex-row sm:items-center sm:justify-center sm:gap-4",
          resolved ? "opacity-100" : "opacity-0"
        )}
      >
        {/* Full width on phones; at sm and up each wrapper takes its control's own width, so they sit centred. */}
        <div className="w-full sm:w-auto">
          <SegmentedControl
            label={t("theme")}
            value={theme}
            onValueChange={chooseTheme}
            fullWidth
            options={[
              { value: "light", label: t("light") },
              { value: "dark", label: t("dark") }
            ]}
          />
        </div>
        <div className="w-full sm:w-auto">
          <SegmentedControl
            label={t("language")}
            value={requestedLocale ?? locale}
            onValueChange={chooseLanguage}
            fullWidth
            options={[
              { value: "en", label: names("english") },
              { value: "ko", label: names("korean") }
            ]}
          />
        </div>
        {/* Busy (and still focusable) while a language change is on its way back; Enter waits for it. */}
        <ActionButton
          type="submit"
          variant="primary"
          size="sm"
          className="sm:min-w-28 aria-disabled:opacity-60"
          aria-disabled={languagePending || queued}
          disabled={leaving !== null}
        >
          {t("enter")}
        </ActionButton>
      </form>
    </div>
  );
}

/**
 * The intriguing part, from The Hideaway's preloader: the two languages' own names step through an unseen six-place
 * row in opposite directions, crossing in the middle, each step a power3.inOut glide and a short rest. Each word's
 * track moves a fraction of the field and the word moves back the same fraction of itself, so it travels exactly the
 * width the field leaves it, end to end. The current language reads at full ink, the other faintly. Decoration only
 * (aria-hidden); the choices below carry the meaning.
 */
function DriftingWords({ current, english, korean }: { current: Locale; english: string; korean: string }) {
  const last = 5;
  const topTrack = useRef<HTMLDivElement>(null);
  const topWord = useRef<HTMLSpanElement>(null);
  const bottomTrack = useRef<HTMLDivElement>(null);
  const bottomWord = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let stopped = false;
    const glide = { duration: 1.1, ease: [0.77, 0, 0.175, 1] as const };
    // Explicit from/to keyframes each step, so nothing is read back from the DOM.
    const place = (track: HTMLDivElement | null, word: HTMLSpanElement | null, from: number, to: number) => {
      if (!track || !word) return [];
      const [a, b] = [(from / last) * 100, (to / last) * 100];
      return [animate(track, { x: [`${a}%`, `${b}%`] }, glide), animate(word, { x: [`${-a}%`, `${-b}%`] }, glide)];
    };
    const run = async () => {
      for (let from = 0; !stopped; from = (from + 1) % (last + 1)) {
        const to = (from + 1) % (last + 1);
        await new Promise((resolve) => setTimeout(resolve, 900));
        if (stopped) return;
        await Promise.all([
          ...place(topTrack.current, topWord.current, from, to),
          ...place(bottomTrack.current, bottomWord.current, last - from, last - to)
        ]);
      }
    };
    void run();
    return () => {
      stopped = true;
    };
  }, []);
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[1200px] flex-1 overflow-hidden px-6 py-[10vh]">
      <div className="relative size-full">
        <div ref={topTrack} className="absolute inset-x-0 top-0">
          <Word ref={topWord} lang="en" active={current === "en"} className="font-display">
            {english}
          </Word>
        </div>
        <div ref={bottomTrack} className="absolute inset-x-0 bottom-0" style={{ transform: "translateX(100%)" }}>
          <Word ref={bottomWord} style={{ transform: "translateX(-100%)" }} lang="ko" active={current === "ko"} className="font-sans font-light">
            {korean}
          </Word>
        </div>
      </div>
    </div>
  );
}

function Word({ active, className, ...props }: ComponentProps<"span"> & { active: boolean }) {
  return (
    <span
      {...props}
      className={cn(
        "inline-block text-[3.2rem] leading-[0.8] tracking-[-0.02em] whitespace-nowrap transition-opacity duration-500 ease-out sm:text-[4.4rem] lg:text-[7.2rem]",
        active ? "opacity-100" : "opacity-25",
        className
      )}
    />
  );
}
