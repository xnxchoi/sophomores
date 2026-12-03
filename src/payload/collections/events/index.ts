import english from "../../../../messages/en.json";
import type { Access, CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, Field, TextFieldSingleValidation, StaticDescription, StaticLabel } from "payload";
import { revalidatePath } from "next/cache";
import { isCmsTeam } from "@/lib/auth/access";
import { eventCaptionDefaults, eventChapterSlots } from "@/lib/content/event-defaults";
import { staffWrite } from "../access";
import { livePreviewAt } from "../../admin/live-preview";
import { staffLabel } from "@/payload/staff-labels";
import { placeholderField } from "@/payload/fields/placeholder";

const label = staffLabel;

/** Visitors read published events only; drafts never reach the site. The team (view only included) reads everything. */
const publishedOrTeam: Access = ({ req }) => (isCmsTeam(req.user) ? true : { _status: { equals: "published" } });

const validateSlug: TextFieldSingleValidation = (value) =>
  typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? true : english.Staff.schema.eventSlugInvalid;

/** A saved, published or deleted event shows on the next request wherever it is read (no polling). */
const revalidateEvents = () => {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next request (scripts, seeds) there is nothing to revalidate.
  }
};
const afterChange: CollectionAfterChangeHook = ({ doc, context }) => {
  if (!context.disableRevalidate) revalidateEvents();
  return doc;
};
const afterDelete: CollectionAfterDeleteHook = ({ doc, context }) => {
  if (!context.disableRevalidate) revalidateEvents();
  return doc;
};

/**
 * Event-dependent wording on another page (owner, 29 Nov 15:52: a caption whose wording changes with the event's date,
 * concept or theme is edited on the event). Localized, optional; the description names the exact spot. Where the page
 * had its own text before, that text is the field's default in each language (owner: today's texts become the
 * defaults) and the placeholder, and the reader falls back to it when the field is emptied.
 */
type Defaults = (locale: "en" | "ko") => string | undefined;
function caption(name: string, fieldLabel: StaticLabel, description: StaticDescription, fallback?: Defaults, long = false): Field {
  const placeholder = fallback?.("en");
  const admin = { description, ...(placeholder ? { placeholder } : {}) };
  const defaultValue = fallback ? ({ locale }: { locale?: string }) => fallback(locale === "ko" ? "ko" : "en") : undefined;
  const base = { name, label: fieldLabel, localized: true as const, admin, ...(defaultValue ? { defaultValue } : {}) };
  return long ? { ...base, type: "textarea", maxLength: 280 } : { ...base, type: "text", maxLength: 120 };
}
const warp = (key: string): Defaults => (locale) => eventCaptionDefaults[locale].warp[key];
const chapter = (key: string): Defaults => (locale) => eventCaptionDefaults[locale].chapterLabels[key];

/**
 * The events the site shows (owner, 29 Nov: "an event page that shows all the events, details, and schedule, and
 * continuously is updated"). Display only: the ticketing event (commerce-events) keeps the sale mechanics; an event
 * may link one, and its sale state then comes from the shop's own readers. The admin is laid out by where each field
 * shows (owner, 15:54): one tab per page, every field saying its spot, and Live Preview on the event's own page.
 */
