// Synthetic NFC privacy check: a real Next server with NFC explicitly off, an allowlisted environment and random sentinels.
// Default-off: it runs only with NFC_PRIVACY_CHECK=1, under scripts/resource-guard.py. It never uses a real
// card, key, proof, database or provider. NFC_PRIVACY_SERVER=start builds with the same isolated environment
// (`next build`, needs the 8 GiB guard) and then checks `next start`; the default checks `next dev`.
// Output is fixed counters and case labels only: nothing captured from the server or responses is printed.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { createServer, request } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createReadStream, existsSync, readFileSync, readdirSync, statSync } from "node:fs";

if (process.env.NFC_PRIVACY_CHECK !== "1") {
  console.log("NFC privacy check skipped: set NFC_PRIVACY_CHECK=1 to run it (guarded, synthetic).");
  process.exit(0);
}
// Fixed labels only on every failure path, including setup errors outside the case block.
const fixed = error => (error?.code === "ERR_ASSERTION" && !error.generatedMessage ? error.message
  : (error?.code ?? error?.name ?? "error") + " at line " + (/http-privacy-check\.mjs:(\d+)/.exec(String(error?.stack))?.[1] ?? "?"));
process.on("uncaughtException", error => { console.error("FAIL setup: " + fixed(error)); process.exit(1); });
process.on("unhandledRejection", error => { console.error("FAIL setup: " + fixed(error)); process.exit(1); });
const require = createRequire(join(process.cwd(), "package.json"));
// Pinned to the declared exact Next version, so a Next upgrade re-runs this check on what ships.
const declared = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).dependencies.next;
assert.match(declared, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/, "next must be pinned exactly");
assert.equal(require("next/package.json").version, declared);
const mode = process.env.NFC_PRIVACY_SERVER === "start" ? "start" : "dev";
const fail = label => { console.error("FAIL " + label); process.exit(1); };

// Dotenv isolation: Next loads these from the project directory in dev, build and start. Any of them could
// carry real values (database, secrets, NFC_TAP_ENABLED), so the check refuses to run beside one.
const dotenv = readdirSync(process.cwd()).filter(name => /^\.env(?:\..+)?$/.test(name) && name !== ".env.example");
if (dotenv.length) fail("dotenv files present: count=" + dotenv.length + "; run in a checkout without them");

// Allowlisted child environment: the platform basics, the guard's heap cap, and explicit synthetic values.
// Nothing else from this shell (credentials, provider keys, real database URLs) reaches Next.
const nodeOptions = process.env.NODE_OPTIONS ?? "";
if (!/^(?:\s*--max-old-space-size=\d+)*\s*$/.test(nodeOptions)) fail("NODE_OPTIONS holds more than the guard heap cap");
const inherited = Object.fromEntries(["PATH", "HOME", "TMPDIR", "LANG", "LC_ALL", "TZ"]
  .filter(name => process.env[name] !== undefined).map(name => [name, process.env[name]]));
const childEnv = {
  ...inherited,
  ...(nodeOptions ? { NODE_OPTIONS: nodeOptions } : {}),
  NFC_TAP_ENABLED: "0",
  PREVIEW_AUTH_MODE: "public",
  NEXT_TELEMETRY_DISABLED: "1",
  // Synthetic Payload configuration so shared pages (404) render; nothing listens on this port.
  DATABASE_URI: "postgres://nfc-check:unused@127.0.0.1:9/none",
  PAYLOAD_SECRET: randomBytes(32).toString("hex"),
};

// Fresh synthetic sentinels per run, so no constant in source or cache can satisfy or mask the scan.
const sentinels = [randomBytes(16).toString("hex").toUpperCase(), randomBytes(8).toString("hex").toUpperCase()];
const needles = sentinels.map(value => value.toLowerCase());
const longest = Math.max(...needles.map(value => value.length));
const containsSentinel = text => { const lower = String(text).toLowerCase(); return needles.some(n => lower.includes(n)); };

