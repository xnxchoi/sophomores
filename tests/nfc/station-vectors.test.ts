import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aes128Cmac } from "../../src/lib/nfc/aes-cmac";
import { diversifyStationAes128Key } from "../../src/lib/nfc/station-diversification";
import { buildFile02h, deriveCardKey, stationKeyInput } from "../../scripts/nfc-station/layout";

// The same JSON file drives the Swift provisioning core (tools/nfc-provisioner-ios). Any drift fails here.
const vectors = JSON.parse(
  readFileSync(new URL("../../scripts/nfc-station/vectors/station-vectors.json", import.meta.url), "utf8"),
) as {
  schema: string;
  cmac: { key: string; message: string; tag: string; source: string }[];
  an10922: { root: string; input: string; key: string; source: string }[];
  file02h: { ref: string; hex: string }[];
  stationKeyInputs: { uidHex: string; slot: number; epoch: number; hex: string }[];
  stationKeys: { rootHex: string; uidHex: string; slot: number; epoch: number; keyHex: string }[];
};

test("11: vector file schema is pinned", () => {
  assert.equal(vectors.schema, "sph-nfc-station-vectors/v1");
});

test("12: RFC 4493 CMAC vectors match the Node core", () => {
  for (const v of vectors.cmac) {
    assert.equal(aes128Cmac(Buffer.from(v.key, "hex"), Buffer.from(v.message, "hex")).toString("hex"), v.tag);
  }
});

test("13: AN10922 vectors match the Node core", () => {
  for (const v of vectors.an10922) {
    assert.equal(diversifyStationAes128Key(Buffer.from(v.root, "hex"), Buffer.from(v.input, "hex")).toString("hex"), v.key);
  }
});

test("14: file 02h, key-input and station-key vectors match the Node layout", () => {
  for (const v of vectors.file02h) assert.equal(buildFile02h(v.ref).toString("hex"), v.hex);
  for (const v of vectors.stationKeyInputs) {
    assert.equal(stationKeyInput(Buffer.from(v.uidHex, "hex"), v.slot as 0, v.epoch).toString("hex"), v.hex);
  }
  for (const v of vectors.stationKeys) {
    assert.equal(
      deriveCardKey(Buffer.from(v.rootHex, "hex"), Buffer.from(v.uidHex, "hex"), v.slot as 0, v.epoch).toString("hex"),
      v.keyHex,
    );
  }
});
