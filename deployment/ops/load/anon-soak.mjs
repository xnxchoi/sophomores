#!/usr/bin/env node
// Anonymous read-only soak for the preview app (coordinator msg 5 Dec: ramp to 50 rps, then 20 rps for 30 minutes;
// anonymous pages only; no credentials, no checkouts, no writes). Built-in fetch only, no installs.
//
// Run on the VPS against the app container's upstream directly, with the preview Host header (see the gate note below):
//   node anon-soak.mjs --base http://172.19.0.10:3000 --host preview.sophomores.co \
//     --paths /shop,/shop/editions,/shop/<product-slug> --ramp-min 5 --peak-rps 50 --hold-rps 20 --hold-min 30
// The report is written once, exclusively, to /var/lib/sophomores-ops/soak/<run-name>.json (mode 0600).
//
// Hard limits (refused at start, not clamped): peak <= 50 rps, hold <= 20 rps, concurrency <= 200, ramp + hold <= 40 min,
// base must be a private IPv4 address or 127.0.0.1 on port 3000 or the given port, paths must match the page allowlist,
// no query strings, GET only, bodies read to at most 64 KiB and then dropped.
// Scheduling uses a monotonic clock and a deadline. A late tick sends at most a few requests, never a catch-up burst.
// Requests beyond the concurrency cap are counted as dropped, never skipped silently. Status codes are counted separately:
// an anonymous document request on preview gets a 307 to the gate before any page renders (src/proxy.ts:207), so a run
// without a gate session measures that redirect, and the report shows the counts.
// System samples (docker stats, PG connections, host memory and disk) run every 30 s; a failed sample is recorded as
// failed, never as zero.

import { execFile } from "node:child_process";
import { mkdirSync, openSync, closeSync, writeSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const LIMITS = { peakRps: 50, holdRps: 20, concurrency: 200, totalMin: 40 };
const REPORT_DIR = "/var/lib/sophomores-ops/soak";
const BODY_CAP = 64 * 1024;
const PAGE_RE = /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+){0,3})?$/;

const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i];
  if (!k?.startsWith("--")) throw new Error("bad argument list");
  args[k.slice(2)] = process.argv[i + 1];
}
const need = (k) => { if (args[k] === undefined) throw new Error(`missing --${k}`); return args[k]; };
const fail = (msg) => { console.log(JSON.stringify({ outcome: "refused", reason: msg })); process.exit(2); };

// --- validation (refuse, never clamp) ---
const base = new URL(need("base"));
const privateIp = /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|127\.0\.0\.1$)/;
if (base.protocol !== "http:" || !privateIp.test(base.hostname) || base.pathname !== "/" || base.search || base.hash) fail("base not an approved private upstream");
const host = need("host");
if (!/^[a-z0-9.-]+\.preview\.sophomores\.co$|^preview\.sophomores\.co$/.test(host)) fail("host not an approved preview host");
const paths = need("paths").split(",").filter(Boolean);
if (paths.length === 0 || paths.length > 10 || paths.some((p) => !PAGE_RE.test(p))) fail("paths outside the page allowlist");
const rampMin = Number(args["ramp-min"] ?? 5), holdMin = Number(args["hold-min"] ?? 30);
const peak = Number(args["peak-rps"] ?? 50), hold = Number(args["hold-rps"] ?? 20);
const cap = Number(args.concurrency ?? 200);
if (!(rampMin >= 0 && holdMin > 0 && rampMin + holdMin <= LIMITS.totalMin)) fail("duration over the limit");
if (!(peak > 0 && peak <= LIMITS.peakRps && hold > 0 && hold <= LIMITS.holdRps)) fail("rate over the limit");
if (!(cap > 0 && cap <= LIMITS.concurrency)) fail("concurrency over the limit");
const runName = args["run-name"] ?? `soak-${new Date().toISOString().replace(/[:.]/g, "")}`;
if (!/^[A-Za-z0-9._-]{1,80}$/.test(runName) || basename(runName) !== runName) fail("bad run name");
const outPath = join(REPORT_DIR, `${runName}.json`);
const pgContainer = args.pg ?? "sophomores-review-pg";

