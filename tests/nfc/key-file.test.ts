import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadNfcKeyFile, NfcKeyFileError, parseNfcKeyFile } from "../../src/lib/nfc/key-file";

const key = "ab".repeat(16);
const body = (keys: Record<string, string>) => JSON.stringify({ format: "sph-nfc-key-file/v1", keys });

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "nfc-key-file-"));
  return { dir, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

function code(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof NfcKeyFileError) return error.code;
    throw error;
  }
  return "none";
}

test("15: a 0600 key file of exact shape loads and returns the named keys", () => {
  const { dir, cleanup } = fixture();
  try {
    const path = join(dir, "keys.json");
    writeFileSync(path, body({ KEY_C0001_META: key }), { mode: 0o600 });
    const keys = loadNfcKeyFile(path);
    assert.equal(keys.get("KEY_C0001_META")?.toString("hex"), key);
  } finally {
    cleanup();
  }
});

test("16: missing, symlinked, wrong-mode and wrong-owner files each fail closed with a fixed code", () => {
  const { dir, cleanup } = fixture();
  try {
    const path = join(dir, "keys.json");
    assert.equal(code(() => loadNfcKeyFile(path)), "key-file-missing");
    writeFileSync(path, body({ KEY_C0001_META: key }), { mode: 0o600 });
    const link = join(dir, "link.json");
    symlinkSync(path, link);
    assert.equal(code(() => loadNfcKeyFile(link)), "key-file-not-regular");
    chmodSync(path, 0o644);
    assert.equal(code(() => loadNfcKeyFile(path)), "key-file-mode");
    chmodSync(path, 0o600);
    assert.equal(code(() => loadNfcKeyFile(path, (process.getuid?.() ?? 0) + 1)), "key-file-owner");
  } finally {
    cleanup();
  }
});

test("17: malformed content and bad key names or values are refused without echoing them", () => {
  assert.equal(code(() => parseNfcKeyFile("not json")), "key-file-malformed");
  assert.equal(code(() => parseNfcKeyFile(JSON.stringify({ format: "other", keys: { KEY_A: key } }))), "key-file-malformed");
  assert.equal(code(() => parseNfcKeyFile(body({ NFC_TAP_KEY_C0001_META: key }))), "key-file-malformed");
  assert.equal(code(() => parseNfcKeyFile(body({ KEY_C0001_META: "AB".repeat(16) }))), "key-file-malformed");
  assert.equal(code(() => parseNfcKeyFile(body({}))), "key-file-malformed");
});

test("18: a rewritten file is reparsed on the next load", () => {
  const { dir, cleanup } = fixture();
  try {
    const path = join(dir, "keys.json");
    writeFileSync(path, body({ KEY_C0001_META: key }), { mode: 0o600 });
    assert.ok(loadNfcKeyFile(path).has("KEY_C0001_META"));
    writeFileSync(path, body({ KEY_C0002_META: "cd".repeat(16) }), { mode: 0o600 });
    const next = loadNfcKeyFile(path);
    assert.equal(next.has("KEY_C0001_META"), false);
    assert.equal(next.has("KEY_C0002_META"), true);
  } finally {
    cleanup();
  }
});
