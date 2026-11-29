import english from "../../../../messages/en.json";
import type { Access, CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, Field, TextFieldSingleValidation } from "payload";
import { revalidatePath } from "next/cache";
import { isCmsStaff } from "@/lib/auth/access";
import { chapters, teaser } from "@/lib/teaser/content";
import { staffWrite } from "../access";
import { livePreviewAt } from "../../admin/live-preview";

const label = english.Staff.schema;

/** Visitors read published events only; drafts never reach the site. Staff read everything. */
const publishedOrStaff: Access = ({ req }) => (isCmsStaff(req.user) ? true : { _status: { equals: "published" } });

const validateSlug: TextFieldSingleValidation = (value) =>
  typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? true : label.eventSlugInvalid;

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
 * concept or theme is edited on the event). Localized, optional; the description names the exact spot and what shows
 * when it is empty, and the placeholder is today's text where there is one.
 */
function caption(name: string, fieldLabel: string, description: string, placeholder?: string, long = false): Field {
  const admin = { description, ...(placeholder ? { placeholder } : {}) };
  return long
    ? { name, label: fieldLabel, type: "textarea", localized: true, maxLength: 280, admin }
    : { name, label: fieldLabel, type: "text", localized: true, maxLength: 120, admin };
}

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
  access: { read: publishedOrStaff, readVersions: ({ req }) => isCmsStaff(req.user), create: staffWrite, update: staffWrite, delete: staffWrite },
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
            caption("preludeLeft", label.eventHomePreludeLeft, label.eventHomePreludeLeftDescription, teaser.preludeTitleLeft),
            caption("preludeRight", label.eventHomePreludeRight, label.eventHomePreludeRightDescription, teaser.preludeTitleRight),
            caption("passage1", label.eventHomePassage1, label.eventHomePassage1Description, teaser.warpPassageLine1, true),
            caption("passage2", label.eventHomePassage2, label.eventHomePassage2Description, teaser.warpPassageLine2, true),
            caption("warpCaption", label.eventHomeWarpCaption, label.eventHomeWarpCaptionDescription),
            {
              type: "row",
              fields: [
                caption("notice1Sender", label.eventHomeNotice1Sender, label.eventHomeNoticeSenderDescription),
                caption("notice1Time", label.eventHomeNotice1Time, label.eventHomeNoticeTimeDescription)
              ]
            },
            caption("notice1Body", label.eventHomeNotice1Body, label.eventHomeNotice1BodyDescription, teaser.introduction, true),
            {
              type: "row",
              fields: [
                caption("notice2Sender", label.eventHomeNotice2Sender, label.eventHomeNoticeSenderDescription),
                caption("notice2Time", label.eventHomeNotice2Time, label.eventHomeNoticeTimeDescription)
              ]
            },
            caption("notice2Body", label.eventHomeNotice2Body, label.eventHomeNotice2BodyDescription, teaser.notification, true),
            caption("centerHeadline", label.eventWarpCenterHeadline, label.eventWarpCenterHeadlineDescription, teaser.headline, true),
            caption("skipLabel", label.eventWarpSkipLabel, label.eventWarpSkipLabelDescription, english.System.skipToStory),
            {
              name: "chapterLabels",
              label: label.eventWarpChapterLabels,
              type: "group",
              admin: { description: label.eventWarpChapterLabelsDescription },
              fields: chapters.map((chapter) => caption(chapter.id, chapter.label, label.eventWarpChapterLabelDescription, chapter.label))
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
            caption("name", label.eventTicketName, label.eventTicketNameDescription, "Member Ticket"),
            caption("note", label.eventTicketNote, label.eventTicketNoteDescription, undefined, true)
          ]
        }
      ]
    }
  ]
};
