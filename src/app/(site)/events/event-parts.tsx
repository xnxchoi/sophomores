import { getTranslations } from "next-intl/server";
import { Link } from "@/components/core/Link/Link";
import { FocusShape } from "@/components/core/FocusShape/FocusShape";
import type { EventView } from "@/lib/content/events.server";

const SEOUL = "Asia/Seoul";

/** The event's day and its start (and end) time, in Seoul time and the page's language. */
export function EventWhen({ event, locale, className }: { event: EventView; locale: "en" | "ko"; className?: string }) {
  const tag = locale === "ko" ? "ko-KR" : "en-GB";
  const day = new Intl.DateTimeFormat(tag, { timeZone: SEOUL, weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const time = new Intl.DateTimeFormat(tag, { timeZone: SEOUL, hour: "2-digit", minute: "2-digit", hour12: false });
  const starts = new Date(event.startsAt);
  const ends = event.endsAt ? new Date(event.endsAt) : null;
  const sameDay = ends && day.format(starts) === day.format(ends);
  return (
    <time dateTime={event.startsAt} className={className}>
      <span>{day.format(starts)}</span>
      <span className="tabular-nums">
        {" · "}{time.format(starts)}
        {ends ? <>{"–"}{sameDay ? time.format(ends) : `${day.format(ends)} ${time.format(ends)}`}</> : null}
      </span>
    </time>
  );
}

/** Postponed or cancelled, in the stripe.press bracket style; nothing for a scheduled event. */
export async function EventStatus({ event }: { event: EventView }) {
  if (event.status === "scheduled") return null;
  const t = await getTranslations("Customer.events");
  return <span className="text-[11px] leading-none uppercase">[ {t(event.status)} ]</span>;
}

/** Tickets from the shop's reader: a link while any are left, "Sold out" once none are; nothing when not on sale. */
export async function EventTickets({ event }: { event: EventView }) {
  if (!event.tickets || event.status === "cancelled") return null;
  const t = await getTranslations("Customer.events");
  if (event.tickets.soldOut) return <span className="text-[11px] leading-none text-foreground/55 uppercase">[ {t("soldOut")} ]</span>;
  return (
    <Link
      href={event.tickets.href}
      className="group/focus relative text-[11px] leading-none uppercase no-underline transition-opacity duration-200 hover:opacity-70 after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] pointer-coarse:after:-inset-y-4"
    >
      <FocusShape className="flex whitespace-pre">[ {t("tickets")} ]</FocusShape>
    </Link>
  );
}
