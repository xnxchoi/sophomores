// Offline station only. Batch bundle that carries per-card verifier keys from
// the station to the ops host. Sealed with AES-256-GCM (authenticated) and
// PBKDF2-HMAC-SHA256, both from node:crypto. Decryption fails closed on any bad tag.
import { createCipheriv, createDecipheriv, pbkdf2Sync, randomBytes } from "node:crypto";

const MAGIC = Buffer.from("SPHNFCB2", "ascii");
const SALT = 16;
const IV = 12;
const TAG = 16;
// PBKDF2 (not scrypt): CommonCrypto on the iOS provisioning app derives the same key.
const PBKDF2 = { iterations: 600_000, digest: "sha256" } as const;
const KEY_BYTES = 32;

/** A batch is capped at 10 cards (20 env entries). The owner approved the cap of 10 on 6 Dec 2026. */
export const MAX_CARDS_PER_BATCH = 10;

const CARD_REF = /^[A-Za-z0-9_-]{21}[AQgw]$/;
const HEX16 = /^[0-9a-f]{32}$/;
const UID_HEX = /^[0-9a-f]{14}$/;
const KEY_REF = /^KEY_[A-Z0-9_]{1,80}$/;

export type BundleCard = Readonly<{
  ref: string;
  uidHex: string;
  epoch: number;
  metaKeyRef: string;
  fileKeyRef: string;
  metaKeyHex: string;
  fileKeyHex: string;
  /** SDM counter after the station's verified readback; stored as the epoch's starting high-water. */
  readbackCounter: number;
}>;

export type Bundle = Readonly<{
  format: "sph-nfc-bundle/v1";
  batch: string;
  profile: "aes-sun-v1";
  cards: readonly BundleCard[];
}>;

export function validateBundle(bundle: Bundle): void {
  if (bundle.format !== "sph-nfc-bundle/v1" || bundle.profile !== "aes-sun-v1") throw new Error("bundle format");
  if (!/^[A-Za-z0-9_.-]{1,64}$/.test(bundle.batch)) throw new Error("bundle batch name");
  if (bundle.cards.length < 1 || bundle.cards.length > MAX_CARDS_PER_BATCH) {
    throw new RangeError(`a batch holds 1 to ${MAX_CARDS_PER_BATCH} cards`);
  }
  const refs = new Set<string>();
  const keyRefs = new Set<string>();
  for (const card of bundle.cards) {
    if (!CARD_REF.test(card.ref) || refs.has(card.ref)) throw new Error("card ref");
    if (!UID_HEX.test(card.uidHex)) throw new Error("uid format");
    if (!Number.isInteger(card.epoch) || card.epoch < 1 || card.epoch > 255) throw new Error("epoch");
    if (!KEY_REF.test(card.metaKeyRef) || !KEY_REF.test(card.fileKeyRef) || card.metaKeyRef === card.fileKeyRef) {
      throw new Error("key refs must match the allowlist and differ");
    }
    for (const ref of [card.metaKeyRef, card.fileKeyRef]) {
      if (keyRefs.has(ref)) throw new Error("duplicate key ref");
      keyRefs.add(ref);
    }
    if (!HEX16.test(card.metaKeyHex) || !HEX16.test(card.fileKeyHex)) throw new Error("key format");
    if (!Number.isInteger(card.readbackCounter) || card.readbackCounter < 1 || card.readbackCounter > 0xff_ffff) {
      throw new Error("readback counter");
    }
    refs.add(card.ref);
  }
}

function deriveKey(passphrase: string, salt: Buffer): Buffer {
  if (passphrase.length < 12) throw new RangeError("bundle passphrase must be at least 12 characters");
  return pbkdf2Sync(passphrase, salt, PBKDF2.iterations, KEY_BYTES, PBKDF2.digest);
}

/** Layout: MAGIC(8) || salt(16) || iv(12) || tag(16) || ciphertext. MAGIC is bound as AAD. */
export function sealBundle(bundle: Bundle, passphrase: string): Buffer {
  validateBundle(bundle);
  const salt = randomBytes(SALT);
  const iv = randomBytes(IV);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(passphrase, salt), iv, { authTagLength: TAG });
  cipher.setAAD(MAGIC);
  const body = Buffer.from(JSON.stringify(bundle), "utf8");
  const ciphertext = Buffer.concat([cipher.update(body), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), ciphertext]);
}

/** Fails closed: any header, tag or parse problem throws and yields no partial data. */
export function openBundle(sealed: Buffer, passphrase: string): Bundle {
  if (sealed.length < MAGIC.length + SALT + IV + TAG + 1 || !sealed.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error("bundle header rejected");
  }
  let offset = MAGIC.length;
  const salt = sealed.subarray(offset, (offset += SALT));
  const iv = sealed.subarray(offset, (offset += IV));
  const tag = sealed.subarray(offset, (offset += TAG));
  const ciphertext = sealed.subarray(offset);
  const decipher = createDecipheriv("aes-256-gcm", deriveKey(passphrase, salt), iv, { authTagLength: TAG });
  decipher.setAAD(MAGIC);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  const bundle = JSON.parse(plain.toString("utf8")) as Bundle;
  validateBundle(bundle);
  return bundle;
}
