#!/usr/bin/env node
// Anonymous read-only soak for the preview app (owner-approved shape, coordinator msg 5 Dec: ramp to 50 rps, then 20 rps
// for 30 minutes; anonymous pages only; no credentials, no checkouts, no writes). Built-in fetch only, no installs.
//
// Run on the VPS against the app container's upstream directly, with the preview Host header, so it measures the app:
//   node anon-soak.mjs --base http://<app-container-ip>:<port> --host preview.sophomores.co \
//     --paths /pre-launch,/shop,/shop/editions,/shop/<product-slug> --ramp-min 5 --peak-rps 50 --hold-rps 20 --hold-min 30 \
//     --concurrency 200 --out /var/lib/sophomores-ops/soak/<run>.json
//
// Status codes are counted separately. An anonymous document request on preview gets a 307 to the gate before any page
// renders (src/proxy.ts), so a run without a gate session measures that redirect; the report says so with the counts.
// Requests beyond the concurrency cap are counted as dropped, never silently skipped. System samples (docker stats,
// PG connections, host memory and disk) are taken every 30 s; a failed sample is recorded as failed, never as zero.

import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import { promisify } from "node:util";

const run = promisify(execFile);
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, all) => {
  if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1]]);
  return acc;
}, []));
const need = (k) => { if (args[k] === undefined) throw new Error(`missing --${k}`); return args[k]; };
const base = need("base");
const host = need("host");
const paths = need("paths").split(",").filter(Boolean);
const rampMs = Number(args["ramp-min"] ?? 5) * 60_000;
const holdMs = Number(args["hold-min"] ?? 30) * 60_000;
const peak = Number(args["peak-rps"] ?? 50);
const hold = Number(args["hold-rps"] ?? 20);
const cap = Number(args.concurrency ?? 200);
const out = args.out ?? null;
const pgContainer = args.pg ?? "sophomores-review-pg";

const latencies = [];
const statuses = {};
let sent = 0, dropped = 0, errors = 0, inflight = 0, pathIdx = 0;
const samples = [];

function rateAt(t) {
  if (t < rampMs) return peak * (t / rampMs);
  if (t < rampMs + holdMs) return hold;
  return null;
}

async function one(path) {
  const started = performance.now();
  inflight++;
  try {
    const res = await fetch(base + path, {
      headers: { host, accept: "text/html" },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    await res.arrayBuffer().catch(() => {});
    const ms = performance.now() - started;
    latencies.push(ms);
    const key = String(res.status);
    statuses[key] = (statuses[key] ?? 0) + 1;
  } catch {
    errors++;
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
let owed = 0, last = t0;
const sampler = setInterval(sample, 30_000);
const ticker = setInterval(() => {
  const now = performance.now();
  const t = now - t0;
  const rate = rateAt(t);
  if (rate === null) return;
  owed += rate * ((now - last) / 1000);
  last = now;
  while (owed >= 1) {
    owed -= 1;
    sent++;
    if (inflight >= cap) { dropped++; continue; }
    const path = paths[pathIdx++ % paths.length];
    one(path);
  }
}, 50);

await new Promise((resolve) => {
  const stop = setInterval(() => {
    if (rateAt(performance.now() - t0) !== null) return;
    clearInterval(stop); clearInterval(ticker); clearInterval(sampler);
    resolve();
  }, 500);
});
while (inflight > 0) await new Promise((r) => setTimeout(r, 200));

latencies.sort((a, b) => a - b);
const summary = {
  host, base, paths, rampMin: rampMs / 60_000, peakRps: peak, holdRps: hold, holdMin: holdMs / 60_000, concurrency: cap,
  sent, completed: latencies.length, dropped, networkErrors: errors, statusCounts: statuses,
  latencyMs: { p50: pct(latencies, 50), p95: pct(latencies, 95), p99: pct(latencies, 99) },
  samples,
  finishedAt: new Date().toISOString(),
};
const text = JSON.stringify(summary, null, 2);
if (out) writeFileSync(out, text + "\n", { mode: 0o600 });
console.log(text);
