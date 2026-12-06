// Offline station only. NTAG 424 DNA host-side protocol: APDU builders, AuthenticateEV2First,
// secure messaging, ChangeFileSettings and ChangeKey. Pure functions plus one session object;
// no reader I/O. Every byte rule cites the NXP document it comes from:
//   [A] AN12196 rev 2.0 (2025-03-04), [D] NT4H2421Gx data sheet rev 3.0 (2019-01-31).
// The published exchanges these builders reproduce are pinned in vectors/station-vectors.json.
import { createCipheriv, createDecipheriv, timingSafeEqual } from "node:crypto";
import { crc32 } from "node:zlib";
import { aes128Cmac } from "../../src/lib/nfc/aes-cmac";

export const SW_OK = 0x9000;
export const SW_NATIVE_OK = 0x9100;
export const SW_MORE = 0x91af;

/** [D] §8.2.2 p9-10: NDEF application DF name; [D] Table 5 p10: file IDs. */
export const NDEF_APP_DF_NAME = Buffer.from("D2760000850101", "hex");
export const NDEF_FILE_NO = 0x02;
export const FACTORY_KEY = Buffer.alloc(16);

export type Response = Readonly<{ data: Buffer; sw: number }>;
export type Transmit = (apdu: Buffer) => Promise<Response>;

function aesCbc(key: Uint8Array, iv: Uint8Array, data: Uint8Array, decrypt = false): Buffer {
  const cipher = decrypt ? createDecipheriv("aes-128-cbc", key, iv) : createCipheriv("aes-128-cbc", key, iv);
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}
export const encryptCbc = (key: Uint8Array, iv: Uint8Array, data: Uint8Array) => aesCbc(key, iv, data);
export const decryptCbc = (key: Uint8Array, iv: Uint8Array, data: Uint8Array) => aesCbc(key, iv, data, true);
const ZERO_IV = Buffer.alloc(16);
/** Single-block ECB, as CBC with a zero IV. */
export const aesEcb = (key: Uint8Array, block: Uint8Array) => aesCbc(key, ZERO_IV, block);

/** [D] §9.1.9 p27-28 and [A] p4: keep 0-based bytes 1, 3, ..., 15 of the 16-byte CMAC. */
export function truncateMac(full: Uint8Array): Buffer {
  return Buffer.from(Array.from({ length: 8 }, (_, i) => full[2 * i + 1]));
}

/** [D] §9.1.4 p24: ISO/IEC 9797-1 method 2; an aligned input gains a full padding block. */
export function padM2(data: Uint8Array): Buffer {
  const padded = Buffer.alloc((Math.floor(data.length / 16) + 1) * 16);
  Buffer.from(data).copy(padded);
  padded[data.length] = 0x80;
  return padded;
}

/** [D] §8.4 Fig 4 / Table 16 p17: wrapped native command, Le always 00. */
export function wrapNative(ins: number, body: Uint8Array = Buffer.alloc(0)): Buffer {
  if (body.length > 255) throw new RangeError("Lc is at most 255");
  const head = Buffer.of(0x90, ins, 0x00, 0x00);
  return body.length === 0
    ? Buffer.concat([head, Buffer.of(0x00)])
    : Buffer.concat([head, Buffer.of(body.length), body, Buffer.of(0x00)]);
}

/** [A] §5.3 Table 9 p23-24: ISOSelectFile by DF name, no response data. */
export const selectNdefApplication = () => Buffer.concat([Buffer.from("00A4040C07", "hex"), NDEF_APP_DF_NAME, Buffer.of(0x00)]);
/** [A] §5.11 Table 20 p33 publishes this form for E105; E104 follows the same rule ([D] §10.9.1 p77). */
export const selectNdefFile = () => Buffer.from("00A4000C02E10400", "hex");
/** [D] §10.9.3 p80-81 / Fig 29: ISOUpdateBinary at offset 0, no Le. [A] Table 16 p29 appends Le 00. */
export function isoUpdateBinary(data: Uint8Array): Buffer {
  if (data.length < 1 || data.length > 255) throw new RangeError("ISOUpdateBinary takes 1-255 bytes");
  return Buffer.concat([Buffer.of(0x00, 0xd6, 0x00, 0x00, data.length), data]);
}
/** [D] §10.9.2 p79-80: ISOReadBinary at offset 0 for `length` bytes. */
export function isoReadBinary(length: number): Buffer {
  if (!Number.isInteger(length) || length < 1 || length > 255) throw new RangeError("ISOReadBinary takes 1-255 bytes");
  return Buffer.of(0x00, 0xb0, 0x00, 0x00, length);
}
/** [A] Table 12 p25. */
export const getVersion = () => wrapNative(0x60);
export const additionalFrame = () => wrapNative(0xaf);

