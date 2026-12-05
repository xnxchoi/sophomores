/**
 * Copies Sophomores content from the preview database to the fresh production database: globals, pages, shop catalogue
 * (products, variants, variant types and options, commerce publication), posts, events and commerce events.
 * Not copied: users, carts, orders, transactions, addresses, key-grant or wallet tables, sign-ups, and any other member data.
 *
 * Two runs, one database URI each (the Payload config reads DATABASE_URI once when it loads):
 *
 *   export  (on the preview database; reads only; writes the content file, prints counts)
 *     DATABASE_URI=<preview> node --import tsx scripts/copy-content.ts export --out <file>
 *
 *   import  (on the production database; dry run unless --apply; prints counts only)
 *     DATABASE_URI=<production> node --import tsx scripts/copy-content.ts import --in <file>            # dry run
 *     DATABASE_URI=<production> node --import tsx scripts/copy-content.ts import --in <file> --apply    # write
 *
 * Idempotent: a document is created with its preview id when that id is absent, and updated in place when present.
 * Nothing secret or personal is printed: only collection names, counts and create/update tallies.
 * Media files are not copied here: the media documents are copied, the files are a separate step.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

type Mode = "export" | "import";
type Dump = {
  version: 1;
  exportedAt: string;
  globals: Record<string, unknown>;
  collections: Record<string, Record<string, unknown>[]>;
};

// Globals copied as a whole: business info (with the policy pages), the commerce publication, help, site editorial, bank transfer settings.
const GLOBALS = ["business-info", "commerce-publication", "help-content", "site-editorial", "bank-transfer-settings"] as const;
// Collections copied by id, including the plugin-owned catalogue collections.
const COLLECTIONS = ["home-page", "posts", "events", "commerce-events", "media", "products", "variants", "variantTypes", "variantOptions"] as const;
// Preview hostnames that must not reach production content. Counted and reported, never rewritten.
const PREVIEW_HOST = /https?:\/\/(shop\.)?preview\.sophomores\.co/g;

function argValue(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main() {
  const mode = process.argv[2] as Mode | undefined;
  if (mode !== "export" && mode !== "import") throw new Error("Pass export or import as the first argument.");
  const apply = process.argv.includes("--apply");
  if (mode === "export" && apply) throw new Error("--apply applies to import only.");
  if (!process.env.DATABASE_URI) throw new Error("DATABASE_URI is not set.");

  const { getPayload } = await import("payload");
  const config = await (await import("../src/payload.config")).default;
  const payload = await getPayload({ config });

  if (mode === "export") {
    const out = argValue("--out");
    if (!out) throw new Error("export needs --out <file>.");
    const dump: Dump = { version: 1, exportedAt: new Date().toISOString(), globals: {}, collections: {} };
    for (const slug of GLOBALS) {
      dump.globals[slug] = await payload.findGlobal({ slug, depth: 0, draft: true });
    }
    const counts: Record<string, number> = {};
    for (const slug of COLLECTIONS) {
      const { docs } = await payload.find({ collection: slug, depth: 0, limit: 0, pagination: false, draft: true });
      dump.collections[slug] = docs as unknown as Record<string, unknown>[];
      counts[slug] = docs.length;
    }
    const target = resolve(out);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, JSON.stringify(dump));

    // Media: only filenames that exist on this host's media directory go into the manifest. Rows without a file are counted.
    const mediaDir = resolve(process.env.MEDIA_DIR ?? "media");
    const mediaDocs = dump.collections["media"] ?? [];
    const carried = mediaDocs
      .map((doc) => (doc as { filename?: unknown }).filename)
      .filter((name): name is string => typeof name === "string" && name.length > 0 && existsSync(join(mediaDir, name)));
    const manifest = join(dirname(target), "media-manifest.txt");
    writeFileSync(manifest, carried.map((name) => `${name}\n`).join(""));

    // Preview hostnames inside the content, by kind. Counts only.
    const text = JSON.stringify(dump);
    const hostHits = [...text.matchAll(PREVIEW_HOST)].length;

    console.log(`export: wrote ${target}`);
    console.log(`globals: ${GLOBALS.join(", ")}`);
    console.log(`collections: ${Object.entries(counts).map(([slug, n]) => `${slug}=${n}`).join(" ")}`);
    console.log(`media rows: ${mediaDocs.length}; files on disk: ${carried.length}; rows without a file: ${mediaDocs.length - carried.length}`);
    console.log(`manifest: ${manifest}`);
    console.log(`preview hostnames in content: ${hostHits} (report-only; rewrite or fix before go-live)`);
    process.exit(0);
  }

  const input = argValue("--in");
  if (!input) throw new Error("import needs --in <file>.");
  const dump = JSON.parse(readFileSync(resolve(input), "utf8")) as Dump;
  if (dump.version !== 1) throw new Error("Unknown content file version.");

  const plan: Record<string, { create: number; update: number }> = {};
  for (const slug of COLLECTIONS) {
    const tally = { create: 0, update: 0 };
    for (const doc of dump.collections[slug] ?? []) {
      const { id, ...data } = doc as { id: string } & Record<string, unknown>;
      const exists = await payload.findByID({ collection: slug, id, depth: 0, draft: true, disableErrors: true }).catch(() => null);
      if (exists) {
        tally.update++;
        if (apply) await payload.update({ collection: slug, id, data, depth: 0, draft: true, overrideAccess: true });
      } else {
        tally.create++;
        if (apply) await payload.create({ collection: slug, data: { id, ...data }, depth: 0, draft: true, overrideAccess: true });
      }
    }
    plan[slug] = tally;
  }
  for (const slug of GLOBALS) {
    const value = dump.globals[slug];
    if (value === undefined) continue;
    if (apply) await payload.updateGlobal({ slug, data: value as Record<string, unknown>, depth: 0, draft: true, overrideAccess: true });
  }

  console.log(apply ? "import: applied" : "import: dry run, nothing written");
  for (const [slug, tally] of Object.entries(plan)) console.log(`${slug}: create ${tally.create}, update ${tally.update}`);
  console.log(`globals: ${GLOBALS.filter((slug) => dump.globals[slug] !== undefined).join(", ")}`);
  process.exit(0);
}

main().catch((error: unknown) => {
  // Print the message only; never the connection string or document contents.
  console.error(error instanceof Error ? error.message : "copy-content failed");
  process.exit(1);
});
