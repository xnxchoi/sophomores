// Offline station only. A software NTAG 424 DNA for dry runs and vector replay: the card side of
// select, read/update binary, GetVersion, AuthenticateEV2First, ChangeFileSettings, ChangeKey and
// SDM mirroring. It models the documented rules ([A] AN12196 rev 2.0, [D] NT4H2421Gx rev 3.0);
// it is not a chip. Behaviour the documents leave open is marked UNSPECIFIED below.
import { timingSafeEqual } from "node:crypto";
import { aes128Cmac } from "../../src/lib/nfc/aes-cmac";
import {
  ctrLe, decryptCbc, encryptCbc, messageIv, ntagCrc32, NDEF_APP_DF_NAME, rotateLeft1, sessionKeys, truncateMac,
  type Response,
} from "./protocol";

const ok = (data: Uint8Array = Buffer.alloc(0), sw = 0x9100): Response => ({ data: Buffer.from(data), sw });
const fail = (sw: number): Response => ({ data: Buffer.alloc(0), sw });
const hex = (s: string) => Buffer.from(s, "hex");

type FileState = { data: Buffer; option: number; read: number; write: number; readWrite: number; change: number };
type Sdm = { metaRead: number; fileRead: number; ctrRet: number; piccOffset: number; macInputOffset: number; macOffset: number };
type Auth = { keyNo: number; ti: Buffer; encKey: Buffer; macKey: Buffer; ctr: number };

export type SimulatorOptions = {
  uid?: Buffer;
  /** Card randomness (RndB, TI, PICC random). Injected so published exchanges can be replayed. */
  random?: (length: number) => Buffer;
  /** Load an open session, for replaying a published exchange mid-session. */
  session?: Auth;
};

export class SimulatedNtag424 {
  readonly uid: Buffer;
  readonly keys: Buffer[] = Array.from({ length: 5 }, () => Buffer.alloc(16)); // [D] §8.2.4.2 p14: factory keys are zero
  readonly keyVersions: number[] = [0, 0, 0, 0, 0];
  /** [D] Table 5 p10 sizes; Table 8 p12 factory access rights (Read/Write/ReadWrite/Change). */
  readonly files: Record<number, FileState> = {
    1: { data: Buffer.alloc(32), option: 0x00, read: 0xe, write: 0x0, readWrite: 0x0, change: 0x0 },
    2: { data: Buffer.alloc(256), option: 0x00, read: 0xe, write: 0xe, readWrite: 0xe, change: 0x0 },
    3: { data: Buffer.alloc(128), option: 0x03, read: 0x2, write: 0x3, readWrite: 0x3, change: 0x0 },
  };
  sdm: Sdm | null = null;
  sdmReadCounter = 0;
  private selected: "none" | "app" | number = "none";
  private auth: Auth | null;
  private pendingAuth: { keyNo: number; rndB: Buffer } | null = null;
  private versionFrame = 0;
  private readonly random: (length: number) => Buffer;

