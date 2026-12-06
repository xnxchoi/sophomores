// Regenerates scripts/nfc-station/vectors/station-vectors.json from the Node core.
// The Swift provisioning core and tests/nfc/station-vectors.test.ts both read that file.
// Sources are labelled per vector: RFC 4493 and AN10922 entries are published; the rest are
// internal cross-language checks, not NXP proof.
import { writeFileSync } from "node:fs";
import { aes128Cmac } from "../../../src/lib/nfc/aes-cmac";
import { buildFile02h, deriveCardKey, fixtureRoot, stationKeyInput, KEY_SLOTS } from "../layout";
import { diversifyStationAes128Key } from "../../../src/lib/nfc/station-diversification";
import { createHash as sha } from "node:crypto";
import { provisionCard, ProvisionAborted, STATION_SDM_PROFILE } from "../provision";
import { SimulatedNtag424 } from "../simulator";
import {
  changeAuthKey, changeFactoryKey, changeFileSettings, ev2FirstFinish, ev2FirstPart2, FACTORY_FILE02_SETTINGS,
  getFileSettings, sdmFileSettings, Session,
} from "../protocol";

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

// NTAG 424 DNA exchanges published by NXP. [A] = AN12196 rev 2.0 (2025-03-04), [D] = NT4H2421Gx rev 3.0.
// Each entry is rebuilt by the Node host builders here; tests also replay the command into the
// simulator and expect the published answer. Hex is wire order, uppercase as printed.
const zeroKey = "00000000000000000000000000000000";
const table14 = {
  source: "[A] §5.6 Table 14 p27-28 (AuthenticateEV2First, key 00)",
  key: zeroKey,
  cardRndB: "B9E2FC789B64BF237CCCAA20EC7E6E48",
  cardTi: "9D00C4DF",
  rndA: "13C5DB8A5930439FC3DEF9A4C675360F",
  part1: "9071000002000000",
  part1Answer: "A04C124213C186F22399D33AC2A30215",
  part2: "90AF00002035C3E05A752E0144BAC0DE51C1F22C56B34408A23D8AEA266CAB947EA8E0118D00",
  part2Answer: "3FA64DB5446D1F34CD6EA311167F5E4985B89690C04A05F17FA7AB2F08120663",
  encKey: "1309C877509E5A215007FF0ED19CA564",
  macKey: "4C6626F5E72EA694202139295C7A7FC7",
};
{
  const pending = ev2FirstPart2(h(zeroKey), h(table14.part1Answer), h(table14.rndA));
  const session = ev2FirstFinish(h(zeroKey), pending, h(table14.part2Answer));
  if (pending.apdu.toString("hex").toUpperCase() !== table14.part2 || !session) throw new Error("Table 14 part 2");
  if (session.ti.toString("hex").toUpperCase() !== table14.cardTi) throw new Error("Table 14 TI");
  if (session.encKey.toString("hex").toUpperCase() !== table14.encKey || session.macKey.toString("hex").toUpperCase() !== table14.macKey) {
    throw new Error("Table 14 session keys");
  }
}
const session14 = { ti: "9D00C4DF", encKey: table14.encKey, macKey: table14.macKey, keyNo: 0 };
const session23 = { ti: "7614281A", encKey: "4CF3CB41A22583A61E89B158D252FC53", macKey: "5529860B2FC5FB6154B7F28361D30BF9", keyNo: 0 };
const secureCommands = [
  {
    source: "[A] §5.9 Table 18 p31-32 (ChangeFileSettings, file 02, SDM); session from [A] Table 14 p27-28",
    command: "changeFileSettings", session: session14, cmdCtr: 1, header: "02", data: "4000E0C1F121200000430000430000",
    apdu: "905F0000190261B6D97903566E84C3AE5274467E89EAD799B7C1A0EF7A0400", answer: "57BFF87B1241E93D",
  },
  {
    source: "[A] §5.16.1 Table 25 p37-38 (ChangeKey 02 from the factory key, CRC32 over NewKey); session from [A] §5.14 Table 23 p36",
    command: "changeFactoryKey", session: session23, cmdCtr: 2, header: "02", data: "F3847D627727ED3BC9C4CC050489B966", keyVer: 1,
    apdu: "90C4000029022CF362B7BF4311FF3BE1DAA295E8C68DE09050560D19B9E16C2393AE9CD1FAC75D0CE20BCD1D06E600", answer: "203BB55D1089D587",
  },
  {
    source: "[A] §5.16.2 Table 26 p38-39 (ChangeKey 00 while authenticated with 00; bare 9100, session ends); session from [A] §5.14 Table 23 p36",
    command: "changeAuthKey", session: session23, cmdCtr: 3, header: "00", data: "5004BF991F408672B1EF00F08F9E8647", keyVer: 1,
    apdu: "90C400002900C0EB4DEEFEDDF0B513A03A95A75491818580503190D4D05053FF75668A01D6FDA6610234BDED643200", answer: "",
  },
].map((v) => {
  const session = new Session(h(v.session.ti), h(v.session.encKey), h(v.session.macKey), v.cmdCtr);
  const apdu = v.command === "changeFileSettings"
    ? changeFileSettings(session, h(v.header)[0], h(v.data))
    : v.command === "changeFactoryKey"
      ? changeFactoryKey(session, h(v.header)[0], h(v.data), v.keyVer as number)
      : changeAuthKey(session, h(v.header)[0], h(v.data), v.keyVer as number);
  if (apdu.toString("hex").toUpperCase() !== v.apdu) throw new Error(`${v.source} command`);
  session.acceptResponse({ data: h(v.answer), sw: 0x9100 }, v.command === "changeAuthKey");
  return v;
});
// CommMode.MAC GetFileSettings, [A] §4.3 Table 7 p20: command MAC and response MAC.
const macCommands = [{
  source: "[A] §4.3 Table 7 p20 (GetFileSettings, file 02, CommMode.MAC)",
  session: { ti: "7A21085E", encKey: "00000000000000000000000000000000", macKey: "8248134A386E86EB7FAF54A52E536CB6", keyNo: 0 },
  cmdCtr: 0, header: "02", apdu: "90F5000009026597A457C8CD442C00",
  answer: "0040EEEE000100D1FE001F00004400004400002000006A0000" + "2A474282E7A47986",
}].map((v) => {
  const session = new Session(h(v.session.ti), h(v.session.encKey), h(v.session.macKey), v.cmdCtr);
  if (getFileSettings(session, h(v.header)[0]).toString("hex").toUpperCase() !== v.apdu) throw new Error(`${v.source} command`);
  session.acceptDataResponse({ data: h(v.answer), sw: 0x9100 });
  return v;
});
const stationSettings = sdmFileSettings(STATION_SDM_PROFILE).toString("hex").toUpperCase();
if (stationSettings !== "4000E0C1F0123500003500005B0000") throw new Error("station SDM settings drift");
const ntag424 = {
  ev2First: [table14],
  secureCommands,
  macCommands,
  factoryFile02Settings: {
    source: "[D] Table 5 p10, Table 8 p12 (file 02h factory: plain, rights E/E/E/0, 256 bytes), in GetFileSettings order. " +
      "Not a published exchange: a fresh card that answers otherwise is quarantined (fails safe).",
    answer: FACTORY_FILE02_SETTINGS.toString("hex").toUpperCase(),
  },
  stationFileSettings: {
    source: "sphmrs profile, not an NXP vector. Field order and presence per [D] §10.7.1 Table 69 p65-67; same shape as [A] Table 18. " +
      "Read free, write/read-write/change key 0, meta-read key 1, file-read key 2, counter retrieval key 0, PICC and MAC input at 53, MAC at 91.",
    data: stationSettings,
  },
  // Off the gated EV2 / ChangeFileSettings / ChangeKey path. Each needs a sacrificial-card check before live use.
  pendingChipTest: [
    { item: "ISOUpdateBinary trailing Le", note: "[D] Fig 29 p81 has no Le; [A] Table 16 p29 sends 00. The station sends none." },
    { item: "ISOSelectFile E104 and ISOReadBinary", note: "Rule only ([D] §10.9.1-10.9.2 p77-80); [A] Table 20 p33 publishes the select form for E105." },
    { item: "SDM counter on re-sent settings", note: "[D] §9.3.1 p35 resets the counter when SDM is enabled; re-sending with SDM on is unspecified. The station never re-sends." },
    { item: "ChangeKey of a non-factory key 1-4 (recovery)", note: "No published vector with a non-zero OldKey; not in the station sequence." },
    { item: "Factory file 02h settings and content", note: "Assumed 0000E0EE000100 and an all-zero file ([D] Tables 5, 8). A fresh card that differs is quarantined, not written." },
  ],
};

