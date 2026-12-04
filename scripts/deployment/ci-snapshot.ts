// CI entry for the allowlisted build snapshot (deployment/Dockerfile never builds from the repository root).
// Usage: node --import tsx scripts/deployment/ci-snapshot.ts <run-id> [app|key-grant]
// Writes .deployment/runs/<run-id>/source and prints its path and fingerprint. The profile defaults to the app image;
// key-grant selects the key-grant image's exact allowlist (deployment/Dockerfile.key-grant).
import path from "node:path";
import { snapshotSource, type SnapshotProfile } from "./package";

const runID = process.argv[2];
if (!runID || !/^[A-Za-z0-9._-]+$/.test(runID)) throw new Error("Usage: ci-snapshot.ts <run-id> [app|key-grant]");
const profile = (process.argv[3] ?? "app") as SnapshotProfile;
if (profile !== "app" && profile !== "key-grant") throw new Error(`Unknown snapshot profile: ${profile}`);
const root = process.cwd();
const destination = path.join(root, ".deployment", "runs", runID, "source");
const { fingerprint } = snapshotSource(root, destination, profile);
console.log(JSON.stringify({ source: path.relative(root, destination), fingerprint }));
