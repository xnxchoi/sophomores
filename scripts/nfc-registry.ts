// NFC card registry (ops host, never the station). Payload-native only: every
// write is a Local API call on one owned req inside inNfcTransaction, so the
// NFC collections' write guard, append-only audit and unique indexes apply.
//
//   node --import tsx scripts/nfc-registry.ts inventory --bundle <sealed file> --key-file <NFC_TAP_KEY_FILE path> --actor <admin id>
//   node --import tsx scripts/nfc-registry.ts bind --ref <ref> --member <user id> --actor <admin id>
//   node --import tsx scripts/nfc-registry.ts revoke --ref <ref> --reason lost|damaged --actor <admin id> [--replace-with <ref>]
//
// The bundle passphrase is read from a terminal prompt only. The fingerprint
// secret comes from NFC_TAP_FINGERPRINT_SECRET in this process environment,
// which must be the production app's secret. Key bytes never reach a row, a log
// or stdout; only HMAC fingerprints and env-ref names are stored.
import { readFileSync } from "node:fs";
import readline from "node:readline";
import { createLocalReq } from "payload";
import { openBundle, type BundleCard } from "./nfc-station/bundle";
import { loadNfcKeyFile } from "../src/lib/nfc/key-file";
import { nfcFingerprint, type NfcSecrets } from "../src/lib/nfc/storage-keys";
import { getActiveEpoch, getNfcCard, nfcRecords, relationId } from "../src/lib/nfc/storage-records";
import { inNfcTransaction, lockNfcCards, lockNfcMember } from "../src/lib/nfc/storage-transaction";

type Args = Readonly<Record<string, string | undefined>>;

function parseArgs(argv: string[]): { command: string; args: Args } {
  const [command, ...rest] = argv;
  const args: Record<string, string> = {};
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i];
    const value = rest[i + 1];
    if (!key?.startsWith("--") || value === undefined || value.startsWith("--")) throw new Error(`bad argument near ${key ?? "end"}`);
    args[key.slice(2)] = value;
  }
  return { command: command ?? "", args };
}

function required(args: Args, name: string): string {
  const value = args[name];
  if (!value) throw new Error(`--${name} is required`);
  return value;
}

function fingerprintSecret(): Buffer {
  const value = process.env.NFC_TAP_FINGERPRINT_SECRET ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(value)) throw new Error("NFC_TAP_FINGERPRINT_SECRET must be 43 base64url characters");
  const bytes = Buffer.from(value, "base64url");
  if (bytes.length !== 32 || bytes.toString("base64url") !== value) throw new Error("NFC_TAP_FINGERPRINT_SECRET must decode to 32 bytes");
  return bytes;
}

// The registry never reads verifier keys from storage; it only fingerprints the bundle's own keys.
const noStoredRoots: NfcSecrets["readVerifierKey"] = async () => null;

async function readPassphrase(): Promise<string> {
  if (!process.stdin.isTTY) throw new Error("the bundle passphrase must be typed at a terminal");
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

/**
 * Refuses before any write unless the production key file (NFC_TAP_KEY_FILE, the same file the
 * app reads) already holds the same keys the bundle names. Fixed reason only; no key bytes.
 */
function requireKeyFile(keys: ReadonlyMap<string, Buffer>, card: BundleCard): void {
  for (const [ref, hex] of [[card.metaKeyRef, card.metaKeyHex], [card.fileKeyRef, card.fileKeyHex]] as const) {
    if (keys.get(ref)?.toString("hex") !== hex) {
      throw new Error(`key ${ref} is missing or differs from the bundle; load the production key file first`);
    }
  }
}

async function main(): Promise<void> {
  const { command, args } = parseArgs(process.argv.slice(2));
  const secrets: NfcSecrets = { fingerprintSecret: fingerprintSecret(), readVerifierKey: noStoredRoots };
  const { getNfcPayload } = await import("../src/payload");
  const { payload } = await getNfcPayload(false);
  const req = await createLocalReq({ req: { headers: new Headers() } }, payload);
  const actorId = required(args, "actor");
  const actor = await payload.findByID({ collection: "admins", id: actorId, overrideAccess: true, depth: 0, req });
  if (!actor) throw new Error("actor must be an existing admin");
  const records = nfcRecords(req);

  if (command === "inventory") {
    const sealed = readFileSync(required(args, "bundle"));
    const bundle = openBundle(sealed, await readPassphrase());
    const keyFile = loadNfcKeyFile(required(args, "key-file"));
    for (const card of bundle.cards) requireKeyFile(keyFile, card);
    const refs = await inNfcTransaction(req, async () => {
      const created: string[] = [];
      for (const card of bundle.cards) {
        const uid = Buffer.from(card.uidHex, "hex");
        const meta = Buffer.from(card.metaKeyHex, "hex");
        const file = Buffer.from(card.fileKeyHex, "hex");
        const cardDoc = await records.create("nfc-cards", {
          ref: card.ref,
          uidFingerprint: nfcFingerprint(secrets, "uid", uid),
          status: "stock",
        });
        const epoch = await records.create("nfc-card-epochs", {
          card: cardDoc.id,
          status: "active",
          profile: "aes-sun-v1",
          metaKeyRef: card.metaKeyRef,
          macKeyRef: card.fileKeyRef,
          metaFingerprint: nfcFingerprint(secrets, "aes-key", meta),
          macFingerprint: nfcFingerprint(secrets, "aes-key", file),
          lastReadCounter: null,
        });
        await records.create("nfc-card-events", { action: "stock", actor: actorId, card: cardDoc.id, epoch: epoch.id, reason: "provisioning" });
        created.push(card.ref);
      }
      return created;
    });
    process.stdout.write(JSON.stringify({ command, batch: bundle.batch, stocked: refs.length, refs }) + "\n");
    return;
  }

  if (command === "bind") {
    const ref = required(args, "ref");
    const memberId = required(args, "member");
    const result = await inNfcTransaction(req, async (tx) => {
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
      return { ref, status: "active" };
    });
    process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
    return;
  }

  if (command === "revoke") {
    const ref = required(args, "ref");
    const reason = required(args, "reason");
    if (reason !== "lost" && reason !== "damaged") throw new Error("--reason is lost or damaged");
    const replaceWith = args["replace-with"];
    const result = await inNfcTransaction(req, async (tx) => {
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
      if (!replaceWith) return { ref, status: "retired" };
      const replacement = await getNfcCard(req, replaceWith);
      if (!replacement || replacement.status !== "stock" || relationId(replacement.member)) throw new Error("replacement is not stock and unbound");
      const replacementEpoch = await getActiveEpoch(req, replacement.id);
      if (!replacementEpoch) throw new Error("replacement has no active epoch");
      await records.update("nfc-cards", replacement.id, { status: "active", member: memberId });
      await records.create("nfc-card-events", {
        action: "replace", actor: actorId, card: card.id, replacement: replacement.id, epoch: epoch.id, member: memberId, reason,
      });
      return { ref, status: "retired", replacement: replaceWith, replacementStatus: "active" };
    });
    process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
    return;
  }

  throw new Error("command is inventory, bind or revoke");
}

main().catch((error: unknown) => {
  // Messages are fixed strings from this tool or the storage layer. Never print a key or a bundle.
  const message = error instanceof Error ? error.message : "unexpected failure";
  process.stderr.write(`nfc-registry refused: ${message}\n`);
  process.exit(1);
});
