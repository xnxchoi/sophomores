import type { LivePreviewConfig } from "payload";

/**
 * Shared Live Preview for any collection (owner, 29 Nov 15:54: editors see the change in place). Payload's pattern
 * (docs: live-preview/server): the admin iframe opens the site's draft-mode entry, /next/preview, which checks the staff
 * session the iframe carries and redirects to `path`; the page reads the draft for that staff member and refreshes on
 * every autosave through <RefreshOnSave /> (components/core/LivePreview). No secret in the URL.
 *
 * `pathOf` returns the site path that shows the document. The entry only redirects to paths it allows
 * (lib/content/preview-paths.ts), so add a new page's pattern there.
 */
export function livePreviewAt(pathOf: (args: { data: Record<string, unknown> }) => string): LivePreviewConfig {
  return {
    url: ({ data, locale }) => {
      const code = typeof locale === "object" && locale !== null ? locale.code : locale || "en";
      const query = new URLSearchParams({ locale: code === "ko" ? "ko" : "en", path: pathOf({ data: data ?? {} }) });
      return `/next/preview?${query.toString()}`;
    },
    breakpoints: [
      { label: "Phone", name: "phone", width: 390, height: 844 },
      { label: "Desktop", name: "desktop", width: 1440, height: 900 }
    ]
  };
}
