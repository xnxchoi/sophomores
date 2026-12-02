import english from "../../../../messages/en.json";
import type { Access, CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, Endpoint, FieldHook, Payload, TextFieldSingleValidation, Where } from "payload";
import { revalidatePath } from "next/cache";
import { isCmsTeam } from "@/lib/auth/access";
import { staffWrite } from "../access";
import { normalizeNoticeHref, SITE_NOTICES_LIMIT, toSiteNotices, type SiteNotice } from "@/lib/content/site-notices";
import { staffLabel } from "@/payload/staff-labels";

const label = staffLabel;

/** Visitors read only switched-on notices whose time has come; staff read every row. */
const activeOrStaff: Access = ({ req }) => {
  if (isCmsTeam(req.user)) return true;
  const live: Where = { and: [{ active: { equals: true } }, { publishedAt: { less_than_equal: new Date().toISOString() } }] };
  return live;
};

export const validateNoticeHref: TextFieldSingleValidation = (value) =>
  value == null || value.trim() === "" || normalizeNoticeHref(value.trim()) !== null ? true : english.Staff.schema.siteNoticeLinkInvalid;

/**
 * Stores a valid link in the parsed, canonical form the site shows (the same policy as the bell's projection). Payload
 * runs this before validation, so an invalid link is left exactly as the editor typed it, and validation refuses it
 * with its message instead of the link vanishing. Blank stores nothing.
 */
export const normalizeNoticeHrefOnSave: FieldHook = ({ value }) => {
  if (typeof value !== "string") return value;
  if (value.trim() === "") return null;
  return normalizeNoticeHref(value.trim()) ?? value;
};

/**
 * The bell's re-read in open tabs (GET /api/site-notices/live): the same anonymous visitor read as the layout, whoever
 * asks, so a signed-in staff member never gets switched-off or scheduled notices, and the active and time filter runs on
 * the server. Same-origin, so it passes the preview gate with the preview session; public notices only, never cached.
 */
const liveEndpoint: Endpoint = {
  path: "/live",
  method: "get",
  handler: async (req) => {
    const locale = req.searchParams.get("locale") === "ko" ? "ko" : "en";
    try {
      return Response.json({ notices: await loadSiteNotices(req.payload, locale) }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ notices: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  }
};

/** The notices sit in the site layout: a change shows on the next page load, and open tabs re-read them (the bell). */
const revalidateSite = () => {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next request (scripts, tests) there is nothing to revalidate.
  }
};
const afterChange: CollectionAfterChangeHook = ({ doc, context }) => {
  if (!context.disableRevalidate) revalidateSite();
  return doc;
};
const afterDelete: CollectionAfterDeleteHook = ({ doc, context }) => {
  if (!context.disableRevalidate) revalidateSite();
  return doc;
};

/**
 * Short notices the business writes for every page (owner, 20 Nov: business-supplied content is edited in Payload;
 * 28 Nov: the bell, fused with Osklen's notifiers). Public, so no member data: the account's own notifications stay
 * in `notifications`. `active` is the switch that puts a notice on the site; `publishedAt` orders them and tells a
 * returning visitor which one is new.
 */
export const SiteNotices: CollectionConfig = {
  slug: "site-notices",
  labels: { singular: label.siteNotice, plural: label.siteNotices },
  admin: {
    useAsTitle: "title",
    group: label.websiteCopy,
    description: label.siteNoticesDescription,
    defaultColumns: ["title", "active", "publishedAt"]
  },
  access: { read: activeOrStaff, create: staffWrite, update: staffWrite, delete: staffWrite },
  hooks: { afterChange: [afterChange], afterDelete: [afterDelete] },
  endpoints: [liveEndpoint],
  fields: [
    { name: "title", label: label.siteNoticeTitle, type: "text", required: true, localized: true, maxLength: 40 },
    { name: "text", label: label.siteNoticeText, type: "text", required: true, localized: true, maxLength: 120 },
    {
      name: "href",
      label: label.siteNoticeLink,
      type: "text",
      validate: validateNoticeHref,
      hooks: { beforeChange: [normalizeNoticeHrefOnSave] },
      admin: { description: label.siteNoticeLinkDescription }
    },
    { name: "active", label: label.siteNoticeActive, type: "checkbox", defaultValue: true, admin: { position: "sidebar" } },
    {
      name: "publishedAt",
      label: label.siteNoticePublishedAt,
      type: "date",
      required: true,
      index: true,
      defaultValue: () => new Date().toISOString(),
      admin: { position: "sidebar", date: { pickerAppearance: "dayAndTime" } }
    }
  ]
};

/**
 * The newest visible notices in one locale, as an anonymous visitor: no user is passed, so the collection's visitor
 * access (active, and published by the server's clock) applies to every caller. A failed read throws.
 */
export async function loadSiteNotices(payload: Payload, locale: "en" | "ko"): Promise<SiteNotice[]> {
  const { docs } = await payload.find({
    collection: "site-notices",
    locale,
    depth: 0,
    limit: SITE_NOTICES_LIMIT,
    sort: "-publishedAt",
    overrideAccess: false,
    select: { title: true, text: true, href: true, publishedAt: true }
  });
  return toSiteNotices(docs);
}
