// Readiness probe for the VPS swap (deployment/ops/deploy-swap.sh): this build can reach its database, and the database
// carries every migration this build ships. 200 only when `SELECT 1` answers and the latest applied Payload migration is
// the newest one in src/payload/migrations or later (a database migrated ahead still serves an older image: migrations
// are additive); otherwise 503 with a fixed reason. The swap requires 200 from the candidate
// before it moves the alias, so an image deployed onto an unmigrated database is rolled back instead of serving.
// Liveness stays at /api/health (no database), which the swap's rollback uses for the previous container.
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import { getPayload } from "@/payload";
import { migrations } from "@/payload/migrations";

export const dynamic = "force-dynamic";

const EXPECTED = migrations.at(-1)?.name ?? null;
const TIMEOUT_MS = 3000;

type Reason = "database_unreachable" | "migrations_behind";

function answer(status: 200 | 503, body: { ok: boolean; reason?: Reason; migration: string | null }) {
  const release = process.env.SOPHOMORES_RELEASE_ID ?? "unknown";
  return Response.json({ ...body, release, expected: EXPECTED }, { status, headers: { "Cache-Control": "no-store" } });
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
  let applied: string | null;
  try {
    applied = await withTimeout(
      (async () => {
        const payload = await getPayload();
        await (payload.db as unknown as PostgresAdapter).drizzle.execute(sql`SELECT 1`);
        const latest = await payload.find({
          collection: "payload-migrations",
          sort: "-name",
          limit: 1,
          depth: 0,
          pagination: false,
          overrideAccess: true
        });
        return latest.docs[0]?.name ?? null;
      })()
    );
  } catch {
    return answer(503, { ok: false, reason: "database_unreachable", migration: null });
  }
  // Names start with a UTC timestamp, so they order as text.
  if (EXPECTED === null || (applied !== null && applied >= EXPECTED)) return answer(200, { ok: true, migration: applied });
  return answer(503, { ok: false, reason: "migrations_behind", migration: applied });
}