const startedAt = Date.now();
// Complete capture: every byte of child output is scanned as it streams, across chunk boundaries, without a
// size cap. Only counters are kept.
const capture = { bytes: 0, hits: 0 };
// Resolves once the stream has ended, so final counts include every byte.
const scanStream = stream => {
  let carry = "";
  stream.setEncoding("utf8");
  stream.on("data", data => {
    capture.bytes += Buffer.byteLength(data);
    const window = carry + data;
    if (containsSentinel(window)) capture.hits++;
    carry = window.slice(-(longest - 1));
  });
  return once(stream, "end");
};
const nextBin = require.resolve("next/dist/bin/next");
if (mode === "start") {
  const build = spawn(process.execPath, ["--no-deprecation", nextBin, "build"], { stdio: ["ignore", "pipe", "pipe"], env: childEnv });
  const buildStreams = [scanStream(build.stdout), scanStream(build.stderr)];
  const [code] = await once(build, "close");
  await Promise.all(buildStreams);
  if (code !== 0) fail("next build exited " + code);
}
const reservation = createServer();
await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
const { port } = reservation.address();
await new Promise(resolve => reservation.close(resolve));
const dev = spawn(process.execPath, [nextBin, mode,
  ...(mode === "dev" ? ["--turbopack"] : []), "--hostname", "127.0.0.1", "--port", String(port)],
  // The launched site runs Proxy in public mode; the preview gate is a separate deployment profile.
  { stdio: ["ignore", "pipe", "pipe"], env: childEnv });
// "close" fires after the process exits and its stdio has closed.
const completed = once(dev, "close");
const devStreams = [scanStream(dev.stdout), scanStream(dev.stderr)];
const send = (path, headers = {}, method = "GET", input) => new Promise((resolve, reject) => {
  const outgoing = request({ host: "127.0.0.1", port, path, method, headers: {
    host: "sophomores.co", "x-forwarded-proto": "https", ...headers,
  } }, response => {
    response.setEncoding("utf8");
    let body = "";
    response.on("data", data => { body += data; });
    response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, body }));
  });
  outgoing.on("error", reject);
  outgoing.end(input);
});
const ref = "AAAAAAAAAAAAAAAAAAAAAA";
const card = "/nfc/" + ref;
const query = "?picc=" + sentinels[0] + "&cmac=" + sentinels[1];
const lowerQuery = query.toLowerCase();
const statuses = [];
// Spellings Node or Next normalizes before Proxy sees them: only the public edge can reject these.
// Each case is labelled; a 400 means Proxy caught it, a normalized answer is a known pre-Proxy exception.
const preProxy = [];

