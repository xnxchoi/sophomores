"use client";

import { createContext, Suspense, use, useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { XIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/core/Button";
import { Link } from "@/components/core/Link/Link";
import { siteLayer } from "@/constants/site-layers";
import { noticeMotion, sheetMotion } from "@/lib/motion-tokens";
import { useRPStore } from "@/providers/RP_Pro";
import { useIsMobile } from "@/providers/MiddleMan";
import { siteNoticesURL, toSiteNotices, type SiteNotice } from "@/lib/content/site-notices";
import { BellGlyph } from "./bell-glyph";
import { BodyLayer } from "./body-layer";

/** The newest notice this browser has seen, so only a newer one opens the stack by itself. A visitor convenience. */
const SEEN_KEY = "sophomores:site-notices:seen";
/** Scrolling this far from where the stack opened folds it back into the bell (Osklen: 300 px). */
const SCROLL_FOLD = 300;
/** An open tab re-reads the notices every few minutes while it is visible, and when it comes back (owner, 28 Nov). */
const REREAD_EVERY = 3 * 60_000;
/** Coming back fires both focus and visibilitychange; one read covers both. */
const REREAD_GAP = 15_000;
/** Steps where the stack never opens by itself: sign-in, payment and checkout. The bell still opens it. */
const QUIET = /^\/(?:sign-in|account\/continue|tickets\/payment|shop\/(?:payment|checkout))(?:\/|$)/;

/**
 * The collection's live-only endpoint: the server reads as an anonymous visitor for every caller (so staff never see
 * switched-off notices). Same-origin, so the preview session passes the preview gate. Null when it can't be read.
 */
async function rereadNotices(locale: "en" | "ko", signal: AbortSignal): Promise<SiteNotice[] | null> {
  try {
    const response = await fetch(siteNoticesURL(locale), { credentials: "same-origin", cache: "no-store", signal });
    if (!response.ok) return null;
    const body = (await response.json()) as { notices?: unknown };
    return Array.isArray(body?.notices) ? toSiteNotices(body.notices) : null;
  } catch {
    return null;
  }
}

function readSeen(): string | null {
  try {
    return window.localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}

function writeSeen(publishedAt: string) {
  try {
    window.localStorage.setItem(SEEN_KEY, publishedAt);
  } catch {
    // Storage blocked: the stack may open again for the same notice. Nothing else depends on it.
  }
}

/** Newer than what this browser saw? Compared by time, so editing a notice's words never reopens it. */
export function isNewerNotice(newest: string, seen: string | null) {
  if (!seen) return true;
  const a = Date.parse(newest);
  const b = Date.parse(seen);
  return Number.isFinite(a) && (!Number.isFinite(b) || a > b);
}

/**
 * The site's notices, after Osklen's notifiers (owner, 28 Nov: "fuse the notification bell with Osklen's
 * notification-style notifiers"; "every page - but only if it is activated, or when the newest notification arrives").
 * The bell is the stack folded up: a pill in the header's right group with the count (owner, 29 Nov: "In the header,
 * right group"), and the cards drop below it, anchored right, so the pill stays put while they come and go (one motion
 * each; the site loads domAnimation, so no layout animation). The stack opens when the bell is pressed, or
 * by itself once when a notice newer than this browser last saw arrives: on a page load (the site layout reads them),
 * or while a tab stays open, which re-reads them from the collection's live-only endpoint when it comes back and every
 * 3 minutes while visible. A stack that opened by itself folds on entering sign-in, payment or checkout.
 * A card's × hides it; closing every card, pressing the bell again, or scrolling 300 px folds the stack back into the
 * bell and marks the newest as seen. No notices, no bell.
 *
 * On touch the × always shows with a 44 px reach, and the cards and bell are spaced so no two reaches overlap; with a
 * mouse the × takes clicks only while it shows (hover or focus).
 *
 * The site layout reads the notices once (SiteNoticesProvider, outside the keyed page) and the header's site actions
 * show the bell (SiteNoticesBell), so it neither remounts per page nor re-reads on navigation. The reading view keeps its
 * own inbox bell. Server render and first paint are folded; the seen mark is read after hydration.
 * Arc's toast-stack was checked: transient bottom toasts on a timer with no links, not persistent linked notices.
 */
const SiteNoticesSource = createContext<Promise<SiteNotice[]> | null>(null);

export function SiteNoticesProvider({ notices, children }: { notices: Promise<SiteNotice[]>; children: ReactNode }) {
  return <SiteNoticesSource value={notices}>{children}</SiteNoticesSource>;
}

export function SiteNoticesBell() {
  const notices = useContext(SiteNoticesSource);
  if (!notices) return null;
  return (
    <Suspense fallback={null}>
      <Stack notices={notices} />
    </Suspense>
  );
}

function Stack({ notices: pending }: { notices: Promise<SiteNotice[]> }) {
  const served = use(pending);
  const locale = useLocale() === "ko" ? "ko" : "en";
  // A re-read counts only for the language it was read in and the server list it followed (Review-B HOLD): a language
  // switch or a fresh server render brings a newer list, and an older re-read must not hide it.
  const [reread, setReread] = useState<{ locale: "en" | "ko"; after: SiteNotice[]; notices: SiteNotice[] } | null>(null);
  const notices = reread && reread.locale === locale && reread.after === served ? reread.notices : served;
  const servedNow = useRef(served);
  useEffect(() => {
    servedNow.current = served;
  }, [served]);
  const t = useTranslations("Customer.components_shell_site_notices");
  const pathname = usePathname() ?? "/";
  const navIsOpen = useRPStore((state) => state.navIsOpen);
  // Who opened it: the visitor (the bell) or a newer notice. Only an automatic opening gives way to a quiet step.
  const [openedBy, setOpenedBy] = useState<"visitor" | "notice" | null>(null);
  const open = openedBy !== null;
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const newest = notices[0]?.publishedAt;
  // The reading view has its own inbox bell; one bell per page.
  // A mouse window narrower than 430 px can't hold Cart, Account and the bell beside the wordmark (146 px centred, three
  // 32 px pills, 4 px gaps, 34 px inset), so the bell is left out there (Courtney for the owner, 29 Nov, option B');
  // touch phones keep it, with Account in the Controlbar. 0 is the width before the first measure.
  const { isTouch } = useIsMobile();
  const viewportWidth = useRPStore((state) => state.viewportWidth);
  const narrowMouse = !isTouch && viewportWidth > 0 && viewportWidth < 430;
  const shown = notices.length > 0 && !navIsOpen && !narrowMouse && !pathname.startsWith("/essays");

  // Re-read while the tab is open: on coming back (focus or visible again) and every few minutes while visible.
  useEffect(() => {
    let stopped = false;
    let last = 0;
    let timer: number | undefined;
    // Latest read wins (Review-B HOLD): a new read aborts the one before, and only the newest answer is applied, so a
    // slow older answer can never bring back a notice that has since been switched off.
    let latest = 0;
    let inflight: AbortController | null = null;
    const reread = async () => {
      if (document.visibilityState !== "visible" || Date.now() - last < REREAD_GAP) return;
      last = Date.now();
      inflight?.abort();
      const controller = new AbortController();
      inflight = controller;
      const mine = ++latest;
      const after = servedNow.current;
      const next = await rereadNotices(locale, controller.signal);
      if (stopped || mine !== latest || !next || after !== servedNow.current) return;
      setReread((current) =>
        current && current.locale === locale && current.after === after && JSON.stringify(current.notices) === JSON.stringify(next)
          ? current
          : { locale, after, notices: next }
      );
    };
    const schedule = () => {
      window.clearInterval(timer);
      timer = document.visibilityState === "visible" ? window.setInterval(() => void reread(), REREAD_EVERY) : undefined;
    };
    const comeBack = () => {
      schedule();
      void reread();
    };
    schedule();
    document.addEventListener("visibilitychange", comeBack);
    window.addEventListener("focus", comeBack);
    return () => {
      stopped = true;
      inflight?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", comeBack);
      window.removeEventListener("focus", comeBack);
    };
  }, [locale]);

  // A notice newer than this browser saw opens the stack once, after hydration or when a re-read brings it, outside
  // the quiet steps.
  const checked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!newest || checked.current === newest || QUIET.test(pathname)) return;
    checked.current = newest;
    // A stack the visitor opened stays theirs when a newer notice arrives (it is already open).
    if (isNewerNotice(newest, readSeen())) setOpenedBy((current) => current ?? "notice");
  }, [newest, pathname]);

  const fold = () => {
    setOpenedBy(null);
    setClosed(new Set());
    if (newest) writeSeen(newest);
  };
  const foldOnScroll = useEffectEvent(fold);
  const foldForQuiet = useEffectEvent(fold);

  // A stack that opened by itself folds on entering sign-in, payment or checkout (and counts as seen); one the visitor
  // opened stays theirs.
  useEffect(() => {
    if (openedBy === "notice" && QUIET.test(pathname)) foldForQuiet();
  }, [openedBy, pathname]);

  // Scrolling away from where it opened folds it, as Osklen's does past 300 px.
  useEffect(() => {
    if (!open) return;
    const start = window.scrollY;
    const onScroll = () => {
      if (Math.abs(window.scrollY - start) > SCROLL_FOLD) foldOnScroll();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  // The cards render on the body (BodyLayer), not in the header: the header pill clips (overflow-hidden) and eases,
  // so a panel inside it could be cut off yet still take Tab (Review-B HOLD). They follow the bell every frame while
  // open, as the reading bell's list does, anchored to its right edge and kept inside the viewport.
  const trigger = useRef<HTMLButtonElement>(null);
  const [place, setPlace] = useState<{ top: number; right: number; width: number; strip: number } | null>(null);
  const measure = () => {
    const rect = trigger.current?.getBoundingClientRect();
    if (!rect) return;
    // 28 px down on touch, so the first card's × reach clears the bell's; 8 px with a mouse.
    const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    const right = Math.max(8, window.innerWidth - rect.right);
    const next = { top: rect.bottom + (coarse ? 28 : 8), right, width: window.innerWidth - right - 24, strip: rect.bottom + 6 };
    setPlace((current) => (current && current.top === next.top && current.right === next.right && current.width === next.width && current.strip === next.strip ? current : next));
  };
  const follow = useEffectEvent(measure);
  // Only while the stack is open and the bell shows: a suppressed bell or an open menu leaves no frame loop (Review-B).
  useEffect(() => {
    if (!open || !shown) return;
    let frame = 0;
    const step = () => {
      follow();
      frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [open, shown]);

  if (!shown) return null;
  const visible = open ? notices.filter((notice) => !closed.has(notice.id)) : [];
  const close = (id: string) => {
    const next = new Set(closed).add(id);
    // Against the notices shown now: a re-read can change the list while the stack is open.
    if (notices.every((notice) => next.has(notice.id))) fold();
    else setClosed(next);
  };

  return (
    // The bell is a header pill like Cart and Account: the same height, ground, border, 4 px group gap and 2 px sideways
    // reach (header-actions HeaderLink), 46 px tall with its reach on touch phones. From md the count reads in the pill;
    // below md it is a 32/40 px icon pill like Cart's with the count on a chip.
    <div className="relative flex font-sans">
      <Button
        ref={trigger}
        variant="bare"
        aria-expanded={open}
        aria-label={open ? t("hideNotices") : t("showNotices", { count: notices.length })}
        onClick={() => (open ? fold() : setOpenedBy("visitor"))}
        className={cn("relative flex h-6 max-md:h-8 phone:h-7 m-0 px-3 gap-1.5 items-center justify-center border border-transparent rounded-full bg-[var(--button-background)] text-[oklch(from_var(--foreground)_l_c_h_/_0.9)] text-xs font-[350] leading-none tracking-[-0.01em] tabular-nums backdrop-blur-[var(--header-button-blur,24px)] transition-[border-color] duration-200 hover:border-[oklch(from_var(--foreground)_l_c_h_/_0.8)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current after:absolute after:-inset-x-[2px] after:-inset-y-[11px] after:content-[''] max-md:after:-inset-y-[6px] phone:after:-inset-y-[9px] max-md:w-8 max-md:px-0 phone:w-10 max-md:pointer-coarse:w-10", open && "border-current")}
      >
        <span aria-hidden="true" className="flex">
          <BellGlyph className="size-3.5 shrink-0" />
        </span>
        <span aria-hidden="true" className="max-md:hidden">{notices.length}</span>
        {/* Below md the bell is an icon pill like Cart's, so the group clears the wordmark at 390px; the count rides
            on its corner. */}
        <span aria-hidden="true" className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-foreground px-1 text-[9px] leading-none text-background md:hidden">
          {notices.length}
        </span>
      </Button>
      {/* The cards drop below the bell on the body, anchored to its right edge (the group's last pill). */}
      <BodyLayer>
        {/* The cards' ground (owner, 29 Nov: "like part of a sidebar, but don't make the sidebar obvious ... wipe from the
            right ... with like a progressive blur ... Just subtle enough blur"): a strip from under the header to the
            screen's foot that wipes in from the right edge with the cards and back out when they fold. No panel, edge or
            dimming, only two light backdrop blurs masked to fade out leftward, the stronger one nearer the edge; it takes
            no pointer, so the page stays usable through it. At most 45vw, so a phone keeps its left side sharp.
            Motion after Osklen's floating panels (owner, 29 Nov: Osklen for the notices' animation): transform and
            opacity together on their sheet curve, the same way in and out. */}
        <AnimatePresence>
          {open && place ? (
            <m.div
              key="strip"
              aria-hidden="true"
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1, transition: { duration: sheetMotion.duration, ease: sheetMotion.ease } }}
              exit={{ x: "100%", opacity: 0, transition: { duration: sheetMotion.duration, ease: sheetMotion.ease } }}
              className="pointer-events-none fixed right-0 bottom-0 w-[min(28rem,45vw)]"
              style={{ top: place.strip, zIndex: siteLayer.notices }}
            >
              <div className="absolute inset-0 backdrop-blur-[2px] [mask-image:linear-gradient(to_left,#000_45%,transparent)]" />
              <div className="absolute inset-0 backdrop-blur-[6px] [mask-image:linear-gradient(to_left,#000_8%,transparent_55%)]" />
            </m.div>
          ) : null}
        </AnimatePresence>
        {place ? (
          <div
            className="fixed flex w-max flex-col items-end font-sans"
            style={{ top: place.top, right: place.right, maxWidth: place.width, zIndex: siteLayer.notices }}
          >
            {/* A closed card pops out of the stack and fades, and the cards below move up into its place (layout), so
                nothing jumps when it is gone (motion audit, 2 Dec, item 14). */}
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((notice, index) => (
                <m.div
                  key={notice.id}
                  layout="position"
                  initial={{ opacity: 0, y: noticeMotion.enterY }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: noticeMotion.enter.duration,
                      delay: noticeMotion.enter.delay + index * noticeMotion.enter.stagger,
                      ease: noticeMotion.enter.ease
                    }
                  }}
                  exit={{ opacity: 0, y: noticeMotion.exitY, transition: noticeMotion.exit }}
                  transition={{ layout: { duration: sheetMotion.duration, ease: sheetMotion.ease } }}
                  className="group relative mb-1.5 max-w-full rounded-[14px] bg-[oklch(from_var(--muted)_l_calc(c*0.25)_h_/_0.75)] backdrop-blur-xl md:mb-2 pointer-coarse:mb-5"
                >
                  <NoticeBody notice={notice} />
                  <Button
                    variant="bare"
                    aria-label={t("closeNotice")}
                    onClick={() => close(notice.id)}
                    className="absolute top-0 left-0 flex size-[18px] -translate-x-1/3 -translate-y-1/3 items-center justify-center rounded-full bg-[oklch(from_var(--muted)_l_calc(c*0.25)_h_/_0.75)] text-[oklch(from_var(--foreground)_l_c_h_/_0.8)] backdrop-blur-xl pointer-events-none opacity-0 transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground pointer-coarse:pointer-events-auto pointer-coarse:opacity-100 pointer-coarse:after:absolute pointer-coarse:after:-inset-[13px] pointer-coarse:after:content-['']"
                  >
                    <XIcon aria-hidden="true" className="size-2.5" weight="bold" />
                  </Button>
                </m.div>
              ))}
            </AnimatePresence>
          </div>
        ) : null}
      </BodyLayer>
    </div>
  );
}

