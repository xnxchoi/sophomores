import english from "../../../../messages/en.json";
import { APIError, type CollectionBeforeValidateHook, type CollectionConfig } from "payload";
import { staffWrite } from "../access";

const label = english.Staff.schema;

/**
 * An upload needs its file, except an Unsplash photo: the Unsplash feed (lib/content/unsplash.server.ts) stores one record
 * per photo with no file of ours, because Unsplash's API guidelines require every use to load the image from the URL
 * the API returns ("hotlinking"). That URL is `unsplash.imageURL`, and the record's `url` reads as it (Payload computes
 * `url` from the stored file, and doesn't keep one given on create).
 */
const fileOrUnsplash: CollectionBeforeValidateHook = ({ data, operation, req }) => {
  const unsplash = (data as { unsplash?: { photoID?: unknown } } | undefined)?.unsplash;
  if (operation === "create" && !req.file && !(typeof unsplash?.photoID === "string" && unsplash.photoID))
    throw new APIError("Choose a file to upload.", 400, undefined, true);
  return data;
};

export const ContentMedia: CollectionConfig = {
  slug: "media",
  admin: { useAsTitle: "alt", group: english.Staff.schema.reading },
  access: { read: () => true, create: staffWrite, update: staffWrite, delete: staffWrite },
  upload: { filesRequiredOnCreate: false },
  hooks: { beforeValidate: [fileOrUnsplash] },
  fields: [
    { name: "alt", type: "text" },
    // Merged into Payload's own url field: after its hook (null without a file), an Unsplash photo reads as its image URL.
    { name: "url", type: "text", hooks: { afterRead: [({ value, siblingData }) =>
      value ?? (siblingData as { unsplash?: { imageURL?: string | null } } | undefined)?.unsplash?.imageURL ?? value] } },
    {
      name: "unsplash", type: "group", label: label.mediaUnsplash,
      admin: { readOnly: true, description: label.mediaUnsplashHelp, condition: (data) => Boolean(data?.unsplash?.photoID) },
      fields: [
        // The photo's Unsplash ID: one record per photo (the feed adds only IDs it doesn't have).
        { name: "photoID", type: "text", unique: true, index: true, label: label.mediaUnsplashPhotoID },
        { name: "photographer", type: "text", label: label.mediaUnsplashPhotographer },
        { name: "photographerURL", type: "text", label: label.mediaUnsplashPhotographerURL },
        { name: "pageURL", type: "text", label: label.mediaUnsplashPageURL },
        // The image as Unsplash serves it, sized with their URL parameters.
        { name: "imageURL", type: "text", admin: { hidden: true } },
        // Unsplash's download endpoint for the photo, requested once when the photo first fills a field (API guidelines).
        { name: "downloadLocation", type: "text", admin: { hidden: true } },
        { name: "usedAt", type: "date", admin: { hidden: true } },
      ],
    },
  ],
};
