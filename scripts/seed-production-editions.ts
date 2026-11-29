// Seeds the three launch editions into the live shop (owner, 29 Nov: "add the 3"); scripts/production/edition-seed.ts
// holds the records and the rules. Maintenance runs it after the content import, with the deployment's own env
// (DATABASE_URI, PAYLOAD_SECRET and the rest), inside the resource guard. Nothing secret is printed.
//
//   node --import tsx scripts/seed-production-editions.ts --dry-run --sale-starts=<ISO instant> [--image=<mediaID>]
//   node --import tsx scripts/seed-production-editions.ts --apply   --sale-starts=<ISO instant> [--image=<mediaID>]
//
// --dry-run reads only and prints every record it would create (the three editions, the launch event the bundles link
// to and the shared placeholder cover), what already exists, any other commerce events and the owner items. --apply writes the same plan,
// then reads back each published offer. The launch instant is passed, never read from the clock, so a dry run and its
// apply write the same records; the sale ends at doors. --image uses an existing media document instead of the cover.

function parse(argv: string[]) {
  const [mode, ...rest] = argv;
  if (mode !== "--dry-run" && mode !== "--apply") throw new Error("Pass --dry-run or --apply first.");
  const options: Record<string, string> = {};
  for (const argument of rest) {
    const match = /^--(image|sale-starts)=(.+)$/.exec(argument);
    if (!match || options[match[1]!]) throw new Error(`Unknown or repeated option: ${argument.split("=")[0]}`);
    options[match[1]!] = match[2]!;
  }
  const starts = options["sale-starts"];
  if (!starts || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{3})?)?(Z|[+-]\d{2}:\d{2})$/.test(starts)) {
    throw new Error("Pass --sale-starts=<ISO instant with offset>, e.g. 2026-12-01T10:00:00+09:00.");
  }
  return { apply: mode === "--apply", image: options.image, saleStartsAt: new Date(starts).toISOString() };
}

async function main() {
  const options = parse(process.argv.slice(2));
  if (!process.env.DATABASE_URI) throw new Error("DATABASE_URI is not set.");
  const [{ createLocalReq, getPayload }, { default: canonical }, { seedProductionEditions }] = await Promise.all([
    import("payload"), import("../src/payload.config"), import("./production/edition-seed"),
  ]);
  const config = await canonical;
  const payload = await getPayload({ config: { ...config, typescript: { ...config.typescript, autoGenerate: false } }, disableOnInit: true });
  try {
    // A seed never changes the schema; that is the migrations' job.
    if (payload.db.name !== "postgres" || Reflect.get(payload.db, "push") !== false) throw new Error("the database adapter could push schema.");
    const req = await createLocalReq({}, payload);
    const report = await seedProductionEditions(req, options);
    console.log(JSON.stringify(report, null, 2));
    console.log(report.applied ? "Editions seeded; the offers above are what the shop now reads." : "Dry run: nothing was written.");
  } finally {
    await payload.destroy();
  }
}

main().then(() => process.exit(0), (error: unknown) => {
  console.error("Edition seed stopped:", error instanceof Error ? error.message : "unknown error");
  process.exit(1);
});
