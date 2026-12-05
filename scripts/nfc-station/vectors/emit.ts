// Regenerates scripts/nfc-station/vectors/station-vectors.json from the Node core.
// The Swift provisioning core and tests/nfc/station-vectors.test.ts both read that file.
// Sources are labelled per vector: RFC 4493 and AN10922 entries are published; the rest are
// internal cross-language checks, not NXP proof.
import { writeFileSync } from "node:fs";
import { aes128Cmac } from "../../../src/lib/nfc/aes-cmac";
import { buildFile02h, deriveCardKey, fixtureRoot, stationKeyInput, KEY_SLOTS } from "../layout";
import { diversifyStationAes128Key } from "../../../src/lib/nfc/station-diversification";

const h = (value: string) => Buffer.from(value, "hex");
const uid = h("04a1b2c3d4e5f6");
const rfcKey = "2b7e151628aed2a6abf7158809cf4f3c";
const rfcMessage = "6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710";
const cmac = [
  { message: "", length: 0, tag: "bb1d6929e95937287fa37d129b756746" },
  { message: rfcMessage.slice(0, 32), length: 16, tag: "070a16b46b4d4144f79bdd9dd04a287c" },
  { message: rfcMessage.slice(0, 80), length: 40, tag: "dfa66747de9ae63030ca32611497c827" },
  { message: rfcMessage, length: 64, tag: "51f0bebf7e3b9d92fc49741779363cfe" },
].map((v) => {
  const computed = aes128Cmac(h(rfcKey), h(v.message)).toString("hex");
  if (computed !== v.tag) throw new Error(`RFC 4493 mismatch at length ${v.length}`);
  return { source: "RFC 4493 section 4", key: rfcKey, message: v.message, tag: v.tag };
});

const root = "00112233445566778899aabbccddeeff";
const an10922 = [
  { source: "AN10922 Table 2 (published)", root, input: "04782e21801d803042f54e585020416275", key: "a8dd63a3b89d54b37ca802473fda9175" },
  { source: "internal OpenSSL cross-check (tests/nfc/sun-verifier.test.ts 03)", root, input: "02", key: "1071ae0aecc2714d6472fd34e8d51f6f" },
  { source: "internal OpenSSL cross-check (tests/nfc/sun-verifier.test.ts 03)", root, input: "000102030405060708090a0b0c0d0e", key: "5a3c7f6f0687f24f82dee7eda0970d08" },
  { source: "internal OpenSSL cross-check (tests/nfc/sun-verifier.test.ts 03)", root, input: "000102030405060708090a0b0c0d0e0f", key: "feed9fbd36cdb16819a72d30bcf9240b" },
  { source: "internal OpenSSL cross-check (tests/nfc/sun-verifier.test.ts 03)", root, input: "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e", key: "21c28cd89bb3147f66c7dbd4851cab20" },
].map((v) => {
  if (diversifyStationAes128Key(h(v.root), h(v.input)).toString("hex") !== v.key) throw new Error(`AN10922 mismatch ${v.input}`);
  return v;
});

const refs = ["AAAAAAAAAAAAAAAAAAAAAQ", "TPtfQCm-rtLEdcIXzaW7tQ"];
const file02h = refs.map((ref) => ({ ref, hex: buildFile02h(ref).toString("hex") }));
const stationKeyInputs = [
  { uidHex: uid.toString("hex"), slot: KEY_SLOTS.metaRead, epoch: 1, hex: stationKeyInput(uid, KEY_SLOTS.metaRead, 1).toString("hex") },
  { uidHex: uid.toString("hex"), slot: KEY_SLOTS.fileRead, epoch: 2, hex: stationKeyInput(uid, KEY_SLOTS.fileRead, 2).toString("hex") },
];
const stationKeys = [KEY_SLOTS.admin, KEY_SLOTS.metaRead, KEY_SLOTS.fileRead].map((slot) => ({
  source: "sphmrs internal (fixture root, labelled dry run only)",
  rootHex: fixtureRoot().toString("hex"),
  uidHex: uid.toString("hex"),
  slot,
  epoch: 1,
  keyHex: deriveCardKey(fixtureRoot(), uid, slot, 1).toString("hex"),
}));

const out = { schema: "sph-nfc-station-vectors/v1", cmac, an10922, file02h, stationKeyInputs, stationKeys };
writeFileSync(new URL("./station-vectors.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
process.stdout.write("wrote station-vectors.json\n");