const rampMs = rampMin * 60_000, holdMs = holdMin * 60_000, totalMs = rampMs + holdMs;
const latencies = [];
const statuses = {};
let sent = 0, dropped = 0, networkErrors = 0, inflight = 0, pathIdx = 0;
const samples = [];

function rateAt(t) {
  if (t < rampMs) return peak * (t / rampMs);
  if (t < totalMs) return hold;
  return 0;
}

async function one(path) {
  const started = performance.now();
  inflight++;
  try {
    const res = await fetch(new URL(path, base), {
      headers: { host, accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    let read = 0;
    if (res.body) {
      const reader = res.body.getReader();
      while (read < BODY_CAP) {
        const { done, value } = await reader.read();
        if (done) break;
        read += value.byteLength;
      }
      await reader.cancel().catch(() => {});
    }
    latencies.push(performance.now() - started);
    const key = String(res.status);
    statuses[key] = (statuses[key] ?? 0) + 1;
  } catch {
    networkErrors++;
  } finally {
    inflight--;
  }
}

async function sample() {
  const row = { at: new Date().toISOString() };
  try {
    const { stdout } = await run("docker", ["stats", "--no-stream", "--format", "{{.Name}} {{.CPUPerc}} {{.MemUsage}}"], { timeout: 20_000 });
    row.docker = stdout.trim().split("\n").filter((l) => /^sophomores-review-/.test(l));
  } catch { row.docker = "failed"; }
  try {
    const { stdout } = await run("docker", ["exec", pgContainer, "psql", "-U", "postgres", "-tAc", "select count(*) from pg_stat_activity"], { timeout: 15_000 });
    row.pgConnections = Number(stdout.trim());
  } catch { row.pgConnections = "failed"; }
  try {
    const { stdout } = await run("free", ["-m"], { timeout: 5_000 });
    row.hostMem = stdout.split("\n")[1]?.trim() ?? "failed";
    const df = await run("df", ["-h", "/"], { timeout: 5_000 });
    row.hostDisk = df.stdout.split("\n")[1]?.trim() ?? "failed";
  } catch { row.hostMem = "failed"; }
  samples.push(row);
}

function pct(sorted, p) {
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

const t0 = performance.now();
let last = t0, owed = 0;
const sampler = setInterval(sample, 30_000);
let timer;
await new Promise((resolve) => {
  timer = setInterval(() => {
    const now = performance.now();
    const t = now - t0;
    if (t >= totalMs) { clearInterval(timer); clearInterval(sampler); resolve(); return; }
    const dt = Math.min((now - last) / 1000, 0.2); // a stalled tick adds at most 0.2 s of owed requests
    last = now;
    owed += rateAt(t) * dt;
    let burst = 0;
    while (owed >= 1 && burst < 5) {
      owed -= 1; burst++; sent++;
      if (inflight >= cap) { dropped++; continue; }
      one(paths[pathIdx++ % paths.length]);
    }
    if (owed >= 1) { dropped += Math.floor(owed); owed -= Math.floor(owed); }
  }, 50);
});
while (inflight > 0) await new Promise((r) => setTimeout(r, 200));

latencies.sort((a, b) => a - b);
const summary = {
  host, base: base.origin, paths, rampMin, peakRps: peak, holdRps: hold, holdMin, concurrency: cap,
  sent, completed: latencies.length, dropped, networkErrors, statusCounts: statuses,
  latencyMs: { p50: pct(latencies, 50), p95: pct(latencies, 95), p99: pct(latencies, 99) },
  samples, finishedAt: new Date().toISOString(),
};
const text = JSON.stringify(summary, null, 2) + "\n";
mkdirSync(dirname(outPath), { recursive: true, mode: 0o700 });
const fd = openSync(outPath, "wx", 0o600); // exclusive: refuses an existing report
writeSync(fd, text);
closeSync(fd);
console.log(text);
