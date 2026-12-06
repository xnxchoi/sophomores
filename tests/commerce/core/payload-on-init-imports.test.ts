import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
import { unlistedImports } from "./payload-on-init-fixture";

// Narrow: a module-level import the production onInit uses but the fixture does not supply is named before the hook runs,
// whichever import form brought it in, and an inherited property name does not count as supplied.
test("onInit imports: named, default and namespace forms are all reported when unlisted", () => {
  const text = `import { named } from "a"; import deflt from "b"; import * as ns from "c"; import { x as toString } from "d";
    const hook = () => { named(); deflt(); ns.run(); toString(); local(); };`;
  const source = ts.createSourceFile("c.ts", text, ts.ScriptTarget.Latest, true);
  const hook = source.statements.find(ts.isVariableStatement)!;
  assert.deepEqual(unlistedImports(source, hook, {}).sort(), ["deflt", "named", "ns", "toString"]);
  assert.deepEqual(unlistedImports(source, hook, { named: 1, deflt: 1 }).sort(), ["ns", "toString"]);
  // `in` would treat these as supplied through the prototype; the own-property test does not.
  assert.deepEqual(unlistedImports(source, hook, {}).includes("toString"), true);
});
