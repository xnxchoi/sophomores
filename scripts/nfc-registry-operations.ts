// NFC card registry operations (ops host, never the station). Payload-native only: every write is
// a Local API call on one owned req inside inNfcTransaction, so the NFC collections' write guard,
// append-only audit and unique indexes apply. Called by scripts/nfc-registry.ts and by the
// registry database proof (tests/nfc/registry.db.test.ts). Key bytes never reach a row or output.
import { randomUUID } from "node:crypto";
import { chownSync, closeSync, fsyncSync, lstatSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import type { PayloadRequest } from "payload";
import { validateBundle, type Bundle, type BundleCard } from "./nfc-station/bundle";
import { parseNfcKeyFile } from "../src/lib/nfc/key-file";
import { nfcFingerprint, type NfcSecrets } from "../src/lib/nfc/storage-keys";
import { getActiveEpoch, getNfcCard, nfcRecords, relationId } from "../src/lib/nfc/storage-records";
import { inNfcTransaction, lockNfcCards, lockNfcMember } from "../src/lib/nfc/storage-transaction";

/**
 * Refuses before any write unless the production key file (NFC_TAP_KEY_FILE, the same file the
 * app reads) already holds the same keys the bundle names. Fixed reason only; no key bytes.
 */
export function requireKeyFile(keys: ReadonlyMap<string, Buffer>, card: BundleCard): void {
  for (const [ref, hex] of [[card.metaKeyRef, card.metaKeyHex], [card.fileKeyRef, card.fileKeyHex]] as const) {
    if (keys.get(ref)?.toString("hex") !== hex) {
      throw new Error(`key ${ref} is missing or differs from the bundle; load the production key file first`);
    }
  }
}

/**
 * Adds a bundle's verifier keys to the key file (NFC_TAP_KEY_FILE format), run on the host that owns
 * the read-only mount, before `inventory`. Never changes a key that is already there: a name holding a
 * different value stops the run. Writes a 0600 temp file in the same directory, sets its owner to the
 * app user, then renames it over the old file, so the app never reads half a file. Returns keys added.
 */
export function mergeKeyFile(path: string, bundle: Bundle, ownerUid: number): number {
  validateBundle(bundle);
  if (!Number.isInteger(ownerUid) || ownerUid < 0) throw new Error("--owner-uid must be the app user's numeric id");
  let keys = new Map<string, Buffer>();
  try {
    if (!lstatSync(path).isFile()) throw new Error("key file is not a regular file");
    keys = new Map(parseNfcKeyFile(readFileSync(path, "utf8")));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  let added = 0;
  for (const card of bundle.cards) {
    for (const [name, hex] of [[card.metaKeyRef, card.metaKeyHex], [card.fileKeyRef, card.fileKeyHex]] as const) {
      const prior = keys.get(name);
      if (prior && prior.toString("hex") !== hex) throw new Error(`key ${name} already holds a different value; nothing was written`);
      if (!prior) {
        keys.set(name, Buffer.from(hex, "hex"));
        added += 1;
      }
    }
  }
  const body = JSON.stringify({
    format: "sph-nfc-key-file/v1",
    keys: Object.fromEntries([...keys].sort(([a], [b]) => a.localeCompare(b)).map(([name, key]) => [name, key.toString("hex")])),
  }, null, 2) + "\n";
  const temp = join(dirname(path), `.${basename(path)}.${randomUUID()}.tmp`);
  const fd = openSync(temp, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, body);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    if (ownerUid !== process.getuid?.()) chownSync(temp, ownerUid, -1);
    renameSync(temp, path);
  } catch (error) {
    rmSync(temp, { force: true });
    throw error;
  }
  return added;
}

/**
 * Stocks every card of an opened bundle in one transaction: all or nothing. The epoch's high-water
 * starts at the station's verified readback counter, so a captured readback URL never passes as a tap.
 */
export async function stockBundle(
  req: PayloadRequest, secrets: NfcSecrets, bundle: Bundle, keyFile: ReadonlyMap<string, Buffer>, actorId: string,
): Promise<string[]> {
  for (const card of bundle.cards) requireKeyFile(keyFile, card);
  const records = nfcRecords(req);
  return inNfcTransaction(req, async () => {
    const created: string[] = [];
    for (const card of bundle.cards) {
      const cardDoc = await records.create("nfc-cards", {
        ref: card.ref,
        uidFingerprint: nfcFingerprint(secrets, "uid", Buffer.from(card.uidHex, "hex")),
        status: "stock",
      });
      const epoch = await records.create("nfc-card-epochs", {
        card: cardDoc.id,
        status: "active",
        profile: "aes-sun-v1",
        metaKeyRef: card.metaKeyRef,
        macKeyRef: card.fileKeyRef,
        metaFingerprint: nfcFingerprint(secrets, "aes-key", Buffer.from(card.metaKeyHex, "hex")),
        macFingerprint: nfcFingerprint(secrets, "aes-key", Buffer.from(card.fileKeyHex, "hex")),
        lastReadCounter: card.readbackCounter,
      });
      await records.create("nfc-card-events", { action: "stock", actor: actorId, card: cardDoc.id, epoch: epoch.id, reason: "provisioning" });
      created.push(card.ref);
    }
    return created;
  });
}

export async function bindCard(req: PayloadRequest, ref: string, memberId: string, actorId: string) {
  const records = nfcRecords(req);
  return inNfcTransaction(req, async (tx) => {
    await lockNfcCards(tx, [ref]);
    if (!await lockNfcMember(tx, memberId)) throw new Error("member not found");
    const card = await getNfcCard(req, ref);
    if (!card || card.status !== "stock" || relationId(card.member)) throw new Error("card is not stock and unbound");
    const existing = await records.find("nfc-cards", { and: [{ member: { equals: memberId } }, { status: { equals: "active" } }] });
    if (existing) throw new Error("member already has an active card");
    const epoch = await getActiveEpoch(req, card.id);
    if (!epoch) throw new Error("card has no active epoch");
    await records.update("nfc-cards", card.id, { status: "active", member: memberId });
    await records.create("nfc-card-events", { action: "issue", actor: actorId, card: card.id, epoch: epoch.id, member: memberId, reason: "fulfillment" });
    return { ref, status: "active" as const };
  });
}

export async function revokeCard(
  req: PayloadRequest, ref: string, reason: "lost" | "damaged", actorId: string, replaceWith?: string,
) {
  const records = nfcRecords(req);
  return inNfcTransaction(req, async (tx) => {
    await lockNfcCards(tx, replaceWith ? [ref, replaceWith] : [ref]);
    const card = await getNfcCard(req, ref);
    if (!card || card.status !== "active" || !relationId(card.member)) throw new Error("card is not active");
    const memberId = relationId(card.member) as string;
    await lockNfcMember(tx, memberId);
    const epoch = await getActiveEpoch(req, card.id);
    if (!epoch) throw new Error("card has no active epoch");
    await records.update("nfc-card-epochs", epoch.id, { status: "retired" });
    await records.update("nfc-cards", card.id, { status: "retired" });
    await records.create("nfc-card-events", { action: "revoke", actor: actorId, card: card.id, epoch: epoch.id, member: memberId, reason });
    if (!replaceWith) return { ref, status: "retired" as const };
    const replacement = await getNfcCard(req, replaceWith);
    if (!replacement || replacement.status !== "stock" || relationId(replacement.member)) throw new Error("replacement is not stock and unbound");
    const replacementEpoch = await getActiveEpoch(req, replacement.id);
    if (!replacementEpoch) throw new Error("replacement has no active epoch");
    await records.update("nfc-cards", replacement.id, { status: "active", member: memberId });
    await records.create("nfc-card-events", {
      action: "replace", actor: actorId, card: card.id, replacement: replacement.id, epoch: epoch.id, member: memberId, reason,
    });
    return { ref, status: "retired" as const, replacement: replaceWith, replacementStatus: "active" as const };
  });
}
