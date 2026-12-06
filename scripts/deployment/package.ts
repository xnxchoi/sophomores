import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const directories = [
  "app",
  "components",
  "flame-backdrop",
  "hooks",
  "lib",
  "utils",
  "public",
  "styles",
  "scripts"
];
const files = [
  "proxy.ts",
  "fonts.ts",
  "design/flame-envelope/manifest.json",
  "design/flame-envelope/flame-envelope-illustrator.svg",
  "deployment/ops/sophomores-preview.conf",
  "deployment/ops/certbot-reload-sophomores-preview.sh",
  "deployment/ops/kj-guard.sh",
  "deployment/NFC-HANDOFF.md",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "eslint.config.mjs",
  ".prettierrc",
  "next-env.d.ts",
  "deployment/Dockerfile",
  "deployment/Dockerfile.dockerignore",
  "deployment/local.json"
];
const mandatory = new Set([
  "proxy.ts",
  "app",
  "public",
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "deployment/Dockerfile",
  "deployment/Dockerfile.dockerignore"
]);
type Entry = Readonly<{
  relative: string;
  mode: number;
  digest: string;
  directory: boolean;
}>;

// These exact directories are named "keys" because they hold the code for Unlock and wallet keys, not key material.
// Only these exact paths skip the name rule; every file under them must be TypeScript and is checked for key material
// (a heuristic: it does not catch base64-encoded raw keys).
const codeOnlyKeyDirectories = new Set(["src/lib/commerce/keys"]);
const keyMaterial = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/, // a literal PEM private key (regexes that describe one use -{5}, not five dashes)
  /\b(?:0x)?[0-9a-fA-F]{64,}\b/, // a raw private key in hex (32 bytes or longer)
  /\b[xt]prv[1-9A-HJ-NP-Za-km-z]{100,}\b/ // an extended private key (BIP32)
];
function posixRelative(relative: string): string {
  return relative.split(path.sep).join("/");
}
function underCodeOnlyKeyDirectory(relative: string): boolean {
  const posix = posixRelative(relative);
  return [...codeOnlyKeyDirectories].some((directory) => posix.startsWith(directory + "/"));
}
function assertCodeOnly(relative: string, bytes: Buffer): void {
  if (!underCodeOnlyKeyDirectory(relative)) return;
  if (!relative.endsWith(".ts")) throw new Error(`Non-code build input in a code-only key directory rejected: ${relative}`);
  const text = bytes.toString("utf8");
  if (keyMaterial.some((pattern) => pattern.test(text))) throw new Error(`Key-like material in a code-only key directory rejected: ${relative}`);
}

function assertSafeName(name: string, relative?: string): void {
  if (relative !== undefined && codeOnlyKeyDirectories.has(posixRelative(relative))) return;
  if (
    /^(?:\.(?:env|sops|ssh|aws|npmrc|netrc|pypirc)|id_(?:rsa|ed25519|ecdsa)|credentials|secrets?(?:[._-]|$)|keys?$)|\.(?:pem|key|p12|pfx|jks)$/i.test(
      name
    )
  ) {
    throw new Error(`Sensitive or secret-like build input rejected: ${name}`);
  }
}

function inspect(root: string, relative: string): Entry[] {
  const absolute = path.join(root, relative);
  assertSafeName(path.basename(relative), relative);
  const stat = fs.lstatSync(absolute);
  if (stat.isSymbolicLink())
    throw new Error(`Symlink build input rejected: ${relative}`);
  if (fs.realpathSync(absolute) !== absolute)
    throw new Error(`Symlink parent rejected: ${relative}`);
  // The exact-path exception covers only a real directory; anything else at that path keeps the name rule's refusal.
  if (codeOnlyKeyDirectories.has(posixRelative(relative)) && !stat.isDirectory())
    throw new Error(`Sensitive or secret-like build input rejected: ${relative}`);
  if (stat.isDirectory()) {
    return [
      { relative, mode: 0o755, digest: "", directory: true },
      ...fs
        .readdirSync(absolute)
        .sort()
        .flatMap((name) => inspect(root, path.join(relative, name)))
    ];
  }
  if (!stat.isFile())
    throw new Error(`Unsupported build input type: ${relative}`);
  const handle = fs.openSync(
    absolute,
    fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW
  );
  try {
    const bytes = fs.readFileSync(handle);
    assertCodeOnly(relative, bytes);
    const digest = createHash("sha256").update(bytes).digest("hex");
    return [
      {
        relative,
        mode: stat.mode & 0o111 ? 0o755 : 0o644,
        digest,
        directory: false
      }
    ];
  } finally {
    fs.closeSync(handle);
  }
}