// Names where a sentinel appeared, never the value.
const avoidsQuery = (response) => {
  statuses.push(response.status);
  assert.ok(response.status < 500, "no server error: " + response.status);
  const places = [];
  if (containsSentinel(response.body)) places.push("body");
  for (const [name, value] of Object.entries(response.headers)) if (containsSentinel(value)) places.push("header " + name);
  assert.deepEqual(places, [], "response contained a SUN sentinel");
};
let passed = false;
try {
  let raw;
  for (let attempt = 0; ; attempt++) {
    try { raw = await send(card + query); break; }
    catch (error) {
      if (attempt === 60 || dev.exitCode !== null || error.code !== "ECONNREFUSED") throw error;
      await sleep(250);
    }
  }
  avoidsQuery(raw);
  assert.equal(raw.status, 303);
  assert.equal(raw.body, "");
  assert.equal(raw.headers.location, "/nfc/confirm/unavailable");
  assert.equal(raw.headers["referrer-policy"], "no-referrer");
  assert.equal(raw.headers["cache-control"], "private, no-store");
  const ie = { "user-agent": "Mozilla/5.0 Trident/7.0" };
  const legacyIe = await send("/essays", ie);
  assert.equal(legacyIe.status, 307);
  assert.equal(legacyIe.headers.location, "/ie-incompatible.html");
  const ieTap = await send(card + query, ie);
  avoidsQuery(ieTap);
  assert.equal(ieTap.status, 303);
  assert.equal(ieTap.headers.location, raw.headers.location);
  for (const path of [card + "/" + query, "/NFC/AAAAAAAAAAAAAAAAAAAAAA" + query,
    raw.headers.location + query, "/nfc/not-a-tap" + query]) {
    const invalid = await send(path, ie);
    avoidsQuery(invalid);
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body, "");
  }
  const document = await send(raw.headers.location);
  avoidsQuery(document);
  assert.equal(document.status, 200, "clean HTML render");
  assert.ok(document.body.includes("self.__next_f.push"), "actual Flight bootstrap");
  assert.ok(document.body.includes("Can&#x27;t check this card") || document.body.includes("Can't check this card"), "actual TapPage content");
  assert.equal(document.headers["referrer-policy"], "origin");
  assert.match(document.headers["cache-control"], /no-store/);
  const policy = document.headers["content-security-policy"];
  const nonce = /'nonce-([^']+)'/.exec(policy)[1];
  assert.match(policy, /frame-ancestors 'none'/);
  assert.equal(policy.includes("unsafe-inline"), false);
  assert.ok(document.body.includes('nonce="' + nonce + '"'));
  assert.equal(document.headers["set-cookie"], undefined);
  const rscHeaders = { rsc: "1", accept: "text/x-component" };
  let flight = await send(raw.headers.location, rscHeaders);
  if (flight.status === 307) {
    avoidsQuery(flight);
    const destination = new URL(flight.headers.location, "https://sophomores.co");
    assert.equal(destination.origin, "https://sophomores.co");
    assert.equal(destination.pathname, raw.headers.location);
    assert.match(destination.search, /^\?_rsc(?:=[A-Za-z0-9_-]+)?$/);
    flight = await send(destination.pathname + destination.search, rscHeaders);
  }
  avoidsQuery(flight);
  assert.equal(flight.status, 200, "clean RSC");
  assert.match(flight.headers["content-type"], /text\/x-component/);
  assert.ok(flight.body.length > 0);
  const posted = await send(card, { origin: "https://sophomores.co",
    "content-type": "application/x-www-form-urlencoded" }, "POST", "confirmation=AAAAAAAAAAAAAAAAAAAAAA");
  avoidsQuery(posted);
  assert.equal(posted.status, 303);
  assert.equal(posted.headers.location, "/nfc/confirm/stale");
  const expect = async (status, path, headers = {}, method = "GET", input) => {
    const response = await send(path, headers, method, input);
    avoidsQuery(response);
    assert.equal(response.status, status, method + " " + JSON.stringify(headers) + " status");
    assert.equal(response.body, "", "bodyless " + status);
    assert.equal(response.headers["set-cookie"], undefined);
    assert.equal(response.headers["cache-control"], "private, no-store");
    return response;
  };
  // Speculative, Flight and router requests for a tap URL never reach the verifier.
  for (const headers of [{ "sec-purpose": "prefetch" }, { purpose: "prefetch" }, { rsc: "1" },
    { accept: "text/x-component" }, { "next-router-prefetch": "1" }, { "next-router-state-tree": "%5B%5D" }]) {
    await expect(204, card + query, headers);
  }
  await expect(405, card + query, {}, "HEAD");
  await expect(204, card + query, {}, "OPTIONS");
  // Wrong origin: host, scheme or port mismatches fail closed without a redirect.
  for (const headers of [{ host: "evil.example" }, { host: "www.sophomores.co" }, { host: "sophomores.co:8443" },
    { "x-forwarded-proto": "http" }]) {
    await expect(400, card + query, headers);
  }
  // Lowercase proof values take the same disabled path.
  const lower = await send(card + lowerQuery);
  avoidsQuery(lower);
  assert.equal(lower.status, 303);
  assert.equal(lower.headers.location, "/nfc/confirm/unavailable");
  // A tap POST never accepts a query.
  await expect(400, card + query, { origin: "https://sophomores.co",
    "content-type": "application/x-www-form-urlencoded" }, "POST", "confirmation=" + ref);
  // The confirm document rejects any query, including a Flight request that adds one.
  for (const search of [query, "?_rsc=abcde&picc=" + sentinels[0], "?_rsc&cmac=" + sentinels[1]]) {
    await expect(400, "/nfc/confirm/unavailable" + search);
    await expect(400, "/nfc/confirm/unavailable" + search, rscHeaders);
  }
  await expect(405, "/nfc/confirm/unavailable", { origin: "https://sophomores.co" }, "POST", "");
  // Other NFC paths carrying SUN values stop at Proxy.
  for (const path of ["/nfc" + query, "/nfc/" + query, "/nfc/confirm" + query, "/nfc/confirm/" + query,
    "/NFC/confirm/unavailable" + query, "/nfc/" + ref + "/x" + query]) {
    await expect(400, path);
  }
  // Percent-encoded spellings of /nfc never reach a page that would serialize the query.
  for (const path of ["/%6Efc/" + ref + query, "/nf%63/" + ref + query, "/nfc%2F" + ref + query,
    "/%6efc/confirm/unavailable" + query, "/%4EFC/" + ref + query]) {
    await expect(400, path);
  }
  // Backslash, dot-segment and case spellings fail closed, or Next first normalizes them back to the exact
  // tap URL with a same-origin 308 to the same client (covered by the cases above).
  for (const [label, path] of [["double-slash", "/" + card + query], ["backslash-leading", "/\\nfc/" + ref + query],
    ["backslash-inner", "/nfc\\" + ref + query], ["dot-leading", "/./nfc/" + ref + query], ["dot-inner", "/nfc/./" + ref + query],
    ["dotdot", "/x/../nfc/" + ref + query], ["encoded-dot", "/%2e/nfc/" + ref + query], ["uppercase", "/NFC/" + ref + query]]) {
    const response = await send(path);
    statuses.push(response.status);
    const normalized = (response.status === 308 && response.headers.location === card + query) ||
      (response.status === 303 && response.headers.location === "/nfc/confirm/unavailable");
    assert.ok(response.status === 400 || normalized, "spelling " + label + " gave " + response.status);
    if (response.status === 400) assert.equal(response.body, "", "spelling " + label + " body");
    preProxy.push({ label, status: response.status, exception: response.status !== 400 });
    assert.equal(response.headers["set-cookie"], undefined, "spelling " + label + " cookie");
  }
  // Forged private headers are dropped before the page renders.
  const forged = await send("/nfc/confirm/unavailable", { "x-nonce": "forged", "x-sophomores-nfc-nonce": "forged",
    "x-sophomores-nfc-proof": sentinels[0], "x-sophomores-nfc-ingress": sentinels[1] });
  avoidsQuery(forged);
  assert.equal(forged.status, 200);
  assert.equal(forged.body.includes('nonce="forged"'), false);
  // Every named state renders a clear page while NFC is off.
  for (const state of ["unavailable", "stale", "signed-out"]) {
    const page = await send("/nfc/confirm/" + state);
    avoidsQuery(page);
    assert.equal(page.status, 200, state + " renders");
    assert.ok(page.body.includes("self.__next_f.push"), state + " Flight bootstrap");
    assert.match(page.headers["cache-control"], /no-store/);
    assert.match(page.headers["x-robots-tag"], /noindex/);
  }
  passed = true;
} catch (error) {
  // Fixed diagnostics only: a custom assertion label, or the failing line, never actual values.
  console.error("FAIL case: " + fixed(error));
  process.exitCode = 1;
} finally {
  if (dev.exitCode === null) dev.kill("SIGTERM");
  await completed;
  await Promise.all(devStreams);
  // The CLI can exit before an owned compiler helper notices shutdown.
  // Leave a bounded grace window, with the outer guard supervising both.
  await sleep(1_500);
}

