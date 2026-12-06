// Adds a sealed bundle's verifier keys to the NFC key file. Ops host, as root, in the ops runner
// container with the key directory mounted read-write (deployment/NFC-ENABLEMENT.md, "Batches"):
//   node --import tsx scripts/nfc-key-import.ts --bundle <sealed file> --key-file <path> --app-uid <uid> --app-gid <gid>
// The passphrase is typed at the terminal. Output is counts or one fixed refusal code; never a key.
import { readFileSync } from "node:fs";
import { importBundleKeys, NfcOpsRefusal, openBundleOrRefuse, readPassphrase, refusalLine } from "./nfc-key-custody";

function option(args: string[], name: string): string {
  const index = args.indexOf(`--${name}`);
  const value = index === -1 ? undefined : args[index + 1];
  if (!value || value.startsWith("--")) throw new NfcOpsRefusal("bad-arguments");
  return value;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let sealed: Buffer;
  try {
    sealed = readFileSync(option(args, "bundle"));
  } catch (error) {
    throw error instanceof NfcOpsRefusal ? error : new NfcOpsRefusal("bundle-rejected");
  }
  const bundle = openBundleOrRefuse(sealed, await readPassphrase());
  const added = importBundleKeys(option(args, "key-file"), bundle, Number(option(args, "app-uid")), Number(option(args, "app-gid")));
  process.stdout.write(JSON.stringify({ batch: bundle.batch, added }) + "\n");
}

main().catch((error: unknown) => {
  process.stderr.write(refusalLine("nfc-key-import", error) + "\n");
  process.exit(1);
});
