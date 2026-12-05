/**
 * Copies Sophomores content from the preview database to the fresh production database: globals, pages, shop catalogue
 * (media, variant types and options, products, variants, editions, events, commerce events), posts and the home page.
 * Not copied: users, admins, accounts, sessions, carts, orders, transactions, addresses, key-grant or wallet tables,
 * sign-ups, API keys, and any other member data.
 *
 * Two runs, one database URI each (the Payload config reads DATABASE_URI once when it loads):
 *
 *   export  (on the preview database; reads published content only; writes a private content file and media manifest)
 *     DATABASE_URI=<preview> MEDIA_DIR=<preview media dir> node --import tsx scripts/copy-content.ts export --out <file>
 *
 *   import  (on the production database; dry run unless --apply)
 *     DATABASE_URI=<production> MEDIA_DIR=<production media dir> node --import tsx scripts/copy-content.ts import \
 *       --in <file> --expect-db <production database name> [--as-email <super admin email> --apply]
 *
 * Import order follows the dependencies: media, variant types, variant options, products, variants, events, commerce
 * events, home page, posts, then the globals. Documents keep their preview ids, so relationships stay valid.
 * Media rows are created from the files in MEDIA_DIR (uploads need a file); rows without a file on this host are skipped and counted.
 * Writes run as the named super admin, so the same hooks and access rules apply as for an admin edit.
 * Diagnostics are fixed strings: no connection strings, document contents or raw error messages are printed.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { serverChosenIDContext } from "../src/payload/server-chosen-ids";

type Mode = "export" | "import";
type Doc = Record<string, unknown> & { id: string };
type Dump = {
  version: 2;
  exportedAt: string;
  database: string;
  globals: Record<string, Record<string, unknown>>;
  collections: Record<string, Doc[]>;
};

const GLOBALS = ["business-info", "commerce-publication", "help-content", "site-editorial", "bank-transfer-settings"] as const;
// Dependency order: a document is imported only after the documents it points to.
const COLLECTIONS = ["media", "variantTypes", "variantOptions", "products", "variants", "events", "commerce-events", "home-page", "posts"] as const;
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

function databaseName(uri: string): string {
  try {
    return new URL(uri).pathname.slice(1);
  } catch {
    return "";
  }
}

async function main() {
  const mode = process.argv[2] as Mode | undefined;
  if (mode !== "export" && mode !== "import") fail("Pass export or import as the first argument.");
  const uri = process.env.DATABASE_URI;
  if (!uri) fail("DATABASE_URI is not set.");
  const mediaDir = resolve(process.env.MEDIA_DIR ?? "media");

  const { getPayload } = await import("payload");
  const config = await (await import("../src/payload.config")).default;
  const payload = await getPayload({ config });

  if (mode === "export") {
    const out = argValue("--out");
    if (!out) fail("export needs --out <file>.");
    const target = resolve(out);
    const dump: Dump = { version: 2, exportedAt: new Date().toISOString(), database: databaseName(uri), globals: {}, collections: {} };
    // Published state only (draft: false): what visitors see now. Unpublished drafts are not copied.
    for (const slug of GLOBALS) {
      dump.globals[slug] = (await payload.findGlobal({ slug, depth: 0, draft: false })) as unknown as Record<string, unknown>;
    }
    const counts: Record<string, number> = {};
    for (const slug of COLLECTIONS) {
      const { docs } = await payload.find({ collection: slug, depth: 0, limit: 0, pagination: false, draft: false, overrideAccess: true });
      dump.collections[slug] = docs as unknown as Doc[];
      counts[slug] = docs.length;
    }
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(dump), { mode: 0o600 });

    // Media manifest: only filenames present in MEDIA_DIR on this host.
    const mediaDocs = dump.collections["media"] ?? [];
    const carried = mediaDocs
      .map((doc) => doc.filename)
      .filter((name): name is string => typeof name === "string" && name.length > 0 && existsSync(join(mediaDir, name)));
    const manifest = join(dirname(target), "media-manifest.txt");
    writeFileSync(manifest, carried.map((name) => `${name}\n`).join(""), { mode: 0o600 });

    const hostHits = [...JSON.stringify(dump).matchAll(PREVIEW_HOST)].length;
    console.log(`export: wrote content file (${Object.keys(counts).length} collections, ${GLOBALS.length} globals)`);
    console.log(`collections: ${Object.entries(counts).map(([slug, n]) => `${slug}=${n}`).join(" ")}`);
    console.log(`media rows: ${mediaDocs.length}; files on this host: ${carried.length}; rows without a file: ${mediaDocs.length - carried.length}`);
    console.log("manifest written with the files to copy");
    console.log(`preview hostnames in content: ${hostHits} (report only)`);
    process.exit(0);
  }

  const input = argValue("--in");
  if (!input) fail("import needs --in <file>.");
  const expectDb = argValue("--expect-db");
  if (!expectDb || expectDb !== databaseName(uri)) fail("--expect-db must name the database in DATABASE_URI.");
  const apply = process.argv.includes("--apply");

  const dump = JSON.parse(readFileSync(resolve(input), "utf8")) as Dump;
  if (dump.version !== 2) fail("Unknown content file version.");

  // Writes run as a named super admin, so hooks and access rules apply as for an admin edit.
  let user: Record<string, unknown> | undefined;
  if (apply) {
    const email = argValue("--as-email");
    if (!email) fail("--apply needs --as-email <super admin email>.");
    const { docs } = await payload.find({ collection: "admins", where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true });
    if (!docs[0]) fail("No admin account matches --as-email.");
    user = docs[0] as unknown as Record<string, unknown>;
  }
  const writeOptions = { depth: 0, draft: false, overrideAccess: false, user } as const;

  // A media row without its file would leave dependent documents pointing at nothing: stop before any write.
  const missingMedia = (dump.collections["media"] ?? []).filter((doc) => {
    const name = typeof doc.filename === "string" ? doc.filename : "";
    return !name || !existsSync(join(mediaDir, name));
  }).length;
  if (missingMedia > 0) fail(`Plan stopped: ${missingMedia} media rows have no file in MEDIA_DIR. Copy the files first.`);

  const plan: Record<string, { create: number; update: number; skipped: number }> = {};
  for (const slug of COLLECTIONS) {
    const tally = { create: 0, update: 0, skipped: 0 };
    for (const doc of dump.collections[slug] ?? []) {
      const { id, ...data } = doc;
      let filePath: string | undefined;
      if (slug === "media") {
        const name = typeof data.filename === "string" ? data.filename : "";
        filePath = name && existsSync(join(mediaDir, name)) ? join(mediaDir, name) : undefined;
        if (!filePath) {
          tally.skipped++;
          continue;
        }
      }
      const existing = await payload.findByID({ collection: slug, id, depth: 0, draft: false, overrideAccess: true, disableErrors: true }).catch(() => null);
      if (existing) {
        tally.update++;
        if (apply) await payload.update({ collection: slug, id, data, ...writeOptions, filePath });
      } else {
        tally.create++;
        // Server-chosen id: the id is kept only for this create, via the context serverChosenIDsPlugin checks.
        if (apply) await payload.create({ collection: slug, data: { id, ...data }, ...writeOptions, filePath, context: serverChosenIDContext(id) });
      }
    }
    plan[slug] = tally;
  }
  for (const slug of GLOBALS) {
    const value = dump.globals[slug];
    if (value === undefined) continue;
    if (apply) await payload.updateGlobal({ slug, data: value, ...writeOptions });
  }

  console.log(apply ? "import: applied" : "import: dry run, nothing written");
  for (const [slug, tally] of Object.entries(plan)) {
    console.log(`${slug}: create ${tally.create}, update ${tally.update}, missing file ${tally.skipped}`);
  }
  console.log(`globals: ${GLOBALS.join(", ")}`);
  process.exit(0);
}

main().catch((error: unknown) => {
  console.error(`copy-content failed: ${error instanceof Error ? error.name : "unknown error"}`);
  process.exit(1);
});