export const Events: CollectionConfig = {
  slug: "events",
  labels: { singular: label.event, plural: label.events },
  admin: {
    useAsTitle: "slug",
    group: label.websiteCopy,
    description: label.eventsDescription,
    defaultColumns: ["slug", "_status", "updatedAt"],
    livePreview: livePreviewAt(({ data }) => (typeof data?.slug === "string" && data.slug ? `/events/${data.slug}` : "/events"))
  },
  versions: { drafts: { autosave: true }, maxPerDoc: 50 },
  access: { read: publishedOrTeam, readVersions: ({ req }) => isCmsTeam(req.user), create: staffWrite, update: staffWrite, delete: staffWrite },
  hooks: { afterChange: [afterChange], afterDelete: [afterDelete] },
  fields: [
    {
      name: "slug",
      label: label.eventSlug,
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: validateSlug,
      admin: { position: "sidebar", description: label.eventSlugDescription, placeholder: "seoul-2026" }
    },
    {
      name: "ticketEvent",
      label: label.eventTicketEvent,
      type: "relationship",
      relationTo: "commerce-events" as never,
      // One page per ticketing event, so a product's event finds exactly one page.
      unique: true,
      index: true,
      admin: { position: "sidebar", description: label.eventTicketEventDescription }
    },
    { name: "heroImage", label: label.eventHeroImage, type: "upload", relationTo: "media", admin: { position: "sidebar", description: label.eventHeroImageDescription } },
    placeholderField("heroImagePlaceholder", label.placeholderImage, label.placeholderOverrideHelp, "sidebar"),
    {
      type: "tabs",
      tabs: [
        {
          name: "details",
          label: label.eventTabEventPage,
          description: label.eventTabEventPageDescription,
          fields: [
            { name: "title", label: label.eventTitle, type: "text", required: true, localized: true, maxLength: 80, admin: { description: label.eventTitleDescription } },
            {
              type: "row",
              fields: [
                { name: "startsAt", label: label.eventStartsAt, type: "date", required: true, index: true, admin: { description: label.eventStartsAtDescription, date: { pickerAppearance: "dayAndTime" } } },
                { name: "endsAt", label: label.eventEndsAt, type: "date", admin: { description: label.eventEndsAtDescription, date: { pickerAppearance: "dayAndTime" } } }
              ]
            },
            {
              name: "status",
              label: label.eventStatus,
              type: "select",
              required: true,
              defaultValue: "scheduled",
              admin: { description: label.eventStatusDescription },
              options: [
                { label: label.eventStatusScheduled, value: "scheduled" },
                { label: label.eventStatusPostponed, value: "postponed" },
                { label: label.eventStatusCancelled, value: "cancelled" }
              ]
            },
            caption("tagline", label.eventTagline, label.eventTaglineDescription),
            caption("concept", label.eventConcept, label.eventConceptDescription),
            caption("theme", label.eventTheme, label.eventThemeDescription),
            { name: "brief", label: label.eventBrief, type: "textarea", localized: true, maxLength: 280, admin: { description: label.eventBriefDescription } },
            {
              name: "venues",
              label: label.eventVenues,
              type: "array",
              maxRows: 4,
              admin: { description: label.eventVenuesDescription },
              fields: [
                { name: "name", label: label.eventVenueName, type: "text", required: true, localized: true },
                { name: "address", label: label.eventVenueAddress, type: "text", localized: true },
                { name: "mapUrl", label: label.eventVenueMapUrl, type: "text", admin: { placeholder: "https://naver.me/…" } }
              ]
            },
            {
              name: "schedule",
              label: label.eventSchedule,
              type: "array",
              admin: { description: label.eventScheduleDescription },
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "time", label: label.eventScheduleTime, type: "text", required: true, maxLength: 20, admin: { placeholder: "19:00" } },
                    { name: "item", label: label.eventScheduleItem, type: "text", required: true, localized: true }
                  ]
                },
                { name: "note", label: label.eventScheduleNote, type: "text", localized: true }
              ]
            },
            { name: "body", label: label.eventBody, type: "richText", localized: true, admin: { description: label.eventBodyDescription } }
          ]
        },
        {
          name: "warp",
          label: label.eventTabWarp,
          description: label.eventTabWarpDescription,
          fields: [
            caption("preludeLeft", label.eventHomePreludeLeft, label.eventHomePreludeLeftDescription, warp("preludeLeft")),
            caption("preludeRight", label.eventHomePreludeRight, label.eventHomePreludeRightDescription, warp("preludeRight")),
            caption("passage1", label.eventHomePassage1, label.eventHomePassage1Description, warp("passage1"), true),
            {
              type: "row",
              fields: [
                caption("notice1Sender", label.eventHomeNotice1Sender, label.eventHomeNoticeSenderDescription, warp("notice1Sender")),
                caption("notice1Time", label.eventHomeNotice1Time, label.eventHomeNoticeTimeDescription)
              ]
            },
            caption("notice1Body", label.eventHomeNotice1Body, label.eventHomeNotice1BodyDescription, warp("notice1Body"), true),
            {
              type: "row",
              fields: [
                caption("notice2Sender", label.eventHomeNotice2Sender, label.eventHomeNoticeSenderDescription, warp("notice2Sender")),
                caption("notice2Time", label.eventHomeNotice2Time, label.eventHomeNoticeTimeDescription, warp("notice2Time"))
              ]
            },
            caption("notice2Body", label.eventHomeNotice2Body, label.eventHomeNotice2BodyDescription, warp("notice2Body"), true),
            caption("centerHeadline", label.eventWarpCenterHeadline, label.eventWarpCenterHeadlineDescription, warp("centerHeadline"), true),
            caption("skipLabel", label.eventWarpSkipLabel, label.eventWarpSkipLabelDescription, warp("skipLabel")),
            {
              name: "chapterLabels",
              label: label.eventWarpChapterLabels,
              type: "group",
              admin: { description: label.eventWarpChapterLabelsDescription },
              fields: eventChapterSlots.map((entry) => caption(entry.id, entry.label, label.eventWarpChapterLabelDescription, chapter(entry.id)))
            }
          ]
        },
        {
          name: "shop",
          label: label.eventTabShop,
          description: label.eventTabShopDescription,
          fields: [
            caption("kicker", label.eventShopKicker, label.eventShopKickerDescription),
            caption("blurb", label.eventShopBlurb, label.eventShopBlurbDescription, undefined, true)
          ]
        },
        {
          name: "ticket",
          label: label.eventTabTicket,
          description: label.eventTabTicketDescription,
          fields: [
            caption("name", label.eventTicketName, label.eventTicketNameDescription, (locale) => eventCaptionDefaults[locale].ticket.name),
            caption("note", label.eventTicketNote, label.eventTicketNoteDescription, undefined, true)
          ]
        }
      ]
    }
  ]
};
