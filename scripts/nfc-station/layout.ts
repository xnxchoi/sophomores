// Offline station only. Pure layout and derivation rules for NTAG 424 DNA
// provisioning. Imports nothing server-only; never imported by src/.
import { createHash } from "node:crypto";
import { parseSunTapUri } from "../../src/lib/nfc/sun-verifier";
import { diversifyStationAes128Key } from "../../src/lib/nfc/station-diversification";

export const SUN_PROFILE = "aes-sun-v1";
export const FILE_02H_LENGTH = 107;
/** Zero-based offsets from NLEN, per the slice plan's fixed wire profile for file 02h. */
export const PICC_OFFSET = 53;
export const SDM_MAC_OFFSET = 91;
const MIRROR_LENGTH = 32;
const CMAC_LENGTH = 16;

const CARD_REF = /^[A-Za-z0-9_-]{21}[AQgw]$/;
const UID_LENGTH = 7;

/**
 * Key slots changed on every card, each with its own diversification role.
 * Slot 0 is the PICC master (administrative) key and is changed last.
 * Slots 1 and 2 are the SDM meta-read and file-read keys the server receives.
 * Slots 3 and 4 are unused but still changed, to leave no default key in service.
 */
export const KEY_SLOTS = { admin: 0, metaRead: 1, fileRead: 2, spare3: 3, spare4: 4 } as const;
export type KeySlot = (typeof KEY_SLOTS)[keyof typeof KEY_SLOTS];

const DIVERSIFICATION_LABEL = Buffer.from("SPH-NFC/v1", "ascii");

/** NDEF file 02h, from NLEN. Literal punctuation and field widths are fixed. */
export function buildFile02h(cardRef: string): Buffer {
  if (!CARD_REF.test(cardRef)) throw new RangeError("card ref must be 22-character unpadded base64url");
  const uri = Buffer.from(
    `sophomores.co/nfc/${cardRef}?picc=${"0".repeat(MIRROR_LENGTH)}&cmac=${"0".repeat(CMAC_LENGTH)}`,
    "ascii",
  );
  const payload = Buffer.concat([Buffer.of(0x04), uri]); // 0x04 = https://
  const record = Buffer.concat([Buffer.of(0xd1, 0x01, payload.length, 0x55), payload]);
  const nlen = Buffer.alloc(2);
  nlen.writeUInt16BE(record.length);
  const file = Buffer.concat([nlen, record]);
  assertFile02hLayout(file, cardRef);
  return file;
}

/** Recomputes every offset from the bytes; a mismatch with the fixed profile throws. */
function assertFile02hLayout(file: Buffer, cardRef: string): void {
  if (file.length !== FILE_02H_LENGTH) throw new Error("file 02h length drift");
  if (file.readUInt16BE(0) !== 105) throw new Error("NLEN drift");
  if (file.subarray(0, 7).toString("hex") !== "0069d101655504") throw new Error("file 02h header drift");
  const text = file.toString("ascii", 7);
  const picc = file.indexOf("?picc=", 0, "ascii") + "?picc=".length;
  if (picc !== PICC_OFFSET) throw new Error("PICC offset drift");
  const cmacLiteral = file.indexOf("&cmac=", 0, "ascii");
  if (cmacLiteral !== PICC_OFFSET + MIRROR_LENGTH) throw new Error("MAC input range drift");
  if (PICC_OFFSET + MIRROR_LENGTH + "&cmac=".length !== SDM_MAC_OFFSET) throw new Error("MAC offset drift");
  if (!text.startsWith(`sophomores.co/nfc/${cardRef}?picc=`)) throw new Error("file 02h URI drift");
}

/**
 * Round-trip guard: after the mirrors are filled, the server's own parser must
 * accept the exact bytes. Throws if the station and the verifier disagree.
 */
export function assertTapParsesServerSide(file: Buffer, pictHex: string, macHex: string): void {
  if (!/^[0-9A-F]{32}$/.test(pictHex) || !/^[0-9A-F]{16}$/.test(macHex)) throw new RangeError("mirror format");
  const filled = Buffer.from(file);
  filled.write(pictHex, PICC_OFFSET, "ascii");
  filled.write("&cmac=", PICC_OFFSET + MIRROR_LENGTH, "ascii");
  filled.write(macHex, SDM_MAC_OFFSET, "ascii");
  const uri = `https://${filled.toString("ascii", 7)}`;
  if (!parseSunTapUri(uri)) throw new Error("server parser rejects the station template");
}

/** Diversification input for one card, one key slot and one epoch. Unique per tuple. */
export function stationKeyInput(uid: Uint8Array, slot: KeySlot, epoch: number): Buffer {
  if (uid.byteLength !== UID_LENGTH) throw new RangeError("NTAG 424 DNA UID is 7 bytes");
  if (!Number.isInteger(epoch) || epoch < 1 || epoch > 255) throw new RangeError("epoch is 1..255");
  return Buffer.concat([DIVERSIFICATION_LABEL, Buffer.of(slot, epoch), Buffer.from(uid)]);
}

export function deriveCardKey(root: Uint8Array, uid: Uint8Array, slot: KeySlot, epoch: number): Buffer {
  return diversifyStationAes128Key(root, stationKeyInput(uid, slot, epoch));
}

/**
 * Labelled fixture root. Dry run only: it is derived from a public label, so it
 * must never provision a real card. Live mode reads the root from a no-echo prompt.
 */
export const FIXTURE_ROOT_LABEL = "FIXTURE: sphmrs nfc station dry run (not a setup root)";
export function fixtureRoot(): Buffer {
  return createHash("sha256").update(FIXTURE_ROOT_LABEL, "utf8").digest().subarray(0, 16);
}
