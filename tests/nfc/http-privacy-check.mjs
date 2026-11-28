// Synthetic NFC privacy check: a real Next server with NFC off, random sentinels and redacted output.
// Default-off: it runs only with NFC_PRIVACY_CHECK=1, under scripts/resource-guard.py. It never uses a real
// card, key, proof, database or provider. NFC_PRIVACY_SERVER=start checks an existing `next build` instead of dev.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { createServer, request } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { createReadStream, readFileSync, readdirSync, statSync } from "node:fs";

if (process.env.NFC_PRIVACY_CHECK !== "1") {
  console.log("NFC privacy check skipped: set NFC_PRIVACY_CHECK=1 to run it (guarded, synthetic).");
  process.exit(0);
}
const require = createRequire(join(process.cwd(), "package.json"));
// Pinned to the declared exact Next version, so a Next upgrade re-runs this check on what ships.
const declared = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).dependencies.next;
assert.match(declared, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/, "next must be pinned exactly");
assert.equal(require("next/package.json").version, declared);
const mode = process.env.NFC_PRIVACY_SERVER === "start" ? "start" : "dev";
assert.equal(process.env.NFC_TAP_ENABLED, undefined, "check runs with NFC off");

// Fresh synthetic sentinels per run, so no constant in source or cache can satisfy or mask the scan.
const sentinels = [randomBytes(16).toString("hex").toUpperCase(), randomBytes(8).toString("hex").toUpperCase()];
const needles = sentinels.map(value => value.toLowerCase());
const longest = Math.max(...needles.map(value => value.length));
const redact = text => sentinels.reduce((out, value, index) =>
  out.replace(new RegExp(value, "gi"), "<SUN-" + index + ">"), String(text));
const containsSentinel = text => { const lower = String(text).toLowerCase(); return needles.some(n => lower.includes(n)); };

const startedAt = Date.now();
const reservation = createServer();
await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
const { port } = reservation.address();
await new Promise(resolve => reservation.close(resolve));
const dev = spawn(process.execPath, [require.resolve("next/dist/bin/next"), mode,
  ...(mode === "dev" ? ["--turbopack"] : []), "--hostname", "127.0.0.1", "--port", String(port)],
  // The launched site runs Proxy in public mode; the preview gate is a separate deployment profile.
  { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, PREVIEW_AUTH_MODE: "public",
    // Synthetic Payload configuration so shared pages (404) render as deployed; nothing here connects to it.
    DATABASE_URI: process.env.DATABASE_URI ?? "postgres://nfc-check:unused@127.0.0.1:9/none",
    PAYLOAD_SECRET: process.env.PAYLOAD_SECRET ?? randomBytes(32).toString("hex") } });
const completed = once(dev, "exit");
// Complete capture: every byte of server output is scanned as it streams, across chunk boundaries,
// without a size cap; only a redacted tail is kept for diagnosis.
const capture = { bytes: 0, leaked: false, tail: [], hits: [] };
for (const stream of [dev.stdout, dev.stderr]) {
  let carry = "";
  stream.setEncoding("utf8");
  stream.on("data", data => {
    capture.bytes += Buffer.byteLength(data);
    const window = carry + data;
    if (containsSentinel(window)) {
      capture.leaked = true;
      // Keep a few redacted lines around each hit, never the value.
      for (const line of redact(window).split("\n")) {
        if (line.includes("<SUN-") && capture.hits.length < 8) capture.hits.push(line.slice(0, 240));
      }
    }
    carry = window.slice(-(longest - 1));
    capture.tail.push(...redact(data).split("\n"));
    capture.tail.splice(0, Math.max(0, capture.tail.length - 40));
  });
}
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
const edgeOnly = [];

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
  for (const path of ["/\\nfc/" + ref + query, "/nfc\\" + ref + query, "/./nfc/" + ref + query,
    "/nfc/./" + ref + query, "/x/../nfc/" + ref + query, "/%2e/nfc/" + ref + query, "/NFC/" + ref + query]) {
    const response = await send(path);
    statuses.push(response.status);
    const normalized = (response.status === 308 && response.headers.location === card + query) ||
      (response.status === 303 && response.headers.location === "/nfc/confirm/unavailable");
    assert.ok(response.status === 400 || normalized, "noncanonical spelling " + redact(path) + " gave " + response.status);
    if (response.status === 400) assert.equal(response.body, "");
    else edgeOnly.push(redact(path).replace(/\?.*/, "") + " -> " + response.status);
    assert.equal(response.headers["set-cookie"], undefined);
  }
  // Next normalizes a doubled slash with a same-origin 308 back to the exact tap URL, which the cases above cover.
  const doubled = await send("/" + card + query);
  statuses.push(doubled.status);
  assert.equal(doubled.status, 308);
  assert.equal(doubled.headers.location, card + query);
  assert.equal(doubled.headers["set-cookie"], undefined);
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
  console.error(redact(error?.stack ?? error));
  process.exitCode = 1;
} finally {
  if (dev.exitCode === null) dev.kill("SIGTERM");
  await completed;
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
walk(join(process.cwd(), ".next"));
const leakedFiles = [];
const devOnly = [];
for (const path of written) {
  if (!(await scanFile(path))) continue;
  const relative = path.slice(process.cwd().length + 1);
  // `next dev` records every request URL in its local trace; `next start` must write none.
  (mode === "dev" && relative === join(".next", "dev", "trace") ? devOnly : leakedFiles).push(relative);
}
if (devOnly.length) console.error("Dev-only sink with SUN values (never tap a real card against next dev): " + devOnly.join(", "));
if (edgeOnly.length) console.error("Normalized before Proxy, edge must reject: " + edgeOnly.join("; "));

if (capture.leaked || leakedFiles.length || !passed) console.error(capture.tail.join("\n"));
if (capture.leaked) console.error("Next server output contained a SUN sentinel:\n" + capture.hits.join("\n"));
if (leakedFiles.length) console.error("Files written during the run contained a SUN sentinel: " + leakedFiles.join(", "));
if (capture.leaked || leakedFiles.length) process.exitCode = 1;
else if (passed) {
  console.log("next " + mode + " " + declared + ": " + statuses.length + " responses, " + capture.bytes +
    " bytes of server output and " + written.length + " files written under .next scanned; no SUN sentinel with NFC off.");
}
