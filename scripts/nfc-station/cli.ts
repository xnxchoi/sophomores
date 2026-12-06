// Offline station CLI. Default is a dry run: the full provisioning sequence against the software
// card (simulator.ts) with the labelled fixture root. No reader, no real card, no secret printed.
// Live provisioning stays blocked until both reviews pass and the owner gives a go.
import { createHash, randomBytes } from "node:crypto";
import { buildFile02h, fixtureRoot, PICC_OFFSET, SDM_MAC_OFFSET, FIXTURE_ROOT_LABEL } from "./layout";
import { MAX_CARDS_PER_BATCH } from "./bundle";
import { provisionCard } from "./provision";
import { SimulatedNtag424 } from "./simulator";

const args = process.argv.slice(2);
const command = args[0] ?? "plan";
const cardsArg = args.indexOf("--cards");
const cards = cardsArg === -1 ? 3 : Number(args[cardsArg + 1]);

function refuse(message: string, code = 2): never {
  process.stderr.write(message + "\n");
  process.exit(code);
}

if (command === "live") {
  refuse(
    "BLOCKED: live provisioning is off. It needs the security and auth reviews, then the owner's go after " +
      "dry-run review, then a sacrificial-card check of the items under ntag424.pendingChipTest in the vector file. " +
      "Use `plan` (dry run) instead.",
  );
}
if (command !== "plan") refuse(`unknown command: ${command}`);
if (!Number.isInteger(cards) || cards < 1 || cards > MAX_CARDS_PER_BATCH) {
  refuse(`--cards must be 1 to ${MAX_CARDS_PER_BATCH}`);
}

// Dry run: fixture UIDs and refs, simulated cards. Nothing here touches a reader or a real card.
async function dryRun(): Promise<void> {
  const root = fixtureRoot();
  const plan = [];
  for (let index = 0; index < cards; index += 1) {
    const ref = randomBytes(16).toString("base64url");
    const uid = Buffer.concat([Buffer.of(0x04), createHash("sha256").update(`fixture-uid/${index}`).digest().subarray(0, 6)]);
    const card = new SimulatedNtag424({ uid });
    const commands: string[] = [];
    const result = await provisionCard({
      root, cardRef: ref, epoch: 1,
      journal: async () => {}, // dry run: nothing to recover
      transmit: async (apdu) => {
        const response = await card.transmit(apdu);
        commands.push(`${apdu.subarray(0, 2).toString("hex").toUpperCase()} -> ${response.sw.toString(16).toUpperCase()}`);
        return response;
      },
    });
    const file = buildFile02h(ref);
    plan.push({
      index: index + 1,
      ref,
      file02hSha256: createHash("sha256").update(file).digest("hex"),
      piccOffset: PICC_OFFSET,
      sdmMacOffset: SDM_MAC_OFFSET,
      steps: result.steps,
      sunReadback: "verified by the server verifier",
      readbackCounter: result.readbackCounter,
      factoryKeysLeft: card.keys.filter((key) => key.equals(Buffer.alloc(16))).length,
      commands,
    });
  }

  process.stdout.write(JSON.stringify({
    mode: "dry-run",
    label: FIXTURE_ROOT_LABEL,
    reader: "not used (software card)",
    live: "blocked",
    cards: plan,
    note: "Dry run never provisions a real card. Key bytes, UIDs and readback URLs are not printed.",
  }, null, 2) + "\n");
}

dryRun().catch((error: unknown) => refuse(`dry run failed: ${error instanceof Error ? error.message : "unexpected failure"}`, 1));
