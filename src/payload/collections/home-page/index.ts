import english from "../../../../messages/en.json";
import type { CollectionConfig, Where } from "payload";
import { APIError } from "payload";
import { isCmsStaff, isCmsSuperAdmin, isCmsTeam } from "@/lib/auth/access";
import { teaser, teaserKo } from "@/lib/teaser/content";

type BuiltLine = "openingLine" | "problemCaptionA" | "problemCaptionB" | "orbShrinkLine" | "warpReverseLine";
/**
 * A teaser line's built copy in the field's language (src/lib/teaser/content.ts), as the field's default. A function,
 * not a fixed string, so each language gets its own line and the database column carries no English default.
 */
const builtCopy = (name: BuiltLine) => ({ locale }: { locale?: string }) => (locale === "ko" ? teaserKo : teaser)[name];

export const HomePage: CollectionConfig = {
  slug: "home-page",
  labels: {
    singular: english.Staff.schema.homepageCopy,
    plural: english.Staff.schema.homepageCopies,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "_status", "isFallback", "updatedAt"],
    group: english.Staff.schema.websiteCopy,
    description:
      english.Staff.schema.multiVersionWebpageNarrativeCopiesAnyStaffCan,
    livePreview: {
      url: ({ data, locale }) => {
        const code =
          typeof locale === "object" && locale !== null
            ? locale.code
            : locale || "en";
        const draftParam = data?.id ? `&draftId=${data.id}` : "";
        // No secret in the URL (it would land in request logs): the entry checks the staff session the
        // Live Preview iframe carries, and every draft read re-checks it.
        return `/next/preview?locale=${code}${draftParam}`;
      },
    },
  },
  versions: {
    drafts: {
      autosave: true,
    },
    maxPerDoc: 50,
  },
  access: {
    // Payload docs (versions/drafts): `draft` alone doesn't hide drafts, access does. Staff read every copy
    // and version; the public reads the published copy and the designated fallback copy, never another draft.
    read: ({ req }): true | Where =>
      isCmsTeam(req.user) || { or: [{ _status: { equals: "published" } }, { isFallback: { equals: true } }] },
    readVersions: ({ req }) => isCmsTeam(req.user),
    // Verified CMS staff only; a role or collection claim alone is not staff.
    create: ({ req }) => isCmsStaff(req.user),
    update: ({ req }) => isCmsStaff(req.user),
    delete: ({ req }) => isCmsSuperAdmin(req.user),
  },
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req }) => {
        // Skip internal maintenance updates to avoid recursive cycles
        if (req.context?.internalFallbackOp) {
          return data;
        }

        const isSuperAdmin = req.user?.role === "admin";
        const willBePublished = data._status === "published";

        // 1. Enforce publishing authorization: only super admin can publish
        if (willBePublished && !isSuperAdmin) {
          throw new APIError(
            "Only Super Admins are authorized to publish webpage copy.",
            403
          );
        }

        // 2. Enforce fallback designation authorization: only super admin can change fallback
        const isAttemptingFallback = Boolean(data.isFallback);
        const originalFallback = Boolean(originalDoc?.isFallback);
        const isFallbackChanged = originalDoc
          ? isAttemptingFallback !== originalFallback
          : isAttemptingFallback;

        if (isFallbackChanged && !isSuperAdmin) {
          throw new APIError(
            "Only Super Admins are authorized to change the fallback document designation.",
            403
          );
        }

        // 3. Fallback designation handling:
        // Rule: "The published doc cannot be designated as fallback; trying so will create a duplicate draft that then receives the designation."
        if (data.isFallback) {
          if (willBePublished) {
            // Cannot designate a published document as fallback
            data.isFallback = false;
            req.context = {
              ...req.context,
              duplicateAsFallback: true,
            };
          } else {
            // A draft doc is being designated as fallback. Flag to unset others in afterChange
            req.context = {
              ...req.context,
              unsetOtherFallbacks: true,
            };
          }
        } else if (willBePublished && originalDoc?.isFallback) {
          // If the fallback draft is being published, it loses fallback status upon publication.
          // Auto-duplicate a draft to retain the required fallback version.
          data.isFallback = false;
          req.context = {
            ...req.context,
            duplicateAsFallback: true,
          };
        } else if (originalDoc?.isFallback && data.isFallback === false) {
          // Rule: "we should retain at least one version of the webpage copy that is designated as the effective fallback"
          const otherFallbacks = await req.payload.find({
            collection: "home-page",
            where: {
              and: [
                { isFallback: { equals: true } },
                { id: { not_equals: originalDoc.id } },
              ],
            },
            draft: true,
            limit: 1,
            req,
          });

          if (otherFallbacks.totalDocs === 0) {
            throw new APIError(
              "At least one draft copy must remain designated as the effective fallback.",
              400
            );
          }
        }

        // 4. Enforce single published document when a document becomes published:
        if (willBePublished && originalDoc?._status !== "published") {
          req.context = {
            ...req.context,
            demoteOtherPublished: true,
          };
        }

        return data;
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        if (req.context?.internalFallbackOp) {
          return;
        }

        // 1. Unset other fallbacks if this draft doc became the fallback
        if (req.context?.unsetOtherFallbacks && doc.isFallback) {
          req.context.unsetOtherFallbacks = false;
          await req.payload.update({
            collection: "home-page",
            where: {
              and: [
                { isFallback: { equals: true } },
                { id: { not_equals: doc.id } },
              ],
            },
            data: { isFallback: false },
            draft: true,
            req,
            context: { internalFallbackOp: true },
          });
        }

        // 2. Demote any previously published doc to draft
        if (req.context?.demoteOtherPublished && doc._status === "published") {
          req.context.demoteOtherPublished = false;
          await req.payload.update({
            collection: "home-page",
            where: {
              and: [
                { _status: { equals: "published" } },
                { id: { not_equals: doc.id } },
              ],
            },
            data: { _status: "draft" },
            draft: true,
            req,
            context: { internalFallbackOp: true },
          });
        }

        // 3. Create duplicate draft if published doc was designated as fallback
        if (req.context?.duplicateAsFallback) {
          req.context.duplicateAsFallback = false;

          const duplicateData: Record<string, unknown> = { ...doc };
          delete duplicateData.id;
          delete duplicateData.createdAt;
          delete duplicateData.updatedAt;

          const stripId = (row: Record<string, unknown>) => {
            const { id: _id, ...rest } = row;
            return rest;
          };
          // Strip internal IDs from sub-arrays so fresh rows are created
          for (const key of ["stories", "principles", "messages", "values", "textMessages"] as const) {
            const rows = duplicateData[key];
            if (Array.isArray(rows)) {
              duplicateData[key] = rows.map((row) =>
                stripId(row as Record<string, unknown>)
              );
            }
          }

          duplicateData.name = `${doc.name || "Homepage Copy"} (Fallback Copy)`;
          duplicateData._status = "draft";
          duplicateData.isFallback = true;

          const internalReq = {
            ...req,
            context: {
              ...req.context,
              internalFallbackOp: true,
              duplicateAsFallback: false,
            },
          };

          // Clear any previous fallback
          await req.payload.update({
            collection: "home-page",
            where: { isFallback: { equals: true } },
            data: { isFallback: false },
            draft: true,
            req: internalReq,
          });

          // Create the duplicate draft with fallback designation
          await req.payload.create({
            collection: "home-page",
            data: duplicateData,
            draft: true,
            req: internalReq,
          });
        }
      },
    ],
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      defaultValue: "Homepage Narrative Copy",
      admin: {
        description:
          english.Staff.schema.internalNameIdentifyingThisVersionDraftOfThe,
      },
    },
    {
      name: "isFallback",
      type: "checkbox",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description:
          english.Staff.schema.designateThisDraftCopyAsTheEmergencySafety,
      },
      access: {
        update: ({ req }) => req.user?.role === "admin",
      },
    },
    {
      type: "tabs",
      tabs: [
        {
          label: english.Staff.schema.act1IntroWarpPrelude,
          description:
            english.Staff.schema.topOfPageEntryWebGLWarpSequenceNotifications,
          fields: [
            {
              name: "brandWordmark",
              type: "text",
              localized: true,
              defaultValue: "sophomores",
              required: true,
              admin: { description: english.Staff.schema.fixedBrandWordmarkInHeader },
            },
            {
              name: "openingLine",
              type: "text",
              localized: true,
              defaultValue: builtCopy("openingLine"),
              admin: { description: english.Staff.schema.openingLineOverTheOrb },
            },
            {
              name: "problemCaptionA",
              type: "textarea",
              localized: true,
              defaultValue: builtCopy("problemCaptionA"),
              admin: { description: english.Staff.schema.problemCaptionAOverTheOrb },
            },
            {
              name: "problemCaptionB",
              type: "textarea",
              localized: true,
              defaultValue: builtCopy("problemCaptionB"),
              admin: { description: english.Staff.schema.problemCaptionBOverTheOrb },
            },
            {
              name: "orbShrinkLine",
              type: "text",
              localized: true,
              defaultValue: builtCopy("orbShrinkLine"),
              admin: { description: english.Staff.schema.lineAsTheOrbShrinksIntoTheWarp },
            },
            {
              name: "warpReverseLine",
              type: "text",
              localized: true,
              defaultValue: builtCopy("warpReverseLine"),
              admin: { description: english.Staff.schema.lineAsTheWarpReverses },
            },
            {
              type: "row",
              fields: [
                {
                  name: "preludeTitleLeft",
                  type: "text",
                  localized: true,
                  defaultValue: "The best conversations",
                  required: true,
                  admin: {
                    description: english.Staff.schema.leftHalfOfOpeningSplitHeadline,
                  },
                },
                {
                  name: "preludeTitleRight",
                  type: "text",
                  localized: true,
                  defaultValue: "happen outside your circle.",
                  required: true,
                  admin: {
                    description: english.Staff.schema.rightHalfOfOpeningSplitHeadline,
                  },
                },
              ],
            },
            {
              name: "warpPassageLine1",
              type: "text",
              localized: true,
              defaultValue:
                "Whether it’s a company, a craft, or a new direction, perspective narrows when you stay in your lane.",
              required: true,
              admin: {
                description: english.Staff.schema.firstPassingLineDuringWarpTravel,
              },
            },
            {
              name: "notice1Sender",
              type: "text",
              localized: true,
              defaultValue: "From: sophomores",
              required: true,
            },
            {
              name: "notice1Body",
              type: "textarea",
              localized: true,
              defaultValue:
                "A private social club for people building in different worlds.",
              required: true,
            },
            {
              type: "row",
              fields: [
                {
                  name: "notice2Sender",
                  type: "text",
                  localized: true,
                  defaultValue: "Ticket sales open",
                  required: true,
                },
                {
                  name: "notice2Time",
                  type: "text",
                  localized: true,
                  defaultValue: "In ~10 days",
                  required: true,
                },
              ],
            },
            {
              name: "notice2Body",
              type: "textarea",
              localized: true,
              defaultValue:
                "Something is taking shape. Ticket sales open in around ten days.",
              required: true,
            },
            {
              name: "centerHeadline",
              type: "textarea",
              localized: true,
              defaultValue:
                "It Didn’t Begin With A Club.\nIt Began With A Question.",
              required: true,
              admin: {
                description:
                  english.Staff.schema.largeCenterSerifStatementRevealedOnScroll,
              },
            },
          ],
        },
        {
          label: english.Staff.schema.act2StoryConversation,
          description:
            english.Staff.schema.fourCardOriginSequenceAndThreeCardFirst,
          fields: [
            {
              name: "stories",
              type: "array",
              minRows: 4,
              maxRows: 4,
              labels: { singular: english.Staff.schema.storyCard, plural: english.Staff.schema.storyCards },
              admin: {
                condition: () => false,
                description: english.Staff.schema.retiredCopyDescription,
              },
              fields: [
                {
                  name: "title",
                  type: "text",
                  localized: true,
                  required: true,
                },
                {
                  name: "body",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
                {
                  name: "tone",
                  type: "select",
                  options: [
                    { label: english.Staff.schema.blue, value: "blue" },
                    { label: english.Staff.schema.dark, value: "dark" },
                    { label: english.Staff.schema.green, value: "green" },
                    { label: english.Staff.schema.portrait, value: "portrait" },
                  ],
                  required: true,
                },
              ],
            },
            {
              name: "messages",
              type: "array",
              minRows: 3,
              maxRows: 3,
              labels: { singular: english.Staff.schema.chatMessage, plural: english.Staff.schema.chatMessages },
              admin: {
                condition: () => false,
                description: english.Staff.schema.retiredCopyDescription,
              },
              fields: [
                {
                  name: "from",
                  type: "text",
                  localized: true,
                  required: true,
                },
                {
                  name: "text",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: english.Staff.schema.teaserStoryTab,
          description: english.Staff.schema.teaserStoryTabDescription,
          fields: [
            {
              name: "principles",
              type: "array",
              minRows: 0,
              maxRows: 3,
              labels: { singular: english.Staff.schema.orbitStage, plural: english.Staff.schema.orbitStages },
              admin: { description: english.Staff.schema.orbitStagesDescription },
              fields: [
                {
                  name: "title",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
                {
                  name: "body",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
                {
                  name: "color",
                  type: "text",
                  required: true,
                },
              ],
            },
            {
              name: "orbitReturn",
              type: "text",
              localized: true,
              admin: { description: english.Staff.schema.orbitReturnDescription },
            },
            {
              // Not "texts": its table would be home_page_texts, the name Payload's Postgres adapter reserves for a
              // collection's hasMany text values, and every published read would then ask for a relation that isn't there.
              name: "textMessages",
              type: "array",
              minRows: 0,
              maxRows: 6,
              labels: { singular: english.Staff.schema.storyText, plural: english.Staff.schema.storyTexts },
              admin: { description: english.Staff.schema.storyTextsDescription },
              fields: [
                {
                  name: "text",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
              ],
            },
            {
              name: "commentaryLine1",
              type: "textarea",
              localized: true,
              admin: { description: english.Staff.schema.commentaryDescription },
            },
            {
              name: "closingHeadline",
              type: "textarea",
              localized: true,
              admin: { description: english.Staff.schema.closingHeadlineDescription },
            },
            {
              name: "lightLine",
              type: "text",
              localized: true,
              admin: { description: english.Staff.schema.lightLineDescription },
            },
            {
              name: "eventPitch",
              type: "textarea",
              localized: true,
              admin: { description: english.Staff.schema.eventPitchDescription },
            },
            {
              name: "ticketsOpenLabel",
              type: "text",
              localized: true,
              admin: { description: english.Staff.schema.ticketsOpenLabelDescription },
            },
            {
              name: "perksLine",
              type: "text",
              localized: true,
              admin: { description: english.Staff.schema.perksLineDescription },
            },
            {
              name: "preRegisterLabel",
              type: "text",
              localized: true,
              admin: { description: english.Staff.schema.preRegisterLabelDescription },
            },
          ],
        },
        {
          label: english.Staff.schema.act3PeopleInvitationModal,
          description:
            english.Staff.schema.peopleHeadlineInvitationCallToActionFooterMetadata,
          fields: [
            {
              name: "peopleHeadline",
              type: "textarea",
              localized: true,
              defaultValue:
                "Experienced Enough To Know Better. Curious Enough To Go Anyway.",
              required: true,
                  admin: { condition: () => false, description: english.Staff.schema.retiredCopyDescription },
            },
            {
              name: "values",
              type: "array",
              minRows: 0,
              maxRows: 3,
              labels: { singular: english.Staff.schema.valueCard, plural: english.Staff.schema.valueCards },
              admin: {
                condition: () => false,
              },
              fields: [
                {
                  name: "body",
                  type: "textarea",
                  localized: true,
                  required: true,
                },
              ],
            },
            {
              name: "invitationHeadline",
              type: "textarea",
              localized: true,
              defaultValue: "Go ahead, take a light...",
              required: true,
                  admin: { condition: () => false, description: english.Staff.schema.retiredCopyDescription },
            },
            {
              type: "row",
              fields: [
                {
                  name: "rsvpButtonLabel",
                  type: "text",
                  localized: true,
                  defaultValue: "The first invitation",
                  required: true,
                  admin: { condition: () => false, description: english.Staff.schema.retiredCopyDescription },
                },
                {
                  name: "rsvpButtonSubtext",
                  type: "text",
                  localized: true,
                  defaultValue: "In ~10 days",
                  required: true,
                  admin: { condition: () => false, description: english.Staff.schema.retiredCopyDescription },
                },
              ],
            },
            {
              type: "row",
              fields: [
                {
                  name: "footerCopyright",
                  type: "text",
                  localized: true,
                  defaultValue: "© sophomores 2026",
                  required: true,
                },
                {
                  name: "footerDomain",
                  type: "text",
                  localized: true,
                  defaultValue: "sophomores.co",
                  required: true,
                },
              ],
            },
            {
              name: "modalHeading",
              type: "textarea",
              localized: true,
              defaultValue: "The first invitation",
              required: true,
            },
            {
              name: "modalLead",
              type: "text",
              localized: true,
              defaultValue: "Ticket sales open in ~10 days.",
              required: true,
            },
            {
              name: "modalDisclaimer1",
              type: "text",
              localized: true,
              defaultValue:
                "Date to be announced. Ticket sales are not open yet.",
              required: true,
            },
            {
              name: "modalDisclaimer2",
              type: "text",
              localized: true,
              defaultValue:
                "Preview only. No email is collected and no reservation is made.",
              required: true,
            },
            {
              name: "modalReturnButton",
              type: "text",
              localized: true,
              defaultValue: "Back to the story →",
              required: true,
            },
          ],
        },
      ],
    },
  ],
};