// Next also writes trace and cache files during the run; scan every file under .next changed since start.
const scanFile = path => new Promise((resolve, reject) => {
  let carry = "";
  let found = false;
  createReadStream(path, { encoding: "latin1" })
    .on("data", data => { const window = carry + data; if (containsSentinel(window)) found = true; carry = window.slice(-(longest - 1)); })
    .on("error", reject).on("end", () => resolve(found));
});
const written = [];
const walk = dir => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.isFile() && statSync(path).mtimeMs >= startedAt - 1_000) written.push(path);
  }
};
const leakedFiles = [];
let devTraceHit = false;
let fileScanErrors = 0;
try {
  walk(join(process.cwd(), ".next"));
} catch (error) {
  fileScanErrors++;
  console.error("FAIL file walk: " + (error?.code ?? "error"));
}
for (const path of written) {
  let found;
  try { found = await scanFile(path); }
  catch (error) { fileScanErrors++; console.error("FAIL file scan: " + (error?.code ?? "error")); continue; }
  if (!found) continue;
  // `next dev` records every request URL in its local trace; `next start` must write none.
  if (mode === "dev" && path === join(process.cwd(), ".next", "dev", "trace")) devTraceHit = true;
  else leakedFiles.push(path);
}
const exceptions = preProxy.filter(item => item.exception);
const counters = "responses=" + statuses.length + " outputBytes=" + capture.bytes + " outputHits=" + capture.hits +
  " filesScanned=" + written.length + " fileHits=" + leakedFiles.length + " fileScanErrors=" + fileScanErrors +
  " devTraceHit=" + devTraceHit + " preProxyCases=" + preProxy.length + " preProxyExceptions=" + exceptions.length;
console.log("next " + mode + " " + declared + ": " + counters);
// Every known pre-Proxy exception on its own line: Node or Next answered before Proxy saw the raw target,
// so only the public edge can reject it. These are outside what this local check proves.
for (const item of preProxy) {
  console.log((item.exception ? "pre-Proxy exception " : "caught by Proxy ") + item.label + " status=" + item.status);
}
if (devTraceHit) console.log("known dev-only sink: .next/dev/trace records request URLs; never tap a real card against next dev");
if (capture.hits || leakedFiles.length || fileScanErrors) process.exitCode = 1;
else if (passed) {
  console.log("PASS local synthetic subset: no SUN sentinel in responses, child output or files under .next with NFC off. " +
    "Not proof for the " + exceptions.length + " pre-Proxy exceptions above, the edge, origin, backups or the NFC-on path.");
}
