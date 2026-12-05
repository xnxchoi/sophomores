import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { writeSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import type { Config, SanitizedConfig } from "payload";
import type { RpcFileCode } from "../src/lib/commerce/keys/unlock/rpc-check";
import type { editionIPreflight } from "../src/lib/commerce/keys/unlock/edition-i-preflight";

/*
 * One key-grant tick (src/lib/commerce/keys/grant-catch-up.ts): reconcile, replace, dispatch owed keys, then mark
 * refunded keys cancelled once the owner's wallet has cancelled them on chain (no cancel key on this host), then release
 * refunded Unlock event seats whose keys are all invalid. Run it on
 * a schedule on the signer host (deployment/KEY-GRANTS.md). With KEY_GRANT_POLYGON_LIVE off it
 * prints {"outcome":"off"} and exits before loading Payload, a signer or an RPC. It prints one JSON line and never a
 * key, an address book or an error's details. A failure prints {"outcome":"failure","reason":<fixed code>} and exits 1:
 * mode_invalid / allowlist_invalid / allowlist_in_scheduled (the run mode, keyGrantRunScope), rpc_url_in_env,
 * rpc_file_* / rpc_url_not_allowed (the owner-only RPC file), no_budget, edition_config_refused, signer_refused,
 * an Edition I preflight refusal (see deployment/KEY-GRANTS.md), or unexpected (anything else, including the database).
 * The Payload logger is silent here, so a seat-sweep failure shows as seatSweepFailures in that line and as one fixed
 * stderr line, {"event":"seat_sweep_failed","count":n}; the tick still exits 0 and the next tick retries.
 */
const RUN_LOCK = "sphmrs:key-grant-tick:v1";
const startedAt = Date.now();
let scheduled = false;

/** A known, fixed precondition failure: its code is printed, never a message. */
class TickRefusal extends Error {
  constructor(readonly reason: "mode_invalid" | "allowlist_invalid" | "allowlist_in_scheduled" | "rpc_url_in_env" | RpcFileCode | "no_budget" | "edition_config_refused" | "signer_refused" | NonNullable<Awaited<ReturnType<typeof editionIPreflight>>>) { super(reason); }
}

const loadAlerts = () => import("../src/lib/commerce/keys/tick-alerts"); // only after the switch check: off loads nothing
let alertLog: { log: (line: string) => void; settled: () => Promise<unknown> } = { log: (line) => writeSync(2, line + "\n"), settled: async () => {} };

async function tick() {
  const polygon = await import("../src/lib/commerce/keys/unlock/polygon");
  if (!polygon.polygonKeyGrantsLive(process.env)) return { outcome: "off" };
  // The run mode first (VPS plan v4 H1, v5 K4): a first run is limited to its allowlist, and the scheduled timer never
  // inherits one. Refused before Payload, the signer or the RPC load.
  let runScope: ReturnType<typeof polygon.keyGrantRunScope>;
  try { runScope = polygon.keyGrantRunScope(process.env); } catch (error) { throw new TickRefusal(error instanceof polygon.KeyGrantRunModeError ? error.code : "mode_invalid"); }
  scheduled = runScope.mode === "scheduled";
  const alerts = await loadAlerts();
  alertLog = alerts.createTickAlertLog(alerts.alertSpoolDir(), (line) => writeSync(2, line + "\n"));
  if (process.env.PAYLOAD_DROP_DATABASE || process.env.PAYLOAD_MIGRATING) throw new Error("Unexpected database mode");
  // The RPC URL (it carries the provider key) comes only from the owner-only file, through the checked loader; never
  // from the environment or a sourced shell file (Review-A, 25 Nov).
  if (process.env.KEY_GRANT_POLYGON_RPC_URL !== undefined) throw new TickRefusal("rpc_url_in_env");
  const rpcCheck = await import("../src/lib/commerce/keys/unlock/rpc-check");
  let rpc: string;
  try { rpc = await rpcCheck.loadPolygonRpcUrl(); } catch (error) { throw new TickRefusal(error instanceof rpcCheck.RpcFileError ? error.code : "rpc_file_missing"); }
  // Every precondition is checked before Payload or the site config is loaded.
  const { maxCostWei } = await import("../src/lib/commerce/keys/unlock/transactions");
  const budget = maxCostWei(polygon.POLYGON_CHAIN_ID, process.env);
  if (budget === null) throw new TickRefusal("no_budget");
  const edition = await import("../src/lib/commerce/keys/unlock/edition-i-preflight");
  if (!edition.editionIRunnerConfigured(process.env)) throw new TickRefusal("edition_config_refused");
  // The signer next: a missing or wrong key stops the tick before any database work.
  let granter: Awaited<ReturnType<typeof polygon.loadPolygonKeyGranterAccount>>;
  try { granter = await polygon.loadPolygonKeyGranterAccount(); } catch { throw new TickRefusal("signer_refused"); }
  const transport = rpcCheck.polygonRpcTransport(rpc);
  // The preflight is read-only and its transport never retries, so one dropped RPC call used to fail the whole
  // tick and alert. Retry only that outcome, twice with a short wait; every other refusal stands at once.
  let refusal: Awaited<ReturnType<typeof editionIPreflight>> = await edition.editionIPreflight(transport, budget);
  for (const wait of [2_000, 5_000]) {
    if (refusal !== "preflight_rpc_unavailable") break;
    await delay(wait);
    refusal = await edition.editionIPreflight(transport, budget);
  }
  if (refusal) throw new TickRefusal(refusal);
  const [{ default: canonical }, { getPayload }, { createUnlockKeyGrantAdapter }, { runKeyGrantTick }] = await Promise.all([
    import("../src/payload.config"), import("payload"),
    import("../src/lib/commerce/keys/unlock/adapter"), import("../src/lib/commerce/keys/grant-catch-up"),
  ]);
  const grant = createUnlockKeyGrantAdapter({ chainID: polygon.POLYGON_CHAIN_ID, account: granter, transport });
  const config = await canonical;
  const logger = { options: { level: "silent" } } satisfies Config["logger"];
  const payload = await getPayload({
    config: { ...config, typescript: { ...config.typescript, autoGenerate: false }, logger: logger as SanitizedConfig["logger"],
      admin: { ...config.admin, importMap: { ...config.admin.importMap, autoGenerate: false } } },
    disableDBConnect: true, disableOnInit: true,
  });
  const db = payload.db as unknown as PostgresAdapter;
  const { connectKeyJob, isTransientDatabaseError, retryTickProbe } = await import("../src/lib/commerce/keys/tick-availability");
  let pool: PostgresAdapter["pool"] | undefined;
  try {
    const connected = pool = await connectKeyJob(db);
    // One tick at a time across processes and hosts: a session-level advisory lock on its own connection.
    const acquire = () => retryTickProbe(async () => {
      const client = await connected.connect();
      try {
        const { rows } = await client.query("SELECT pg_try_advisory_lock(hashtext($1)) AS ok", [RUN_LOCK]);
        if (rows[0]?.ok !== true) { client.release(); return null; }
      } catch (error) { client.release(true); throw error; }
      // Ending the session releases its lock without a second fallible SQL call.
      return async () => { client.release(true); };
    }, isTransientDatabaseError);
    // Alert lines go to stderr synchronously and into the durable alert spool (KEY_GRANT_ALERT_SPOOL), which the
    // separate mailer delivers; the spool writes finish before the result is printed (Review-A, 25 Nov).
    try { return await runKeyGrantTick({ payload, grant, acquire, log: alertLog.log, ...(runScope.mode === "first-run" ? { scope: runScope.intents } : {}) }); } finally { await alertLog.settled(); }
  } finally {
    try { await payload.destroy(); } finally { await pool?.end(); }
  }
}

async function recordAvailability(failure?: import("../src/lib/commerce/keys/tick-availability").TransientTickReason) {
  if (!scheduled) return;
  const alerts = await loadAlerts();
  const dir = alerts.alertSpoolDir();
  if (!dir) return;
  const { recordTickAvailability } = await import("../src/lib/commerce/keys/tick-availability");
  if (failure && await recordTickAvailability(dir, startedAt, failure)) {
    alerts.reportSpool(await alerts.spoolTickAlert(dir, { kind: "tick_failure", reason: failure }), (line) => writeSync(2, line + "\n"));
  } else if (!failure) await recordTickAvailability(dir, startedAt);
}

async function main() {
  try {
    const result = await tick();
    if (result.outcome === "ran") await recordAvailability();
    writeSync(1, JSON.stringify(result) + "\n");
    return 0;
  } catch (error) {
    const { isTransientDatabaseError, tickErrorCause } = await import("../src/lib/commerce/keys/tick-availability");
    const transient = error instanceof TickRefusal && error.reason === "preflight_rpc_unavailable"
      ? error.reason : isTransientDatabaseError(error) ? "database_unavailable" : undefined;
    if (!(error instanceof TickRefusal)) {
      writeSync(2, JSON.stringify({ event: "tick_error", cause: tickErrorCause(error) }) + "\n");
    }
    if (scheduled && transient) {
      await recordAvailability(transient);
      writeSync(1, JSON.stringify({ outcome: "deferred", reason: transient }) + "\n");
      return 0;
    }
    await recordAvailability();
    const line = JSON.stringify({ outcome: "failure", reason: error instanceof TickRefusal ? error.reason : transient ?? "unexpected" });
    writeSync(1, line + "\n");
    // A failure is also an alert: spooled (when configured) before the process exits.
    try { const alerts = await loadAlerts(); const alert = alerts.tickAlertFromLine(line); const dir = alerts.alertSpoolDir(); if (alert && dir) alerts.reportSpool(await alerts.spoolTickAlert(dir, alert), (text) => writeSync(2, text + "\n")); } catch { writeSync(2, JSON.stringify({ event: "alert_spool_failed" }) + "\n"); }
    return 1;
  }
}
void main().then(code => process.exit(code), () => {
  writeSync(2, '{"event":"tick_reporting_failed"}\n');
  process.exit(1);
});
