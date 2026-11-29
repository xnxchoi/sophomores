import type { Metadata } from "next";
import { connection } from "next/server";
import { draftMode, headers } from "next/headers";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { loadPublishedEvents, splitEvents, type EventView } from "@/lib/content/events.server";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import { EventStatus, EventTickets, EventWhen } from "./event-parts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("PageMetadata");
  return { title: t("events") };
}

/** One row: the day, the title (to the event's page), its venue, any status, and tickets. */
function EventRow({ event, locale }: { event: EventView; locale: "en" | "ko" }) {
  return (
    <li className="grid grid-cols-1 gap-x-10 gap-y-2 border-t border-current/15 py-6 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] md:items-baseline">
      <EventWhen event={event} locale={locale} className="text-xs leading-[1.5] text-foreground/60 md:text-sm" />
      <div className="min-w-0">
        <Link href={`/events/${event.slug}`} className="group/focus text-[22px] leading-[1.15] font-light tracking-[-0.02em] text-balance no-underline transition-opacity duration-200 hover:opacity-70 md:text-[28px]">
          <FocusShape className="outline-offset-4">{event.title}</FocusShape>
        </Link>
        {event.venues[0] ? <p className="mt-1.5 text-sm text-foreground/60">{event.venues[0].name}</p> : null}
        {event.brief ? <p className="mt-3 max-w-prose text-sm leading-[1.7] text-pretty text-foreground/80">{event.brief}</p> : null}
      </div>
      <div className="flex items-baseline gap-3 md:justify-end">
        <EventStatus event={event} />
        <EventTickets event={event} />
      </div>
    </li>
  );
}

/**
 * Every published event (owner, 29 Nov). Read on each request, and staff saves revalidate it, so a change in admin shows
 * on the next load. Upcoming first, then past.
 */
export default async function EventsPage() {
  await connection();
  const locale = (await getLocale()) === "ko" ? "ko" : "en";
  const t = await getTranslations("Customer.events");
  let events: EventView[] = [];
  let staff = false;
  try {
    const payload = await getPayload({ config });
    // Live Preview: verified staff in draft mode see drafts; everyone else sees published events only.
    const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
    staff = Boolean(viewer);
    events = await loadPublishedEvents(payload, locale, { viewer });
  } catch {
    console.error("Events are unavailable.");
  }
  const { upcoming, past } = splitEvents(events);
  return (
    <div lang={locale} className="min-h-dvh bg-background text-foreground">
      {staff ? <RefreshOnSave /> : null}
      <PageInset as="main" className="min-h-[70svh] pt-[100px] pb-[60px] sm:pt-[150px]">
        <h1 className="text-[36px] leading-[1.05] font-light tracking-[-0.025em] xl:text-[48px]">{t("title")}</h1>
        {events.length === 0 ? <p className="mt-10 text-sm text-foreground/60">{t("empty")}</p> : null}
        {upcoming.length ? (
          <section aria-labelledby="events-upcoming" className="mt-12">
            <h2 id="events-upcoming" className="mb-3 text-[11px] leading-none uppercase">[ {t("upcoming")} ]</h2>
            <ul>{upcoming.map((event) => <EventRow key={event.slug} event={event} locale={locale} />)}</ul>
          </section>
        ) : null}
        {past.length ? (
          <section aria-labelledby="events-past" className="mt-16 text-foreground/70">
            <h2 id="events-past" className="mb-3 text-[11px] leading-none uppercase">[ {t("past")} ]</h2>
            <ul>{past.map((event) => <EventRow key={event.slug} event={event} locale={locale} />)}</ul>
          </section>
        ) : null}
      </PageInset>
    </div>
  );
}
