#!/usr/bin/env node
// Anonymous read-only soak of the preview app, fixed target (coordinator msg 5 Dec, Review-A round 2 and the run fixes).
// Hard-coded: the one-off app on 127.0.0.1:3100 and four page routes, each with the Host it must be sent with.
// Anonymous pages only; no credentials, no checkouts, no writes. Built-in modules only.
//
// Node's fetch cannot set Host, so requests go through node:http with an explicit Host header per route. The /shop
// routes use the shop host (SHOP_HOST), the others the app host; otherwise the app redirects them to the shop host.
// Shape: ramp to --peak-rps, then --hold-rps for --hold-min. Limits are refused, not clamped:
//   peak <= 50 rps, hold <= 20 rps, concurrency <= 200, ramp + hold <= 40 min.
// A monotonic clock; a late tick adds at most 0.2 s of owed requests and sends at most 5 per tick.
// Bodies are read to at most 64 KiB, then the response is dropped.
// Any 3xx response aborts the run. The report then records the route, the status and the Location's path (never the
// host or query), so a run that only measures a redirect is not reported as a result.
// The report is written once, exclusively, to /var/lib/sophomores-ops/soak/<run>.json (mode 0600).
// System samples (docker stats, PG count, host memory and disk) every 30 s; a failed sample is recorded as failed.

import { execFile } from "node:child_process";
import { mkdirSync, openSync, closeSync, writeSync } from "node:fs";
import http from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

// --- fixed target (edit only by review) ---
const ADDR = "127.0.0.1";
const PORT = 3100;
const APP_HOST = "soak.invalid";
const SHOP_HOST = "shop.soak.invalid";
const ROUTES = [
  { path: "/pre-launch", host: APP_HOST },
  { path: "/shop", host: SHOP_HOST },
  { path: "/shop/editions", host: SHOP_HOST },
  { path: "/shop/products/c3a51e07-5d2b-4f6e-9a41-7e0b2d6f1001", host: SHOP_HOST },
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
const statuses = {};       // route -> status -> count
let sent = 0, dropped = 0, networkErrors = 0, inflight = 0, next = 0;
let refusal = null;
const samples = [];

function rateAt(t) {
  if (t < rampMs) return peak * (t / rampMs);
  if (t < totalMs) return hold;
  return 0;
}

function get(route) {
  return new Promise((resolve, reject) => {
    const req = http.get({
      host: ADDR, port: PORT, path: route.path, timeout: 15_000,
      headers: { Host: route.host, accept: "text/html" },
    }, (res) => {
      let read = 0;
      res.on("data", (chunk) => {
        read += chunk.length;
        if (read >= BODY_CAP) res.destroy();
      });
      res.on("end", () => resolve(res));
      res.on("close", () => resolve(res));
      res.on("error", () => resolve(res));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", reject);
  });
}

async function one(route) {
  const started = performance.now();
  inflight++;
  try {
    const res = await get(route);
    const status = String(res.statusCode);
    const bucket = (statuses[route.path] ??= {});
    bucket[status] = (bucket[status] ?? 0) + 1;
    if (res.statusCode >= 300 && res.statusCode < 400 && !refusal) {
      const loc = res.headers.location ?? "";
      let locPath = "";
      try { locPath = new URL(loc, `http://${ADDR}`).pathname; } catch { locPath = "unparsed"; }
      refusal = { route: route.path, status: res.statusCode, locationPath: locPath };
    }
    latencies.push(performance.now() - started);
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
let last = t0, owed = 0;
const sampler = setInterval(sample, 30_000);
let timer;
await new Promise((resolve) => {
  timer = setInterval(() => {
    const now = performance.now();
    const t = now - t0;
    if (t >= totalMs || refusal) { clearInterval(timer); clearInterval(sampler); resolve(); return; }
    const dt = Math.min((now - last) / 1000, 0.2);
    last = now;
    owed += rateAt(t) * dt;
    let burst = 0;
    while (owed >= 1 && burst < 5) {
      owed -= 1; burst++; sent++;
      if (inflight >= cap) { dropped++; continue; }
      one(ROUTES[next++ % ROUTES.length]);
    }
    if (owed >= 1) { dropped += Math.floor(owed); owed -= Math.floor(owed); }
  }, 50);
});
while (inflight > 0) await new Promise((r) => setTimeout(r, 200));

latencies.sort((a, b) => a - b);
const summary = {
  outcome: refusal ? "refused_gate_redirect" : "ran",
  refusal,
  target: `one-off on ${ADDR}:${PORT}`,
  routes: ROUTES,
  rampMin, peakRps: peak, holdRps: hold, holdMin, concurrency: cap,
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
