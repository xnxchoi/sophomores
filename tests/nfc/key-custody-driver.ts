// Runs inside the ops runner container for tests/nfc/registry.db.test.ts, so the key file is written by
// root and read by the app uid (1000) on a real Linux filesystem (a named volume, not a host bind mount).
//   import-file <bundle.json>   as root: add a bundle's keys        -> {"added":n}
//   import-synthetic <n> <of>   as root: wait until <of> importers are ready, then add synthetic bundle n
//   read                        as 1000: load as the app would      -> {"digest":..,"count":..} or {"refused":code}
//   stat                        file owner, mode and inode          -> {"uid":..,"gid":..,"mode":"600","ino":..}
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import type { Bundle, BundleCard } from "../../scripts/nfc-station/bundle";
import { importBundleKeys, loadInventoryKeys, NfcOpsRefusal } from "../../scripts/nfc-key-custody";

export const KEY_FILE = "/keys/nfc/keys.json";
export const APP_ID = 1000;

/** Synthetic bundle n: two cards, four distinct keys derived from n. Test data only. */
export function syntheticBundle(n: number): Bundle {
  const hex = (label: string) => createHash("sha256").update(`nfc-custody-proof/${n}/${label}`).digest("hex").slice(0, 32);
  const cards: BundleCard[] = [1, 2].map((c) => ({
    ref: `${"S".repeat(19)}${String.fromCharCode(64 + n)}${c}Q`, uidHex: `04${hex(`uid${c}`).slice(0, 12)}`, epoch: 1,
    metaKeyRef: `KEY_S${n}_${c}_META`, fileKeyRef: `KEY_S${n}_${c}_FILE`, metaKeyHex: hex(`meta${c}`), fileKeyHex: hex(`file${c}`), readbackCounter: 1,
  }));
  return { format: "sph-nfc-bundle/v1", batch: `synthetic-${n}`, profile: "aes-sun-v1", cards };
}

/** Order-independent digest of a key map; the host compares it without the reader printing keys. */
export function keyDigest(keys: Iterable<readonly [string, Uint8Array]>): string {
  const lines = [...keys].map(([name, key]) => `${name}=${Buffer.from(key).toString("hex")}`).sort();
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}

function out(value: unknown): void {
  process.stdout.write(JSON.stringify(value) + "\n");
}

function main(): void {
  const [mode, a, b] = process.argv.slice(2);
  try {
    if (mode === "import-file") return out({ added: importBundleKeys(KEY_FILE, JSON.parse(readFileSync(a, "utf8")) as Bundle, APP_ID, APP_ID) });
    if (mode === "import-synthetic") {
      // Barrier: every importer starts its critical section at the same moment, so a missing lock loses keys.
      mkdirSync("/tmp/barrier", { recursive: true });
      writeFileSync(`/tmp/barrier/${a}`, "");
      while (readdirSync("/tmp/barrier").length < Number(b)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
      return out({ added: importBundleKeys(KEY_FILE, syntheticBundle(Number(a)), APP_ID, APP_ID) });
    }
    if (mode === "read") {
      const keys = loadInventoryKeys(APP_ID, { NFC_TAP_KEY_FILE: KEY_FILE });
      return out({ digest: keyDigest(keys), count: keys.size });
    }
    if (mode === "stat") {
      const stat = statSync(KEY_FILE);
      return out({ uid: stat.uid, gid: stat.gid, mode: (stat.mode & 0o777).toString(8), ino: stat.ino });
    }
    throw new Error("unknown mode");
  } catch (error) {
    if (!(error instanceof NfcOpsRefusal)) throw error;
    out({ refused: error.code });
  }
}

if (process.argv[1]?.endsWith("key-custody-driver.ts")) main();
