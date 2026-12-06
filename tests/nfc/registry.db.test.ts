import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { postgresAdapter, type PostgresAdapter, sql } from "@payloadcms/db-postgres";
import { buildConfig, createLocalReq, getPayload } from "payload";
import { Pool } from "pg";
import { nfcCollections } from "../../src/payload/collections/nfc";
import * as migration from "../../src/payload/migrations/20261122_153000_nfc_storage";
import { resolveNfcTap } from "../../src/lib/nfc/storage";
import { loadNfcKeyFile } from "../../src/lib/nfc/key-file";
import { bindCard, mergeKeyFile, revokeCard, stockBundle } from "../../scripts/nfc-registry-operations";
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
  skip: process.env.NFC_REGISTRY_DATABASE_TESTS !== "1", timeout: 90_000,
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
  const req = () => createLocalReq({}, payload);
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
    const result = await provisionCard({ root: fixtureRoot(), cardRef: ref, epoch: 1, transmit: async (apdu) => {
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
  // Host step: the bundle's keys go into a 0600 key file, read back the way the app reads it.
  const keyDir = mkdtempSync(join(tmpdir(), "nfc-registry-proof-"));
  t.after(() => rmSync(keyDir, { recursive: true, force: true }));
  const keyPath = join(keyDir, "keys.json");
  assert.equal(mergeKeyFile(keyPath, bundle, process.getuid?.() ?? 0), 4);
  assert.equal(mergeKeyFile(keyPath, bundle, process.getuid?.() ?? 0), 0);
  const changed = { ...bundle, cards: [{ ...cards[0], fileKeyHex: "00".repeat(16) }] };
  assert.throws(() => mergeKeyFile(keyPath, changed, process.getuid?.() ?? 0), /different value/);
  assert.deepEqual(new Map([...loadNfcKeyFile(keyPath)].map(([name, key]) => [name, key.toString("hex")])),
    new Map([...keys].map(([name, key]) => [name, key.toString("hex")])));
  const secrets = { fingerprintSecret: Buffer.alloc(32, 0xdf), readVerifierKey: async (ref: string) => keys.get(ref) ?? null };
  const [first, second] = cards.map((card) => card.ref);

  // A key the app can't read stops the batch before any row.
  await assert.rejects(stockBundle(await req(), secrets, bundle, new Map([...keys].slice(1)), actor), /missing or differs/);
  assert.deepEqual(await counts(), { cards: 0, epochs: 0, events: 0 });

  // Stock: one card, epoch and event per card; high-water starts at the readback; no key or UID bytes stored.
  assert.deepEqual(await stockBundle(await req(), secrets, bundle, loadNfcKeyFile(keyPath), actor), [first, second]);
  assert.deepEqual(await counts(), { cards: 2, epochs: 2, events: 2 });
  const epochs = (await control.query("SELECT last_read_counter::int AS counter, status FROM nfc_card_epochs")).rows;
  assert.deepEqual(epochs.map((row) => [row.counter, row.status]), [[1, "active"], [1, "active"]]);
  const stored = JSON.stringify((await control.query(
    "SELECT row_to_json(c)::text || row_to_json(e)::text AS row FROM nfc_cards c JOIN nfc_card_epochs e ON e.card_id = c.id")).rows);
  for (const card of cards) {
    for (const secret of [card.metaKeyHex, card.fileKeyHex, card.uidHex]) assert.equal(stored.includes(secret), false);
  }

  // A rerun of the same bundle is refused as a whole.
  await assert.rejects(stockBundle(await req(), secrets, bundle, keys, actor));
  assert.deepEqual(await counts(), { cards: 2, epochs: 2, events: 2 });

  // Bind: one active card per member.
  assert.deepEqual(await bindCard(await req(), first, member, actor), { ref: first, status: "active" });
  await assert.rejects(bindCard(await req(), second, member, actor), /already has an active card/);

  // The station's own readback URI is stale; a fresh read of the same card resolves for its member.
  const principal = { userId: member, emailVerified: true };
  assert.equal(await resolveNfcTap(await req(), principal, readbacks[1], secrets), null);
  for (const apdu of [selectNdefApplication(), selectNdefFile()]) assert.equal((await sims[1].transmit(apdu)).sw, 0x9000);
  const fresh = await sims[1].transmit(isoReadBinary(FILE_02H_LENGTH));
  assert.ok(await resolveNfcTap(await req(), principal, `https://${fresh.data.toString("ascii", 7)}`, secrets));

  // Revoke as lost, replaced by the second card for the same member.
  assert.deepEqual(await revokeCard(await req(), first, "lost", actor, second),
    { ref: first, status: "retired", replacement: second, replacementStatus: "active" });
  const after = (await control.query("SELECT ref, status, member_id FROM nfc_cards")).rows;
  assert.deepEqual(after.map((row) => `${row.ref} ${row.status} ${row.member_id}`).sort(),
    [`${first} retired ${member}`, `${second} active ${member}`].sort());
  const actions = (await control.query("SELECT action FROM nfc_card_events")).rows.map((row) => row.action as string);
  assert.deepEqual(actions.sort(), ["issue", "replace", "revoke", "stock", "stock"]);
});
