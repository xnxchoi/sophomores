import english from "../../../../messages/en.json";
import type { Access, CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionConfig, Payload, TextFieldSingleValidation } from "payload";
import { revalidatePath } from "next/cache";
import { isCmsStaff } from "@/lib/auth/access";
import { staffWrite } from "../access";
import { isNoticeHref, SITE_NOTICES_LIMIT, toSiteNotices, type SiteNotice } from "@/lib/content/site-notices";

const label = english.Staff.schema;

/** Visitors read only switched-on notices whose time has come; staff read every row. */
const activeOrStaff: Access = ({ req }) => {
  if (isCmsStaff(req.user)) return true;
  return { and: [{ active: { equals: true } }, { publishedAt: { less_than_equal: new Date().toISOString() } }] };
};

const validateHref: TextFieldSingleValidation = (value) =>
  value == null || value === "" || isNoticeHref(value.trim()) ? true : label.siteNoticeLinkInvalid;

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
  fields: [
    { name: "title", label: label.siteNoticeTitle, type: "text", required: true, localized: true, maxLength: 40 },
    { name: "text", label: label.siteNoticeText, type: "text", required: true, localized: true, maxLength: 120 },
    {
      name: "href",
      label: label.siteNoticeLink,
      type: "text",
      validate: validateHref,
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

/** The newest visible notices in one locale, read with visitor access. A failed read throws; the layout shows none. */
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