  constructor(options: SimulatorOptions = {}) {
    this.uid = options.uid ?? hex("04968CAA5C5E80");
    if (this.uid.length !== 7) throw new RangeError("7-byte UID");
    this.random = options.random ?? ((n) => Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(n))));
    this.auth = options.session ? { ...options.session } : null;
    if (this.auth) this.selected = "app";
  }

  async transmit(apdu: Buffer): Promise<Response> {
    return this.handle(Buffer.from(apdu));
  }

  private handle(apdu: Buffer): Response {
    if (apdu.length < 4) return fail(0x6700);
    const [cla, ins, p1, p2] = apdu;
    if (cla === 0x00) return this.iso(ins, p1, p2, apdu.subarray(4));
    if (cla !== 0x90 || p1 !== 0 || p2 !== 0) return fail(0x6e00);
    const lc = apdu.length > 5 ? apdu[4] : 0;
    const body = apdu.subarray(5, 5 + lc);
    if (apdu.length !== (lc ? 6 + lc : 5) || apdu[apdu.length - 1] !== 0x00) return fail(0x917e);
    if (this.selected === "none") return fail(0x6985);

    if (ins !== 0xaf) this.versionFrame = 0;
    if (ins !== 0xaf && ins !== 0x71) this.pendingAuth = null;
    switch (ins) {
      case 0x60: return this.getVersion();
      case 0x71: return this.ev2First1(body);
      case 0xaf: return this.pendingAuth ? this.ev2First2(body) : this.getVersion();
      case 0x5f: return this.changeFileSettings(body);
      case 0xc4: return this.changeKey(body);
      case 0xf5: return this.getFileSettings(body);
      default: return fail(0x911c);
    }
  }

  // ------------------------------------------------------------------ ISO 7816-4

  private iso(ins: number, p1: number, p2: number, rest: Buffer): Response {
    if (ins === 0xa4) {
      // Any select ends an authentication. UNSPECIFIED whether an EF select does on silicon;
      // the station re-selects the application before every authentication, so it does not rely on it.
      this.auth = null;
      this.pendingAuth = null;
      const lc = rest[0];
      const name = rest.subarray(1, 1 + lc);
      if (p1 === 0x04 && p2 === 0x0c && name.equals(NDEF_APP_DF_NAME)) {
        this.selected = "app";
        return ok(Buffer.alloc(0), 0x9000);
      }
      if (p1 === 0x00 && p2 === 0x0c && lc === 2 && this.selected !== "none") {
        const fileNo = { 0xe103: 1, 0xe104: 2, 0xe105: 3 }[name.readUInt16BE(0)];
        if (!fileNo) return fail(0x6a82);
        this.selected = fileNo;
        return ok(Buffer.alloc(0), 0x9000);
      }
      return fail(0x6a82);
    }
    if (typeof this.selected !== "number") return fail(0x6985);
    const file = this.files[this.selected];
    const offset = (p1 << 8) | p2;
    if (p1 & 0x80) return fail(0x6a86); // short file IDs are not modelled
    if (ins === 0xb0) {
      if (file.read !== 0xe && file.readWrite !== 0xe) return fail(0x6982);
      const length = rest[0] === 0 ? file.data.length - offset : rest[0];
      if (offset + length > file.data.length) return fail(0x6b00);
      const out = this.selected === 2 && this.sdm && !this.auth ? this.mirror(file.data) : Buffer.from(file.data);
      return ok(out.subarray(offset, offset + length), 0x9000);
    }
    if (ins === 0xd6) {
      if (file.write !== 0xe && file.readWrite !== 0xe) return fail(0x6982);
      const data = rest.subarray(1, 1 + rest[0]);
      if (rest.length !== 1 + rest[0] || offset + data.length > file.data.length) return fail(0x6700);
      data.copy(file.data, offset);
      return ok(Buffer.alloc(0), 0x9000);
    }
    return fail(0x6d00);
  }

  /**
   * SDM read ([A] §3, [D] §9.3): the counter advances, then the encrypted PICCData and the MAC over
   * [macInputOffset, macOffset) are written as uppercase ASCII hex. Computed here from the card side:
   * PICCData = E(K_metaRead, C7 || UID || ctr(LE3) || random5), K_ses = CMAC(K_fileRead, 3CC3 0001 0080 || UID || ctr)
   * ([A] §3.3 Table 1 p9, §3.4.2.2 Table 2 p11).
   */
  private mirror(source: Buffer): Buffer {
    const sdm = this.sdm as Sdm;
    this.sdmReadCounter += 1;
    const ctr = Buffer.alloc(3);
    ctr.writeUIntLE(this.sdmReadCounter, 0, 3);
    const out = Buffer.from(source);
    const picc = encryptCbc(this.keys[sdm.metaRead], Buffer.alloc(16), Buffer.concat([Buffer.of(0xc7), this.uid, ctr, this.random(5)]));
    out.write(picc.toString("hex").toUpperCase(), sdm.piccOffset, "ascii");
    const kSes = aes128Cmac(this.keys[sdm.fileRead], Buffer.concat([hex("3CC300010080"), this.uid, ctr]));
    const mac = truncateMac(aes128Cmac(kSes, out.subarray(sdm.macInputOffset, sdm.macOffset)));
    out.write(mac.toString("hex").toUpperCase(), sdm.macOffset, "ascii");
    return out;
  }

  // ------------------------------------------------------------------ native

  /** [A] Table 12 p25; the third frame starts with this card's UID. Plain only while unauthenticated ([D] §10.5.2 p58). */
  private getVersion(): Response {
    if (this.auth) return fail(0x911c);
    const frames = [hex("04040830001105"), hex("04040201011105"), Buffer.concat([this.uid, hex("CD65935D402118")])];
    const frame = frames[this.versionFrame];
    this.versionFrame = (this.versionFrame + 1) % 3;
    return ok(frame, this.versionFrame === 0 ? 0x9100 : 0x91af);
  }

  private ev2First1(body: Buffer): Response {
    this.auth = null;
    if (body.length !== 2 || body[1] !== 0x00) return fail(0x917e);
    const keyNo = body[0];
    if (keyNo > 4) return fail(0x9140);
    const rndB = this.random(16);
    this.pendingAuth = { keyNo, rndB };
    return ok(encryptCbc(this.keys[keyNo], Buffer.alloc(16), rndB), 0x91af);
  }

  private ev2First2(body: Buffer): Response {
    const pending = this.pendingAuth as { keyNo: number; rndB: Buffer };
    this.pendingAuth = null;
    if (body.length !== 32) return fail(0x917e);
    const key = this.keys[pending.keyNo];
    const plain = decryptCbc(key, Buffer.alloc(16), body);
    if (!timingSafeEqual(plain.subarray(16), rotateLeft1(pending.rndB))) return fail(0x91ae);
    const rndA = plain.subarray(0, 16);
    const ti = this.random(4);
    this.auth = { keyNo: pending.keyNo, ti, ...sessionKeys(key, rndA, pending.rndB), ctr: 0 };
    return ok(encryptCbc(key, Buffer.alloc(16), Buffer.concat([ti, rotateLeft1(rndA), Buffer.alloc(12)])));
  }

  /** Verifies MACt and decrypts a CommMode.Full command. On any failure the session ends ([D] §9.1.9). */
  private openFull(ins: number, body: Buffer, headerLength: number): { header: Buffer; plain: Buffer } | Response {
    const auth = this.auth;
    if (!auth) return fail(0x91ae);
    if (body.length < headerLength + 16 + 8 || (body.length - headerLength - 8) % 16 !== 0) {
      this.auth = null;
      return fail(0x917e);
    }
    const header = body.subarray(0, headerLength);
    const ciphertext = body.subarray(headerLength, body.length - 8);
    const macT = truncateMac(aes128Cmac(auth.macKey, Buffer.concat([Buffer.of(ins), ctrLe(auth.ctr), auth.ti, header, ciphertext])));
    if (!timingSafeEqual(macT, body.subarray(body.length - 8))) {
      this.auth = null;
      return fail(0x911e);
    }
    const padded = decryptCbc(auth.encKey, messageIv(auth.encKey, 0xa55a, auth.ti, auth.ctr), ciphertext);
    const end = padded.lastIndexOf(0x80);
    if (end < 0 || padded.subarray(end + 1).some((b) => b !== 0) || padded.length - end > 16) {
      this.auth = null;
      return fail(0x911e);
    }
    return { header, plain: padded.subarray(0, end) };
  }

  /** Success with a response MAC over 00 || CmdCtr+1 || TI; the counter advances. */
  private macResponse(): Response {
    const auth = this.auth as Auth;
    auth.ctr += 1;
    return ok(truncateMac(aes128Cmac(auth.macKey, Buffer.concat([Buffer.of(0x00), ctrLe(auth.ctr), auth.ti]))));
  }

  /** GetFileSettings in CommMode.MAC ([A] §4.3 Table 7): authenticated only in this model. */
  private getFileSettings(body: Buffer): Response {
    const auth = this.auth;
    if (!auth) return fail(0x91ae);
    if (body.length !== 9) return fail(0x917e);
    const macT = truncateMac(aes128Cmac(auth.macKey, Buffer.concat([Buffer.of(0xf5), ctrLe(auth.ctr), auth.ti, body.subarray(0, 1)])));
    if (!timingSafeEqual(macT, body.subarray(1))) {
      this.auth = null;
      return fail(0x911e);
    }
    const file = this.files[body[0]];
    if (!file) return fail(0x91f0);
    const nibbles = (a: number, b: number, c: number, d: number) => {
      const value = (a << 12) | (b << 8) | (c << 4) | d;
      return Buffer.of(value & 0xff, value >> 8);
    };
    const size = Buffer.alloc(3);
    size.writeUIntLE(file.data.length, 0, 3);
    const offsets = (sdm: Sdm) => Buffer.concat([sdm.piccOffset, sdm.macInputOffset, sdm.macOffset].map((v) => {
      const out = Buffer.alloc(3);
      out.writeUIntLE(v, 0, 3);
      return out;
    }));
    const sdm = body[0] === 2 && this.sdm ? Buffer.concat([Buffer.of(0xc1), nibbles(this.sdm.metaRead, this.sdm.fileRead, 0xf, this.sdm.ctrRet), offsets(this.sdm)]) : Buffer.alloc(0);
    const data = Buffer.concat([Buffer.of(0x00, file.option), nibbles(file.read, file.write, file.readWrite, file.change), size, sdm]);
    auth.ctr += 1;
    return ok(Buffer.concat([data, truncateMac(aes128Cmac(auth.macKey, Buffer.concat([Buffer.of(0x00), ctrLe(auth.ctr), auth.ti, data])))]));
  }

  /** [D] §10.7.1 Table 69 p65-67, limited to the shape this station writes (see protocol.sdmFileSettings). */
  private changeFileSettings(body: Buffer): Response {
    const opened = this.openFull(0x5f, body, 1);
    if ("sw" in opened) return opened;
    const file = this.files[opened.header[0]];
    if (!file) return fail(0x91f0);
    if ((this.auth as Auth).keyNo !== file.change) return fail(0x919d);
    const s = opened.plain;
    const option = s[0];
    const rights = s.readUInt16LE(1);
    const next = { read: rights >> 12, write: (rights >> 8) & 0xf, readWrite: (rights >> 4) & 0xf, change: rights & 0xf };
    if (!(option & 0x40)) {
      if (s.length !== 3) return fail(0x917e);
      Object.assign(file, next, { option });
      if (opened.header[0] === 2) this.sdm = null;
      return this.macResponse();
    }
    if (opened.header[0] !== 2) return fail(0x919e); // [D] Table 71 p69: SDM only on file 02h
    if (s.length !== 15 || s[3] !== 0xc1) return fail(0x919e); // not the modelled SDM shape
    const sdmRights = s.readUInt16LE(4);
    const sdm: Sdm = {
      metaRead: sdmRights >> 12, fileRead: (sdmRights >> 8) & 0xf, ctrRet: sdmRights & 0xf,
      piccOffset: s.readUIntLE(6, 3), macInputOffset: s.readUIntLE(9, 3), macOffset: s.readUIntLE(12, 3),
    };
    if (sdm.metaRead > 4 || sdm.fileRead > 4 || ((sdmRights >> 4) & 0xf) !== 0xf) return fail(0x919e);
    if (sdm.piccOffset + 32 > file.data.length || sdm.macInputOffset > sdm.macOffset || sdm.macOffset + 16 > file.data.length) {
      return fail(0x919e);
    }
    // [D] §9.3.1 p35: enabling SDM resets the read counter. UNSPECIFIED whether re-sending
    // settings with SDM already on also resets it; the station never does that.
    if (!(file.option & 0x40)) this.sdmReadCounter = 0;
    Object.assign(file, next, { option });
    this.sdm = sdm;
    return this.macResponse();
  }

  /** [D] §10.6.1 Table 63 p62. Needs authentication with key 0 (AppMasterKey, [D] §8.2.4.1 p14). */
  private changeKey(body: Buffer): Response {
    const opened = this.openFull(0xc4, body, 1);
    if ("sw" in opened) return opened;
    const auth = this.auth as Auth;
    const keyNo = opened.header[0];
    if (keyNo > 4) return fail(0x9140);
    if (auth.keyNo !== 0) return fail(0x919d);
    const p = opened.plain;
    if (keyNo === auth.keyNo) {
      if (p.length !== 17) return fail(0x917e);
      this.keys[keyNo] = Buffer.from(p.subarray(0, 16));
      this.keyVersions[keyNo] = p[16];
      this.auth = null; // [A] Table 26 step 18 p39: bare 9100, the session is over
      return ok();
    }
    if (p.length !== 21) return fail(0x917e);
    const newKey = Buffer.from(p.subarray(0, 16).map((b, i) => b ^ this.keys[keyNo][i]));
    if (!ntagCrc32(newKey).equals(p.subarray(17, 21))) {
      this.auth = null;
      return fail(0x911e);
    }
    this.keys[keyNo] = newKey;
    this.keyVersions[keyNo] = p[16];
    return this.macResponse();
  }
}