// ---------------------------------------------------------------- AuthenticateEV2First

/** [A] §5.6 Table 14 p27: part 1, LenCap 00 (no PCDcap2). */
export const ev2FirstPart1 = (keyNo: number) => wrapNative(0x71, Buffer.of(keyNo, 0x00));

export const rotateLeft1 = (b: Uint8Array) => Buffer.concat([b.subarray(1), b.subarray(0, 1)]);

export type Ev2Pending = Readonly<{ apdu: Buffer; rndA: Buffer; rndB: Buffer }>;

/** [A] Table 14: decrypt RndB with a zero IV, answer E(K, RndA || RndB<<<8). */
export function ev2FirstPart2(key: Uint8Array, encRndB: Uint8Array, rndA: Uint8Array): Ev2Pending {
  if (key.length !== 16 || encRndB.length !== 16 || rndA.length !== 16) {
    throw new RangeError("EV2First takes a 16-byte key, RndB and RndA");
  }
  const rndB = decryptCbc(key, ZERO_IV, encRndB);
  const body = encryptCbc(key, ZERO_IV, Buffer.concat([rndA, rotateLeft1(rndB)]));
  return { apdu: wrapNative(0xaf, body), rndA: Buffer.from(rndA), rndB };
}

/** [D] §9.1.7 p27: label || 0001 0080 || RndA[15..14] || (RndA[13..8] ^ RndB[15..10]) || RndB[9..0] || RndA[7..0]. */
export function sessionVector(label: 0xa55a | 0x5aa5, rndA: Uint8Array, rndB: Uint8Array): Buffer {
  const mixed = Buffer.from(rndA.subarray(2, 8).map((byte, i) => byte ^ rndB[i]));
  return Buffer.concat([
    Buffer.of(label >> 8, label & 0xff, 0x00, 0x01, 0x00, 0x80),
    rndA.subarray(0, 2), mixed, rndB.subarray(6, 16), rndA.subarray(8, 16),
  ]);
}

export function sessionKeys(key: Uint8Array, rndA: Uint8Array, rndB: Uint8Array) {
  return { encKey: aes128Cmac(key, sessionVector(0xa55a, rndA, rndB)), macKey: aes128Cmac(key, sessionVector(0x5aa5, rndA, rndB)) };
}

/**
 * Checks the card's proof (RndA<<<8 inside its answer) and opens a session; null on a wrong
 * proof. [D] §9.1.2 p23: CmdCtr is 0 after EV2First.
 */
export function ev2FirstFinish(key: Uint8Array, pending: Ev2Pending, response: Uint8Array): Session | null {
  if (response.length !== 32) return null;
  const plain = decryptCbc(key, ZERO_IV, response);
  if (!timingSafeEqual(plain.subarray(4, 20), rotateLeft1(pending.rndA))) return null;
  const { encKey, macKey } = sessionKeys(key, pending.rndA, pending.rndB);
  return new Session(Buffer.from(plain.subarray(0, 4)), encKey, macKey, 0);
}

// ---------------------------------------------------------------- secure messaging

export class ProtocolError extends Error {
  constructor(readonly reason: string, readonly sw: number) {
    super(`${reason} (SW ${sw.toString(16).padStart(4, "0").toUpperCase()})`);
  }
}

export function ctrLe(value: number): Buffer {
  if (!Number.isInteger(value) || value < 0 || value > 0xffff) throw new RangeError("CmdCtr");
  const out = Buffer.alloc(2);
  out.writeUInt16LE(value);
  return out;
}

/** [D] §9.1.4 p24, ECB confirmed by [A] Table 28 p42: IV = E(K, label || TI || CmdCtr(LE) || 8x00). */
export function messageIv(encKey: Uint8Array, label: 0xa55a | 0x5aa5, ti: Uint8Array, ctr: number): Buffer {
  return aesEcb(encKey, Buffer.concat([Buffer.of(label >> 8, label & 0xff), ti, ctrLe(ctr), Buffer.alloc(8)]));
}

