import { cookies, draftMode, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import config from "@payload-config";
import { getPayload } from "payload";
import type { HomePageContent } from "@/components/teaser/content-provider";
import { homePageDefaultsResponse } from "@/lib/teaser/home-page-defaults";
import { teaser, teaserKo } from "@/lib/teaser/content";
import { homePageDraftViewer, homePageLocale, resolveHomePageCopy } from "@/lib/teaser/home-page-copy";
import { HomeView } from "../_home/home-view";
import { DropEntryMarker } from "../_home/drop-entry-marker";
import { preLaunchPhoneAvailable } from "@/lib/pre-launch/phone-proof.server";
import { readPreLaunchQuestions } from "@/lib/pre-launch/questions.server";
import { defaultHomeLocation, warpEntryCookie } from "@/lib/content/home";
import { warpHomeForRequest } from "@/lib/content/home-entry.server";
import { getFeaturedEvent, type EventView } from "@/lib/content/events.server";
import { eventChapterSlots } from "@/lib/content/event-defaults";
import { authMode } from "@/lib/preview-auth/runtime";

type HomeSearch = Promise<{ locale?: string | string[]; draftId?: string | string[] }>;

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/**
 * The copy is resolved on the server, so it is in the first paint (The Hideaway: (site)/page.tsx). Live
 * preview keeps working: on save LivePreviewRefresh refreshes the route and the server reads the draft.
 * Drafts only for a staff session verified on this request while draft mode is on (homePageDraftViewer);
 * a draft-mode cookie alone gets the public copy.
 */
export default async function Home({ searchParams }: { searchParams: HomeSearch }) {
  const [search, siteLocale, draft, requestHeaders, jar] = await Promise.all([searchParams, getLocale(), draftMode(), headers(), cookies()]);
  const raw = one(search.locale);
  const locale = homePageLocale(raw === "en" || raw === "ko" ? raw : siteLocale);
  let payload: Awaited<ReturnType<typeof getPayload>> | null = null;
  let staff: Awaited<ReturnType<typeof homePageDraftViewer>> = null;
  try {
    payload = await getPayload({ config });
    staff = await homePageDraftViewer(payload, { draftMode: draft.isEnabled, headers: requestHeaders });
  } catch {
    // An unreadable store: the window reads as closed below, so the visitor gets the default home.
  }
  // The Warp home is shown only inside the owner's window, after an entry link, or to staff previewing it
  // (src/lib/content/home-entry.server.ts). A cookie-less "/" never reaches this page: next.config.ts sends it to the
  // home-entry gate, which redirects before anything renders. This check covers a client navigation to "/" and a
  // cookie that no longer holds (forged, or a window pass after the window closed).
  // The team preview (behind the passcode gate, owner 30 Nov) always shows the Teaser; the public site keeps the window.
  const teamPreview = (() => { try { return authMode() === "protected"; } catch { return false; } })();
  if (!payload || !(await warpHomeForRequest({ payload, passCookie: jar.get(warpEntryCookie)?.value, staff: staff !== null || teamPreview }))) {
    redirect(defaultHomeLocation());
  }
  let copy: Record<string, unknown> | null = null;
  try {
    copy = await resolveHomePageCopy(payload, { locale, staff, draftId: staff ? one(search.draftId) : null });
  } catch {
    // As the copy route did, an unreadable copy store shows the built defaults.
    console.error("Home page copy is unavailable; showing the built defaults.");
  }
  let event: EventView | null = null;
  try {
    event = await getFeaturedEvent(payload, locale, { viewer: staff, homeCopy: copy });
  } catch {
    // No readable featured event: the home copy below stands alone, and the event-only lines stay hidden.
  }
  // The built defaults fill what a stored document doesn't carry (notice 1's time), in this locale; the featured
  // event's Warp wording (events.warp, owner 29 Nov) replaces each line it fills.
  const preLaunchQuestions = await readPreLaunchQuestions(payload, locale);
  // The Warp caption has no home-page field: its built default shows unless the featured event sets one (owner 30 Nov:
  // the caption before the warp went missing when no event carries it).
  const content: Record<string, unknown> = { ...homePageDefaultsResponse(locale),
    warpCaption: (locale === "ko" ? teaserKo : teaser).warpCaption, ...filled(copy), ...(event ? eventWarp(event) : {}),
    eventSummary: event ? eventSummary(event, locale) : null, preLaunchQuestions, preLaunchPhone: await preLaunchPhoneAvailable() };
  return (
    <>
      <DropEntryMarker />
      <HomeView content={content as HomePageContent} />
    </>
  );
}

/** The featured event's Warp wording as home copy: only the lines it fills ('' means not set). */
function eventWarp({ warp }: EventView): Record<string, unknown> {
  const lines: Record<string, string> = {
    preludeTitleLeft: warp.preludeLeft, preludeTitleRight: warp.preludeRight,
    warpPassageLine1: warp.passage1, warpPassageLine2: warp.passage2, warpCaption: warp.warpCaption,
    notice1Sender: warp.notice1Sender, notice1Time: warp.notice1Time, notice1Body: warp.notice1Body,
    notice2Sender: warp.notice2Sender, notice2Time: warp.notice2Time, notice2Body: warp.notice2Body,
    centerHeadline: warp.centerHeadline, skipLabel: warp.skipLabel
  };
  // The event's chapter-name slots keep their stored names; each names one of the page's chapters (event-defaults).
  const chapterLabels = Object.fromEntries(eventChapterSlots.flatMap((slot) =>
    slot.chapter ? [[slot.chapter, warp.chapterLabels[slot.id]]] : []));
  return { ...Object.fromEntries(Object.entries(lines).filter(([, value]) => value)), chapterLabels };
}

/**
 * The stored copy without its unset fields: a field added after the copy was saved comes back empty (null, '' or no
 * rows), and must not hide that field's built default in this language.
 */
function filled(copy: Record<string, unknown> | null): Record<string, unknown> {
  return Object.fromEntries(Object.entries(copy ?? {}).filter(([, value]) =>
    value !== null && value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0)));
}

const SEOUL = "Asia/Seoul";

/** The featured event's facts for the closing (name, date, place, ticket opening), formatted here; a missing fact is left out. */function eventSummary(event: EventView, locale: "en" | "ko") {
  const tag = locale === "ko" ? "ko-KR" : "en-GB";
  const day = new Intl.DateTimeFormat(tag, { timeZone: SEOUL, weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const moment = new Intl.DateTimeFormat(tag, { timeZone: SEOUL, weekday: "short", day: "numeric", month: "short", hour: "2-digit",
    minute: "2-digit", hour12: false });
  return {
    name: event.title,
    date: day.format(new Date(event.startsAt)),
    place: event.venues[0]?.name ?? "",
    // Only an opening still ahead: past it, "tickets open on …" (and the sign-up's "we'll tell you then") would be false.
    ticketsOpen: event.ticketsOpenAt && Date.parse(event.ticketsOpenAt) > Date.now() ? moment.format(new Date(event.ticketsOpenAt)) : ""
  };
}
