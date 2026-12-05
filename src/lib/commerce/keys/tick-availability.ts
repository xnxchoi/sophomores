import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { postgresPoolLimits } from "@/payload/postgres-pool-limits";

export const transientTickReasons = ["database_unavailable", "preflight_rpc_unavailable"] as const;
export type TransientTickReason = typeof transientTickReasons[number];
export const FAILED_MINUTES = 3;

/** Driver messages can contain bind values and credentials. Report SQLSTATE and its fixed meaning, never raw text. */
export function tickErrorCause(error: unknown) {
  for (let depth = 0; depth < 5 && error instanceof Error; depth++) {
    const { code, cause } = error as Error & { code?: string };
    if (code && /^(?:[0-9][0-9A-Z]{4}|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|EAI_AGAIN)$/.test(code)) {
      return { code, message: ({
        "53300": "PostgreSQL connection limit reached",
        "42501": "PostgreSQL permission denied",
        "57014": "PostgreSQL query cancelled",
        "57P01": "PostgreSQL administrative shutdown",
        "57P03": "PostgreSQL cannot connect now",
        ECONNRESET: "Connection reset", ECONNREFUSED: "Connection refused",
        ETIMEDOUT: "Connection timed out", EPIPE: "Connection closed", EAI_AGAIN: "Temporary DNS failure",
      } as Record<string, string>)[code] ?? "PostgreSQL reported an error" };
    }
    if (!cause) break;
    error = cause;
  }
  if (error instanceof Error && /^(?:timeout exceeded when trying to connect|connection terminated unexpectedly)$/i.test(error.message)) {
    return { message: error.message };
  }
  return { message: error instanceof Error ? "No safe driver detail available" : "Rejection without an Error" };
}

export function isTransientDatabaseError(error: unknown): boolean {
  for (let depth = 0; depth < 5 && error instanceof Error; depth++) {
    const { code, cause } = error as Error & { code?: string };
    if (code && /^(?:08[A-Z0-9]{3}|53300|57P0[123]|ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|EAI_AGAIN)$/.test(code)) return true;
    if (/^(?:timeout exceeded when trying to connect|connection terminated unexpectedly)$/i.test(error.message)) return true;
    error = cause;
  }
  return false;
}

export async function retryTickProbe<T>(probe: () => Promise<T>, retryable: (error: unknown) => boolean,
  wait: (ms: number) => Promise<void> = delay): Promise<T> {
  for (const pause of [2_000, 5_000]) {
    try { return await probe(); }
    catch (error) { if (!retryable(error)) throw error; }
    await wait(pause);
  }
  return probe();
}

export async function connectKeyJob(db: PostgresAdapter) {
  if (db.name !== "postgres" || !db.connect || db.pool || db.push !== false || db.prodMigrations || db.readReplicaOptions?.length ||
      Object.values(db.extensions).some(Boolean)) throw new Error("Unexpected key-job database adapter");
  // Payload's connect may reject this second promise without a reason when it also throws.
  void db.initializing.catch(() => {});
  db.disableCreateDatabase = true;
  const pool = new db.pg.Pool({ ...db.poolOptions, max: postgresPoolLimits.keyJob,
    connectionTimeoutMillis: 5_000, idleTimeoutMillis: 5_000 });
  pool.on("error", () => { /* A lost idle session must not crash the job. */ });
  try {
    // Own the connectivity probe so SQLSTATE survives and Payload never schedules a reconnect.
    await retryTickProbe(() => pool.query("SELECT 1"), isTransientDatabaseError);
    db.pool = pool;
    await db.connect();
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

/** One sample per scheduled start minute. A success or a gap breaks the streak. */
export async function recordTickAvailability(dir: string, at: number, failure?: TransientTickReason) {
  const path = join(dir, "tick-availability.json");
  const minute = Math.floor(at / 60_000);
  if (!failure) { await rm(path, { force: true }); return false; }
  let prior: { minute?: number; count?: number } = {};
  try {
    const raw: unknown = JSON.parse(await readFile(path, "utf8"));
    if (raw && typeof raw === "object") prior = raw;
  } catch (error) { if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
  if (prior.minute === minute) return false;
  const count = prior.minute === minute - 1 && Number.isSafeInteger(prior.count) && (prior.count ?? 0) > 0
    ? Math.min(FAILED_MINUTES, (prior.count ?? 0) + 1) : 1;
  const tmp = join(dir, `.${randomUUID()}.tmp`);
  try {
    await writeFile(tmp, JSON.stringify({ minute, count }), { mode: 0o600, flag: "wx" });
    await rename(tmp, path);
  } finally { await rm(tmp, { force: true }); }
  return count >= FAILED_MINUTES;
}
