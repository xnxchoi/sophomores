// Seeds the five launch editions into the live shop (owner, 29 Nov: "add the 3"; 30 Nov: privée and sur mesure). A rerun
// on a shop that already has the first three creates only the two new ones; scripts/production/edition-seed.ts
// holds the records and the rules. Maintenance runs it after the content import, from the deployed app's own working
// directory (media is stored on its local disk), with the deployment's own env, inside the resource guard. Nothing
// secret is printed.
//
//   node --import tsx scripts/seed-production-editions.ts --dry-run --sale-starts=<instant> [--claim-cutoff=<instant>] [--image=<mediaID>]
//   node --import tsx scripts/seed-production-editions.ts --apply   --sale-starts=<instant> [--claim-cutoff=<instant>] [--image=<mediaID>]
//
// --dry-run reads only, on a read-only connection, and prints every record it would create (the five editions, the
// launch event the bundles link to and the shared placeholder cover), what already exists, any drift from staff edits,
// and the owner items. --apply writes the same plan, then reads back every edition's published offer; it exits 0 only
// when every one matches the current edition rule (status "complete"), and 2 when one needs attention.
// The launch instant is passed, never read from the clock, so a dry run and its apply write the same records; the sale
// ends at doors. --claim-cutoff is the owner-approved guest claim cutoff: only with it is the launch event approved for
// publication, which bundle reservations require. --image uses an existing media document instead of the cover.

const instant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?(Z|[+-]\d{2}:\d{2})$/;

function parse(argv: string[]) {
  const [mode, ...rest] = argv;
  if (mode !== "--dry-run" && mode !== "--apply") throw new Error("Pass --dry-run or --apply first.");
  const options: Record<string, string> = {};
  for (const argument of rest) {
    const match = /^--(image|sale-starts|claim-cutoff)=(.+)$/.exec(argument);
    if (!match || options[match[1]!]) throw new Error(`Unknown or repeated option: ${argument.split("=")[0]}`);
    options[match[1]!] = match[2]!;
  }
  const starts = options["sale-starts"], cutoff = options["claim-cutoff"];
  if (!starts || !instant.test(starts)) throw new Error("Pass --sale-starts=<ISO instant with offset>, e.g. 2026-12-01T10:00:00+09:00.");
  if (cutoff !== undefined && !instant.test(cutoff)) throw new Error("--claim-cutoff must be an ISO instant with offset.");
  return { apply: mode === "--apply", image: options.image, saleStartsAt: new Date(starts).toISOString(),
    claimCutoffAt: cutoff && new Date(cutoff).toISOString() };
}

/** Refuses any configuration that could create, drop or reshape a database, before Payload is opened. */
function refuseUnsafeStartup() {
  const uri = process.env.DATABASE_URI;
  if (!uri) throw new Error("DATABASE_URI is not set.");
  if (process.env.NODE_ENV !== "production") throw new Error("NODE_ENV must be production.");
  if (process.env.PAYLOAD_DROP_DATABASE !== undefined) throw new Error("PAYLOAD_DROP_DATABASE must not be set.");
  let target: URL;
  try { target = new URL(uri); } catch { throw new Error("DATABASE_URI is not a URL."); }
  if (!/^postgres(ql)?:$/.test(target.protocol) || !target.pathname.slice(1)) throw new Error("DATABASE_URI must name a PostgreSQL database.");
  // Connection-string options override the pool's, so they could undo the dry run's read-only session.
  if (target.searchParams.has("options")) throw new Error("DATABASE_URI must not carry connection options.");
}

async function main() {
  const options = parse(process.argv.slice(2));
  refuseUnsafeStartup();
  const [{ createLocalReq, getPayload }, { default: canonical }, { seedProductionEditions }] = await Promise.all([
    import("payload"), import("../src/payload.config"), import("./production/edition-seed"),
  ]);
  const config = await canonical;
  // Opened without connecting, so the adapter is checked and fenced before it touches the database.
  const payload = await getPayload({ config: { ...config, typescript: { ...config.typescript, autoGenerate: false } },
    disableDBConnect: true, disableOnInit: true });
  try {
    const db = payload.db as typeof payload.db & { push?: boolean; disableCreateDatabase?: boolean; readReplicaOptions?: unknown;
      poolOptions: Record<string, unknown>; connect?: () => Promise<void> };
    const replicas = db.readReplicaOptions;
    if (db.name !== "postgres" || db.push !== false || !db.connect
      || (replicas !== undefined && !(Array.isArray(replicas) && replicas.length === 0))) {
      throw new Error("the database adapter could push schema or use another target.");
    }
    // Never create a missing database: a wrong target fails instead.
    db.disableCreateDatabase = true;
    if (!options.apply) db.poolOptions = { ...db.poolOptions, options: "-c default_transaction_read_only=on" };
    await db.connect();
    if (!options.apply) {
      const { rows } = await (Reflect.get(db, "pool") as { query: (sql: string) => Promise<{ rows: { read_only: string }[] }> })
        .query("SHOW default_transaction_read_only");
      if (Object.values(rows[0] ?? {})[0] !== "on") throw new Error("the dry run's connection is not read-only.");
    }
    const req = await createLocalReq({}, payload);
    const report = await seedProductionEditions(req, options);
    console.log(JSON.stringify(report, null, 2));
    if (!report.applied) console.log("Dry run on a read-only connection: nothing was written.");
    else if (report.status === "complete") console.log("Editions seeded; every published offer above matches the current edition rule.");
    else {
      console.log("Applied, but an edition needs attention: see each edition's problem and drift above.");
      process.exitCode = 2;
    }
  } finally {
    await payload.destroy();
  }
}

main().then(() => process.exit(process.exitCode ?? 0), (error: unknown) => {
  console.error("Edition seed stopped:", error instanceof Error ? error.message : "unknown error");
  process.exit(1);
});
