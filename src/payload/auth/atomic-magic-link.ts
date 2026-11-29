import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { BetterAuthPlugin, Verification } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { logAuthFailure } from "@/lib/auth/failure-log";

type VerificationPool = Pick<PostgresAdapter["pool"], "query">;

async function consumeMagicLink(pool: VerificationPool, identifier: string): Promise<Verification | null> {
  // The primary acknowledges the deletion before the endpoint can mint a
  // session. Duplicate identifiers are burned, not accepted.
  const { rows } = await pool.query<Verification & { unexpired: boolean }>(`
    DELETE FROM public.verifications
    WHERE identifier = $1
    RETURNING id, identifier, value, expires_at AS "expiresAt",
      created_at AS "createdAt", updated_at AS "updatedAt",
      expires_at > clock_timestamp() AS unexpired
  `, [identifier]);
  if (rows.length !== 1 || !rows[0].unexpired) return null;
  const { unexpired: _, ...verification } = rows[0];
  return verification;
}

/** Only the magic-link endpoint replaces the Payload adapter's read-then-delete. */
export function atomicMagicLink(getPool: () => VerificationPool): BetterAuthPlugin {
  return {
    id: "atomic-magic-link",
    hooks: {
      before: [{
        matcher: ({ path }) => path === "/magic-link/verify",
        handler: createAuthMiddleware(async ({ context }) => ({
          context: {
            context: {
              internalAdapter: {
                ...context.internalAdapter,
                consumeVerificationValue: async (identifier: string) => {
                  if (!/^magic-link:[A-Za-z0-9_-]{43}$/.test(identifier)) return null;
                  try {
                    return await consumeMagicLink(getPool(), identifier);
                  } catch (error) {
                    logAuthFailure("Magic-link storage is unavailable.", error);
                    throw new APIError("SERVICE_UNAVAILABLE", { message: "Authentication service is unavailable." });
                  }
                }
              }
            }
          }
        }))
      }]
    }
  };
}
