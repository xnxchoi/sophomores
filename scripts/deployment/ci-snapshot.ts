// CI entry for the allowlisted build snapshot (deployment/Dockerfile never builds from the repository root).
// Usage: node --import tsx scripts/deployment/ci-snapshot.ts <run-id>
// Writes .deployment/runs/<run-id>/source and prints its path and fingerprint.
import path from "node:path";
import { snapshotSource } from "./package";

const runID = process.argv[2];
if (!runID || !/^[A-Za-z0-9._-]+$/.test(runID)) throw new Error("Usage: ci-snapshot.ts <run-id>");
const root = process.cwd();
const destination = path.join(root, ".deployment", "runs", runID, "source");
const { fingerprint } = snapshotSource(root, destination);
console.log(JSON.stringify({ source: path.relative(root, destination), fingerprint }));
