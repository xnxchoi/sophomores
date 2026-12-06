// NFC card registry CLI (ops host, never the station). The operations themselves are in
// scripts/nfc-registry-operations.ts: Payload-native Local API writes inside inNfcTransaction.
//
//   node --import tsx scripts/nfc-registry.ts keys --bundle <sealed file> --key-file <NFC_TAP_KEY_FILE path> --owner-uid <app user id>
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
import { openBundle } from "./nfc-station/bundle";
import { loadNfcKeyFile } from "../src/lib/nfc/key-file";
import type { NfcSecrets } from "../src/lib/nfc/storage-keys";
import { bindCard, mergeKeyFile, revokeCard, stockBundle } from "./nfc-registry-operations";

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

async function main(): Promise<void> {
  const { command, args } = parseArgs(process.argv.slice(2));
  if (command === "keys") {
    // Host side, before inventory: no database and no fingerprint secret needed.
    const bundle = openBundle(readFileSync(required(args, "bundle")), await readPassphrase());
    const added = mergeKeyFile(required(args, "key-file"), bundle, Number(required(args, "owner-uid")));
    process.stdout.write(JSON.stringify({ command, batch: bundle.batch, added }) + "\n");
    return;
  }
  const secrets: NfcSecrets = { fingerprintSecret: fingerprintSecret(), readVerifierKey: noStoredRoots };
  const { getNfcPayload } = await import("../src/payload");
  const { payload } = await getNfcPayload(false);
  const req = await createLocalReq({ req: { headers: new Headers() } }, payload);
  const actorId = required(args, "actor");
  const actor = await payload.findByID({ collection: "admins", id: actorId, overrideAccess: true, depth: 0, req });
  if (!actor) throw new Error("actor must be an existing admin");

  if (command === "inventory") {
    const sealed = readFileSync(required(args, "bundle"));
    const bundle = openBundle(sealed, await readPassphrase());
    const keyFile = loadNfcKeyFile(required(args, "key-file"));
    const refs = await stockBundle(req, secrets, bundle, keyFile, actorId);
    process.stdout.write(JSON.stringify({ command, batch: bundle.batch, stocked: refs.length, refs }) + "\n");
    return;
  }

  if (command === "bind") {
    const result = await bindCard(req, required(args, "ref"), required(args, "member"), actorId);
    process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
    return;
  }

  if (command === "revoke") {
    const reason = required(args, "reason");
    if (reason !== "lost" && reason !== "damaged") throw new Error("--reason is lost or damaged");
    const result = await revokeCard(req, required(args, "ref"), reason, actorId, args["replace-with"]);
    process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
    return;
  }

  throw new Error("command is keys, inventory, bind or revoke");
}

main().catch((error: unknown) => {
  // Messages are fixed strings from this tool or the storage layer. Never print a key or a bundle.
  const message = error instanceof Error ? error.message : "unexpected failure";
  process.stderr.write(`nfc-registry refused: ${message}\n`);
  process.exit(1);
});
