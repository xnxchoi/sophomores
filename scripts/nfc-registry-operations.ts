// NFC card registry operations (ops host, never the station). Payload-native only: every write is
// a Local API call on one owned req inside inNfcTransaction, so the NFC collections' write guard,
// append-only audit and unique indexes apply. Called by scripts/nfc-registry.ts and by the
// registry database proof (tests/nfc/registry.db.test.ts). Key bytes never reach a row or output.
// The key file itself is written by scripts/nfc-key-custody.ts (as root), never here.
import { sql, type PostgresAdapter } from "@payloadcms/db-postgres";
import type { PayloadRequest } from "payload";
import type { Bundle, BundleCard } from "./nfc-station/bundle";
import { NfcOpsRefusal } from "./nfc-key-custody";
import { nfcFingerprint, type NfcSecrets } from "../src/lib/nfc/storage-keys";
import { isEligibleNfcMember } from "../src/lib/nfc/storage";
import { changeNfcBinding } from "../src/lib/nfc/storage-commands";
import { getNfcCard, nfcRecords, relationId } from "../src/lib/nfc/storage-records";
import { inNfcTransaction } from "../src/lib/nfc/storage-transaction";

/**
 * Refuses before any write unless the production key file (NFC_TAP_KEY_FILE, the same file the
 * app reads) already holds the same keys the bundle names. Fixed reason only; no key bytes.
 */
export function requireKeyFile(keys: ReadonlyMap<string, Buffer>, card: BundleCard): void {
  for (const [ref, hex] of [[card.metaKeyRef, card.metaKeyHex], [card.fileKeyRef, card.fileKeyHex]] as const) {
    if (keys.get(ref)?.toString("hex") !== hex) {
      throw new NfcOpsRefusal("key-missing");
    }
  }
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

/** Member eligibility for a binding, read inside the binding's own transaction. Same rule as a tap (storage.ts). */
async function eligibleMember(req: PayloadRequest, member: string): Promise<boolean> {
  const adapter = req.payload.db as unknown as PostgresAdapter;
  const db = (req.transactionID && adapter.sessions?.[String(req.transactionID)]?.db) || adapter.drizzle;
  const row = (await db.execute(sql`SELECT email_verified, membership_status FROM users WHERE id = ${member}::uuid`)).rows[0];
  return Boolean(row) && isEligibleNfcMember(row.email_verified, row.membership_status);
}

/**
 * Bind and revoke go through changeNfcBinding (src/lib/nfc/storage-commands.ts), the same code the
 * mechanism owns: one lock order (member, then cards, as a tap does), the binding rechecked after both
 * locks, a super-admin issuer on `req.user`, and the member's eligibility. Fixed refusals only.
 */
export async function bindCard(req: PayloadRequest, ref: string, member: string) {
  if (!await changeNfcBinding(req, { ref, member, command: "issue" }, eligibleMember)) {
    throw new NfcOpsRefusal("binding-refused");
  }
  return { ref, status: "active" as const };
}

export async function revokeCard(req: PayloadRequest, ref: string, reason: "lost" | "damaged", replaceWith?: string) {
  // Unlocked read only to learn the member; changeNfcBinding locks member then cards and rechecks this binding.
  const member = relationId((await getNfcCard(req, ref))?.member);
  if (!member) throw new NfcOpsRefusal("card-not-bound");
  const command = replaceWith ? "replace" : "revoke";
  if (!await changeNfcBinding(req, { ref, member, command, replacement: replaceWith, reason }, eligibleMember)) {
    throw new NfcOpsRefusal("revoke-refused");
  }
  return replaceWith ? { ref, status: "retired" as const, replacement: replaceWith, replacementStatus: "active" as const }
    : { ref, status: "retired" as const };
}

/** The ops principal for changeNfcBinding: an existing admins row whose role is admin (super admin). */
export function opsPrincipal(actor: { id: string; role?: unknown }) {
  if (actor.role !== "admin") throw new NfcOpsRefusal("actor-not-admin");
  return { ...actor, collection: "admins" as const, _strategy: "staff-better-auth" };
}
