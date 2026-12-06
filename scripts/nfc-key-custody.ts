// NFC verifier-key custody on the ops host. Imports only node: built-ins and two pure modules, so it
// runs in the ops runner container without Payload. Layout (deployment/NFC-ENABLEMENT.md):
//   key directory  root:<app gid>  0750   (the app can traverse, only root can add files)
//   key file       <app uid>       0600   (the app reads it; NFC_TAP_KEY_FILE points at it)
// The app mounts the directory read-only. `importBundleKeys` runs as root; `loadInventoryKeys` runs as
// the app user, so the registry checks the file with the same identity and path the app uses.
import { hostname } from "node:os";
import readline from "node:readline";
import {
  closeSync, fchownSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, rmSync, unlinkSync, writeSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join } from "node:path";
import { randomUUID } from "node:crypto";
import { openBundle, type Bundle } from "./nfc-station/bundle";
import { loadNfcKeyFile, parseNfcKeyFile } from "../src/lib/nfc/key-file";

/** A refusal the ops CLIs may print. Everything else prints as "unexpected-failure". */
export class NfcOpsRefusal extends Error {
  constructor(readonly code: NfcOpsCode) {
    super(code);
  }
}
export type NfcOpsCode =
  | "bad-arguments" | "bundle-rejected" | "not-root" | "wrong-user" | "key-dir-layout" | "key-file-rejected"
  | "key-conflict" | "key-missing" | "lock-busy" | "actor-not-admin" | "card-not-bound" | "binding-refused"
  | "revoke-refused";

/** The only text an ops CLI prints for a failure: a fixed code, never a message from below. */
export function refusalLine(tool: string, error: unknown): string {
  return `${tool} refused: ${error instanceof NfcOpsRefusal ? error.code : "unexpected-failure"}`;
}

const LOCK_NAME = ".nfc-key-import.lock";
const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/**
 * Serialises importers with an O_EXCL lock file in the key directory (Node has no flock). It records
 * host and start time, not a PID: one-off containers all run as PID 1. Fails closed after the wait.
 */
function withImportLock<T>(dir: string, waitMs: number, work: () => T): T {
  const path = join(dir, LOCK_NAME);
  const deadline = Date.now() + waitMs;
  let fd: number | undefined;
  while (fd === undefined) {
    try {
      fd = openSync(path, "wx", 0o600);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (Date.now() >= deadline) throw new NfcOpsRefusal("lock-busy");
      sleep(100);
    }
  }
  try {
    writeSync(fd, `${hostname()} ${new Date().toISOString()}\n`);
    return work();
  } finally {
    closeSync(fd);
    unlinkSync(path);
  }
}

function assertKeyDirectory(dir: string, appGid: number): void {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (!stat?.isDirectory() || stat.uid !== 0 || stat.gid !== appGid || (stat.mode & 0o777) !== 0o750) {
    throw new NfcOpsRefusal("key-dir-layout");
  }
}

/** The existing key file, refused (even for a no-op import) unless it is the app's regular 0600 file. */
function readExisting(path: string, appUid: number, appGid: number): Map<string, Buffer> {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return new Map();
  if (!stat.isFile() || stat.uid !== appUid || stat.gid !== appGid || (stat.mode & 0o777) !== 0o600) {
    throw new NfcOpsRefusal("key-file-rejected");
  }
  try {
    return new Map(parseNfcKeyFile(readFileSync(path, "utf8")));
  } catch {
    throw new NfcOpsRefusal("key-file-rejected");
  }
}

/**
 * Adds a bundle's verifier keys to the key file. Root only. Never changes a key that is already there,
 * leaves the file untouched when nothing is new, and replaces it atomically otherwise (0600 temp file
 * owned by the app user, fsync, rename, fsync of the directory). Returns the number of keys added.
 */
export function importBundleKeys(path: string, bundle: Bundle, appUid: number, appGid: number, lockWaitMs = 30_000): number {
  if (process.getuid?.() !== 0) throw new NfcOpsRefusal("not-root");
  if (!isAbsolute(path) || ![appUid, appGid].every((id) => Number.isInteger(id) && id > 0)) throw new NfcOpsRefusal("bad-arguments");
  const dir = dirname(path);
  assertKeyDirectory(dir, appGid);
  return withImportLock(dir, lockWaitMs, () => {
    const keys = readExisting(path, appUid, appGid);
    let added = 0;
    for (const card of bundle.cards) {
      for (const [name, hex] of [[card.metaKeyRef, card.metaKeyHex], [card.fileKeyRef, card.fileKeyHex]] as const) {
        const prior = keys.get(name);
        if (prior && prior.toString("hex") !== hex) throw new NfcOpsRefusal("key-conflict");
        if (!prior) {
          keys.set(name, Buffer.from(hex, "hex"));
          added += 1;
        }
      }
    }
    if (added === 0) return 0;
    const body = JSON.stringify({
      format: "sph-nfc-key-file/v1",
      keys: Object.fromEntries([...keys].sort(([a], [b]) => a.localeCompare(b)).map(([name, key]) => [name, key.toString("hex")])),
    }, null, 2) + "\n";
    const temp = join(dir, `.${basename(path)}.${randomUUID()}.tmp`);
    const fd = openSync(temp, "wx", 0o600);
    try {
      try {
        writeSync(fd, body);
        fchownSync(fd, appUid, appGid);
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      renameSync(temp, path);
    } catch (error) {
      rmSync(temp, { force: true });
      throw error;
    }
    const dirFd = openSync(dir, "r");
    try {
      fsyncSync(dirFd);
    } finally {
      closeSync(dirFd);
    }
    return added;
  });
}

/**
 * The key file as the app sees it: the configured NFC_TAP_KEY_FILE, read by the app user and checked
 * for that owner. The registry runs `inventory` as the app user so a layout the app can't read fails here.
 */
export function loadInventoryKeys(appUid: number, env: Readonly<Record<string, string | undefined>> = process.env): ReadonlyMap<string, Buffer> {
  const path = env.NFC_TAP_KEY_FILE ?? "";
  if (!isAbsolute(path) || !Number.isInteger(appUid) || appUid <= 0) throw new NfcOpsRefusal("bad-arguments");
  if (process.getuid?.() !== appUid) throw new NfcOpsRefusal("wrong-user");
  try {
    return loadNfcKeyFile(path, appUid);
  } catch {
    throw new NfcOpsRefusal("key-file-rejected");
  }
}

/** Opens a sealed bundle; any failure (header, tag, JSON, schema) becomes one fixed refusal, never its text. */
export function openBundleOrRefuse(sealed: Buffer, passphrase: string): Bundle {
  try {
    return openBundle(sealed, passphrase);
  } catch {
    throw new NfcOpsRefusal("bundle-rejected");
  }
}

/** Reads the bundle passphrase from a terminal with echo off; never from an argument or the environment. */
export async function readPassphrase(): Promise<string> {
  if (!process.stdin.isTTY) throw new NfcOpsRefusal("bad-arguments");
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr, terminal: true });
  let muted = false;
  (rl as unknown as { _writeToOutput: (text: string) => void })._writeToOutput = (text) => {
    if (!muted) process.stderr.write(text);
  };
  process.stderr.write("Bundle passphrase: ");
  muted = true;
  return new Promise((resolve) => {
    rl.question("", (answer) => {
      muted = false;
      rl.close();
      process.stderr.write("\n");
      resolve(answer);
    });
  });
}
