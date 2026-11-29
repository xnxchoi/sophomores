import type { Pool, PoolClient } from "pg";
import type { Challenge, OtpStore } from "./otp-core";

/**
 * The phone codes' own Postgres schema, outside Payload (Courtney, 29 Nov: the same pattern as phone_verification).
 * Created on first use under an advisory lock; every step below is a single atomic statement or transaction.
 */
const MIGRATION = `
CREATE SCHEMA IF NOT EXISTS pre_launch_otp;
CREATE TABLE IF NOT EXISTS pre_launch_otp.challenges (
  id text PRIMARY KEY,
  phone_hash text NOT NULL,
  code_hash text NOT NULL,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  retired boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  proof_hash text UNIQUE,
  consumed_at timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS pre_launch_otp_phone_idx ON pre_launch_otp.challenges(phone_hash, created_at DESC);
CREATE TABLE IF NOT EXISTS pre_launch_otp.rate_limits (
  key_hash text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts >= 0),
  expires_at timestamptz NOT NULL
);`;

export function createPgOtpStore(pool: Pick<Pool, "connect" | "query">): OtpStore {
  let ready: Promise<void> | null = null;
  const migrate = () => (ready ??= transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended('pre-launch-otp-migration',0))");
    await client.query(MIGRATION);
  }).catch((error) => { ready = null; throw error; }));
  async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await work(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
  return {
    async hit(key, cap, windowMs, now) {
      await migrate();
      const cutoff = new Date(now.getTime() - windowMs);
      const { rows } = await pool.query<{ attempts: number }>(
        `INSERT INTO pre_launch_otp.rate_limits (key_hash, window_started_at, attempts, expires_at) VALUES ($1, $2, 1, $3)
         ON CONFLICT (key_hash) DO UPDATE SET
           attempts = CASE WHEN pre_launch_otp.rate_limits.window_started_at <= $4 THEN 1 ELSE pre_launch_otp.rate_limits.attempts + 1 END,
           window_started_at = CASE WHEN pre_launch_otp.rate_limits.window_started_at <= $4 THEN $2 ELSE pre_launch_otp.rate_limits.window_started_at END,
           expires_at = CASE WHEN pre_launch_otp.rate_limits.window_started_at <= $4 THEN $3 ELSE pre_launch_otp.rate_limits.expires_at END
         RETURNING attempts`,
        [key, now, new Date(now.getTime() + windowMs), cutoff]);
      return (rows[0]?.attempts ?? cap + 1) <= cap;
    },
    async latestCreatedAt(phoneHash) {
      await migrate();
      const { rows } = await pool.query<{ created_at: Date }>(
        "SELECT created_at FROM pre_launch_otp.challenges WHERE phone_hash = $1 ORDER BY created_at DESC LIMIT 1", [phoneHash]);
      return rows[0]?.created_at ?? null;
    },
    async insert(challenge) {
      await migrate();
      await transaction(async (client) => {
        await client.query("UPDATE pre_launch_otp.challenges SET retired = true WHERE phone_hash = $1 AND NOT retired AND verified_at IS NULL",
          [challenge.phoneHash]);
        await client.query(
          "INSERT INTO pre_launch_otp.challenges (id, phone_hash, code_hash, created_at, expires_at) VALUES ($1, $2, $3, $4, $5)",
          [challenge.id, challenge.phoneHash, challenge.codeHash, challenge.createdAt, challenge.expiresAt]);
        // Old rows go: nothing here is useful after a day.
        await client.query(`DELETE FROM pre_launch_otp.challenges WHERE id IN (SELECT id FROM pre_launch_otp.challenges
          WHERE created_at < $1 LIMIT 500)`, [new Date(challenge.createdAt.getTime() - 24 * 60 * 60 * 1000)]);
        await client.query(`DELETE FROM pre_launch_otp.rate_limits WHERE key_hash IN (SELECT key_hash FROM pre_launch_otp.rate_limits
          WHERE expires_at < $1 LIMIT 500)`, [challenge.createdAt]);
      });
    },
    async attempt(phoneHash, maxAttempts, now): Promise<Challenge | "none" | "expired" | "too-many"> {
      await migrate();
      const { rows } = await pool.query<{ id: string; code_hash: string; expires_at: Date; attempts: number }>(
        `WITH target AS (
           SELECT id FROM pre_launch_otp.challenges WHERE phone_hash = $1 AND NOT retired AND verified_at IS NULL
           ORDER BY created_at DESC LIMIT 1 FOR UPDATE)
         UPDATE pre_launch_otp.challenges c SET attempts = c.attempts + 1 FROM target
         WHERE c.id = target.id AND c.expires_at > $3 AND c.attempts < $2
         RETURNING c.id, c.code_hash, c.expires_at, c.attempts`, [phoneHash, maxAttempts, now]);
      if (rows[0]) return { id: rows[0].id, codeHash: rows[0].code_hash, expiresAt: rows[0].expires_at, attempts: rows[0].attempts };
      const latest = await pool.query<{ expires_at: Date; attempts: number }>(
        `SELECT expires_at, attempts FROM pre_launch_otp.challenges WHERE phone_hash = $1 AND NOT retired AND verified_at IS NULL
         ORDER BY created_at DESC LIMIT 1`, [phoneHash]);
      const row = latest.rows[0];
      if (!row) return "none";
      return row.expires_at.getTime() <= now.getTime() ? "expired" : "too-many";
    },
    async markVerified(id, proofHash, now) {
      await migrate();
      const { rowCount } = await pool.query(
        "UPDATE pre_launch_otp.challenges SET verified_at = $3, proof_hash = $2 WHERE id = $1 AND verified_at IS NULL AND NOT retired",
        [id, proofHash, now]);
      return rowCount === 1;
    },
    async consume(proofHash, phoneHash, now, maxAgeMs) {
      await migrate();
      const { rowCount } = await pool.query(
        `UPDATE pre_launch_otp.challenges SET consumed_at = $3 WHERE proof_hash = $1 AND phone_hash = $2 AND consumed_at IS NULL
         AND verified_at > $4`, [proofHash, phoneHash, now, new Date(now.getTime() - maxAgeMs)]);
      return rowCount === 1;
    }
  };
}
