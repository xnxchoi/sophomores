import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { SanitizedConfig } from "payload";

// Run in the release's key-grant image after migrations, with the sealed production app environment.
// node --import tsx scripts/bootstrap-production-super-admin.ts
async function main() {
  if (process.argv.length !== 2 || process.env.PAYLOAD_DROP_DATABASE !== undefined ||
    process.env.PAYLOAD_MIGRATING !== undefined) throw new Error("Invalid bootstrap invocation.");
  const target = new URL(process.env.DATABASE_URI ?? "");
  if (!/^postgres(ql)?:$/.test(target.protocol) || target.pathname.length <= 1 ||
    target.searchParams.has("options")) throw new Error("Invalid bootstrap database.");

  const { createProductionSuperAdmin, productionSuperAdminEmail } = await import("../src/payload/seed/super-admin");
  productionSuperAdminEmail(process.env);
  const [{ getPayload }, { default: canonical }] = await Promise.all([import("payload"), import("../src/payload.config")]);
  const config = await canonical;
  // Do not run startup hooks (which can seed other records) or print driver diagnostics.
  const logger = { options: { level: "silent" } } as SanitizedConfig["logger"];
  const payload = await getPayload({
    config: { ...config, logger, typescript: { ...config.typescript, autoGenerate: false },
      admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } } },
    disableDBConnect: true, disableOnInit: true,
  });
  const db = payload.db as unknown as PostgresAdapter;
  try {
    if (db.name !== "postgres" || db.push !== false || !db.connect || db.readReplicaOptions ||
      db.prodMigrations) throw new Error("Unexpected bootstrap adapter.");
    db.disableCreateDatabase = true;
    db.extensions = {};
    await db.connect();
    return await createProductionSuperAdmin(payload);
  } finally {
    const pool = db.pool;
    try { await payload.destroy(); } finally { await pool?.end(); }
  }
}

void main().then((result) => {
  process.stdout.write(result + "\n");
}, () => {
  process.stderr.write("First super admin bootstrap stopped.\n");
  process.exitCode = 1;
});
