import { APIError, NotFound, type BasePayload } from "payload";
import { BETTER_AUTH_CONTEXT_KEY } from "payload-auth/better-auth/adapter";

const operations = ["create", "find", "findByID", "update", "delete", "count"] as const;
type LocalOperation = (options: { context?: Record<string, unknown> }) => Promise<unknown>;

/** The installed adapter logs Local API errors before rethrowing. Strip details at its Local API boundary. */
export function guardAuthLocalOperations(payload: BasePayload): void {
  for (const operation of operations) {
    const original = payload[operation] as LocalOperation;
    const guarded: LocalOperation = async (options) => {
      if (!options.context?.[BETTER_AUTH_CONTEXT_KEY]) return original.call(payload, options);
      try {
        return await original.call(payload, options);
      } catch (error) {
        // The adapter relies on status 404 for missing records and concurrent consumption.
        if (error instanceof APIError && error.status === 404) throw new NotFound();
        throw new Error("Auth storage operation failed.");
      }
    };
    Object.defineProperty(payload, operation, { value: guarded, writable: true, configurable: true });
  }
}
