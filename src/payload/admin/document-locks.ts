import type { Access, SanitizedConfig, Where } from "payload";
import { isCmsStaff, isCmsTeam } from "@/lib/auth/access";

/** Collections and globals Team (view only) can open in admin; it may see locks on these and nothing else. */
const teamCollections = ["events", "posts", "home-page", "site-notices", "media", "tags", "categories", "albums", "playlists"];
const teamGlobals = ["business-info", "home-entry", "help-content", "site-editorial"];

const staffOnly: Access = ({ req }) => isCmsStaff(req.user);

/**
 * Payload creates `payload-locked-documents` itself and opens it to any user of the admin collection, whatever their
 * role (payload/dist/locked-documents/config.js). Here only staff, editors and super admins take, renew or release a
 * lock; the team sees a lock only on a document it can already read, so the edit view still shows who is editing.
 * Applied to the built config because Payload adds this collection during sanitization, after every plugin.
 */
export function restrictDocumentLocks(config: SanitizedConfig): SanitizedConfig {
  const locks = config.collections.find((collection) => collection.slug === "payload-locked-documents");
  if (!locks) return config;
  // Only slugs the lock's document field actually relates to: the adapter rejects a relationTo it doesn't know.
  const documentField = locks.fields.find((field) => "name" in field && field.name === "document");
  const lockable: string[] = documentField && "relationTo" in documentField ? [documentField.relationTo].flat() : [];
  const teamLockable = teamCollections.filter((slug) => lockable.includes(slug));
  locks.access = {
    ...locks.access,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
    read: ({ req }): boolean | Where => {
      if (isCmsStaff(req.user)) return true;
      if (!isCmsTeam(req.user)) return false;
      // One scalar clause per collection: the Postgres adapter matches a polymorphic relationTo against a single slug.
      const visible: Where = {
        or: [...teamLockable.map((slug) => ({ "document.relationTo": { equals: slug } })), { globalSlug: { in: teamGlobals } }]
      };
      return visible;
    }
  };
  return config;
}
