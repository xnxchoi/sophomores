import { postgresPoolLimits } from "@/payload/postgres-pool-limits";
import { createHash } from "node:crypto";
import { Pool, type PoolClient } from "pg";
import { bindablePhonePolicies } from "@/lib/member-auth/phone-policies";
import { loadPhoneVerificationConfig } from "@/lib/phone-verification/server/config";
import { receiverHealthDirectory, receiverHealthIsReady } from "@/lib/phone-verification/server/receiver-health";
import { createPhoneProofs, type PhoneProofStore } from "./phone-proof";

type Env = Readonly<Record<string, string | undefined>>;

/**
 * The tokens live in the table the retired SMS codes used (pre_launch_otp.challenges, outside Payload), created on
 * first use under an advisory lock if it is missing. A token row is born verified; code_hash only marks its source.
 * pre_launch_otp.rate_limits is no longer used and is left in place.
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
CREATE INDEX IF NOT EXISTS pre_launch_otp_phone_idx ON pre_launch_otp.challenges(phone_hash, created_at DESC);`;

export function createPgPhoneProofStore(pool: Pick<Pool, "connect" | "query">): PhoneProofStore {
  let ready: Promise<void> | null = null;
  const migrate = () => (ready ??= (async () => {
    const client: PoolClient = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock(hashtextextended('pre-launch-otp-migration',0))");
      await client.query(MIGRATION);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  })().catch((error) => { ready = null; throw error; }));
  return {
    async insert(row) {
      await migrate();
      await pool.query(
        `INSERT INTO pre_launch_otp.challenges (id, phone_hash, code_hash, created_at, expires_at, verified_at, proof_hash)
         VALUES ($1, $2, 'mail-here', $3, $4, $3, $5)`, [row.id, row.phoneHash, row.createdAt, row.expiresAt, row.proofHash]);
      // Old rows go: nothing here is useful after a day.
      await pool.query(`DELETE FROM pre_launch_otp.challenges WHERE id IN (SELECT id FROM pre_launch_otp.challenges
        WHERE created_at < $1 LIMIT 500)`, [new Date(row.createdAt.getTime() - 24 * 60 * 60 * 1000)]);
    },
    async consume(proofHash, phoneHash, now) {
      await migrate();
      const { rowCount } = await pool.query(
        `UPDATE pre_launch_otp.challenges SET consumed_at = $3 WHERE proof_hash = $1 AND phone_hash = $2 AND consumed_at IS NULL
         AND NOT retired AND verified_at IS NOT NULL AND expires_at > $3`, [proofHash, phoneHash, now]);
      return rowCount === 1;
    }
  };
}

let proofs: ReturnType<typeof createPhoneProofs> | null = null;

/** The sign-up's phone tokens, or null without the database and server secret. */
export function preLaunchPhoneProofs(env: Env = process.env) {
  if (!env.DATABASE_URI || !env.PAYLOAD_SECRET) return null;
  if (proofs) return proofs;
  const pool = new Pool({ connectionString: env.DATABASE_URI, max: postgresPoolLimits.preLaunch, connectionTimeoutMillis: 2000, idleTimeoutMillis: 30_000 });
  pool.on("error", () => { console.error("Pre-launch phone token storage connection unavailable."); });
  proofs = createPhoneProofs({
    store: createPgPhoneProofStore(pool),
    // A key of its own, derived from the server secret, so these hashes mean nothing elsewhere.
    secret: createHash("sha256").update(`pre-launch-phone-proof|${env.PAYLOAD_SECRET}`).digest("hex")
  });
  return proofs;
}

/**
 * Whether the sign-up's phone step can work here, decided before the visitor touches it (owner, 29 Nov: unavailable
 * actions are disabled and marked up front): mail-here verification configured, a policy this runtime accepts, token
 * storage, and a live receiver when the mailbox is polled. Production accepts no policy yet, so the step shows as
 * unavailable there.
 */
export async function preLaunchPhoneAvailable(env: Env = process.env): Promise<boolean> {
  try {
    const config = loadPhoneVerificationConfig(env);
    if (!config || bindablePhonePolicies(env).length === 0 || !env.DATABASE_URI || !env.PAYLOAD_SECRET) return false;
    return config.transport !== "zoho-poll" || await receiverHealthIsReady({ config, directory: receiverHealthDirectory(env) });
  } catch {
    return false;
  }
}
