import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { postgresAdapter, type PostgresAdapter, sql } from "@payloadcms/db-postgres";
import { buildConfig, createLocalReq, getPayload } from "payload";
import { Pool } from "pg";
import { nfcCollections } from "../../src/payload/collections/nfc";
import * as migration from "../../src/payload/migrations/20261122_153000_nfc_storage";
import { resolveNfcTap } from "../../src/lib/nfc/storage";
import { refusalLine } from "../../scripts/nfc-key-custody";
import { bindCard, opsPrincipal, revokeCard, stockBundle } from "../../scripts/nfc-registry-operations";
import { keyDigest, syntheticBundle } from "./key-custody-driver";
import { validateBundle, type Bundle, type BundleCard } from "../../scripts/nfc-station/bundle";
import { fixtureRoot, FILE_02H_LENGTH } from "../../scripts/nfc-station/layout";
import { isoReadBinary, selectNdefApplication, selectNdefFile } from "../../scripts/nfc-station/protocol";
import { provisionCard } from "../../scripts/nfc-station/provision";
import { SimulatedNtag424 } from "../../scripts/nfc-station/simulator";
import { capturePayloadTestLifecycle } from "../support/payload-lifecycle";
import { isolateTransport } from "../commerce/core/payment-postgres-fixture";
import { proofTargets } from "../support/proof-ports.mjs";

const { container: name, port, database } = proofTargets.nfcRegistry;
const url = `postgres://postgres@127.0.0.1:${port}/${database}`;

