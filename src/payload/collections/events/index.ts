import english from "../../../../messages/en.json";
import type { Access, CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, TextFieldSingleValidation } from "payload";
import { revalidatePath } from "next/cache";
import { isCmsStaff } from "@/lib/auth/access";
import { staffWrite } from "../access";

const label = english.Staff.schema;

/** Visitors read published events only; drafts never reach the site. Staff read everything. */
const publishedOrStaff: Access = ({ req }) => (isCmsStaff(req.user) ? true : { _status: { equals: "published" } });

const validateSlug: TextFieldSingleValidation = (value) =>
  typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? true : label.eventSlugInvalid;

/** A saved, published or deleted event shows on /events and its own page on the next request (no polling). */
const revalidateEvents = () => {
  try {
    revalidatePath("/events", "layout");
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
 * The events the site shows (owner, 29 Nov: "an event page that shows all the events, details, and schedule, and
 * continuously is updated"). Display only: the ticketing event (commerce-events) keeps the sale mechanics; an event
 * may link one, and its sale state then comes from the shop's own readers. Staff edit the details in admin.
 */
export const Events: CollectionConfig = {
  slug: "events",
  labels: { singular: label.event, plural: label.events },
  admin: {
    useAsTitle: "slug",
    group: label.websiteCopy,
    description: label.eventsDescription,
    defaultColumns: ["slug", "_status", "updatedAt"]
  },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: staffWrite, update: staffWrite, delete: staffWrite },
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
      admin: { position: "sidebar", description: label.eventSlugDescription }
    },
    { name: "heroImage", label: label.eventHeroImage, type: "upload", relationTo: "media" },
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
    {
      name: "details",
      label: label.eventDetails,
      type: "group",
      fields: [
        { name: "title", label: label.eventTitle, type: "text", required: true, localized: true, maxLength: 80 },
        {
          type: "row",
          fields: [
            { name: "startsAt", label: label.eventStartsAt, type: "date", required: true, index: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
            { name: "endsAt", label: label.eventEndsAt, type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } }
          ]
        },
        {
          name: "status",
          label: label.eventStatus,
          type: "select",
          required: true,
          defaultValue: "scheduled",
          options: [
            { label: label.eventStatusScheduled, value: "scheduled" },
            { label: label.eventStatusPostponed, value: "postponed" },
            { label: label.eventStatusCancelled, value: "cancelled" }
          ]
        },
        { name: "brief", label: label.eventBrief, type: "textarea", localized: true, maxLength: 280 },
        {
          name: "venues",
          label: label.eventVenues,
          type: "array",
          maxRows: 4,
          fields: [
            { name: "name", label: label.eventVenueName, type: "text", required: true, localized: true },
            { name: "address", label: label.eventVenueAddress, type: "text", localized: true },
            { name: "mapUrl", label: label.eventVenueMapUrl, type: "text" }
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
                { name: "time", label: label.eventScheduleTime, type: "text", required: true, maxLength: 20 },
                { name: "item", label: label.eventScheduleItem, type: "text", required: true, localized: true }
              ]
            },
            { name: "note", label: label.eventScheduleNote, type: "text", localized: true }
          ]
        },
        { name: "body", label: label.eventBody, type: "richText", localized: true }
      ]
    }
  ]
};
