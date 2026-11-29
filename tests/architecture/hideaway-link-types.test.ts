import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";

test("Hideaway reference links retain their collection and ID contract without a generated Header", () => {
  const root = resolve(import.meta.dirname, "../..");
  const linkTypes = resolve(root, "src/hideaway/components/core/Link/types.ts");
  const fixture = resolve(root, "tests/architecture/__hideaway_link_types__.ts");
  const source = `
    import type { LinkedCollectionSlug, LinkReference } from "@/hideaway/components/core/Link/types";
    type Expected = "pages" | "posts" | "surf" | "users" | "albums"
      | "tracks" | "playlists" | "organizations" | "categories";
    type Assert<T extends true> = T;
    type SameSlugs = Assert<[LinkedCollectionSlug] extends [Expected]
      ? [Expected] extends [LinkedCollectionSlug] ? true : false : false>;
    const stored: LinkReference<"pages"> = { relationTo: "pages", value: "page-id" };
    const populated: LinkReference<"surf"> = { relationTo: "surf", value: { id: "surf-id" } };
    const invalidSlug: LinkReference = {
      // @ts-expect-error Not a Hideaway navigation target.
      relationTo: "member-wallets",
      value: "id",
    };
    const invalidValue: LinkReference = {
      relationTo: "posts",
      // @ts-expect-error Populated references must carry an ID.
      value: {},
    };
  `;
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    paths: { "@/*": [resolve(root, "src/*")] }
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  host.getSourceFile = (file, ...args) => file === fixture
    ? ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true)
    : getSourceFile(file, ...args);
  const program = ts.createProgram([fixture], options, host);
  for (const file of [fixture, linkTypes]) assert.ok(program.getSourceFile(file), file);
  const diagnostics = ts.getPreEmitDiagnostics(program)
    .filter(({ file }) => file?.fileName === fixture || file?.fileName === linkTypes)
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, "\n"));
  assert.deepEqual(diagnostics, []);
});
