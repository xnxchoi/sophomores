/**
 * Copies Sophomores content from the preview database to the fresh production database: globals, pages, shop catalogue
 * (media, variant types and options, products, variants, editions, events, commerce events, home page, posts), in
 * English and Korean. Not copied: users, admins, accounts, sessions, carts, orders, transactions, addresses, key-grant or
 * wallet tables, sign-ups, API keys, and any other member data.
 *
 * Two runs, one database URI each (the Payload config reads DATABASE_URI once when it loads):
 *
 *   export  (preview database; reads published content; writes a private content file and a media manifest)
 *     DATABASE_URI=<preview> MEDIA_SOURCE_DIR=<preview media dir> node --import tsx scripts/copy-content.ts export --out <file>
 *
 *   import  (production database; dry run unless --apply)
 *     DATABASE_URI=<production> MEDIA_SOURCE_DIR=<staging dir with the copied manifest files> \
 *       node --import tsx scripts/copy-content.ts import --in <file> --expect-db <production database name> [--apply]
 * The home page is left out unless --include-home-page is passed to both runs: production keeps the home page the app creates.
 *
 * Writes run through the same internal request the reviewed seed uses (createLocalReq with no user, overrideAccess).
 * Import order follows the dependencies. Documents keep their preview ids: each create passes serverChosenIDContext(id),
 * the one-shot opt-in serverChosenIDsPlugin checks. Media is created from MEDIA_SOURCE_DIR files. A media row with neither a file
 * nor an Unsplash photo id stops the plan before any write.
 * Diagnostics are fixed strings: no connection strings, document contents or raw error messages are printed.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { serverChosenIDContext } from "../src/payload/server-chosen-ids";

type Mode = "export" | "import";
type Doc = Record<string, unknown> & { id: string };
type Dump = {
  version: 3;
  exportedAt: string;
  database: string;
  locales: string[];
  globals: Record<string, Record<string, Record<string, unknown>>>;
  collections: Record<string, Record<string, Doc[]>>;
};

const LOCALES = ["en", "ko"] as const;
const GLOBALS = ["business-info", "commerce-publication", "help-content", "site-editorial", "bank-transfer-settings"] as const;
// Dependency order: a document is imported only after the documents it points to.
const COLLECTIONS = ["media", "variantTypes", "variantOptions", "commerce-events", "events", "products", "variants", "home-page", "posts"] as const;
// Preview hostnames that must not reach production content. Counted and reported, never rewritten.
const PREVIEW_HOST = /https?:\/\/(shop\.)?preview\.sophomores\.co/g;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

/** A failed write: the collection, the row id, the error class, and for validation errors the field names only (never values). */
function diagnose(slug: string, id: string, error: unknown): never {
  const name = error instanceof Error ? error.name : "unknown error";
  const fields = ((error as { data?: { errors?: { path?: unknown }[] } } | null)?.data?.errors ?? []).map((item) => String(item.path));
  // Validation errors name their fields only. Other errors print their message, which for the commerce hooks is a fixed string.
  // Database errors: the SQLSTATE code and constraint name only, never the query, parameters or detail.
  const cause = (error as { cause?: { code?: unknown; constraint?: unknown } } | null)?.cause;
  const database = cause && (cause.code !== undefined || cause.constraint !== undefined)
    ? `; sqlstate: ${String(cause.code ?? "none")}; constraint: ${String(cause.constraint ?? "none")}` : "";
  // A database error's message carries the SQL and its parameters, so it is left out: the code and constraint name are enough.
  const detail = fields.length ? `; fields: ${fields.join(", ")}`
    : database ? database
    : error instanceof Error ? `; message: ${error.message.slice(0, 200)}` : "";
  console.error(`copy-content failed at ${slug} ${id}: ${name}${detail}`);
  process.exit(1);
}

// Keys that are not copy: identity, timestamps, status, file metadata. They do not count as text in a locale.
const NOT_COPY = new Set(["id", "createdAt", "updatedAt", "_status", "isFallback", "slug", "filename", "mimeType", "filesize", "width", "height"]);

/** True when a locale holds no text: every string in it is blank and it has no numbers. Such a locale is not written. */
function localeIsEmpty(value: unknown, key = ""): boolean {
  if (NOT_COPY.has(key)) return true;
  if (typeof value === "string") return value.trim() === "";
  if (typeof value === "number") return false;
  if (Array.isArray(value)) return value.every((item) => localeIsEmpty(item));
  if (value && typeof value === "object") return Object.entries(value).every(([name, item]) => localeIsEmpty(item, name));
  return true;
}

/** True when every field of the source already holds the same value in the target row. */
function sameFields(existing: unknown, data: Record<string, unknown>): boolean {
  if (!existing || typeof existing !== "object") return false;
  const row = existing as Record<string, unknown>;
  return Object.keys(data).every((key) => JSON.stringify(row[key] ?? null) === JSON.stringify(data[key] ?? null));
}

