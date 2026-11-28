// Synthetic NFC privacy check: a real Next server with NFC explicitly off, an allowlisted environment and random sentinels.
// Default-off: it runs only with NFC_PRIVACY_CHECK=1, under scripts/resource-guard.py. It never uses a real
// card, key, proof, database or provider. NFC_PRIVACY_SERVER=start builds with the same isolated environment
// (`next build`, needs the 8 GiB guard) and then checks `next start`; the default checks `next dev`.
// Output is fixed labels and numeric counters only: nothing captured from the server, responses or errors is printed.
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

// Every failure maps to one of these fixed keys; the report prints them as numbers.
const failures = { setup: 0, nextVersion: 0, dotenv: 0, nodeOptions: 0, build: 0, server: 0, case: 0,
  fileWalk: 0, fileScan: 0, outputHit: 0, fileHit: 0 };
let stage = "setup";
let caseLabel = "none";
// The running build or server, stopped on any fatal path so nothing outlives the check.
let activeChild = null;
const fatal = key => {
  failures[key]++;
  if (activeChild && activeChild.exitCode === null) activeChild.kill("SIGTERM");
  console.error("FAIL stage=" + stage + " key=" + key + " case=" + caseLabel);
  process.exit(1);
};
// Unexpected errors are counted by stage, never described from the error object.
process.on("uncaughtException", () => fatal(stage === "cases" ? "case" : "setup"));
process.on("unhandledRejection", () => fatal(stage === "cases" ? "case" : "setup"));

const require = createRequire(join(process.cwd(), "package.json"));
// Pinned to the declared exact Next version, so a Next upgrade re-runs this check on what ships.
const declared = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")).dependencies.next;
if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?$/.test(declared) || require("next/package.json").version !== declared) fatal("nextVersion");
const mode = process.env.NFC_PRIVACY_SERVER === "start" ? "start" : "dev";

// Dotenv isolation: Next loads these from the project directory in dev, build and start. Any of them could
// carry real values (database, secrets, NFC_TAP_ENABLED), so the check refuses to run beside one.
stage = "dotenv";
if (readdirSync(process.cwd()).some(name => /^\.env(?:\..+)?$/.test(name) && name !== ".env.example")) fatal("dotenv");

// Allowlisted child environment: the platform basics, the guard's heap cap, and explicit synthetic values.
// Nothing else from this shell (credentials, provider keys, real database URLs) reaches Next.
stage = "environment";
const nodeOptions = process.env.NODE_OPTIONS ?? "";
if (!/^(?:\s*--max-old-space-size=\d+)*\s*$/.test(nodeOptions)) fatal("nodeOptions");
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
  stage = "build";
  const build = spawn(process.execPath, ["--no-deprecation", nextBin, "build"], { stdio: ["ignore", "pipe", "pipe"], env: childEnv });
  activeChild = build;
  const buildStreams = [scanStream(build.stdout), scanStream(build.stderr)];
  const [code] = await once(build, "close");
  await Promise.all(buildStreams);
  if (code !== 0) fatal("build");
}

stage = "server";
const reservation = createServer();
await new Promise(resolve => reservation.listen(0, "127.0.0.1", resolve));
const { port } = reservation.address();
await new Promise(resolve => reservation.close(resolve));
const server = spawn(process.execPath, [nextBin, mode,
  ...(mode === "dev" ? ["--turbopack"] : []), "--hostname", "127.0.0.1", "--port", String(port)],
  // The launched site runs Proxy in public mode; the preview gate is a separate deployment profile.
  { stdio: ["ignore", "pipe", "pipe"], env: childEnv });
activeChild = server;
// "close" fires after the process exits and its stdio has closed.
const completed = once(server, "close");
const serverStreams = [scanStream(server.stdout), scanStream(server.stderr)];