/**
 * One card: a dot, the small title and the line, after Osklen's. The whole card is the link when it has one.
 * The ground (owner, 29 Nov: "opaque, but a little transparent, like 0.8, 0.7, with blur behind ... more discolored"):
 * the muted surface with a quarter of its chroma, at 75 %, over a strong backdrop blur; the × wears the same fill.
 * Over the page's own ground the mix sits lighter (light) or darker (dark) than the old solid fill, so the ink keeps at
 * least its earlier contrast (65 % title, 80 % line); over a bright photo in dark it would drop, which no notice
 * page has today.
 */
function NoticeBody({ notice }: { notice: SiteNotice }) {
  const body = (
    <>
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-foreground" />
      <span className="flex min-w-0 flex-col gap-[5px]">
        <span className="text-[9px] leading-none tracking-[-0.02em] text-[oklch(from_var(--foreground)_l_c_h_/_0.65)]">{notice.title}</span>
        <span className="truncate text-xs leading-none tracking-[-0.02em] text-[oklch(from_var(--foreground)_l_c_h_/_0.8)]">{notice.text}</span>
      </span>
    </>
  );
  if (!notice.href) return <NoticeShape>{body}</NoticeShape>;
  const external = /^https:\/\//i.test(notice.href);
  return (
    <Link
      href={notice.href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex h-[46px] items-center gap-2 rounded-[14px] pr-4 pl-3.5 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground pointer-coarse:h-12 md:h-[52px] md:gap-2.5"
    >
      {body}
    </Link>
  );
}

function NoticeShape({ children }: { children: ReactNode }) {
  return <div className="flex h-[46px] items-center gap-2 rounded-[14px] pr-4 pl-3.5 pointer-coarse:h-12 md:h-[52px] md:gap-2.5">{children}</div>;
}