// Recorded station runs against the card simulator, with seeded randomness, so the Swift sequence can be
// replayed against the same card answers: it must send exactly these commands and end the same way.
// Internal cross-language checks (sphmrs), not NXP vectors. Fixture root only.
const seeded = (label: string) => {
  let i = 0;
  return (n: number) => sha("sha256").update(`${label}/${i++}`).digest().subarray(0, n);
};
type Exchange = { command: string; response: string; sw: string; lost?: true };
async function record(card: SimulatedNtag424, rndA: (n: number) => Buffer, loseAt?: number) {
  const exchanges: Exchange[] = [];
  let outcome: Record<string, unknown>;
  try {
    const result = await provisionCard({
      root: fixtureRoot(), cardRef: refs[1], epoch: 1, journal: async () => {}, randomA: () => rndA(16),
      transmit: async (apdu) => {
        const response = await card.transmit(apdu);
        const exchange: Exchange = { command: apdu.toString("hex"), response: response.data.toString("hex"), sw: response.sw.toString(16) };
        exchanges.push(exchange);
        if (exchanges.length - 1 === loseAt) {
          exchange.lost = true;
          throw new Error("reply lost");
        }
        return response;
      },
    });
    outcome = { result: "done", steps: result.steps, readbackCounter: result.readbackCounter };
  } catch (error) {
    if (!(error instanceof ProvisionAborted)) throw error;
    outcome = { result: error.outcome, step: error.step };
  }
  return { exchanges, outcome };
}
async function main(): Promise<void> {
  const runUid = h("04a1b2c3d4e5f6");
  const freshCard = new SimulatedNtag424({ uid: runUid, random: seeded("card-fresh") });
  const fresh = await record(freshCard, seeded("rnda-fresh"));
  const resumedCard = new SimulatedNtag424({ uid: runUid, random: seeded("card-resume") });
  const loseAt = fresh.exchanges.findIndex((x) => x.command.startsWith("90c4000029") && x.command.slice(10, 12) === "02");
  const interrupted = await record(resumedCard, seeded("rnda-interrupted"), loseAt);
  const resumed = await record(resumedCard, seeded("rnda-resumed"));
  const oddCard = new SimulatedNtag424({ uid: runUid, random: seeded("card-quarantine") });
  oddCard.keys[3] = Buffer.alloc(16, 0x33);
  const quarantined = await record(oddCard, seeded("rnda-quarantine"));
  const rndA = (label: string, count: number) => Array.from({ length: count }, ((g) => () => g(16).toString("hex"))(seeded(label)));
  const countAuth = (run: { exchanges: Exchange[] }) => run.exchanges.filter((x) => x.command.startsWith("90710000")).length;
  const stationRuns = {
    source: "sphmrs internal: Node provisionCard against scripts/nfc-station/simulator.ts, fixture root, seeded randomness",
    rootHex: fixtureRoot().toString("hex"), cardRef: refs[1], epoch: 1, uidHex: runUid.toString("hex"),
    runs: [
      { name: "fresh", rndA: rndA("rnda-fresh", countAuth(fresh)), ...fresh },
      { name: "interrupted (reply to ChangeKey 2 lost)", rndA: rndA("rnda-interrupted", countAuth(interrupted)), ...interrupted },
      { name: "resumed after the lost reply", rndA: rndA("rnda-resumed", countAuth(resumed)), ...resumed },
      { name: "quarantine (key 3 unknown)", rndA: rndA("rnda-quarantine", countAuth(quarantined)), ...quarantined },
    ],
  };
  if ((fresh.outcome as { result: string }).result !== "done" || (resumed.outcome as { result: string }).result !== "done"
    || (quarantined.outcome as { result: string }).result !== "quarantine") throw new Error("station runs drift");

  const out = { schema: "sph-nfc-station-vectors/v1", cmac, an10922, file02h, stationKeyInputs, stationKeys, ntag424, stationRuns };
  writeFileSync(new URL("./station-vectors.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
  process.stdout.write("wrote station-vectors.json\n");
}

main().catch((error: unknown) => {
  process.stderr.write(`emit failed: ${error instanceof Error ? error.message : "unknown"}\n`);
  process.exit(1);
});