// The only place a response is counted.
let responses = 0;
const send = (path, headers = {}, method = "GET", input) => new Promise((resolve, reject) => {
  const outgoing = request({ host: "127.0.0.1", port, path, method, headers: {
    host: "sophomores.co", "x-forwarded-proto": "https", ...headers,
  } }, response => {
    response.setEncoding("utf8");
    let body = "";
    response.on("data", data => { body += data; });
    // Raw header and trailer arrays keep duplicates and original spellings that the normalized object folds.
    response.on("end", () => {
      responses++;
      resolve({ status: response.statusCode, headers: response.headers, rawHeaders: response.rawHeaders,
        rawTrailers: response.rawTrailers, body });
    });
  });
  outgoing.on("error", reject);
  outgoing.end(input);
});
const ref = "AAAAAAAAAAAAAAAAAAAAAA";
const card = "/nfc/" + ref;
const query = "?picc=" + sentinels[0] + "&cmac=" + sentinels[1];
const rscHeaders = { rsc: "1", accept: "text/x-component" };
const formHeaders = { origin: "https://sophomores.co", "content-type": "application/x-www-form-urlencoded" };

// Counters for the PASS line: what was actually inspected.
const covered = { inspected: 0, privatePolicy: 0, rawHeaderFields: 0, trailerFields: 0 };
const rawCount = (response, name) => {
  let count = 0;
  for (let i = 0; i < response.rawHeaders.length; i += 2) if (response.rawHeaders[i].toLowerCase() === name) count++;
  return count;
};
// No server error and no sentinel in the body, the normalized headers, every raw header name and value, or any
// trailer. The only exception is Next's pre-Proxy 308, which echoes the exact request target back to the same
// client as its Location, a "0;url=" Refresh and its plain-text body; nothing else may differ. Outside that
// echo a response never carries Refresh, Content-Location or more than one Location.
const isEcho = (name, value, echo) => echo !== undefined &&
  ((name === "location" && value === echo) || (name === "refresh" && value === "0;url=" + echo));
const inspect = (response, echoedLocation) => {
  covered.inspected++;
  covered.rawHeaderFields += response.rawHeaders.length / 2;
  covered.trailerFields += response.rawTrailers.length / 2;
  assert.ok(response.status < 500);
  if (!(echoedLocation !== undefined && response.body === echoedLocation)) assert.equal(containsSentinel(response.body), false);
  for (const [name, value] of Object.entries(response.headers)) {
    if (isEcho(name, value, echoedLocation)) continue;
    assert.equal(containsSentinel(value), false);
  }
  for (const raw of [response.rawHeaders, response.rawTrailers]) {
    for (let i = 0; i < raw.length; i += 2) {
      if (raw === response.rawHeaders && isEcho(raw[i].toLowerCase(), raw[i + 1], echoedLocation)) continue;
      assert.equal(containsSentinel(raw[i]) || containsSentinel(raw[i + 1]), false);
    }
  }
  assert.equal(response.rawTrailers.length, 0);
  assert.ok(rawCount(response, "location") <= 1);
  assert.ok(rawCount(response, "refresh") <= (echoedLocation === undefined ? 0 : 1));
  assert.equal(rawCount(response, "content-location"), 0);
};
// The full private policy of tapPrivateHeaders, used by every NFC refusal and redirect; each header exactly once.
const privatePolicy = response => {
  covered.privatePolicy++;
  assert.equal(response.body, "");
  assert.equal(response.headers["set-cookie"], undefined);
  assert.equal(rawCount(response, "set-cookie"), 0);
  for (const name of ["cache-control", "referrer-policy", "x-robots-tag", "x-content-type-options", "content-security-policy"]) {
    assert.equal(rawCount(response, name), 1);
  }
  assert.equal(response.headers["cache-control"], "private, no-store");
  assert.equal(response.headers["referrer-policy"], "no-referrer");
  assert.match(response.headers["x-robots-tag"] ?? "", /noindex/);
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.match(response.headers["content-security-policy"] ?? "", /default-src 'none'/);
};
const refusal = (response, status) => { inspect(response); assert.equal(response.status, status);
  assert.equal(rawCount(response, "location"), 0); privatePolicy(response); };
