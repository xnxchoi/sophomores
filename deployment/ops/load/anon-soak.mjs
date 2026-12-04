#!/usr/bin/env node
// Anonymous read-only soak of the preview app, fixed target (coordinator msg 5 Dec, Review-A round 2).
// Hard-coded: the one-off app container on 127.0.0.1 (no target argument) and the four page routes (no path argument).
// Anonymous pages only; no credentials, no checkouts, no writes. Built-in fetch only.
//
// Shape: ramp to --peak-rps, then --hold-rps for --hold-min. Limits are checked and refused, not clamped:
//   peak <= 50 rps, hold <= 20 rps, concurrency <= 200, ramp + hold <= 40 min.
// Scheduling uses a monotonic clock. A late tick adds at most 0.2 s of owed requests, and at most 5 requests per tick.
// Requests beyond the concurrency cap are counted as dropped. Bodies are read to at most 64 KiB, then dropped.
// If any response is a redirect (the preview gate answers with a 3xx), the run aborts and writes a refusal report:
// a run that only measures the gate is not a result.
// The report is written once, exclusively, to /var/lib/sophomores-ops/soak/<run>.json (mode 0600).
// System samples (docker stats, PG connections, host memory and disk) every 30 s; a failed sample is recorded as failed.

import { execFile } from "node:child_process";
import { closeSync, mkdirSync, openSync, writeSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

// --- fixed target (edit only by review) ---
const BASE = "http://127.0.0.1:3100/";              // the one-off app container; port to match the run line
const HOST = "soak.invalid";                         // non-preview Host, so the app's public-mode path applies
const ROUTES = [
  "/pre-launch",                                     // the teaser
  "/shop",
  "/shop/editions",
  "/shop/products/c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1001", // product page: Book only, the seeded Edition I product (coordinator, 5 Dec)
];
const REPORT_DIR = "/var/lib/sophomores-ops/soak";
const PG_CONTAINER = "sophomores-review-pg";

const LIMITS = { peakRps: 50, holdRps: 20, concurrency: 200, totalMin: 40 };
const BODY_CAP = 64 * 1024;

const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i];
  if (!k?.startsWith("--")) throw new Error("bad argument list");
  args[k.slice(2)] = process.argv[i + 1];
}
const refuse = (reason) => { console.log(JSON.stringify({ outcome: "refused", reason })); process.exit(2); };

if (ROUTES.length === 0) refuse("no routes");
const rampMin = Number(args["ramp-min"] ?? 5), holdMin = Number(args["hold-min"] ?? 30);
const peak = Number(args["peak-rps"] ?? 50), hold = Number(args["hold-rps"] ?? 20);
const cap = Number(args.concurrency ?? 200);
if (!(rampMin >= 0 && holdMin > 0 && rampMin + holdMin <= LIMITS.totalMin)) refuse("duration over the limit");
if (!(peak > 0 && peak <= LIMITS.peakRps && hold > 0 && hold <= LIMITS.holdRps)) refuse("rate over the limit");
if (!(cap > 0 && cap <= LIMITS.concurrency)) refuse("concurrency over the limit");
const runName = `soak-${new Date().toISOString().replace(/[:.]/g, "")}`;
const outPath = join(REPORT_DIR, `${runName}.json`);

const rampMs = rampMin * 60_000, holdMs = holdMin * 60_000, totalMs = rampMs + holdMs;
const latencies = [];
const statuses = {};
let sent = 0, dropped = 0, networkErrors = 0, inflight = 0, pathIdx = 0, gateRedirect = false;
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
    const res = await fetch(new URL(path, BASE), {
      headers: { host: HOST, accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status >= 300 && res.status < 400) gateRedirect = true;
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
    const { stdout } = await run("docker", ["exec", PG_CONTAINER, "psql", "-U", "postgres", "-tAc", "select count(*) from pg_stat_activity"], { timeout: 15_000 });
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
let last = t0, owed = 0, sent_ = 0;
const sampler = setInterval(sample, 30_000);
let timer;
await new Promise((resolve) => {
  timer = setInterval(() => {
    const now = performance.now();
    const t = now - t0;
    if (t >= totalMs || gateRedirect) { clearInterval(timer); clearInterval(sampler); resolve(); return; }
    const dt = Math.min((now - last) / 1000, 0.2);
    last = now;
    owed += rateAt(t) * dt;
    let burst = 0;
    while (owed >= 1 && burst < 5) {
      owed -= 1; burst++; sent++;
      if (inflight >= cap) { dropped++; continue; }
      one(ROUTES[pathIdx++ % ROUTES.length]);
    }
    if (owed >= 1) { dropped += Math.floor(owed); owed -= Math.floor(owed); }
  }, 50);
});
while (inflight > 0) await new Promise((r) => setTimeout(r, 200));

latencies.sort((a, b) => a - b);
const summary = {
  outcome: gateRedirect ? "refused_gate_redirect" : "ran",
  target: "one-off on 127.0.0.1", routes: ROUTES, rampMin, peakRps: peak, holdRps: hold, holdMin, concurrency: cap,
  sent, completed: latencies.length, dropped, networkErrors, statusCounts: statuses,
  latencyMs: { p50: pct(latencies, 50), p95: pct(latencies, 95), p99: pct(latencies, 99) },
  samples, finishedAt: new Date().toISOString(),
};
const text = JSON.stringify(summary, null, 2) + "\n";
mkdirSync(REPORT_DIR, { recursive: true, mode: 0o700 });
const fd = openSync(outPath, "wx", 0o600); // exclusive: refuses an existing report
writeSync(fd, text);
closeSync(fd);
console.log(text);
