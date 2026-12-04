import type { Payload } from "payload";

export type Row = Record<string, unknown> & { id: string };

/**
 * Provider-free payload model for the worker; not PostgreSQL evidence. Its
 * advisory locks exclude nothing: `events` only records which keys were locked
 * and when transactions ended, and `onLock` lets a test fail a lock.
 */
export function fakePayload(intents: Row[], admissions: Row[] = [{ id: "adm", status: "available" }],
  transactions: Row[] = [{ id: "payment", order: "order", status: "succeeded" }]) {
  const rows: Record<string, Row[]> = {
    "commerce-key-grant-intents": intents.map(intent => ({ order: "order", payment: "payment", ...intent })),
    "commerce-admissions": admissions.map(admission => ({ order: "order", transaction: "payment", ...admission })),
    orders: [{ id: "order", status: "processing", paymentMode: "live", paymentMethod: "card", paymentProvider: "toss", paymentChannel: "live_gck_FAKEONLY001" }],
    transactions: transactions.map(payment => ({
      paymentMethod: "toss", checkoutMethod: "card", toss: { paymentMode: "live", clientKey: "live_gck_FAKEONLY001" }, ...payment,
    })),
    // The seat sweep's durable cursor (seat-release.ts) lives in the reconciliation ledger.
    "commerce-reconciliations": [],
  };
  const events: string[] = [];
  const hooks: { onLock?: (key: string) => void | Promise<void> } = {};
  const lockKey = (query: { queryChunks?: unknown[] }) => String(query.queryChunks?.find((chunk) => typeof chunk === "string") ?? "").replace(/^commerce:/, "");
  const sessions: Record<string, { db: { execute: (query: { queryChunks?: unknown[] }) => Promise<void> } }> = {};
  let sequence = 0;
  const matches = (doc: Row, where: Record<string, unknown>): boolean => Array.isArray(where.and)
    ? where.and.every((part) => matches(doc, part as Record<string, unknown>))
    : Array.isArray(where.or) ? where.or.some((part) => matches(doc, part as Record<string, unknown>))
    : Object.entries(where).every(([field, condition]) => {
      if (field === "or") return (condition as Record<string, unknown>[]).some((part) => matches(doc, part));
      const actual = field.split(".").reduce<unknown>((node, key) => node && typeof node === "object" ? Reflect.get(node, key) : undefined, doc);
      const filter = condition as { equals?: unknown; in?: unknown[]; not_in?: unknown[]; exists?: boolean; not_equals?: unknown; greater_than?: string; less_than_equal?: string };
      if ("not_equals" in filter) return actual !== filter.not_equals;
      if (filter.greater_than !== undefined) return actual != null && String(actual) > filter.greater_than;
      if (filter.exists !== undefined) return (actual != null) === filter.exists;
      // SQL semantics: NULL is never NOT IN a list.
      if (filter.not_in) return doc[field] != null && !filter.not_in.includes(doc[field]);
      if (filter.less_than_equal !== undefined) return doc[field] != null && String(doc[field]) <= filter.less_than_equal;
      return filter.in ? filter.in.includes(actual) : actual === filter.equals;
    });
  const payload = {
    db: { name: "postgres", sessions,
      beginTransaction: async () => {
        const id = `tx-${++sequence}`;
        sessions[id] = { db: { execute: async (query) => { const key = lockKey(query); events.push(`lock:${key}@${id}`); await hooks.onLock?.(key); } } };
        return id;
      },
      commitTransaction: async (id: string) => { events.push(`commit:${id}`); delete sessions[id]; },
      rollbackTransaction: async (id: string) => { events.push(`rollback:${id}`); delete sessions[id]; } },
    find: async ({ collection, where, limit, page = 1, sort }: { collection: string; where: Record<string, unknown>; limit: number; page?: number; sort?: string }) => {
      const all = rows[collection].filter((doc) => matches(doc, where));
      if (sort) all.sort((x, y) => String(x[sort] ?? "").localeCompare(String(y[sort] ?? "")));
      const docs = all.slice((page - 1) * limit, page * limit);
      return { docs: structuredClone(docs), totalDocs: all.length, hasNextPage: page * limit < all.length };
    },
    findByID: async ({ collection, id }: { collection: string; id: string }) => structuredClone(rows[collection].find((doc) => doc.id === id)!),
    create: async ({ collection, data }: { collection: string; data: Record<string, unknown> }) => {
      const doc = { id: `${collection}-${++sequence}`, ...data } as Row;
      rows[collection].push(doc);
      return structuredClone(doc);
    },
    update: async ({ collection, id, data }: { collection: string; id: string; data: Row }) => {
      const doc = rows[collection].find((entry) => entry.id === id)!;
      Object.assign(doc, data);
      return structuredClone(doc);
    },
  } as unknown as Payload;
  return { payload, rows, events, hooks };
}