const privateRedirect = (response, location) => { inspect(response); assert.equal(response.status, 303);
  assert.equal(rawCount(response, "location"), 1); assert.equal(response.headers.location, location); privatePolicy(response); };
const step = async (label, run) => { caseLabel = label; await run(); };

// Spellings Node or Next normalizes before Proxy sees them: only the public edge can reject these.
const preProxy = [];
let passed = false;
try {
  stage = "startup";
  let raw;
  for (let attempt = 0; ; attempt++) {
    try { raw = await send(card + query); break; }
    catch (error) {
      if (attempt === 120 || server.exitCode !== null || error?.code !== "ECONNREFUSED") { failures.server++; throw new Error(); }
      await sleep(250);
    }
  }
  stage = "cases";
  await step("tap-disabled", () => privateRedirect(raw, "/nfc/confirm/unavailable"));
  await step("tap-lowercase", async () => privateRedirect(await send(card + query.toLowerCase()), "/nfc/confirm/unavailable"));
  const ie = { "user-agent": "Mozilla/5.0 Trident/7.0" };
  await step("legacy-ie-site", async () => {
    const legacy = await send("/essays", ie);
    inspect(legacy);
    assert.equal(legacy.status, 307);
    assert.equal(rawCount(legacy, "location"), 1);
    assert.equal(legacy.headers.location, "/ie-incompatible.html");
  });
  await step("legacy-ie-tap", async () => privateRedirect(await send(card + query, ie), "/nfc/confirm/unavailable"));
  await step("invalid-nfc-paths", async () => {
    for (const path of [card + "/" + query, "/NFC/" + ref + query, "/nfc/confirm/unavailable" + query, "/nfc/not-a-tap" + query]) {
      refusal(await send(path, ie), 400);
    }
  });
  await step("confirm-document", async () => {
    const page = await send("/nfc/confirm/unavailable");
    inspect(page);
    assert.equal(page.status, 200);
    assert.ok(page.body.includes("self.__next_f.push"));
    assert.ok(page.body.includes("Can&#x27;t check this card") || page.body.includes("Can't check this card"));
    assert.equal(page.headers["referrer-policy"], "origin");
    assert.match(page.headers["cache-control"], /no-store/);
    const policy = page.headers["content-security-policy"];
    const nonce = /'nonce-([^']+)'/.exec(policy)?.[1];
    assert.ok(nonce);
    assert.match(policy, /frame-ancestors 'none'/);
    assert.equal(policy.includes("unsafe-inline"), false);
    assert.ok(page.body.includes('nonce="' + nonce + '"'));
    assert.equal(page.headers["set-cookie"], undefined);
  });
  await step("confirm-flight", async () => {
    let flight = await send("/nfc/confirm/unavailable", rscHeaders);
    if (flight.status === 307) {
      inspect(flight);
      assert.equal(rawCount(flight, "location"), 1);
      const destination = new URL(flight.headers.location, "https://sophomores.co");
      assert.equal(destination.origin, "https://sophomores.co");
      assert.equal(destination.pathname, "/nfc/confirm/unavailable");
      assert.match(destination.search, /^\?_rsc(?:=[A-Za-z0-9_-]+)?$/);
      flight = await send(destination.pathname + destination.search, rscHeaders);
    }
    inspect(flight);
    assert.equal(flight.status, 200);
    assert.match(flight.headers["content-type"], /text\/x-component/);
    assert.ok(flight.body.length > 0);
  });
  await step("confirm-post-disabled", async () =>
    privateRedirect(await send(card, formHeaders, "POST", "confirmation=" + ref), "/nfc/confirm/stale"));
  await step("speculative-tap", async () => {
    for (const headers of [{ "sec-purpose": "prefetch" }, { purpose: "prefetch" }, { rsc: "1" },
      { accept: "text/x-component" }, { "next-router-prefetch": "1" }, { "next-router-state-tree": "%5B%5D" }]) {
      refusal(await send(card + query, headers), 204);
    }
  });
  await step("tap-head", async () => refusal(await send(card + query, {}, "HEAD"), 405));
  await step("tap-options", async () => refusal(await send(card + query, {}, "OPTIONS"), 204));
  await step("wrong-origin", async () => {
    for (const headers of [{ host: "evil.example" }, { host: "www.sophomores.co" }, { host: "sophomores.co:8443" },
      { "x-forwarded-proto": "http" }]) {
      refusal(await send(card + query, headers), 400);
    }
  });
  await step("post-with-query", async () => refusal(await send(card + query, formHeaders, "POST", "confirmation=" + ref), 400));
  await step("document-with-query", async () => {
    for (const search of [query, "?_rsc=abcde&picc=" + sentinels[0], "?_rsc&cmac=" + sentinels[1]]) {
      refusal(await send("/nfc/confirm/unavailable" + search), 400);
      refusal(await send("/nfc/confirm/unavailable" + search, rscHeaders), 400);
    }
  });
  await step("document-post", async () => refusal(await send("/nfc/confirm/unavailable", { origin: "https://sophomores.co" }, "POST", ""), 405));
  await step("other-nfc-paths", async () => {
    for (const path of ["/nfc" + query, "/nfc/" + query, "/nfc/confirm" + query, "/nfc/confirm/" + query,
      "/NFC/confirm/unavailable" + query, "/nfc/" + ref + "/x" + query]) {
      refusal(await send(path), 400);
    }
  });
  await step("encoded-nfc-paths", async () => {
    for (const path of ["/%6Efc/" + ref + query, "/nf%63/" + ref + query, "/nfc%2F" + ref + query,
      "/%6efc/confirm/unavailable" + query, "/%4EFC/" + ref + query]) {
      refusal(await send(path), 400);
    }
  });
  // A 400 must carry the full refusal policy; a 303 the full private redirect; a 308 is Next's same-origin
  // echo of the exact tap URL. The latter two are known pre-Proxy exceptions.
  // Each spelling is pinned to the one answer observed on this Next pin, so a regression fails instead of
  // silently moving into another bucket.
  for (const [label, path, expected] of [["double-slash", "/" + card + query, 308],
    ["backslash-leading", "/\\nfc/" + ref + query, 308], ["backslash-inner", "/nfc\\" + ref + query, 308],
    ["dot-leading", "/./nfc/" + ref + query, 303], ["dot-inner", "/nfc/./" + ref + query, 303],
    ["dotdot", "/x/../nfc/" + ref + query, 303], ["encoded-dot", "/%2e/nfc/" + ref + query, 303],
    ["uppercase", "/NFC/" + ref + query, 400]]) {
    await step("spelling-" + label, async () => {
      const response = await send(path);
      assert.equal(response.status, expected);
      if (response.status === 400) refusal(response, 400);
      else if (response.status === 303) privateRedirect(response, "/nfc/confirm/unavailable");
      else {
        inspect(response, card + query);
        assert.equal(response.status, 308);
        assert.equal(rawCount(response, "location"), 1);
        assert.equal(response.headers.location, card + query);
        assert.equal(rawCount(response, "refresh"), 1);
        assert.equal(response.headers.refresh, "0;url=" + card + query);
        assert.equal(response.body, card + query);
        assert.equal(response.headers["set-cookie"], undefined);
        assert.equal(rawCount(response, "set-cookie"), 0);
      }
      preProxy.push({ label, status: response.status, exception: response.status !== 400 });
    });
  }
  await step("forged-private-headers", async () => {
    const forged = await send("/nfc/confirm/unavailable", { "x-nonce": "forged", "x-sophomores-nfc-nonce": "forged",
      "x-sophomores-nfc-proof": sentinels[0], "x-sophomores-nfc-ingress": sentinels[1] });
    inspect(forged);
    assert.equal(forged.status, 200);
    assert.equal(forged.body.includes('nonce="forged"'), false);
  });
  for (const state of ["unavailable", "stale", "signed-out"]) {
    await step("state-" + state, async () => {
      const page = await send("/nfc/confirm/" + state);
      inspect(page);
      assert.equal(page.status, 200);
      assert.ok(page.body.includes("self.__next_f.push"));
      assert.match(page.headers["cache-control"], /no-store/);
      assert.match(page.headers["x-robots-tag"], /noindex/);
    });
  }
  caseLabel = "none";
  passed = true;
} catch {
  // Fixed diagnostics only: the stage and case label, never anything from the error.
  if (stage === "cases") failures.case++;
  console.error("FAIL stage=" + stage + " key=" + (stage === "cases" ? "case" : "server") + " case=" + caseLabel);
} finally {
  stage = "shutdown";
  if (server.exitCode === null) server.kill("SIGTERM");
  await completed;
  await Promise.all(serverStreams);
  // The CLI can exit before an owned compiler helper notices shutdown.
  // Leave a bounded grace window, with the outer guard supervising both.
  await sleep(1_500);
}

