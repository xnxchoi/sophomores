import type { GlobalConfig } from "payload";
import { staffWrite } from "../collections/access";
import { staffLabel } from "@/payload/staff-labels";

const label = staffLabel;

/**
 * The Unsplash feed (owner, 2 Dec): one Unsplash collection the owner keeps adding to fills empty image fields
 * (lib/content/unsplash.server.ts), each only where Placeholders switches it on (owner, 4 Dec); a record's own
 * *Placeholder field overrides its switch. Staff choose the collection and how often it is read again; `syncedAt` is the
 * feed's own record of its last read, so a read happens only once the window has passed.
 */
export const UnsplashFeed: GlobalConfig = {
  slug: "unsplash-feed",
  label: label.unsplashFeed,
  admin: { group: label.reading, description: label.unsplashFeedHelp },
  access: { read: staffWrite, update: staffWrite },
  fields: [
    // The owner's mood collection (Hideaway's UNSPLASH_COLLECTION_ID).
    { name: "collectionID", type: "text", defaultValue: "ss4mf7XDnBo", label: label.unsplashCollectionID,
      admin: { description: label.unsplashCollectionIDHelp } },
    { name: "refreshHours", type: "number", defaultValue: 24, min: 1, max: 720, label: label.unsplashRefreshHours,
      admin: { description: label.unsplashRefreshHoursHelp } },
    // Which empty image fields take a photo from the feed (owner, 4 Dec); each record can override its own.
    { name: "placeholders", type: "group", label: label.unsplashPlaceholders, admin: { description: label.unsplashPlaceholdersHelp },
      fields: [
        { name: "eventHeroImage", type: "checkbox", defaultValue: true, label: label.unsplashPlaceholderEventHeroImage },
        { name: "productStageArt", type: "checkbox", defaultValue: true, label: label.unsplashPlaceholderProductStageArt },
        { name: "productPhotos", type: "checkbox", defaultValue: false, label: label.unsplashPlaceholderProductPhotos },
        { name: "shelfPieceImage", type: "checkbox", defaultValue: false, label: label.unsplashPlaceholderShelfPieceImage },
      ] },
    { name: "syncedAt", type: "date", label: label.unsplashSyncedAt,
      admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } } },
  ],
};
