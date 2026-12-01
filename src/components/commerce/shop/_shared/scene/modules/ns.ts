// @ts-nocheck -- a converted module's exports read through its hoisted accessor (scripts/stripe-press-port/lazy-exports.js).
// Plan and status: docs/stripe-port/PLAN.md.
export function __ns(get) {
  return new Proxy({}, {
    get: (_target, key) => (typeof key === "string" ? get(key) : undefined),
    has: (_target, key) => typeof key === "string" && get(key) !== undefined,
  });
}
