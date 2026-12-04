#!/usr/bin/env node
// Anonymous read-only step test of the preview app (coordinator msg 5 Dec, after run 2). Fixed target and fixed steps;
// the only argument is --mode (knee | ttfb). Anonymous pages only; no credentials, no checkouts, no writes.
// Built-in modules only.
//
// Target: the one-off app on 127.0.0.1:3100, four routes, each sent with its own Host (node:http; fetch cannot set Host).
// /shop routes use the shop host; /pre-launch the app host. A 3xx response aborts the run, and the report records only the
// route, the status and the Location's path.
//
// knee mode: steps of 3 minutes at 2, 5, 10, 15 and 20 rps, in that order. A step ends the run at the first failure:
//   p95 over 2000 ms, or any network error, or any 5xx. Every step is reported.
// ttfb mode: at 1 rps, 10 sequential requests per route (the first is cold, the other nine warm). For each request it
//   records time to first response headers and time to the end of the body. Body reads stop at 64 KiB.
//
// Limits are fixed here, not arguments. Concurrency cap 200. A monotonic clock. Owed requests never catch up in bursts.
// The report is written once, exclusively, to /var/lib/sophomores-ops/soak/<run>.json (mode 0600).
// Docker stats and PG counts run every 10 s from inside this process; inside a container without a docker socket they are
// recorded as failed, not as zero.

import { execFile } from "node:child_process";
import { closeSync, mkdirSync, openSync, writeSync } from "node:fs";
import http from "node:http";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

// --- fixed target and plan (edit only by review) ---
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
const STEPS_RPS = [2, 5, 10, 15, 20];
const STEP_MS = 3 * 60_000;
const P95_STOP_MS = 2000;
const TTFB_RPS = 1;
const TTFB_PER_ROUTE = 10;
const CONCURRENCY = 200;
const BODY_CAP = 64 * 1024;
const REPORT_DIR = "/var/lib/sophomores-ops/soak";
const PG_CONTAINER = "sophomores-review-pg";

const modeArg = process.argv.length === 4 && process.argv[2] === "--mode" ? process.argv[3] : "knee";
if (modeArg !== "knee" && modeArg !== "ttfb") { console.log(JSON.stringify({ outcome: "refused", reason: "mode" })); process.exit(2); }
if (process.argv.length > 4) { console.log(JSON.stringify({ outcome: "refused", reason: "no other arguments" })); process.exit(2); }

const samples = [];
let refusal = null;
let inflight = 0;

function get(route) {
  return new Promise((resolve) => {
    const started = performance.now();
    let ttfb = null;
    const req = http.get({
      host: ADDR, port: PORT, path: route.path, timeout: 15_000,
      headers: { Host: route.host, accept: "text/html" },
    }, (res) => {
      ttfb = performance.now() - started;
      let read = 0;
      res.on("data", (chunk) => {
        read += chunk.length;
        if (read >= BODY_CAP) res.destroy();
      });
      const done = () => resolve({ ok: true, status: res.statusCode, location: res.headers.location ?? "", ttfb, total: performance.now() - started });
      res.on("end", done);
      res.on("close", done);
      res.on("error", () => resolve({ ok: false }));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", () => resolve({ ok: false }));
  });
}

function pct(sorted, p) {
  if (!sorted.length) return null;
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)];
}

