// NFC card registry CLI (ops host, never the station), run in the ops runner container
// (deployment/NFC-ENABLEMENT.md). The operations are in scripts/nfc-registry-operations.ts.
//
//   node --import tsx scripts/nfc-registry.ts inventory --bundle <sealed file> --app-uid <app uid> --actor <admin id>
//   node --import tsx scripts/nfc-registry.ts bind --ref <ref> --member <user id> --actor <admin id>
//   node --import tsx scripts/nfc-registry.ts revoke --ref <ref> --reason lost|damaged --actor <admin id> [--replace-with <ref>]
//
// `inventory` runs as the app user and reads the key file at NFC_TAP_KEY_FILE, the same path and
// identity as the app; the keys get there first through scripts/nfc-key-import.ts (as root).
// The bundle passphrase is typed at a terminal. NFC_TAP_FINGERPRINT_SECRET must be the production
// app's secret. Key bytes never reach a row, a log or stdout. A failure prints one fixed code only.
import { readFileSync } from "node:fs";
import { createLocalReq } from "payload";
import type { NfcSecrets } from "../src/lib/nfc/storage-keys";
import { loadInventoryKeys, NfcOpsRefusal, openBundleOrRefuse, readPassphrase, refusalLine } from "./nfc-key-custody";
import { bindCard, opsPrincipal, revokeCard, stockBundle } from "./nfc-registry-operations";

type Args = Readonly<Record<string, string | undefined>>;

function parseArgs(argv: string[]): { command: string; args: Args } {
  const [command, ...rest] = argv;
  const args: Record<string, string> = {};
  for (let i = 0; i < rest.length; i += 2) {
    const key = rest[i];
    const value = rest[i + 1];
    if (!key?.startsWith("--") || value === undefined || value.startsWith("--")) throw new NfcOpsRefusal("bad-arguments");
    args[key.slice(2)] = value;
  }
  return { command: command ?? "", args };
}

function required(args: Args, name: string): string {
  const value = args[name];
  if (!value) throw new NfcOpsRefusal("bad-arguments");
  return value;
}

function fingerprintSecret(): Buffer {
  const value = process.env.NFC_TAP_FINGERPRINT_SECRET ?? "";
  const bytes = Buffer.from(value, "base64url");
  if (!/^[A-Za-z0-9_-]{43}$/.test(value) || bytes.length !== 32 || bytes.toString("base64url") !== value) {
    throw new NfcOpsRefusal("bad-arguments");
  }
  return bytes;
}

// The registry never reads verifier keys from storage; it only fingerprints the bundle's own keys.
const noStoredRoots: NfcSecrets["readVerifierKey"] = async () => null;

async function main(): Promise<void> {
  const { command, args } = parseArgs(process.argv.slice(2));
  if (!["inventory", "bind", "revoke"].includes(command)) throw new NfcOpsRefusal("bad-arguments");
  const secrets: NfcSecrets = { fingerprintSecret: fingerprintSecret(), readVerifierKey: noStoredRoots };
  // Read the key file before Payload starts, as the app user (inventory only).
  const keyFile = command === "inventory" ? loadInventoryKeys(Number(required(args, "app-uid"))) : undefined;
  const { getNfcPayload } = await import("../src/payload");
  const { payload } = await getNfcPayload(false, { registryWriter: true });
  const lookup = await createLocalReq({ req: { headers: new Headers() } }, payload);
  const actorId = required(args, "actor");
  const actor = await payload.findByID({ collection: "admins", id: actorId, overrideAccess: true, depth: 0, req: lookup, disableErrors: true });
  if (!actor) throw new NfcOpsRefusal("actor-not-admin");
  const req = await createLocalReq({ req: { headers: new Headers() }, user: opsPrincipal(actor) as never }, payload);

  if (command === "inventory") {
    let sealed: Buffer;
    try {
      sealed = readFileSync(required(args, "bundle"));
    } catch (error) {
      throw error instanceof NfcOpsRefusal ? error : new NfcOpsRefusal("bundle-rejected");
    }
    const bundle = openBundleOrRefuse(sealed, await readPassphrase());
    const refs = await stockBundle(req, secrets, bundle, keyFile as ReadonlyMap<string, Buffer>, actorId);
    process.stdout.write(JSON.stringify({ command, batch: bundle.batch, stocked: refs.length }) + "\n");
    return;
  }
  if (command === "bind") {
    const result = await bindCard(req, required(args, "ref"), required(args, "member"));
    process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
    return;
  }
  const reason = required(args, "reason");
  if (reason !== "lost" && reason !== "damaged") throw new NfcOpsRefusal("bad-arguments");
  const result = await revokeCard(req, required(args, "ref"), reason, args["replace-with"]);
  process.stdout.write(JSON.stringify({ command, ...result }) + "\n");
}

main().then(() => process.exit(0), (error: unknown) => {
  // Fixed codes only: a driver, JSON or database message can quote a bundle, a ref or a fingerprint.
  process.stderr.write(refusalLine("nfc-registry", error) + "\n");
  process.exit(1);
});
