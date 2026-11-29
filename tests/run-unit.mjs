import { spawnSync } from "node:child_process";
import { globSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Archived suites are outside this discovery root. Database tests stay opt-in.
const args = process.argv.slice(2);
for (const arg of args) {
  if (!["--list", "--database"].includes(arg)) throw new Error("Unknown test runner argument: " + arg);
}
const databaseSuites = [
  "tests/payload/auth-integrity.test.ts",
  "tests/payload/staff-registration.test.ts"
];
const files = globSync(
  args.includes("--database") ? databaseSuites : ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
  { exclude: args.includes("--database") ? [] : databaseSuites }
).sort();

if (args.includes("--list")) {
  console.log(JSON.stringify(files));
} else {
  if (files.length === 0) throw new Error("No core tests discovered");
  if (args.includes("--database")) {
    const { default: nextEnvironment } = await import("@next/env");
    nextEnvironment.loadEnvConfig(process.cwd());
    let database;
    try { database = new URL(process.env.DATABASE_URI ?? ""); } catch { /* Rejected below without printing credentials. */ }
    if (!database || !["postgres:", "postgresql:"].includes(database.protocol)
      || !["localhost", "127.0.0.1", "[::1]"].includes(database.hostname)) {
      throw new Error("A local PostgreSQL database is required for database tests.");
    }
    process.env.PAYLOAD_DATABASE_TESTS = "1";
  }
  // Serialize workers and preserve the supervisor's inherited heap cap. Local
  // agents must use test:guarded; V8 alone does not bound aggregate memory.
  const result = spawnSync(process.execPath, [
    "--import", "tsx", "--import", "./tests/support/css-modules.mjs",
    "--test", "--test-concurrency=1", ...files
  ], {
    stdio: "inherit",
    env: {
      ...process.env,
      GOMAXPROCS: "1",
      TSX_TSCONFIG_PATH: fileURLToPath(new URL("./tsconfig.json", import.meta.url)),
      ...(args.includes("--database") ? { DISABLE_PAYLOAD_HMR: "true" } : {})
    }
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
