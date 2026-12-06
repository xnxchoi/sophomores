import type { Metadata } from "next";
import { UnsplashCredit } from "@/components/core/UnsplashCredit/UnsplashCredit";
import { connection } from "next/server";
import { draftMode, headers } from "next/headers";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { loadPublishedEvent, type EventView } from "@/lib/content/events.server";
import { homePageDraftViewer } from "@/lib/teaser/home-page-copy";
import { RefreshOnSave } from "@/components/core/LivePreview/refresh-on-save";
import { LongFormProse } from "../../_long-form/long-form";
import { EventStatus, EventTickets, EventWhen } from "../event-parts";
import { EventImage } from "./event-image";
import { VenueMap } from "./venue-map";

type PageProps = { params: Promise<{ slug: string }> };

async function readEvent(slug: string): Promise<{ event: EventView | null; locale: "en" | "ko"; staff: boolean }> {
  const locale = (await getLocale()) === "ko" ? "ko" : "en";
  try {
    const payload = await getPayload({ config });
    // Live Preview: verified staff in draft mode see the draft; everyone else sees the published event only.
    const viewer = await homePageDraftViewer(payload, { draftMode: (await draftMode()).isEnabled, headers: await headers() });
    return { event: await loadPublishedEvent(payload, locale, slug, { viewer }), locale, staff: Boolean(viewer) };
  } catch {
    console.error("The event is unavailable.");
    return { event: null, locale, staff: false };
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { event } = await readEvent((await params).slug);
  const t = await getTranslations("PageMetadata");
  return { title: event?.title ?? t("events") };
}

/** One event: when, where, the running order and the details staff wrote; tickets when the shop sells them. */
export default async function EventPage({ params }: PageProps) {
  await connection();
  const { event, locale, staff } = await readEvent((await params).slug);
  if (!event) notFound();
  const t = await getTranslations("Customer.events");
  return (
    <div lang={locale} className="min-h-dvh bg-background text-foreground">
      {staff ? <RefreshOnSave /> : null}
      <PageInset as="main" className="min-h-[70svh] pt-[100px] pb-[60px] sm:pt-[150px]">
        <Link href="/events" className="group/focus relative text-[11px] leading-none uppercase no-underline transition-opacity duration-200 hover:opacity-70 after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] pointer-coarse:after:-inset-y-4">
          <FocusShape className="inline-flex whitespace-pre">[ {t("allEvents")} ]</FocusShape>
        </Link>
        <article className="mt-8 grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-16">
          <div className="min-w-0">
            <header>
              <EventWhen event={event} locale={locale} className="text-xs leading-[1.5] text-foreground/60 xl:text-sm" />
              <h1 className="mt-3 text-[36px] leading-[1.05] font-light tracking-[-0.025em] text-balance xl:text-[48px]">{event.title}</h1>
              {event.tagline ? <p className="mt-3 text-lg leading-[1.4] font-light text-balance text-foreground/75">{event.tagline}</p> : null}
              <div className="mt-5 flex items-baseline gap-3">
                <EventStatus event={event} />
                <EventTickets event={event} />
              </div>
              {event.brief ? <p className="mt-6 max-w-prose text-base leading-[1.7] text-pretty text-foreground/85">{event.brief}</p> : null}
            </header>
            {event.image ? (
              <EventImage
                key={event.image.url}
                src={event.image.url}
                alt={event.image.alt}
                width={event.image.width ?? 1600}
                height={event.image.height ?? 900}
              />
            ) : null}
            {event.image?.credit ? <UnsplashCredit credit={event.image.credit} className="mt-2" /> : null}
            {event.body ? (
              <LongFormProse className="mt-10 max-w-prose text-[15px] sm:text-base">
                <RichText data={event.body} />
              </LongFormProse>
            ) : null}
          </div>
          <aside className="min-w-0 space-y-10 xl:sticky xl:top-header xl:self-start">
            {event.venues.length ? (
              <section aria-labelledby="event-venue">
                <h2 id="event-venue" className="border-b border-current/15 pb-3 text-[11px] leading-none uppercase">[ {t("venue")} ]</h2>
                <ul className="mt-4 space-y-4">
                  {event.venues.map((venue, index) => (
                    <li key={index} className="text-sm leading-[1.6]">
                      {venue.mapUrl ? (
                        <a href={venue.mapUrl} target="_blank" rel="noopener noreferrer" className="group/focus underline decoration-current/40 underline-offset-4 hover:decoration-current">
                          <FocusShape>{venue.name}</FocusShape>
                        </a>
                      ) : <span>{venue.name}</span>}
                      {venue.address ? <p className="text-foreground/60">{venue.address}</p> : null}
                      {venue.position ? <VenueMap label={t("mapLabel", { name: venue.name })} latitude={venue.position.latitude} longitude={venue.position.longitude} copy={{ zoomHintWindows: t("mapZoomHintWindows"), zoomHintMac: t("mapZoomHintMac"), moveHintTouch: t("mapMoveHintTouch"), credits: t("mapCredits") }} /> : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {event.schedule.length ? (
              <section aria-labelledby="event-schedule">
                <h2 id="event-schedule" className="border-b border-current/15 pb-3 text-[11px] leading-none uppercase">[ {t("schedule")} ]</h2>
                <ol className="mt-1">
                  {event.schedule.map((row, index) => (
                    <li key={index} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 border-b border-current/10 py-3 text-sm leading-[1.5]">
                      <span className="tabular-nums text-foreground/60">{row.time}</span>
                      <span className="min-w-0">
                        {row.item}
                        {row.note ? <span className="block text-foreground/55">{row.note}</span> : null}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </aside>
        </article>
      </PageInset>
    </div>
  );
}
