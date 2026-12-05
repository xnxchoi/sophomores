import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { tickErrorLine, tickStartupLogger } from "../../../src/lib/commerce/keys/tick-error";

const driverError = Object.assign(new Error("password authentication failed for private-user"), {
  code: "28P01", detail: "private bind value",
});

test("unwraps a PostgreSQL cause without logging the query, parameters, or raw driver text", () => {
  const wrapped = new Error("Failed query: " + "x".repeat(600) + " params: private parameter", { cause: driverError });
  assert.deepEqual(JSON.parse(tickErrorLine(wrapped)), {
    event: "tick_error", code: "28P01", message: "PostgreSQL password authentication failed",
  });
  assert.deepEqual(JSON.parse(tickErrorLine(Object.assign(new Error("private details"), { code: "XX000" }))), {
    event: "tick_error", code: "XX000", message: "PostgreSQL reported an error",
  });
});

test("captures the driver cause Payload drops on startup without forwarding its log arguments", () => {
  let captured = false;
  const logger = tickStartupLogger((diagnostic) => {
    captured = true;
    assert.deepEqual(JSON.parse(tickErrorLine(new Error("Payload flattened the cause"), diagnostic)), {
      event: "tick_error", code: "28P01", message: "PostgreSQL password authentication failed",
    });
  });
  const hook = logger.options.hooks.logMethod;
  const record = { err: driverError, msg: "Error: cannot connect to Postgres." };
  // Payload passes this object to Pino before rethrowing without a cause.
  Reflect.apply(hook, undefined, [[record], () => assert.fail("Raw Payload log forwarded"), 50]);
  assert.equal(captured, true);
});

test("unexpected CLI failure writes a nonempty diagnostic without reaching signer, RPC, or DB", () => {
  const run = spawnSync(process.execPath, ["--import", "tsx", "scripts/key-grant-tick.ts"], {
    encoding: "utf8", timeout: 15_000,
    env: { PATH: process.env.PATH, NODE_ENV: "test", KEY_GRANT_POLYGON_LIVE: "1", PAYLOAD_MIGRATING: "true" },
  });
  assert.equal(run.error, undefined);
  assert.equal(run.status, 1);
  assert.deepEqual(JSON.parse(run.stdout), { outcome: "failure", reason: "unexpected" });
  assert.deepEqual(JSON.parse(run.stderr), {
    event: "tick_error", message: "No safe PostgreSQL detail available",
  });
});
