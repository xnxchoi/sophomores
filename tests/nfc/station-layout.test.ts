import assert from "node:assert/strict";
import { createCipheriv, randomBytes } from "node:crypto";
import test from "node:test";
import {
  assertTapParsesServerSide,
  buildFile02h,
  deriveCardKey,
  fixtureRoot,
  KEY_SLOTS,
  PICC_OFFSET,
  SDM_MAC_OFFSET,
  stationKeyInput,
} from "../../scripts/nfc-station/layout";
import { computeAesSdmMac, verifySunTap, type SunCardSnapshot } from "../../src/lib/nfc/sun-verifier";

const REF = "AAAAAAAAAAAAAAAAAAAAAQ";
const UID = Buffer.from("04a1b2c3d4e5f6", "hex");

test("01: file 02h template is 107 bytes with the fixed header and offsets 53 and 91", () => {
  const file = buildFile02h(REF);
  assert.equal(file.length, 107);
  assert.equal(file.subarray(0, 7).toString("hex"), "0069d101655504");
  assert.equal(file.toString("ascii", PICC_OFFSET, PICC_OFFSET + 32), "0".repeat(32));
  assert.equal(file.toString("ascii", PICC_OFFSET + 32, SDM_MAC_OFFSET), "&cmac=");
  assert.equal(file.toString("ascii", SDM_MAC_OFFSET, SDM_MAC_OFFSET + 16), "0".repeat(16));
});

test("02: malformed card refs are refused before any byte is built", () => {
  for (const ref of ["short", "AAAAAAAAAAAAAAAAAAAAA+", "AAAAAAAAAAAAAAAAAAAAAB", "a".repeat(22) + "/"]) {
    assert.throws(() => buildFile02h(ref), RangeError);
  }
});

test("03: a station-filled tap parses with the server's own parser", () => {
  const file = buildFile02h(REF);
  assertTapParsesServerSide(file, "0123456789ABCDEF0123456789ABCDEF", "0123456789ABCDEF");
  assert.throws(() => assertTapParsesServerSide(file, "lowercase0123456789abcdef0123", "0123456789ABCDEF"));
});

test("04: key inputs are unique per slot and epoch and reject bad UIDs and epochs", () => {
  const seen = new Set<string>();
  for (const slot of Object.values(KEY_SLOTS)) {
    for (const epoch of [1, 2]) seen.add(stationKeyInput(UID, slot, epoch).toString("hex"));
  }
  assert.equal(seen.size, 10);
  assert.throws(() => stationKeyInput(Buffer.alloc(6), KEY_SLOTS.metaRead, 1), RangeError);
  assert.throws(() => stationKeyInput(UID, KEY_SLOTS.metaRead, 0), RangeError);
  assert.throws(() => stationKeyInput(UID, KEY_SLOTS.metaRead, 256), RangeError);
});

test("05: derived card keys differ by slot and epoch, and fixtureRoot is labelled and deterministic", () => {
  const root = fixtureRoot();
  assert.equal(root.length, 16);
  assert.deepEqual(fixtureRoot(), root);
  const meta = deriveCardKey(root, UID, KEY_SLOTS.metaRead, 1);
  assert.notDeepEqual(meta, deriveCardKey(root, UID, KEY_SLOTS.fileRead, 1));
  assert.notDeepEqual(meta, deriveCardKey(root, UID, KEY_SLOTS.metaRead, 2));
});

test("06: a tap built from derived keys is accepted by the server verifier, and a stale epoch key is rejected", () => {
  const root = fixtureRoot();
  const metaKey = deriveCardKey(root, UID, KEY_SLOTS.metaRead, 1);
  const fileKey = deriveCardKey(root, UID, KEY_SLOTS.fileRead, 1);
  const counter = 7;
  // Self-consistency only: the byte-level proof is the NXP vector suite, pending.
  const plain = Buffer.concat([Buffer.of(0xc7), UID, Buffer.from([counter, 0, 0]), randomBytes(5)]);
  const cipher = createCipheriv("aes-128-cbc", metaKey, Buffer.alloc(16)).setAutoPadding(false);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const picc = encrypted.toString("hex").toUpperCase();
  const mac = computeAesSdmMac(fileKey, { uid: UID, counter }, Buffer.from(`${picc}&cmac=`, "ascii"))
    .toString("hex").toUpperCase();
  const file = buildFile02h(REF);
  assertTapParsesServerSide(file, picc, mac);
  const filled = Buffer.from(file);
  filled.write(picc, PICC_OFFSET, "ascii");
  filled.write("&cmac=", PICC_OFFSET + 32, "ascii");
  filled.write(mac, SDM_MAC_OFFSET, "ascii");
  const uri = `https://${filled.toString("ascii", 7)}`;
  const snapshot = (keyMeta: Uint8Array): SunCardSnapshot => ({
    cardRef: REF, profile: "aes-sun-v1", epochId: "epoch-1", status: "active", lastReadCounter: null,
    metaReadKey: keyMeta, fileReadKey: fileKey, matchesUid: (candidate) => candidate.equals(UID),
  });
  assert.ok(verifySunTap(uri, snapshot(metaKey)));
  const staleMeta = deriveCardKey(root, UID, KEY_SLOTS.metaRead, 2);
  assert.equal(verifySunTap(uri, snapshot(staleMeta)), null);
});
