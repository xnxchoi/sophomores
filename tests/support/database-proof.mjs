import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { portHolder, proofTargets } from "./proof-ports.mjs";

// Opt-in real-PostgreSQL proofs. Each proof gets the exact disposable loopback
// container its fixture inspects (name, port, database, 384 MiB, named volume).
// A container that already exists under that name belongs to another run (such as
// the standalone reconciliation proof), so the proof is refused and nothing of it
// is touched. The volume is named per run, and only this run's container ID and
// labelled volume are removed.
// No application .env or inherited DATABASE_URI is passed to the proof.
// Container, port and database come from the shared map (proof-ports.mjs), which
// the fixtures read too.
const proofs = [

  {
    file: "tests/commerce/core/payment-durability.db.test.ts",
    flag: "COMMERCE_PAYLOAD_DATABASE_TESTS",
    ...proofTargets.paymentDurability,
  },

  {
    file: "tests/commerce/domain/inventory-concurrency-and-returns.db.test.ts",
    flag: "COMMERCE_PAYLOAD_DATABASE_TESTS", fullSchema: true,
    ...proofTargets.inventoryAndReturns,
  },

  {
    file: "tests/commerce/keys/wallet-attachment.db.test.ts",
    flag: "W1_WALLET_DATABASE_TESTS",
    ...proofTargets.walletAttachment,
  },
  {
    file: "tests/commerce/core/membership-grant.db.test.ts",
    flag: "SUNDAY_MEMBERSHIP_DATABASE_TESTS",
    ...proofTargets.sundayMembership,
  },
  {
    // First super admin: two instances with different bootstrap addresses promote exactly one.
    file: "tests/payload/super-admin-bootstrap.db.test.ts",
    flag: "SUPERADMIN_DATABASE_TESTS",
    ...proofTargets.superAdmin,
  },
  {
    // The browser-held cart written into the member's own cart after sign-in, and the users.cart join (saved cart reload).
    file: "tests/commerce/core/cart-write-through.db.test.ts",
    flag: "CART_WRITE_THROUGH_DATABASE_TESTS",
    ...proofTargets.cartWriteThrough,
  },
  {
    // The live shop's five launch editions and their launch event: dry run writes nothing, apply publishes offers that
    // match the current edition rule and go in the cart, a rerun rewrites nothing, and a stranger's record stops the run.
    file: "tests/commerce/editions/production-seed.db.test.ts",
    flag: "PRODUCTION_EDITION_SEED_DATABASE_TESTS",
    ...proofTargets.productionEditionSeed,
  },
  {
    // Per-language text: saving the Korean version of a product page or the business facts leaves the English untouched.
    file: "tests/payload/content-locales.db.test.ts",
    flag: "CONTENT_LOCALES_DATABASE_TESTS",
    ...proofTargets.contentLocales,
  },
  {
    // NFC registry: simulated station cards stocked from a bundle, bound, replay-checked and revoked with a replacement.
    file: "tests/nfc/registry.db.test.ts",
    flag: "NFC_REGISTRY_DATABASE_TESTS",
    ...proofTargets.nfcRegistry,
  },
  {
    file: "tests/commerce/keys/wallet-catch-up-runner.db.test.ts",
    flag: "W2_RUNNER_DATABASE_TESTS", explicit: true,
    ...proofTargets.walletRunner, container: `${proofTargets.walletRunner.container}${randomUUID()}`,
  },
];
const image = "postgres:16";

const args = process.argv.slice(2);
const selected = args[0]?.startsWith("--proof=") ? proofs.find(({ file }) => file === args[0].slice(8)) : undefined;
if (args.length > 1 || (args.length && args[0] !== "--list" && !selected)) throw new Error("Unknown database proof selection");
if (args.includes("--list")) {
  console.log(JSON.stringify(proofs.map((proof) => proof.file)));
  process.exit(0);
}

const docker = (...dockerArgs) => spawnSync("docker", dockerArgs, { encoding: "utf8", maxBuffer: 1 << 20 });
const runLabel = "sphmrs.database-proof.run";
const runID = randomUUID();
// Keep process and Docker client location, not provider/PG credentials or Node preloads.
const runtimeEnv = Object.fromEntries(
  ["HOME", "PATH", "TMPDIR", "TZ", "DOCKER_CONFIG", "DOCKER_CONTEXT", "DOCKER_HOST"]
    .filter((key) => process.env[key] !== undefined)
    .map((key) => [key, process.env[key]]),
);
// The guard appends its normalized heap flag as the last option.
const heapOption = process.env.NODE_OPTIONS?.match(/(?:^|\s)(--max-old-space-size=[1-9]\d*)$/)?.[1];
const exists = (kind, name) => docker(kind, "inspect", "--format", "{{.Name}}", name).status === 0;
// Cleanup acts only on this run's immutable container ID and its per-run volume
// name; a failed removal is reported and fails the run rather than being ignored.
function cleanup(owned) {
  let ok = true;
  if (owned.containerID) {
    const removed = docker("rm", "--force", owned.containerID);
    if (removed.status !== 0) { ok = false; console.error(`Could not remove proof container ${owned.containerID}: ${removed.stderr.trim().slice(0, 300)}`); }
  }
  if (owned.volume) {
    const label = docker("volume", "inspect", "--format", `{{ index .Labels "${runLabel}" }}`, owned.volume);
    if (label.status === 0 && label.stdout.trim() === runID) {
      const removed = docker("volume", "rm", owned.volume);
      if (removed.status !== 0) { ok = false; console.error(`Could not remove proof volume ${owned.volume}: ${removed.stderr.trim().slice(0, 300)}`); }
    } else if (label.status === 0) { ok = false; console.error(`Proof volume ${owned.volume} is not this run's; left in place.`); }
    else {
      // A failed inspection is not proof of absence: confirm it, or report cleanup as unknown.
      const listed = docker("volume", "ls", "--quiet", "--filter", `name=^${owned.volume}$`);
      if (listed.status !== 0 || listed.stdout.trim() !== "") { ok = false; console.error(`Cleanup of proof volume ${owned.volume} is unknown; check it by hand.`); }
    }
  }
  return ok;
}

