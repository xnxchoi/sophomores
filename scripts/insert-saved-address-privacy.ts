import { constants } from "node:fs";
import { open, realpath } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { isDeepStrictEqual, parseArgs } from "node:util";
import type { SanitizedConfig } from "payload";
import { z } from "zod";

const copy = {
  en: "We keep addresses you choose to save until you remove them or close your account. You can delete a saved address in Account → Addresses. This does not delete addresses already recorded on orders; those are retained separately as required for fulfilling orders and meeting legal obligations.",
  ko: "저장한 주소는 직접 삭제하거나 계정을 닫을 때까지 보관합니다. 저장한 주소는 계정 → 주소에서 삭제할 수 있습니다. 저장한 주소를 삭제해도 주문에 이미 기록된 주소는 삭제되지 않습니다. 주문 처리와 법적 의무 이행에 필요한 주문 주소는 별도로 보관합니다.",
} as const;
const locales = ["en", "ko"] as const;
const slug = "business-info" as const;
const node = z.object({ type: z.string(), version: z.number() }).passthrough();
const document = z.object({
  root: node.extend({ type: z.literal("root"), children: z.array(node) }),
}).passthrough();
const snapshot = z.object({
  version: z.literal(1), target: z.string(), before: z.object({
    en: z.object({ privacy: document }).passthrough(), ko: z.object({ privacy: document }).passthrough(),
  }), after: z.object({ en: document, ko: document }),
});

function text(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  if ("text" in value && typeof value.text === "string") return value.text;
  return "children" in value && Array.isArray(value.children) ? value.children.map(text).join("") : "";
}

function insert(value: unknown, anchor: string, paragraph: string) {
  const doc = document.safeParse(value);
  if (!doc.success) throw new Error("Privacy document is absent or invalid");
  const { root } = doc.data;
  if (root.children.some((child) => text(child).includes(paragraph))) throw new Error("Approved paragraph already present");
  const matches = root.children.flatMap((child, index) => text(child).trim() === anchor ? [index] : []);
  if (matches.length !== 1) throw new Error("Expected one exact privacy anchor per locale");
  const at = matches[0]! + 1;
  const added = {
    type: "paragraph", direction: "ltr", format: "", indent: 0, version: 1, textFormat: 0, textStyle: "",
    children: [{ type: "text", text: paragraph, detail: 0, format: 0, mode: "normal", style: "", version: 1 }],
  };
  return { ...doc.data, root: { ...root, children: [...root.children.slice(0, at), added, ...root.children.slice(at)] } };
}

async function main() {
  const { values } = parseArgs({ options: {
    target: { type: "string" }, backup: { type: "string" }, restore: { type: "string" },
    "anchor-en": { type: "string" }, "anchor-ko": { type: "string" },
  } });
  const db = new URL(process.env.DATABASE_URI ?? "");
  const target = `${db.hostname}:${db.port || "5432"}${db.pathname}`;
  if (db.protocol !== "postgresql:" || db.search || db.hash || values.target !== target ||
      process.env.PAYLOAD_DROP_DATABASE || process.env.PAYLOAD_MIGRATING) throw new Error("Database target does not match");
  const path = values.restore ?? values.backup;
  if (!path || !isAbsolute(path) || (values.restore
    ? values.backup || values["anchor-en"] || values["anchor-ko"]
    : !values["anchor-en"]?.trim() || !values["anchor-ko"]?.trim())) throw new Error("Invalid backup, restore, or anchor arguments");
  const repo = await realpath(process.cwd());
  const fullPath = join(await realpath(dirname(path)), basename(path));
  if (!relative(repo, fullPath).startsWith("../")) throw new Error("Snapshot path must be outside the repository");

  const { createLocalReq, getPayload } = await import("payload");
  const config = await (await import("../src/payload.config")).default;
  const payload = await getPayload({ config: { ...config, logger: { options: { level: "silent" } } as SanitizedConfig["logger"],
    typescript: { ...config.typescript, autoGenerate: false } }, disableOnInit: true });
  try {
    const req = await createLocalReq({}, payload);
    const id = await payload.db.beginTransaction({ isolationLevel: "serializable" });
    if (!id) throw new Error("Policy update needs a transaction");
    req.transactionID = id;
    try {
      const options = { slug, fallbackLocale: false, draft: false, depth: 0, overrideAccess: true, req } as const;
      const current = {
        en: await payload.findGlobal({ ...options, locale: "en" }),
        ko: await payload.findGlobal({ ...options, locale: "ko" }),
      };
      let next;
      if (values.restore) {
        const file = await open(fullPath, constants.O_RDONLY | constants.O_NOFOLLOW);
        try {
          const stat = await file.stat();
          if (!stat.isFile() || (stat.mode & 0o777) !== 0o600 || await realpath(fullPath) !== fullPath) throw new Error("Invalid snapshot file");
          const backup = snapshot.parse(JSON.parse(await file.readFile("utf8")));
          if (backup.target !== target || !locales.every((locale) => isDeepStrictEqual(current[locale].privacy, backup.after[locale]))) {
            throw new Error("Live privacy text differs from the recorded insertion");
          }
          next = { en: backup.before.en.privacy, ko: backup.before.ko.privacy };
        } finally { await file.close(); }
      } else {
        next = {
          en: insert(current.en.privacy, values["anchor-en"]!.trim(), copy.en),
          ko: insert(current.ko.privacy, values["anchor-ko"]!.trim(), copy.ko),
        };
        const file = await open(fullPath, "wx", 0o600);
        try {
          await file.writeFile(JSON.stringify({ version: 1, target, before: current, after: next }));
          await file.sync();
        } finally { await file.close(); }
        console.log(`Backup: ${fullPath}`);
      }
      for (const locale of locales) {
        await payload.updateGlobal({ ...options, locale, data: { privacy: next[locale] } });
      }
      for (const locale of locales) {
        const saved = await payload.findGlobal({ ...options, locale });
        if (!isDeepStrictEqual(saved.privacy, next[locale])) throw new Error("Privacy read-back differs from the intended edit");
      }
      await payload.db.commitTransaction(id);
      delete req.transactionID;
      // The adapter may return without surfacing a failed COMMIT.
      for (const locale of locales) {
        const saved = await payload.findGlobal({ ...options, locale });
        if (!isDeepStrictEqual(saved.privacy, next[locale])) throw new Error("Privacy read-back did not verify the commit");
      }
      for (const locale of locales) console.log(`${values.restore ? "-" : "+"} ${locale}: ${copy[locale]}`);
    } catch (error) {
      await payload.db.rollbackTransaction(id);
      throw error;
    }
  } finally {
    try { await payload.destroy(); } finally { await payload.db.pool?.end(); }
  }
}

void main().catch((error: unknown) => {
  // Do not print raw database errors or policy documents.
  console.error(error instanceof Error && /^(?:Database target|Invalid backup|Snapshot path|Policy update|Privacy document|Approved paragraph|Expected one exact|Invalid snapshot|Live privacy text|Privacy read-back)/.test(error.message)
    ? error.message : "Privacy update failed; verify the destination before retrying.");
  process.exitCode = 1;
});