// Next also writes trace and cache files during the run; scan every file under .next changed since start.
stage = "files";
const scanFile = path => new Promise((resolve, reject) => {
  let carry = "";
  let found = false;
  createReadStream(path, { encoding: "latin1" })
    .on("data", data => { const window = carry + data; if (containsSentinel(window)) found = true; carry = window.slice(-(longest - 1)); })
    .on("error", reject).on("end", () => resolve(found));
});
const devTrace = join(process.cwd(), ".next", "dev", "trace");
const written = [];
let unchanged = 0;
const walk = dir => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.isFile()) {
      if (statSync(path).mtimeMs >= startedAt - 1_000) written.push(path);
      else unchanged++;
    }
  }
};
try { walk(join(process.cwd(), ".next")); } catch { failures.fileWalk++; }
let devTraceHit = false;
for (const path of written) {
  let found;
  try { found = await scanFile(path); } catch { failures.fileScan++; continue; }
  if (!found) continue;
  // `next dev` records every request URL in its local trace; `next start` must write none.
  if (mode === "dev" && path === devTrace) devTraceHit = true;
  else failures.fileHit++;
}
if (capture.hits) failures.outputHit = capture.hits;

const exceptions = preProxy.filter(item => item.exception);
const failed = Object.values(failures).reduce((sum, value) => sum + value, 0);
console.log("next " + mode + " " + declared + ": responses=" + responses + " outputBytes=" + capture.bytes +
  " filesScanned=" + written.length + " preProxyCases=" + preProxy.length + " preProxyExceptions=" + exceptions.length);