let failed = false;
for (const proof of selected ? [selected] : proofs.filter(({ explicit }) => !explicit)) {
  // A per-run volume name cannot collide with another run's; the container name is fixed by its fixture.
  const volume = `${proof.container}-data-${runID.slice(0, 8)}`;
  const owned = {};
  if (exists("container", proof.container)) {
    console.error(`Refusing the ${proof.container} proof: a container with that name already exists and may belong to another run.`);
    failed = true;
    continue;
  }
  // Fail plainly before creating anything when the port is taken, instead of a Docker start error.
  const holder = await portHolder(proof.port);
  if (holder) {
    console.error(`Refusing the ${proof.container} proof: ${holder}.`);
    failed = true;
    continue;
  }
  try {
    const created = docker("volume", "create", "--label", `${runLabel}=${runID}`, volume);
    if (created.status !== 0) throw new Error(`Could not create the ${volume} proof volume: ${created.stderr.trim().slice(0, 300)}`);
    // `volume create` succeeds on an existing name; use the volume only if it carries this run's label.
    const label = docker("volume", "inspect", "--format", `{{ index .Labels "${runLabel}" }}`, volume);
    if (label.status !== 0 || label.stdout.trim() !== runID) throw new Error(`Refusing the ${proof.container} proof: volume ${volume} is not this run's.`);
    owned.volume = volume;
    const container = docker("create", "--name", proof.container, "--label", `${runLabel}=${runID}`,
      ...(proof.explicit ? ["--pull", "never"] : []),
      "--memory", "384m", "--publish", `127.0.0.1:${proof.port}:5432`,
      "--volume", `${volume}:/var/lib/postgresql/data`,
      "--env", "POSTGRES_HOST_AUTH_METHOD=trust", "--env", `POSTGRES_DB=${proof.database}`, image);
    if (container.status !== 0) throw new Error(`Could not create the ${proof.container} proof database: ${container.stderr.trim().slice(0, 300)}`);
    owned.containerID = container.stdout.trim();
    const started = docker("start", owned.containerID);
    if (started.status !== 0) {
      // Taken between the pre-check and the start: name the holder if it can be seen, then clean up as usual.
      if (/port is already allocated|address already in use/i.test(started.stderr))
        console.error((await portHolder(proof.port)) ?? `port ${proof.port} busy`);
      throw new Error(`Could not start the ${proof.container} proof database: ${started.stderr.trim().slice(0, 300)}`);
    }
    let ready = false;
    for (let attempt = 0; attempt < 60 && !ready; attempt += 1) {
      // The entrypoint's transient init server listens on a Unix socket only.
      ready = docker("exec", owned.containerID, "pg_isready", "-h", "127.0.0.1", "-U", "postgres", "-d", proof.database).status === 0;
      if (!ready) await delay(1000);
    }
    if (!ready) throw new Error(`${proof.container} did not become ready`);
    const run = spawnSync(process.execPath, [
      "--import", "tsx", "--import", "./tests/support/css-modules.mjs",
      "--test", "--test-concurrency=1",
      proof.file,
    ], {
      stdio: "inherit",
      env: {
        ...runtimeEnv, ...(heapOption ? { NODE_OPTIONS: heapOption } : {}),
        [proof.flag]: "1", DISABLE_PAYLOAD_HMR: "true", GOMAXPROCS: "1", SPHMRS_PROOF_VOLUME: volume,
        ...(proof.fullSchema ? {
          DATABASE_URI: `postgresql://postgres@127.0.0.1:${proof.port}/${proof.database}`,
          PROOF_DB_PORT: String(proof.port),
          SPHMRS_PROOF_RUN: runID,
          PAYLOAD_SECRET: randomUUID(),
          TOSS_PAYMENT_MODE: "disabled",
          MEMBER_AUTH_MAIL_MODE: "disabled",
          UNLOCK_TICKET_EMAIL_ENABLED: "0",
        } : {}),
        ...(proof.flag === "W2_RUNNER_DATABASE_TESTS"
          ? { W2_RUNNER_PROOF_CONTAINER: proof.container, W2_RUNNER_PROOF_RUN: runID } : {}),
        TSX_TSCONFIG_PATH: fileURLToPath(new URL("../tsconfig.json", import.meta.url)),
      },
    });
    if (run.error) throw run.error;
    failed ||= run.status !== 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Database proof failed");
    failed = true;
  } finally {
    if (!cleanup(owned)) failed = true;
  }
}
process.exit(failed ? 1 : 0);
