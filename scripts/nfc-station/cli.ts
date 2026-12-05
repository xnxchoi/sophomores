// Offline station CLI. Default is dry run against a labelled fixture: no reader,
// no card, no secret printed. Live provisioning is blocked until the protocol
// vectors are verified and the owner gives a go after dry-run review.
import { createHash, randomBytes } from "node:crypto";
import { buildFile02h, deriveCardKey, fixtureRoot, KEY_SLOTS, PICC_OFFSET, SDM_MAC_OFFSET, FIXTURE_ROOT_LABEL } from "./layout";
import { MAX_CARDS_PER_BATCH } from "./bundle";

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
    "BLOCKED: live provisioning is off. Protocol byte layouts are not yet pinned to NXP worked-example vectors, " +
      "and live mode needs an owner go after dry-run review. Use `plan` (dry run) instead.",
  );
}
if (command !== "plan") refuse(`unknown command: ${command}`);
if (!Number.isInteger(cards) || cards < 1 || cards > MAX_CARDS_PER_BATCH) {
  refuse(`--cards must be 1 to ${MAX_CARDS_PER_BATCH}`);
}

// Dry run: fixture UIDs and refs only. Nothing here touches a reader or writes a key.
const root = fixtureRoot();
const plan = Array.from({ length: cards }, (_, index) => {
  const ref = randomBytes(16).toString("base64url");
  const uid = createHash("sha256").update(`fixture-uid/${index}`).digest().subarray(0, 7);
  const file = buildFile02h(ref);
  return {
    index: index + 1,
    ref,
    file02hSha256: createHash("sha256").update(file).digest("hex"),
    fileLength: file.length,
    piccOffset: PICC_OFFSET,
    sdmMacOffset: SDM_MAC_OFFSET,
    keyRolesDerived: Object.keys(KEY_SLOTS).length,
    // Derivation runs end to end, but no key bytes leave this process.
    metaKeyDerivedBytes: deriveCardKey(root, uid, KEY_SLOTS.metaRead, 1).length,
  };
});

process.stdout.write(JSON.stringify({
  mode: "dry-run",
  label: FIXTURE_ROOT_LABEL,
  reader: "not used",
  live: "blocked",
  cards: plan,
  note: "Dry run never provisions a card. Key bytes and fixture UIDs are not printed.",
}, null, 2) + "\n");