console.log("failures: " + Object.entries(failures).map(([key, value]) => key + "=" + value).join(" "));
// Every known pre-Proxy exception on its own line: Node or Next answered before Proxy saw the raw target,
// so only the public edge can reject it. These are outside what this local check proves.
for (const item of preProxy) {
  console.log((item.exception ? "pre-Proxy exception " : "caught by Proxy ") + item.label + " status=" + item.status);
}
// Known exclusions, stated explicitly.
console.log("excluded: .next/dev/trace in dev mode (known dev-only sink of request URLs) hit=" + devTraceHit +
  "; never tap a real card against next dev");
console.log("excluded: files under .next unchanged since the run began count=" + unchanged);
console.log("excluded: anything outside .next and the child's stdout/stderr (OS temp, guard logs, other processes): not scanned");
if (failed) process.exitCode = 1;
else if (passed) {
  console.log("PASS local synthetic subset, NFC off. Covered: " + responses + " responses, " + covered.inspected +
    " inspected (body, normalized headers, " + covered.rawHeaderFields + " raw header fields, " + covered.trailerFields +
    " trailer fields), " + covered.privatePolicy + " with the full private refusal/redirect policy. Scanned: child stdout/stderr " +
    (mode === "start" ? "of next build and next start" : "of next dev") + " (" + capture.bytes + " bytes) and " + written.length +
    " files written under .next. Excluded: " + (mode === "dev" ? ".next/dev/trace (known dev-only sink, hit=" + devTraceHit + "), " : "") +
    unchanged + " unchanged .next files, and every sink outside this process tree. Not proof for the " + exceptions.length +
    " pre-Proxy exceptions above, the edge, origin, backups or the NFC-on path.");
}
