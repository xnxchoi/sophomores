import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getPayload } from "payload";
import config from "@payload-config";
import { RichText } from "@payloadcms/richtext-lexical/react";
import { PageInset } from "@/components/core/PageInset/PageInset";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import { loadPublishedEvent, type EventView } from "@/lib/content/events.server";
import { LongFormProse } from "../../_long-form/long-form";
import { EventStatus, EventTickets, EventWhen } from "../event-parts";

type PageProps = { params: Promise<{ slug: string }> };

async function readEvent(slug: string): Promise<{ event: EventView | null; locale: "en" | "ko" }> {
  const locale = (await getLocale()) === "ko" ? "ko" : "en";
  try {
    return { event: await loadPublishedEvent(await getPayload({ config }), locale, slug), locale };
  } catch {
    console.error("The event is unavailable.");
    return { event: null, locale };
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
  const { event, locale } = await readEvent((await params).slug);
  if (!event) notFound();
  const t = await getTranslations("Customer.events");
  return (
    <div lang={locale} className="min-h-dvh bg-background text-foreground">
      <PageInset as="main" className="min-h-[70svh] pt-[100px] pb-[60px] sm:pt-[150px]">
        <Link href="/events" className="group/focus relative text-[11px] leading-none uppercase no-underline transition-opacity duration-200 hover:opacity-70 after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] pointer-coarse:after:-inset-y-4">
          <FocusShape className="inline-flex whitespace-pre">[ {t("allEvents")} ]</FocusShape>
        </Link>
        <article className="mt-8 grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-16">
          <div className="min-w-0">
            <header>
              <EventWhen event={event} locale={locale} className="text-xs leading-[1.5] text-foreground/60 xl:text-sm" />
              <h1 className="mt-3 text-[36px] leading-[1.05] font-light tracking-[-0.025em] text-balance xl:text-[48px]">{event.title}</h1>
              <div className="mt-5 flex items-baseline gap-3">
                <EventStatus event={event} />
                <EventTickets event={event} />
              </div>
              {event.brief ? <p className="mt-6 max-w-prose text-base leading-[1.7] text-pretty text-foreground/85">{event.brief}</p> : null}
            </header>
            {event.image ? (
              <Image
                src={event.image.url}
                alt={event.image.alt}
                width={event.image.width ?? 1600}
                height={event.image.height ?? 900}
                sizes="(min-width: 1280px) 60vw, 100vw"
                className="mt-10 h-auto w-full rounded-[2px] outline outline-1 -outline-offset-1 outline-current/10"
              />
            ) : null}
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
