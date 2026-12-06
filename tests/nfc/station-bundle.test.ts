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

test("09: the batch cap of 20 cards is enforced", () => {
  const twenty = Array.from({ length: MAX_CARDS_PER_BATCH }, (_, i) => card(i + 1));
  assert.doesNotThrow(() => validateBundle(bundle(twenty)));
  const twentyOne = [...twenty, card(21)];
  assert.throws(() => validateBundle(bundle(twentyOne)), RangeError);
});

test("10: key refs must match the allowlist and differ within a card; short passphrases refused", () => {
  assert.throws(() => validateBundle(bundle([{ ...card(1), fileKeyRef: "KEY_C0001_META" }])));
  assert.throws(() => validateBundle(bundle([{ ...card(1), metaKeyRef: "nfc_tap_key_lower" }])));
  assert.throws(() => sealBundle(bundle(), "short"), RangeError);
});