export type SnapshotProfile = "app" | "key-grant";

// The key-grant image's build inputs: exactly the COPY lines of deployment/Dockerfile.key-grant, which its own
// dockerignore allowlists. No app-root or proxy requirement applies to this image.
const keyGrantDirectories = ["src", "messages"];
const keyGrantFiles = [
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "patches/payload.patch",
  "patches/next-transition-router@0.2.11.patch",
  "tsconfig.json",
  "fonts.ts",
  "cssVariables.ts",
  "public/fonts/Pretendard/Pretendard-Regular.otf",
  "public/fonts/Pretendard/Pretendard-Bold.otf",
  "public/fonts/Pretendard/LICENSE-Pretendard.txt",
  "deployment/Dockerfile",
  "deployment/Dockerfile.key-grant",
  "deployment/Dockerfile.key-grant.dockerignore",
  "scripts/key-grant-tick.ts",
  "scripts/payment-recheck-tick.ts",
  "scripts/seed-preview-commerce.ts",
  "docs/reference/commerce-policy-drafts.md",
  "scripts/key-grant-alert.ts",
  "scripts/key-grant-queue-read.ts",
  "scripts/key-grant-rpc-check.ts",
  "scripts/key-grant-reconcile-one.ts",
  "scripts/copy-content.ts",
  "scripts/nfc-registry.ts",
  "scripts/nfc-registry-operations.ts",
  "scripts/nfc-key-custody.ts",
  "scripts/nfc-key-import.ts",
  "scripts/nfc-station/bundle.ts"
];
const keyGrantMandatory = new Set([...keyGrantDirectories, ...keyGrantFiles]);

function manifest(root: string, profile: SnapshotProfile = "app"): Entry[] {
  if (profile === "key-grant")
    return entriesFor(root, keyGrantDirectories, keyGrantFiles, keyGrantMandatory);
  const src = fs.lstatSync(path.join(root, "src"), { throwIfNoEntry: false });
  if (src?.isSymbolicLink()) throw new Error("Symlink build input rejected: src");
  if (src && !src.isDirectory()) throw new Error("Unexpected build input type (directory): src");
  const roots = [
    { relative: "app", stat: fs.lstatSync(path.join(root, "app"), { throwIfNoEntry: false }) },
    { relative: "src/app", stat: src ? fs.lstatSync(path.join(root, "src/app"), { throwIfNoEntry: false }) : undefined }
  ];
  for (const candidate of roots) {
    if (candidate.stat?.isSymbolicLink()) throw new Error(`Symlink build input rejected: ${candidate.relative}`);
    if (candidate.stat && !candidate.stat.isDirectory()) throw new Error(`Unexpected build input type (directory): ${candidate.relative}`);
  }
  const owners = roots.filter((candidate) => candidate.stat);
  if (owners.length !== 1) throw new Error(owners.length ? "Ambiguous application source roots: app and src/app" : "Missing required application source root: app or src/app");
  const srcProfile = owners[0].relative === "src/app";
  const proxy = srcProfile ? "src/proxy.ts" : "proxy.ts";
  const proxyStat = fs.lstatSync(path.join(root, proxy), { throwIfNoEntry: false });
  if (!proxyStat) throw new Error(`Missing required build input: ${proxy}`);
  if (proxyStat.isSymbolicLink()) throw new Error(`Symlink build input rejected: ${proxy}`);
  if (!proxyStat.isFile()) throw new Error(`Unexpected build input type (file): ${proxy}`);
  const selectedDirectories = srcProfile ? ["src", "messages", "public", "scripts"] : directories;
  // src/proxy.ts is mandatory above, but src recursion must copy it only once.
  // Every patch pnpm-workspace.yaml declares: the frozen install fails without its exact file.
  const workspacePatches = ["patches/payload.patch", "patches/next-transition-router@0.2.11.patch"];
  const selectedFiles = srcProfile ? [...files.filter((file) => file !== "proxy.ts"), ...workspacePatches] : files;
  const selectedMandatory = srcProfile
    ? new Set([...mandatory].filter((relative) => relative !== "app" && relative !== "proxy.ts").concat(["src", "messages", ...workspacePatches]))
    : mandatory;
  return entriesFor(root, selectedDirectories, selectedFiles, selectedMandatory);
}