function checkRedirect(route, r) {
  if (r.ok && r.status >= 300 && r.status < 400 && !refusal) {
    let locPath;
    try { locPath = new URL(r.location, `http://${ADDR}`).pathname; } catch { locPath = "unparsed"; }
    refusal = { route: route.path, status: r.status, locationPath: locPath };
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
  samples.push(row);
}

async function runStep(rps, ms) {
  const stats = { rps, sent: 0, dropped: 0, completed: 0, networkErrors: 0, serverErrors: 0, statusCounts: {}, latencies: [] };
  const t0 = performance.now();
  let last = t0, owed = 0, next = 0;
  await new Promise((resolve) => {
    const timer = setInterval(() => {
      const now = performance.now();
      if (now - t0 >= ms || refusal) { clearInterval(timer); resolve(); return; }
      const dt = Math.min((now - last) / 1000, 0.2);
      last = now;
      owed += rps * dt;
      let burst = 0;
      while (owed >= 1 && burst < 5) {
        owed -= 1; burst++; stats.sent++;
        if (inflight >= CONCURRENCY) { stats.dropped++; continue; }
        const route = ROUTES[next++ % ROUTES.length];
        inflight++;
        get(route).then((r) => {
          inflight--;
          if (!r.ok) { stats.networkErrors++; return; }
          checkRedirect(route, r);
          stats.completed++;
          stats.statusCounts[r.status] = (stats.statusCounts[r.status] ?? 0) + 1;
          if (r.status >= 500) stats.serverErrors++;
          stats.latencies.push(r.total);
        });
      }
      if (owed >= 1) { stats.dropped += Math.floor(owed); owed -= Math.floor(owed); }
    }, 50);
  });
  while (inflight > 0) await new Promise((r) => setTimeout(r, 200));
  stats.latencies.sort((a, b) => a - b);
  const latencyMs = { p50: pct(stats.latencies, 50), p95: pct(stats.latencies, 95), p99: pct(stats.latencies, 99) };
  const errors = stats.networkErrors + stats.serverErrors;
  const { latencies, ...rest } = stats;
  return { ...rest, latencyMs, errors, stop: !refusal && (errors > 0 || (latencyMs.p95 ?? Infinity) > P95_STOP_MS) };
}

async function knee() {
  const steps = [];
  for (const rps of STEPS_RPS) {
    if (refusal) break;
    const step = await runStep(rps, STEP_MS);
    steps.push(step);
    if (step.stop) break;
  }
  return { steps, stoppedAt: steps.length && steps[steps.length - 1].stop ? steps[steps.length - 1].rps : null };
}

async function ttfb() {
  const perRoute = {};
  for (const route of ROUTES) {
    const rows = [];
    for (let i = 0; i < TTFB_PER_ROUTE && !refusal; i++) {
      const r = await get(route);
      if (r.ok) checkRedirect(route, r);
      rows.push({ cold: i === 0, ok: r.ok, status: r.ok ? r.status : null, ttfbMs: r.ok ? round(r.ttfb) : null, totalMs: r.ok ? round(r.total) : null });
      await new Promise((res) => setTimeout(res, 1000 / TTFB_RPS));
    }
    perRoute[route.path] = rows;
  }
  return { perRoute };
}

function round(n) { return Math.round(n * 10) / 10; }

const sampler = setInterval(sample, 10_000);
const body = modeArg === "knee" ? await knee() : await ttfb();
clearInterval(sampler);
while (inflight > 0) await new Promise((r) => setTimeout(r, 200));

const summary = {
  outcome: refusal ? "refused_gate_redirect" : "ran",
  mode: modeArg,
  refusal,
  target: `one-off on ${ADDR}:${PORT}`,
  routes: ROUTES,
  plan: modeArg === "knee" ? { stepsRps: STEPS_RPS, stepMin: STEP_MS / 60_000, p95StopMs: P95_STOP_MS } : { rps: TTFB_RPS, perRoute: TTFB_PER_ROUTE },
  ...body,
  samples,
  finishedAt: new Date().toISOString(),
};
const text = JSON.stringify(summary, null, 2) + "\n";
const outPath = join(REPORT_DIR, `soak-${modeArg}-${new Date().toISOString().replace(/[:.]/g, "")}.json`);
mkdirSync(REPORT_DIR, { recursive: true, mode: 0o700 });
const fd = openSync(outPath, "wx", 0o600); // exclusive: refuses an existing report
writeSync(fd, text);
closeSync(fd);
console.log(text);
