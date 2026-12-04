/**
 * Where the Live Preview entry (/next/preview) may send verified staff: site paths built from approved patterns only, so
 * a caller-supplied `path` can't leave the site or reach an arbitrary route. Anything else falls back to Home.
 * Add a page here when its collection uses livePreviewAt (payload/admin/live-preview.ts).
 */
const allowed: readonly RegExp[] = [
  /^\/$/,
  /^\/pre-launch$/,
  /^\/events$/,
  /^\/events\/[a-z0-9]+(?:-[a-z0-9]+)*$/,
  /^\/shop$/,
  /^\/shop\/editions$/,
  /^\/shop\/products\/[A-Za-z0-9_-]{1,64}$/,
  /^\/shop\/editions\/[A-Za-z0-9_-]{1,64}$/
];

export function previewPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  return allowed.some((pattern) => pattern.test(raw)) ? raw : null;
}
