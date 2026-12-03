import { unstable_cache } from "next/cache";
import type { Locale } from "./locales";
import { messagesByLocale } from "./messages";
import { applyOverrides, INTERFACE_COPY_SLUG, type CopyOverride } from "./copy-overrides";

/**
 * The admin's interface-text entries, cached under one tag; the collection's save and delete hooks expire it, so
 * the next page load reads the new text. A failed read throws out of the cache, so it is never stored, and the
 * caller falls back to the built-in text. Payload loads lazily: its config itself imports the catalogue.
 */
const readOverrides = unstable_cache(
  async (): Promise<CopyOverride[]> => {
    const [{ getPayload }, { default: config }] = await Promise.all([import("payload"), import("@payload-config")]);
    const payload = await getPayload({ config });
    // tapOnly deployments leave the content collections out; there is nothing to apply.
    if (!(INTERFACE_COPY_SLUG in payload.collections)) return [];
    const { docs } = await payload.find({
      collection: INTERFACE_COPY_SLUG as never,
      pagination: false,
      depth: 0,
      select: { key: true, en: true, ko: true } as never,
    });
    return (docs as unknown as CopyOverride[]).map(({ key, en, ko }) => ({ key, en: en ?? "", ko: ko ?? "" }));
  },
  [INTERFACE_COPY_SLUG],
  { tags: [INTERFACE_COPY_SLUG] },
);

// Applying entries copies the whole catalogue, so the result is kept until the entries change.
let applied: { signature: string; messages: ReturnType<typeof applyOverrides> } | null = null;

/** The catalogue a page renders: built-in text with the admin's entries applied, or the built-in text alone. */
export async function getEffectiveMessages(locale: Locale) {
  // `next build` prerenders without a database; built-in text is correct there.
  if (process.env.NEXT_PHASE === "phase-production-build") return messagesByLocale[locale];
  let overrides: CopyOverride[];
  try {
    overrides = await readOverrides();
  } catch {
    return messagesByLocale[locale];
  }
  if (overrides.length === 0) return messagesByLocale[locale];
  const signature = JSON.stringify(overrides);
  if (applied?.signature !== signature) applied = { signature, messages: applyOverrides(overrides) };
  return applied.messages[locale];
}
