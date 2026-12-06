import assert from "node:assert/strict";
import test from "node:test";
import { MAX_CARDS_PER_BATCH, openBundle, sealBundle, validateBundle, type Bundle, type BundleCard } from "../../scripts/nfc-station/bundle";

const PASS = "correct horse battery staple";
const hex16 = (seed: number) => seed.toString(16).padStart(2, "0").repeat(16);

function card(index: number): BundleCard {
  const n = index.toString().padStart(4, "0");
  return {
    ref: `${"A".repeat(20)}${String.fromCharCode(65 + (index % 26))}Q`,
    uidHex: "04a1b2c3d4e5f6",
    epoch: 1,
    metaKeyRef: `KEY_C${n}_META`,
    fileKeyRef: `KEY_C${n}_FILE`,
    metaKeyHex: hex16(index + 1),
    fileKeyHex: hex16(index + 101),
    readbackCounter: 1,
  };
}

const bundle = (cards: BundleCard[] = [card(1), card(2)]): Bundle => ({
  format: "sph-nfc-bundle/v1", batch: "rehearsal-1", profile: "aes-sun-v1", cards,
});

test("07: a sealed bundle opens with the same passphrase and round-trips exactly", () => {
  const sealed = sealBundle(bundle(), PASS);
  assert.deepEqual(openBundle(sealed, PASS), bundle());
  assert.notEqual(sealed.toString("hex").includes(hex16(2)), true);
});

test("08: wrong passphrase, flipped ciphertext byte and bad magic all fail closed", () => {
  const sealed = sealBundle(bundle(), PASS);
  assert.throws(() => openBundle(sealed, "wrong passphrase value"));
  const tampered = Buffer.from(sealed);
  tampered[tampered.length - 1] ^= 0x01;
  assert.throws(() => openBundle(tampered, PASS));
  const badMagic = Buffer.from(sealed);
  badMagic[0] = 0x00;
  assert.throws(() => openBundle(badMagic, PASS), /header rejected/);
});

test("09: the batch cap of 10 cards is enforced", () => {
  assert.equal(MAX_CARDS_PER_BATCH, 10);
  const ten = Array.from({ length: MAX_CARDS_PER_BATCH }, (_, i) => card(i + 1));
  assert.doesNotThrow(() => validateBundle(bundle(ten)));
  const eleven = [...ten, card(11)];
  assert.throws(() => validateBundle(bundle(eleven)), RangeError);
});

test("10: key refs must match the allowlist and differ within a card; short passphrases refused", () => {
  assert.throws(() => validateBundle(bundle([{ ...card(1), fileKeyRef: "KEY_C0001_META" }])));
  assert.throws(() => validateBundle(bundle([{ ...card(1), metaKeyRef: "nfc_tap_key_lower" }])));
  assert.throws(() => sealBundle(bundle(), "short"), RangeError);
});

// A correctly sealed bundle whose plaintext is not valid JSON: the ops CLI prints a fixed code, never
// the decrypted text (a JSON parse error quotes it). Same header, KDF and AEAD as scripts/nfc-station/bundle.ts.
test("10b: a malformed bundle is refused with a fixed code that carries none of its contents", async () => {
  const { createCipheriv, pbkdf2Sync, randomBytes } = await import("node:crypto");
  const { openBundleOrRefuse, refusalLine } = await import("../../scripts/nfc-key-custody");
  const magic = Buffer.from("SPHNFCB2", "ascii");
  const [salt, iv] = [randomBytes(16), randomBytes(12)];
  const cipher = createCipheriv("aes-256-gcm", pbkdf2Sync(PASS, salt, 600_000, 32, "sha256"), iv, { authTagLength: 16 });
  cipher.setAAD(magic);
  const body = Buffer.concat([cipher.update("SENTINEL-NOT-JSON KEY_C0001_META deadbeef", "utf8"), cipher.final()]);
  const sealed = Buffer.concat([magic, salt, iv, cipher.getAuthTag(), body]);
  let caught: unknown;
  try {
    openBundleOrRefuse(sealed, PASS);
  } catch (error) {
    caught = error;
  }
  const line = refusalLine("nfc-registry", caught);
  assert.equal(line, "nfc-registry refused: bundle-rejected");
  assert.equal(/SENTINEL|KEY_C0001|deadbeef/.test(`${line} ${(caught as Error).message}`), false);
});
