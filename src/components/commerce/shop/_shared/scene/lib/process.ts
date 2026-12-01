// The bundle's `process` shim (50461), read as `.default.env`.
// Plan and status: docs/stripe-port/PLAN.md.
const shim = (globalThis as { process?: { env: Record<string, string | undefined> } }).process ?? { env: {} };
export default shim;