/**
 * One authenticated session. [D] §9.1.8-9.1.9 p27-28: MAC input is
 * Cmd || CmdCtr(LE) || TI || CmdHeader || (Enc)CmdData; the response MAC uses CmdCtr+1.
 * The counter advances only on a verified 9100. Any other answer ends the session.
 */
export class Session {
  private ended = false;
  constructor(readonly ti: Buffer, readonly encKey: Buffer, readonly macKey: Buffer, private ctr: number) {}

  get cmdCtr(): number {
    return this.ctr;
  }

  mac(input: Uint8Array): Buffer {
    return truncateMac(aes128Cmac(this.macKey, input));
  }

  /** CommMode.Full: E(K, IVc, data || 80 00..) then MACt over Cmd, CmdCtr, TI, header and ciphertext. */
  fullCommand(ins: number, header: Uint8Array, plain: Uint8Array): Buffer {
    if (this.ended) throw new Error("session ended");
    const ciphertext = encryptCbc(this.encKey, messageIv(this.encKey, 0xa55a, this.ti, this.ctr), padM2(plain));
    const macT = this.mac(Buffer.concat([Buffer.of(ins), ctrLe(this.ctr), this.ti, header, ciphertext]));
    return wrapNative(ins, Buffer.concat([header, ciphertext, macT]));
  }

  /** CommMode.MAC command with no data ([A] §4.3 Table 7 p20): header || MACt over Cmd, CmdCtr, TI, header. */
  macCommand(ins: number, header: Uint8Array): Buffer {
    if (this.ended) throw new Error("session ended");
    return wrapNative(ins, Buffer.concat([header, this.mac(Buffer.concat([Buffer.of(ins), ctrLe(this.ctr), this.ti, header]))]));
  }

  /** A CommMode.MAC answer: data || MACt over 00 || CmdCtr+1 || TI || data. Returns the data; ends the session on a mismatch. */
  acceptDataResponse(response: Response): Buffer {
    if (this.ended) throw new Error("session ended");
    const data = response.data.subarray(0, Math.max(0, response.data.length - 8));
    const expected = this.mac(Buffer.concat([Buffer.of(0x00), ctrLe(this.ctr + 1), this.ti, data]));
    if (response.sw !== SW_NATIVE_OK || response.data.length < 8 || !timingSafeEqual(response.data.subarray(data.length), expected)) {
      this.ended = true;
      throw new ProtocolError(response.sw === SW_NATIVE_OK ? "response MAC" : "card refused", response.sw);
    }
    this.ctr += 1;
    return Buffer.from(data);
  }

  /**
   * Accepts a 9100 answer whose data is MACt over 00 || CmdCtr+1 || TI, then advances the counter.
   * `endsSession` is only for ChangeKey of the key this session was opened with:
   * [A] Table 26 step 18 p39 answers a bare 9100, and the session is over.
   */
  acceptResponse(response: Response, endsSession = false): void {
    if (this.ended) throw new Error("session ended");
    if (response.sw !== SW_NATIVE_OK) {
      this.ended = true;
      throw new ProtocolError("card refused", response.sw);
    }
    if (endsSession) {
      this.ended = true;
      if (response.data.length !== 0) throw new ProtocolError("unexpected response data", response.sw);
      return;
    }
    const expected = this.mac(Buffer.concat([Buffer.of(0x00), ctrLe(this.ctr + 1), this.ti]));
    if (response.data.length !== 8 || !timingSafeEqual(response.data, expected)) {
      this.ended = true;
      throw new ProtocolError("response MAC", response.sw);
    }
    this.ctr += 1;
  }
}

// ---------------------------------------------------------------- ChangeFileSettings

export type SdmProfile = Readonly<{
  /** Access condition nibbles ([D] Table 6 p11): 0-4 key number, 0xE free, 0xF never. */
  read: number;
  write: number;
  readWrite: number;
  change: number;
  metaRead: number;
  fileRead: number;
  ctrRet: number;
  piccDataOffset: number;
  macInputOffset: number;
  macOffset: number;
}>;

function offset3(value: number): Buffer {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffff) throw new RangeError("file offset");
  const out = Buffer.alloc(3);
  out.writeUIntLE(value, 0, 3);
  return out;
}

/** Four access nibbles, high to low, sent LSB first ([D] §8.3 p16; [A] Table 11 p24 decodes 00E0 and F121). */
export function accessNibbles(hi: number, b: number, c: number, lo: number): Buffer {
  for (const n of [hi, b, c, lo]) if (!Number.isInteger(n) || n < 0 || n > 0xf) throw new RangeError("access nibble");
  const value = (hi << 12) | (b << 8) | (c << 4) | lo;
  return Buffer.of(value & 0xff, value >> 8);
}

