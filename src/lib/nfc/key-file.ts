import { lstatSync, readFileSync } from "node:fs";

// Per-card verifier keys come from one root-only file (NFC_TAP_KEY_FILE), not from
// per-card environment entries. Fails closed: any problem yields no keys, and the
// error carries a fixed category only (never the path, contents or key bytes).

export type NfcKeyFileCode =
  | "key-file-missing"
  | "key-file-not-regular"
  | "key-file-mode"
  | "key-file-owner"
  | "key-file-malformed";

export class NfcKeyFileError extends Error {
  constructor(readonly code: NfcKeyFileCode) {
    super(code);
  }
}

const FORMAT = "sph-nfc-key-file/v1";
const KEY_NAME = /^KEY_[A-Z0-9_]{1,80}$/;
const KEY_HEX = /^[0-9a-f]{32}$/;

type Cached = { dev: number; ino: number; size: number; mtimeMs: number; keys: ReadonlyMap<string, Buffer> };
let cached: Cached | undefined;

export function parseNfcKeyFile(text: string): ReadonlyMap<string, Buffer> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new NfcKeyFileError("key-file-malformed");
  }
  if (!parsed || typeof parsed !== "object") throw new NfcKeyFileError("key-file-malformed");
  const file = parsed as { format?: unknown; keys?: unknown };
  if (file.format !== FORMAT || !file.keys || typeof file.keys !== "object" || Array.isArray(file.keys)) {
    throw new NfcKeyFileError("key-file-malformed");
  }
  const keys = new Map<string, Buffer>();
  for (const [name, value] of Object.entries(file.keys as Record<string, unknown>)) {
    if (!KEY_NAME.test(name) || typeof value !== "string" || !KEY_HEX.test(value)) {
      throw new NfcKeyFileError("key-file-malformed");
    }
    keys.set(name, Buffer.from(value, "hex"));
  }
  if (keys.size === 0) throw new NfcKeyFileError("key-file-malformed");
  return keys;
}

/**
 * Stats the path on every call and reparses only when the file identity or
 * metadata changes. Symlinks, wrong mode and wrong owner are refused.
 */
export function loadNfcKeyFile(path: string, expectedOwner: number | undefined = process.getuid?.()): ReadonlyMap<string, Buffer> {
  let stat;
  try {
    stat = lstatSync(path);
  } catch {
    throw new NfcKeyFileError("key-file-missing");
  }
  if (!stat.isFile()) throw new NfcKeyFileError("key-file-not-regular");
  if ((stat.mode & 0o777) !== 0o600) throw new NfcKeyFileError("key-file-mode");
  if (expectedOwner !== undefined && stat.uid !== expectedOwner) throw new NfcKeyFileError("key-file-owner");
  if (cached && cached.dev === stat.dev && cached.ino === stat.ino && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs) {
    return cached.keys;
  }
  const keys = parseNfcKeyFile(readFileSync(path, "utf8"));
  cached = { dev: stat.dev, ino: stat.ino, size: stat.size, mtimeMs: stat.mtimeMs, keys };
  return keys;
}