function entriesFor(
  root: string,
  selectedDirectories: readonly string[],
  selectedFiles: readonly string[],
  selectedMandatory: ReadonlySet<string>
): Entry[] {
  return [...selectedDirectories, ...selectedFiles]
    .flatMap((relative) => {
      const absolute = path.join(root, relative);
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(absolute);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        if (selectedMandatory.has(relative))
          throw new Error(`Missing required build input: ${relative}`);
        return [];
      }
      if (stat.isSymbolicLink())
        throw new Error(`Symlink build input rejected: ${relative}`);
      if (selectedDirectories.includes(relative) !== stat.isDirectory())
        throw new Error(
          `Unexpected build input type (file/directory): ${relative}`
        );
      return inspect(root, relative);
    })
    .sort((a, b) =>
      a.relative < b.relative ? -1 : a.relative > b.relative ? 1 : 0
    );
}

function fingerprint(entries: Entry[]): string {
  return createHash("sha256").update(JSON.stringify(entries)).digest("hex");
}

/** Only selected build inputs contribute; ignored workspace/private files never enter the context. */
export function sourceFingerprint(
  root: string,
  profile: SnapshotProfile = "app"
): string {
  return fingerprint(manifest(fs.realpathSync(root), profile));
}

function prepareDestination(root: string, destination: string): void {
  if (!path.isAbsolute(destination))
    throw new Error("Snapshot destination must be absolute");
  const relative = path.relative(root, destination);
  if (!/^\.deployment\/runs\/[^/]+\/source$/.test(relative)) {
    throw new Error(
      "Snapshot destination must be .deployment/runs/<run-id>/source, outside build inputs"
    );
  }
  const parts = relative.split(path.sep);
  for (let index = 1; index < parts.length; index++) {
    const ancestor = path.join(root, ...parts.slice(0, index));
    try {
      const stat = fs.lstatSync(ancestor);
      if (stat.isSymbolicLink())
        throw new Error(`Symlink destination parent rejected: ${ancestor}`);
      if (!stat.isDirectory())
        throw new Error("Destination parent is not a directory");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      fs.mkdirSync(ancestor, { mode: 0o700 });
    }
  }
  fs.mkdirSync(destination, { mode: 0o700 }); // Exclusive: never overwrite an earlier or interrupted run.
}

function copyEntry(root: string, destination: string, entry: Entry): void {
  const target = path.join(destination, entry.relative);
  fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o755 });
  if (entry.directory) {
    fs.mkdirSync(target, { recursive: true, mode: entry.mode });
    return;
  }
  const source = path.join(root, entry.relative);
  if (fs.realpathSync(source) !== source)
    throw new Error("Source changed to a symlink during snapshot");
  const handle = fs.openSync(
    source,
    fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW
  );
  try {
    fs.writeFileSync(target, fs.readFileSync(handle), {
      flag: "wx",
      mode: entry.mode
    });
  } finally {
    fs.closeSync(handle);
  }
}

/** Creates an exclusive local snapshot; never executes a build or accesses the network. */
export function snapshotSource(
  root: string,
  destination: string,
  profile: SnapshotProfile = "app"
): { fingerprint: string } {
  if (!path.isAbsolute(destination))
    throw new Error("Snapshot destination must be absolute");
  const canonicalRoot = fs.realpathSync(root);
  const canonicalDestination = path.resolve(
    canonicalRoot,
    path.relative(path.resolve(root), destination)
  );
  const entries = manifest(canonicalRoot, profile);
  const before = fingerprint(entries);
  prepareDestination(canonicalRoot, canonicalDestination);
  try {
    entries.forEach((entry) =>
      copyEntry(canonicalRoot, canonicalDestination, entry)
    );
    if (
      sourceFingerprint(canonicalRoot, profile) !== before ||
      sourceFingerprint(canonicalDestination, profile) !== before
    ) {
      throw new Error(
        "Source changed during snapshot; retry after edits have stopped"
      );
    }
    return { fingerprint: before };
  } catch (error) {
    fs.rmSync(canonicalDestination, { recursive: true, force: true });
    throw error;
  }
}