// Station to registry on migrated Postgres: two simulated cards are provisioned with the fixture root,
// put in a bundle, stocked, bound, checked against a replayed station readback, then revoked with a
// replacement. Synthetic keys only; no reader, no real card.
test("NFC registry: stock from a station bundle, bind, refuse the readback replay, revoke with replacement", {
  skip: process.env.NFC_REGISTRY_DATABASE_TESTS !== "1", timeout: 300_000,
}, async (t) => {
  const [container] = JSON.parse(execFileSync("docker", ["inspect", name], { encoding: "utf8" }));
  assert.equal(container.State.Running, true);
  assert.match(container.Config.Labels["sphmrs.database-proof.run"], /^[0-9a-f-]{36}$/);
  assert.deepEqual(container.HostConfig.PortBindings, { "5432/tcp": [{ HostIp: "127.0.0.1", HostPort: String(port) }] });
  isolateTransport(t, port);
  const poolOptions = { connectionString: url, max: 6, options: "-c statement_timeout=10000 -c lock_timeout=8000" };
  const payload = await getPayload({ key: randomUUID(), config: buildConfig({
    secret: randomUUID(), telemetry: false, admin: { disable: true, user: "admins" }, typescript: { autoGenerate: false },
    db: postgresAdapter({ pool: poolOptions, idType: "uuid", push: false }),
    collections: [{ slug: "users", fields: [] }, { slug: "admins", auth: true, fields: [] }, ...nfcCollections],
  }) });
  const close = capturePayloadTestLifecycle(payload);
  const control = new Pool(poolOptions);
  t.after(async () => { try { await close(); } finally { await control.end(); } });

  const { drizzle } = payload.db as unknown as PostgresAdapter;
  const [member, actor] = [randomUUID(), randomUUID()];
  await drizzle.execute(sql`CREATE TABLE users (id uuid PRIMARY KEY, email_verified boolean NOT NULL DEFAULT true, membership_status text NOT NULL DEFAULT 'approved'); CREATE TABLE admins (id uuid PRIMARY KEY)`);
  await drizzle.execute(sql`INSERT INTO users (id) VALUES (${member})`);
  await drizzle.execute(sql`INSERT INTO admins VALUES (${actor})`);
  await drizzle.transaction(async (db) => migration.up({ db, payload, req: await createLocalReq({}, payload) }));
  // The registry's own writer: a non-superuser role with the grants in deployment/ops/nfc-registry-role.sql,
  // CONNECTION LIMIT 1, on its own pool. Setup above stays on the owner; every NFC write goes through this.
  const writerRole = "sophomores_nfc_registry";
  await control.query(`CREATE ROLE ${writerRole} LOGIN CONNECTION LIMIT 1`);
  const grants = readFileSync(new URL("../../deployment/ops/nfc-registry-role.sql", import.meta.url), "utf8")
    .split("\n").filter((line) => line.startsWith("GRANT ")).join("\n").replaceAll(':"db"', `"${database}"`);
  await control.query(grants);
  const writerOptions = { connectionString: `postgres://${writerRole}@127.0.0.1:${port}/${database}`, max: 1,
    options: "-c statement_timeout=10000 -c lock_timeout=8000" };
  const writer = await getPayload({ key: randomUUID(), config: buildConfig({
    secret: randomUUID(), telemetry: false, admin: { disable: true, user: "admins" }, typescript: { autoGenerate: false },
    db: postgresAdapter({ pool: writerOptions, idType: "uuid", push: false }),
    collections: [{ slug: "users", fields: [] }, { slug: "admins", auth: true, fields: [] }, ...nfcCollections],
  }) });
  t.after(async () => { await capturePayloadTestLifecycle(writer)(); });
  const req = () => createLocalReq({}, writer);
  const counts = async () => (await control.query(`SELECT
      (SELECT count(*)::int FROM nfc_cards) AS cards, (SELECT count(*)::int FROM nfc_card_epochs) AS epochs,
      (SELECT count(*)::int FROM nfc_card_events) AS events`)).rows[0];

  // Station: provision two simulated cards and keep the readback URI each one produced.
  const keys = new Map<string, Buffer>();
  const cards: BundleCard[] = [];
  const sims: SimulatedNtag424[] = [];
  const readbacks: string[] = [];
  for (const n of [1, 2]) {
    const sim = new SimulatedNtag424({ uid: Buffer.from([0x04, n, n, n, n, n, n]) });
    const ref = Buffer.alloc(16, n).toString("base64url");
    const result = await provisionCard({ root: fixtureRoot(), cardRef: ref, epoch: 1, journal: async () => {}, transmit: async (apdu) => {
      const response = await sim.transmit(apdu);
      if (apdu[1] === 0xb0) readbacks[n] = `https://${response.data.toString("ascii", 7)}`;
      return response;
    } });
    const [metaKeyRef, fileKeyRef] = [`KEY_C${n}_META`, `KEY_C${n}_FILE`];
    keys.set(metaKeyRef, result.metaKey).set(fileKeyRef, result.fileKey);
    cards.push({ ref, uidHex: result.uid.toString("hex"), epoch: 1, metaKeyRef, fileKeyRef,
      metaKeyHex: result.metaKey.toString("hex"), fileKeyHex: result.fileKey.toString("hex"), readbackCounter: result.readbackCounter });
    sims[n] = sim;
  }
  const bundle: Bundle = { format: "sph-nfc-bundle/v1", batch: "proof-1", profile: "aes-sun-v1", cards };
  validateBundle(bundle);
  // Key custody in the ops runner container, on a named volume: root writes, the app uid (1000) reads.
  const image = execFileSync("docker", ["images", "ghcr.io/xnxchoi/sophomores-key-grant", "--format", "{{.ID}}"], { encoding: "utf8" })
    .split("\n")[0];
  assert.ok(image, "needs a local ops runner image (ghcr.io/xnxchoi/sophomores-key-grant)");
  const volume = `nfc-registry-keys-${randomUUID().slice(0, 8)}`;
  execFileSync("docker", ["volume", "create", "--label", "sphmrs.nfc-registry-proof=1", volume]);
  const inputs = mkdtempSync(join(tmpdir(), "nfc-registry-proof-"));
  t.after(() => {
    rmSync(inputs, { recursive: true, force: true });
    execFileSync("docker", ["volume", "rm", volume]);
  });
  writeFileSync(join(inputs, "bundle.json"), JSON.stringify(bundle));
  writeFileSync(join(inputs, "changed.json"), JSON.stringify({ ...bundle, cards: [{ ...cards[0], fileKeyHex: "00".repeat(16) }] }));
  const repo = fileURLToPath(new URL("../..", import.meta.url));
  const driver = "node --import /app/node_modules/tsx/dist/loader.mjs /w/tests/nfc/key-custody-driver.ts";
  const inContainer = (user: string, script: string, extraCaps: string[] = []) => execFileSync("docker", [
    "run", "--rm", "--pull=never", "--network", "none", "--platform", "linux/amd64", "--cap-drop", "ALL",
    // Root needs CHOWN (hand the file to the app user) and DAC_READ_SEARCH (read the app-owned 0600 file).
    ...(user === "0:0" ? ["--cap-add", "CHOWN", "--cap-add", "DAC_READ_SEARCH"] : []), ...extraCaps.flatMap((cap) => ["--cap-add", cap]), "--user", user,
    "-v", `${volume}:/keys${user === "0:0" ? "" : ":ro"}`, "-v", `${repo}:/w:ro`, "-v", `${inputs}:/in:ro`,
    "--workdir", "/tmp", "--entrypoint", "sh", image, "-c", script,
  ], { encoding: "utf8", timeout: 120_000 }).trim().split("\n").map((line) => JSON.parse(line));
  const asRoot = (script: string) => inContainer("0:0", script);
  const asApp = (uid = 1000) => inContainer(`${uid}:${uid}`, `${driver} read`)[0];

  const [added, owner] = asRoot(`mkdir /keys/nfc && chown 0:1000 /keys/nfc && chmod 0750 /keys/nfc && ${driver} import-file /in/bundle.json && ${driver} stat`);
  assert.deepEqual(added, { added: 4 });
  assert.deepEqual({ ...owner, ino: undefined }, { uid: 1000, gid: 1000, mode: "600", ino: undefined });
  assert.deepEqual(asApp(), { digest: keyDigest(keys), count: 4 });
  assert.deepEqual(asApp(1001), { refused: "wrong-user" });
  // A 0700 root:root directory is not traversable by the app user, so the app (and inventory) can't read the file.
  asRoot("chmod 0700 /keys/nfc && chgrp 0 /keys/nfc && echo '{}'");
  assert.deepEqual(asApp(), { refused: "key-file-rejected" });
  // The importer refuses that layout too, then works again once it is root:<app gid> 0750.
  assert.deepEqual(asRoot(`${driver} import-file /in/bundle.json`), [{ refused: "key-dir-layout" }]);
  // Same bundle again: nothing new, file untouched. A different value for an existing name is refused.
  const [again, same, conflict] = asRoot(`chgrp 1000 /keys/nfc && chmod 0750 /keys/nfc && ${driver} import-file /in/bundle.json && ${driver} stat && ${driver} import-file /in/changed.json`);
  assert.deepEqual(again, { added: 0 });
  assert.equal(same.ino, owner.ino);
  assert.deepEqual(conflict, { refused: "key-conflict" });
  // An existing file with the wrong mode is refused even when the import would change nothing.
  // (Test setup only: FOWNER lets the fixture change the app-owned file's mode; the importer never has it.)
  inContainer("0:0", "chmod 0644 /keys/nfc/keys.json && echo '{}'", ["FOWNER"]);
  assert.deepEqual(asRoot(`${driver} import-file /in/bundle.json`), [{ refused: "key-file-rejected" }]);
  inContainer("0:0", "chmod 0600 /keys/nfc/keys.json && echo '{}'", ["FOWNER"]);
  // Six importers with disjoint bundles start their critical sections together; none of their keys is lost.
  const importers = [1, 2, 3, 4, 5, 6];
  const results = asRoot(`${importers.map((n) => `${driver} import-synthetic ${n} ${importers.length} &`).join(" ")} wait`);
  assert.deepEqual(results, importers.map(() => ({ added: 4 })));
  const expected = new Map(keys);
  for (const n of importers) {
    for (const card of syntheticBundle(n).cards) {
      expected.set(card.metaKeyRef, Buffer.from(card.metaKeyHex, "hex")).set(card.fileKeyRef, Buffer.from(card.fileKeyHex, "hex"));
    }
  }
  assert.deepEqual(asApp(), { digest: keyDigest(expected), count: 4 + 4 * importers.length });

  const secrets = { fingerprintSecret: Buffer.alloc(32, 0xdf), readVerifierKey: async (ref: string) => keys.get(ref) ?? null };
  const [first, second] = cards.map((card) => card.ref);

  // A key the app can't read stops the batch before any row.
  await assert.rejects(stockBundle(await req(), secrets, bundle, new Map([...keys].slice(1)), actor), { code: "key-missing" });
  assert.deepEqual(await counts(), { cards: 0, epochs: 0, events: 0 });

  // Stock: one card, epoch and event per card; high-water starts at the readback; no key or UID bytes stored.
  assert.deepEqual(await stockBundle(await req(), secrets, bundle, keys, actor), [first, second]);
  assert.deepEqual(await counts(), { cards: 2, epochs: 2, events: 2 });
  const epochs = (await control.query("SELECT last_read_counter::int AS counter, status FROM nfc_card_epochs")).rows;
  assert.deepEqual(epochs.map((row) => [row.counter, row.status]), [[1, "active"], [1, "active"]]);
  const stored = JSON.stringify((await control.query(
    "SELECT row_to_json(c)::text || row_to_json(e)::text AS row FROM nfc_cards c JOIN nfc_card_epochs e ON e.card_id = c.id")).rows);
  for (const card of cards) {
    for (const secret of [card.metaKeyHex, card.fileKeyHex, card.uidHex]) assert.equal(stored.includes(secret), false);
  }

  // A rerun of the same bundle is refused as a whole, and the CLI line carries no ref or fingerprint.
  const rerun = await stockBundle(await req(), secrets, bundle, keys, actor).then(() => null, (error: unknown) => error);
  assert.ok(rerun);
  const line = refusalLine("nfc-registry", rerun);
  assert.equal(line, "nfc-registry refused: unexpected-failure");
  assert.deepEqual(await counts(), { cards: 2, epochs: 2, events: 2 });

  // Bind and revoke run as the ops principal (a super-admin admins row) through changeNfcBinding.
  const issuer = () => createLocalReq({ user: opsPrincipal({ id: actor, role: "admin" }) as never }, payload);
  await assert.rejects(bindCard(await req(), first, member), { code: "binding-refused" }, "no issuer, no binding");
  assert.deepEqual(await bindCard(await issuer(), first, member), { ref: first, status: "active" });
  await assert.rejects(bindCard(await issuer(), second, member), { code: "binding-refused" }, "one active card per member");

  // Parallel calls on the writer's one-connection pool: every call settles. A call that waited forever for a client
  // held by a transaction would fail this step at the deadline, not hang the proof.
  const beforeParallel = await counts();
  let deadline: NodeJS.Timeout | undefined;
  const settled = await Promise.race([
    Promise.allSettled(Array.from({ length: 4 }, async () => bindCard(await issuer(), second, member))),
    new Promise<never>((_, reject) => { deadline = setTimeout(() => reject(new Error("parallel calls did not settle")), 60_000); }),
  ]).finally(() => clearTimeout(deadline));
  assert.equal(settled.length, 4);
  for (const outcome of settled) {
    assert.equal(outcome.status, "rejected");
    assert.equal((outcome.reason as { code?: string }).code, "binding-refused");
  }
  assert.deepEqual(await counts(), beforeParallel, "refused parallel binds write nothing");

  // The station's own readback URI is stale; a fresh read of the same card resolves for its member.
  const principal = { userId: member, emailVerified: true };
  assert.equal(await resolveNfcTap(await req(), principal, readbacks[1], secrets), null);
  for (const apdu of [selectNdefApplication(), selectNdefFile()]) assert.equal((await sims[1].transmit(apdu)).sw, 0x9000);
  const fresh = await sims[1].transmit(isoReadBinary(FILE_02H_LENGTH));
  assert.ok(await resolveNfcTap(await req(), principal, `https://${fresh.data.toString("ascii", 7)}`, secrets));

  // Revoke as lost, replaced by the second card for the same member.
  assert.deepEqual(await revokeCard(await issuer(), first, "lost", second),
    { ref: first, status: "retired", replacement: second, replacementStatus: "active" });
  const after = (await control.query("SELECT ref, status, member_id FROM nfc_cards")).rows;
  assert.deepEqual(after.map((row) => `${row.ref} ${row.status} ${row.member_id}`).sort(),
    [`${first} retired ${member}`, `${second} active ${member}`].sort());
  const actions = (await control.query("SELECT action FROM nfc_card_events")).rows.map((row) => row.action as string);
  assert.deepEqual(actions.sort(), ["issue", "replace", "stock", "stock"]);
});
