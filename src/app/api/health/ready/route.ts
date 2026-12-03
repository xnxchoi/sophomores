// Readiness probe for the VPS swap (deployment/ops/deploy-swap.sh): this build can reach its database, and every migration
// this build ships (src/payload/migrations) is applied there. Migrations applied beyond that set (a database migrated
// ahead of an older image) do not block it: migrations are additive. The swap requires 200 from the candidate before it
// moves the alias, so an image deployed onto an unmigrated database is rolled back instead of serving.
//
// It answers only {ok, release}: 200 ready, 503 not ready. Why it is not ready (database unreachable, or which shipped
// migrations are missing) goes to the server log only, never into the response. src/proxy.ts lets exactly this GET/HEAD
// through the preview gate, like /api/health (liveness, no database).
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import { getPayload } from "@/payload";
import { migrations } from "@/payload/migrations";

export const dynamic = "force-dynamic";

const SHIPPED = migrations.map((migration) => migration.name);
const TIMEOUT_MS = 3000;

function answer(ok: boolean) {
  const release = process.env.SOPHOMORES_RELEASE_ID ?? "unknown";
  return Response.json({ ok, release }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}

async function withTimeout<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      work,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("readiness timeout")), TIMEOUT_MS);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  let applied: Set<string>;
  try {
    applied = await withTimeout(
      (async () => {
        const payload = await getPayload();
        await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`SELECT 1`);
        const rows = await payload.find({
          collection: "payload-migrations",
          select: { name: true },
          depth: 0,
          pagination: false,
          overrideAccess: true
        });
        return new Set(rows.docs.flatMap((doc) => (doc.name ? [doc.name] : [])));
      })()
    );
  } catch (error) {
    console.error(JSON.stringify({ event: "readiness_failed", reason: "database_unreachable", error: error instanceof Error ? error.message : "unknown" }));
    return answer(false);
  }
  const missing = SHIPPED.filter((name) => !applied.has(name));
  if (missing.length === 0) return answer(true);
  console.error(JSON.stringify({ event: "readiness_failed", reason: "migrations_missing", missing }));
  return answer(false);
}
