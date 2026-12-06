import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { aes128Cmac } from "../../src/lib/nfc/aes-cmac";
import { diversifyStationAes128Key } from "../../src/lib/nfc/station-diversification";
import { buildFile02h, deriveCardKey, fixtureRoot, stationKeyInput } from "../../scripts/nfc-station/layout";
import { provisionCard, ProvisionAborted, setupRootId } from "../../scripts/nfc-station/provision";
import { SimulatedNtag424 } from "../../scripts/nfc-station/simulator";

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
  ntag424: {
    ev2First: Record<string, string>[];
    secureCommands: { session: { ti: string; encKey: string; macKey: string; keyNo: number }; cmdCtr: number; apdu: string; answer: string }[];
  };
};
const hex = (value: string) => Buffer.from(value, "hex");
const wire = async (card: SimulatedNtag424, apdu: string) => {
  const r = await card.transmit(hex(apdu));
  return r.data.toString("hex").toUpperCase() + r.sw.toString(16).toUpperCase();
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

// Builders reproducing these commands are checked when the file is emitted (vectors/emit.ts);
// here the published commands go into the card simulator, which must give the published answers.
test("15: the card simulator answers NXP's published EV2First, ChangeFileSettings and ChangeKey exchanges", async () => {
  for (const v of vectors.ntag424.ev2First) {
    const queue = [hex(v.cardRndB), hex(v.cardTi)];
    const card = new SimulatedNtag424({ random: () => queue.shift() as Buffer });
    assert.equal(await wire(card, "00A4040C07D276000085010100"), "9000");
    assert.equal(await wire(card, v.part1), `${v.part1Answer}91AF`);
    assert.equal(await wire(card, v.part2), `${v.part2Answer}9100`);
  }
  for (const v of vectors.ntag424.secureCommands) {
    const session = { keyNo: v.session.keyNo, ti: hex(v.session.ti), encKey: hex(v.session.encKey), macKey: hex(v.session.macKey) };
    assert.equal(await wire(new SimulatedNtag424({ session: { ...session, ctr: v.cmdCtr } }), v.apdu), `${v.answer}9100`);
    const flipped = v.apdu.slice(0, -4) + ((parseInt(v.apdu.slice(-4, -2), 16) ^ 1).toString(16).padStart(2, "0").toUpperCase()) + "00";
    assert.equal(await wire(new SimulatedNtag424({ session: { ...session, ctr: v.cmdCtr } }), flipped), "911E");
    assert.equal(await wire(new SimulatedNtag424({ session: { ...session, ctr: v.cmdCtr + 1 } }), v.apdu), "911E");
  }
});

const WRITE_INS = new Set([0xd6, 0x5f, 0xc4]); // ISOUpdateBinary, ChangeFileSettings, ChangeKey
const isWrite = (apdu: Buffer) => WRITE_INS.has(apdu[1]);
const station = (card: SimulatedNtag424, transmit = (apdu: Buffer) => card.transmit(apdu)) => ({
  root: fixtureRoot(), cardRef: "TPtfQCm-rtLEdcIXzaW7tQ", epoch: 1, journal: async () => {}, transmit,
});

test("16: a simulated card provisions end to end, verifies through the server verifier, and a rerun writes nothing", async () => {
  const card = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  const result = await provisionCard(station(card));
  assert.equal(result.steps.at(-1), "key-0-check");
  assert.equal(result.readbackCounter, 1);
  assert.ok(card.keys.every((key) => !key.equals(Buffer.alloc(16))), "no factory key left");
  assert.equal(await wire(card, "00A4040C07D276000085010100"), "9000");
  assert.equal(await wire(card, "00A4000C02E10400"), "9000");
  assert.equal(await wire(card, "00D6000001FF"), "6982", "file 02h write needs key 0 after provisioning");
  const sent: Buffer[] = [];
  const rerun = await provisionCard(station(card, (apdu) => { sent.push(apdu); return card.transmit(apdu); }));
  assert.deepEqual(rerun.steps, ["identify", "state", "journal", "sun-readback", "key-0-check"]);
  assert.equal(sent.filter(isWrite).length, 0);
});

// Recovery, proved on the simulator: stop the run at every command, once with the reply lost after the
// card applied it and once with the command never delivered. A clean rerun must finish the card.
test("17: an interrupted run is recovered by a rerun; unknown keys and a failed journal write nothing", async () => {
  const clean: Buffer[] = [];
  const reference = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  await provisionCard(station(reference, (apdu) => { clean.push(apdu); return reference.transmit(apdu); }));
  for (let index = 0; index < clean.length; index += 1) {
    for (const mode of ["reply-lost", "not-delivered"] as const) {
      const card = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
      let count = 0;
      await assert.rejects(provisionCard(station(card, async (apdu) => {
        if (count++ !== index) return card.transmit(apdu);
        if (mode === "reply-lost") await card.transmit(apdu);
        throw new Error("transport");
      })), (error) => error instanceof ProvisionAborted && error.outcome === "stopped", `${mode} at command ${index}`);
      const result = await provisionCard(station(card));
      assert.equal(result.steps.at(-1), "key-0-check", `${mode} at command ${index}`);
      assert.ok(card.keys.every((key, slot) => key.equals(reference.keys[slot])), `${mode} at command ${index}: keys`);
    }
  }

  const unknown = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  unknown.keys[3] = Buffer.alloc(16, 0x33);
  const sent: Buffer[] = [];
  await assert.rejects(provisionCard(station(unknown, (apdu) => { sent.push(apdu); return unknown.transmit(apdu); })),
    (error) => error instanceof ProvisionAborted && error.outcome === "quarantine");
  assert.equal(sent.filter(isWrite).length, 0, "quarantine before any write");

  // Someone else's NDEF payload on a card whose write right is still free: quarantined, never overwritten.
  const foreign = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  Buffer.from("0010D1010C5504example.com/x", "ascii").copy(foreign.files[2].data);
  sent.length = 0;
  await assert.rejects(provisionCard(station(foreign, (apdu) => { sent.push(apdu); return foreign.transmit(apdu); })),
    (error) => error instanceof ProvisionAborted && error.outcome === "quarantine");
  assert.equal(sent.filter(isWrite).length, 0, "a foreign payload is never overwritten");

  // Resuming a ref under another setup key stops at identify: nothing is written, nothing is journaled.
  const otherRoot = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  sent.length = 0;
  await assert.rejects(provisionCard({ ...station(otherRoot, (apdu) => { sent.push(apdu); return otherRoot.transmit(apdu); }),
    root: Buffer.alloc(16, 9), expectedRootId: setupRootId(fixtureRoot()) }),
    (error) => error instanceof ProvisionAborted && error.step === "identify");
  assert.equal(sent.filter(isWrite).length, 0, "another setup key: nothing written");
  assert.equal(setupRootId(fixtureRoot()).length, 16, "root id is 8 bytes, hex");

  // Resuming a ref with another card on the reader stops before the journal or any write.
  const other = new SimulatedNtag424({ uid: hex("04FFFFFFFFFFFF") });
  sent.length = 0;
  await assert.rejects(provisionCard({ ...station(other, (apdu) => { sent.push(apdu); return other.transmit(apdu); }), expectedUidHex: "04a1b2c3d4e5f6" }),
    (error) => error instanceof ProvisionAborted && error.step === "identify");
  assert.equal(sent.filter(isWrite).length, 0, "wrong card: nothing written");

  const fresh = new SimulatedNtag424({ uid: hex("04A1B2C3D4E5F6") });
  const noJournal = { ...station(fresh, (apdu: Buffer) => { sent.push(apdu); return fresh.transmit(apdu); }),
    journal: async () => { throw new Error("disk full"); } };
  sent.length = 0;
  await assert.rejects(provisionCard(noJournal), (error) => error instanceof ProvisionAborted && error.step === "journal");
  assert.equal(sent.filter(isWrite).length, 0, "nothing written without a journal entry");
});