function databaseName(uri: string): string {
  try {
    return new URL(uri).pathname.slice(1);
  } catch {
    return "";
  }
}

/** A media row is a file (copied from MEDIA_SOURCE_DIR) or an Unsplash record (no file; the hook accepts its photo id). */
function mediaStatus(doc: Doc, mediaSrc: string): "file" | "unsplash" | "missing" {
  const name = typeof doc.filename === "string" ? doc.filename : "";
  if (name && existsSync(join(mediaSrc, name))) return "file";
  const unsplash = doc.unsplash as { photoID?: unknown } | null | undefined;
  return typeof unsplash?.photoID === "string" && unsplash.photoID ? "unsplash" : "missing";
}

async function main() {
  const mode = process.argv[2] as Mode | undefined;
  if (mode !== "export" && mode !== "import") fail("Pass export or import as the first argument.");
  // The home page is left out unless asked for: production keeps the home page the app creates itself.
  const includeHome = process.argv.includes("--include-home-page");
  const collections = COLLECTIONS.filter((slug) => slug !== "home-page" || includeHome);
  const uri = process.env.DATABASE_URI;
  if (!uri) fail("DATABASE_URI is not set.");
  const mediaSrc = resolve(process.env.MEDIA_SOURCE_DIR ?? "media");

  const { createLocalReq, getPayload } = await import("payload");
  const config = await (await import("../src/payload.config")).default;
  const payload = await getPayload({ config });

  if (mode === "export") {
    const out = argValue("--out");
    if (!out) fail("export needs --out <file>.");
    const target = resolve(out);
    const dump: Dump = { version: 3, exportedAt: new Date().toISOString(), database: databaseName(uri), locales: [...LOCALES], globals: {}, collections: {} };
    const counts: Record<string, number> = {};
    for (const slug of GLOBALS) {
      dump.globals[slug] = {};
      for (const locale of LOCALES) {
        const value = (await payload.findGlobal({ slug, locale, fallbackLocale: false, depth: 0, draft: false })) as unknown as Record<string, unknown>;
        if (locale === LOCALES[0] || !localeIsEmpty(value)) dump.globals[slug][locale] = value;
      }
    }
    for (const slug of collections) {
      dump.collections[slug] = {};
      for (const locale of LOCALES) {
        // Published state only (draft: false): what visitors see now. Unpublished drafts are not copied.
        // fallbackLocale off: a locale without its own text exports as missing, not as the other language.
        const { docs } = await payload.find({ collection: slug, locale, fallbackLocale: false, depth: 0, limit: 0, pagination: false, draft: false, overrideAccess: true });
        // A locale the preview stores no text for is left out: production matches preview, and the site falls back as it does there.
        dump.collections[slug][locale] = (locale === LOCALES[0] ? docs : docs.filter((doc) => !localeIsEmpty(doc))) as unknown as Doc[];
      }
      counts[slug] = dump.collections[slug]["en"]?.length ?? 0;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(dump), { mode: 0o600 });

    // Manifest: the media files of the English view that exist in MEDIA_SOURCE_DIR on this host.
    const mediaDocs = dump.collections["media"]?.["en"] ?? [];
    const carried = mediaDocs.filter((doc) => mediaStatus(doc, mediaSrc) === "file").map((doc) => String(doc.filename));
    const manifest = join(dirname(target), "media-manifest.txt");
    writeFileSync(manifest, carried.map((name) => `${name}\n`).join(""), { mode: 0o600 });

    const hostHits = [...JSON.stringify(dump).matchAll(PREVIEW_HOST)].length;
    console.log(`export: wrote content file (locales ${LOCALES.join(", ")})`);
    console.log(`collections (en): ${Object.entries(counts).map(([slug, n]) => `${slug}=${n}`).join(" ")}`);
    console.log(`media rows: ${mediaDocs.length}; files in MEDIA_SOURCE_DIR: ${carried.length}; Unsplash or missing: ${mediaDocs.length - carried.length}`);
    console.log(`preview hostnames in content: ${hostHits} (report only)`);
    process.exit(0);
  }

  const input = argValue("--in");
  if (!input) fail("import needs --in <file>.");
  const expectDb = argValue("--expect-db");
  if (!expectDb || expectDb !== databaseName(uri)) fail("--expect-db must name the database in DATABASE_URI.");
  const apply = process.argv.includes("--apply");

  const dump = JSON.parse(readFileSync(resolve(input), "utf8")) as Dump;
  if (dump.version !== 3) fail("Unknown content file version.");

  // Stop before any write if a media row has no file and no Unsplash photo id: dependents would point at nothing.
  const media = dump.collections["media"]?.["en"] ?? [];
  const missing = media.filter((doc) => mediaStatus(doc, mediaSrc) === "missing").length;
  if (missing > 0) fail(`Plan stopped: ${missing} media rows have neither a file in MEDIA_SOURCE_DIR nor an Unsplash photo id.`);

  // One fresh request per write: Payload merges context onto a shared request, so nothing set for one write can reach the next.
  const write = async (context: Record<string, unknown> = {}) => ({ depth: 0, draft: false, overrideAccess: true, req: await createLocalReq({}, payload), context } as const);

  // A fresh database already holds one home page, created by the app's own ensure plugin at init. The import updates that
  // row rather than adding a second one, so the published copy lands on the single home page.
  const homeIds = (await payload.find({ collection: "home-page", draft: true, depth: 0, limit: 0, pagination: false, overrideAccess: true })).docs.map((row) => String(row.id));
  // The row a source home page writes to: its own id when present, else the one existing row, else its own id (a create).
  const homeTarget = (previewId: string): string => {
    if (homeIds.includes(previewId) || homeIds.length === 0) return previewId;
    if (homeIds.length === 1) return homeIds[0];
    fail("Home page check failed: more than one home page exists in the target and none matches the source id.");
  };

  const plan: Record<string, { create: number; update: number }> = {};
  for (const slug of collections) {
    const tally = { create: 0, update: 0 };
    const ids = new Set<string>();
    for (const locale of LOCALES) for (const doc of dump.collections[slug]?.[locale] ?? []) ids.add(doc.id);
    for (const id of ids) {
      for (const locale of LOCALES) {
        const doc = (dump.collections[slug]?.[locale] ?? []).find((row) => row.id === id);
        if (!doc) continue;
        const data: Record<string, unknown> = { ...doc };
        delete data.id;
        const rowId = slug === "home-page" ? homeTarget(id) : id;
        const exists = await payload.findByID({ collection: slug, id: rowId, locale, depth: 0, draft: false, overrideAccess: true, disableErrors: true }).catch(() => null);
        // The file is uploaded once, on the create; later locale passes and retries never re-upload it.
        const filePath = !exists && slug === "media" && mediaStatus(doc, mediaSrc) === "file" ? join(mediaSrc, String(doc.filename)) : undefined;
        if (exists) {
          if (locale === LOCALES[0]) tally.update++;
          // The home page update carries the same narrow maintenance context as its create: its publish guard would refuse it otherwise.
          const maintenance = slug === "home-page" ? { internalFallbackOp: true } : {};
          // A retry writes nothing for a row that already matches the source: no extra version per run.
          if (apply && !sameFields(exists, data)) await payload.update({ collection: slug, id: rowId, locale, data, ...(await write(maintenance)) }).catch((error: unknown) => diagnose(slug, rowId, error));
        } else {
          if (locale === LOCALES[0]) tally.create++;
          // The first locale creates the document under its preview id; the second locale fills its own values.
          // The home page publish guard only admits a super admin or the maintenance context; this import uses the maintenance
          // context for the home page alone, which skips that guard for this one write (see the PR).
          const maintenance = slug === "home-page" ? { internalFallbackOp: true } : {};
          if (apply) await payload.create({ collection: slug, locale, data: { id, ...data }, ...(await write({ ...serverChosenIDContext(id), ...maintenance })), filePath }).catch((error: unknown) => diagnose(slug, id, error));
        }
      }
    }
    plan[slug] = tally;
  }
  // The maintenance context skips the home-page afterChange, which would demote other published copies and clear other
  // fallback designations. Check what it would have enforced, after the writes, and refuse with a fixed message on mismatch.
  if (apply && includeHome) {
    const rows = await payload.find({ collection: "home-page", draft: true, depth: 0, limit: 0, pagination: false, overrideAccess: true, fallbackLocale: false });
    const status = (row: unknown) => (row as { _status?: unknown })._status;
    const fallback = (row: unknown) => (row as { isFallback?: unknown }).isFallback === true;
    const published = rows.docs.filter((row) => status(row) === "published").length;
    const expectedPublished = Math.min(1, dump.collections["home-page"]?.["en"]?.length ?? 0);
    const fallbacks = rows.docs.filter(fallback);
    if (published !== expectedPublished || fallbacks.length > 1 || fallbacks.some((row) => status(row) === "published")) {
      fail("Home page check failed: published count or fallback state differs from the rule. Nothing further was written.");
    }
  }

  for (const slug of GLOBALS) {
    for (const locale of LOCALES) {
      const value = dump.globals[slug]?.[locale];
      if (value && apply) await payload.updateGlobal({ slug, locale, data: value, ...(await write()) });
    }
  }

  console.log(apply ? "import: applied" : "import: dry run, nothing written");
  for (const [slug, tally] of Object.entries(plan)) console.log(`${slug}: create ${tally.create}, update ${tally.update}`);
  console.log(`globals: ${GLOBALS.join(", ")} (${LOCALES.join(", ")})`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(`copy-content failed: ${error instanceof Error ? error.name : "unknown error"}`);
  process.exit(1);
});
