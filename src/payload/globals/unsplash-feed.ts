import english from "../../../messages/en.json";
import type { GlobalConfig } from "payload";
import { staffWrite } from "../collections/access";

const label = english.Staff.schema;

/**
 * The Unsplash feed (owner, 2 Dec): one Unsplash collection the owner keeps adding to fills empty event images, product
 * stage art and shelf piece images (lib/media/unsplash.server.ts). Staff choose the collection and how often it is read
 * again; `syncedAt` is the feed's own record of its last read, so a read happens only once the window has passed.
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
    { name: "syncedAt", type: "date", label: label.unsplashSyncedAt,
      admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } } },
  ],
};