/**
 * Settings for SDM with encrypted PICCData (UID + counter) and a MAC over a file range;
 * no encrypted file data, no read-counter limit. Field order and presence: [D] §10.7.1 Table 69
 * p65-67. [A] Table 18 p31 publishes the same shape (`40 00E0 C1 F121 <3 offsets>`).
 */
export function sdmFileSettings(p: SdmProfile): Buffer {
  if (p.metaRead > 4 || p.fileRead > 4) throw new RangeError("this profile needs keyed meta-read and file-read");
  if (p.macInputOffset > p.macOffset) throw new RangeError("MAC input must start at or before the MAC");
  return Buffer.concat([
    Buffer.of(0x40), // FileOption: SDM enabled, CommMode.Plain
    accessNibbles(p.read, p.write, p.readWrite, p.change),
    Buffer.of(0xc1), // SDMOptions: UID mirror, SDMReadCtr mirror, ASCII encoding
    accessNibbles(p.metaRead, p.fileRead, 0xf, p.ctrRet),
    offset3(p.piccDataOffset),
    offset3(p.macInputOffset),
    offset3(p.macOffset),
  ]);
}

/** GetFileSettings in CommMode.MAC ([A] §4.3 Table 7 p20): command F5, CmdHeader = FileNo. */
export const getFileSettings = (session: Session, fileNo: number) => session.macCommand(0xf5, Buffer.of(fileNo));

/**
 * File 02h as it leaves the factory, as GetFileSettings returns it: FileType 00, FileOption 00 (plain, no SDM),
 * rights Read E / Write E / ReadWrite E / Change 0, size 256 ([D] Table 5 p10, Table 8 p12, Table 69 order).
 */
export const FACTORY_FILE02_SETTINGS = Buffer.from("0000E0EE000100", "hex");

/** What GetFileSettings returns once ChangeFileSettings applied `settings` to file 02h: the size sits after the rights. */
export function file02SettingsAnswer(settings: Uint8Array): Buffer {
  return Buffer.concat([Buffer.of(0x00), settings.subarray(0, 3), Buffer.of(0x00, 0x01, 0x00), settings.subarray(3)]);
}

/** [A] §5.9 Table 18 p31-32: command 5F, CmdHeader = FileNo, CommMode.Full. */
export const changeFileSettings = (session: Session, fileNo: number, settings: Uint8Array) =>
  session.fullCommand(0x5f, Buffer.of(fileNo), settings);

// ---------------------------------------------------------------- ChangeKey

/** CRC32 as NTAG 424 DNA sends it: the complement of IEEE CRC-32, little-endian ([A] Table 25: 789DFADC). */
export function ntagCrc32(data: Uint8Array): Buffer {
  const out = Buffer.alloc(4);
  out.writeUInt32LE(~crc32(data) >>> 0);
  return out;
}

/**
 * ChangeKey for the key the session was opened with: NewKey || KeyVer, no CRC.
 * [D] §10.6.1 Table 63 p62; [A] §5.16.2 Table 26 p38-39. The card answers a bare 9100.
 */
export function changeAuthKey(session: Session, keyNo: number, newKey: Uint8Array, keyVer: number): Buffer {
  if (newKey.length !== 16) throw new RangeError("AES-128 key");
  return session.fullCommand(0xc4, Buffer.of(keyNo), Buffer.concat([newKey, Buffer.of(keyVer & 0xff)]));
}

/**
 * ChangeKey for keys 1-4, from their factory value only: (NewKey ^ 0) || KeyVer || CRC32(NewKey).
 * [D] Table 63 p62; [A] §5.16.1 Table 25 p37-38 pins every byte of this case.
 * Changing a key that is not factory (recovery) is deliberately not here: no published vector
 * has a non-zero OldKey, so that path needs its own review and a chip test.
 */
export function changeFactoryKey(session: Session, keyNo: number, newKey: Uint8Array, keyVer: number): Buffer {
  if (!Number.isInteger(keyNo) || keyNo < 1 || keyNo > 4) throw new RangeError("keys 1-4 only");
  if (newKey.length !== 16) throw new RangeError("AES-128 key");
  return session.fullCommand(0xc4, Buffer.of(keyNo), Buffer.concat([newKey, Buffer.of(keyVer & 0xff), ntagCrc32(newKey)]));
}
