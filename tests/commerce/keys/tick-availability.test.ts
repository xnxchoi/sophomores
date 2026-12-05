import { strict as assert } from "node:assert";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { isTransientDatabaseError, recordTickAvailability, retryTickProbe, tickErrorCause } from "@/lib/commerce/keys/tick-availability";

test("role saturation retries before effects; a permission failure does not retry", async () => {
  let reads = 0;
  const waits: number[] = [];
  const wait = (ms: number) => { waits.push(ms); return Promise.resolve(); };
  const refused = (code: string) => Object.assign(new Error("fixed fixture"), { code });
  assert.equal(await retryTickProbe(async () => {
    if (++reads < 3) throw new Error("wrapped", { cause: refused("53300") });
    return "ready";
  }, isTransientDatabaseError, wait), "ready");
  assert.deepEqual(waits, [2000, 5000]);
  assert.deepEqual(tickErrorCause(new Error("Failed query: private SQL and bind values", {
    cause: Object.assign(new Error("private connection details"), { code: "53300" }),
  })), { code: "53300", message: "PostgreSQL connection limit reached" });
  await assert.rejects(retryTickProbe(async () => { throw refused("42501"); }, isTransientDatabaseError), { code: "42501" });
});

test("only consecutive failed scheduled minutes open the alert, and a good run resets it", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "tick-availability-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const miss = (minute: number) => recordTickAvailability(dir, minute * 60_000, "database_unavailable");
  assert.equal(await miss(10), false);
  assert.equal(await miss(10), false);
  assert.equal(await miss(12), false);
  assert.equal(await miss(13), false);
  assert.equal(await miss(14), true);
  await recordTickAvailability(dir, 15 * 60_000);
  assert.equal(await miss(16), false);
});
