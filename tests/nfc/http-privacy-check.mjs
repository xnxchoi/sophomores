import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as sleep } from "node:timers/promises";
import { createServer, request } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { readFileSync } from "node:fs";

const require = createRequire(join(process.cwd(), "package.json"));
// Pinned to the declared exact Next version, so a Next upgrade re-runs this check on what ships.
const declared = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).dependencies.next;
assert.match(declared, /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/, "next must be pinned exactly");
assert.equal(require("next/package.json").version, declared);
// NFC_PRIVACY_SERVER=start checks an existing production build (`next build` output) instead of dev.
const mode = process.env.NFC_PRIVACY_SERVER === "start" ? "start" : "dev";
assert.equal(process.env.NFC_TAP_ENABLED, undefined, "check runs with NFC off");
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
    PAYLOAD_SECRET: process.env.PAYLOAD_SECRET ?? "nfc-check-synthetic-secret-0123456789abcdef" } });
const completed = once(dev, "exit");
// Server output is kept in memory (bounded) and checked for SUN values after shutdown.
let serverLog = "";
for (const stream of [dev.stdout, dev.stderr]) {
  stream.setEncoding("utf8");
  stream.on("data", data => { if (serverLog.length < 8_000_000) serverLog += data; });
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
const sentinels = ["00112233445566778899AABBCCDDEEFF", "445566778899AABB"];
const query = "?picc=" + sentinels[0] + "&cmac=" + sentinels[1];
const lowerQuery = query.toLowerCase();
const statuses = [];

const avoidsQuery = (response) => {
  statuses.push(response.status);
  assert.ok(response.status < 500, "no server error: " + response.status + " " + response.body.slice(0, 300).replace(/[0-9a-f]{16,}/gi, "<hex>"));
  const bytes = JSON.stringify(response).toLowerCase();
  assert.equal(sentinels.some(value => bytes.includes(value.toLowerCase())), false, "response contained a SUN sentinel");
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
  console.error(error);
  process.exitCode = 1;
} finally {
  if (dev.exitCode === null) dev.kill("SIGTERM");
  await completed;
  // The CLI can exit before an owned compiler helper notices shutdown.
  // Leave a bounded grace window, with the outer guard supervising both.
  await sleep(1_500);
}
const logged = serverLog.toLowerCase();
const leakedToLog = sentinels.some(value => logged.includes(value.toLowerCase()));
if (leakedToLog || !passed) {
  // Bounded tail for diagnosis; values here are synthetic sentinels only.
  console.error(serverLog.split("\n").slice(-40).join("\n"));
}
if (leakedToLog) {
  console.error("Next server output contained a SUN sentinel.");
  process.exitCode = 1;
} else if (passed) {
  console.log("next " + mode + " " + declared + ": " + statuses.length + " responses; HTML, Flight bootstrap, Flight HTTP, " +
    "redirects, headers and server output excluded SUN values with NFC off.");
}
