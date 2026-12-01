// usage: node convert-group.js <unminified chunk> <any module id in the factory> <out file> <import map json file> '<note>'
//
// Converts one Turbopack module factory (one id or a scope-hoisted group of several) into an ES module that keeps
// Turbopack's export semantics: every id the factory defines gets `export const m<id> = {}` at the top, and each
// `e.s([...], id)` is replaced, where it stood, by Object.defineProperties on that object (a getter for `"x", () => v`,
// a value captured at that point for `"x", 0, v`). Live bindings and evaluation order are the original's, and the group's
// members keep sharing their module-level state (a group is never split).
//
// Import map (json): { "<id>": { "path": "./file", "kind": "group" | "ns" } }. "group": `import { m<id> } from path`
// (a file this script wrote); "ns": `import * as m<id> from path` (a plain-export module: a stage-1 port, a library
// adapter or a stand-in). An id missing from the map is an error, so nothing is silently stubbed.
// Requires @babel/{parser,traverse,generator,types} (install them in a scratch folder and point BABEL_DIR at its
// node_modules; see docs/stripe-port/PLAN.md).
const fs = require("fs");
const path = require("path");
const B = process.env.BABEL_DIR ? process.env.BABEL_DIR.replace(/\/?$/, "/") : "";
const parser = require(B + "@babel/parser"), traverse = require(B + "@babel/traverse").default;
const generate = require(B + "@babel/generator").default, t = require(B + "@babel/types");

const [, , chunk, modId, out, mapFile, note] = process.argv;
const map = JSON.parse(fs.readFileSync(mapFile, "utf8"));
const ast = parser.parse(fs.readFileSync(chunk, "utf8"), { sourceType: "script" });

let factory = null, ids = [];
traverse(ast, { ArrayExpression(p) {
  const el = p.node.elements;
  for (let k = 0; k < el.length - 1; k++) {
    if (!t.isNumericLiteral(el[k])) continue;
    let j = k + 1; while (j < el.length && t.isNumericLiteral(el[j])) j++;
    const group = el.slice(k, j).map((n) => String(n.value));
    if (group.includes(String(modId)) && j < el.length && t.isFunction(el[j])) { factory = el[j]; ids = [...new Set(group)]; p.stop(); return; }
    k = j - 1;
  }
} });
if (!factory) { console.error("module not found", modId); process.exit(1); }

const param = factory.params[0].name;
const body = t.isBlockStatement(factory.body) ? factory.body.body : [t.returnStatement(factory.body)];
const file = t.file(t.program(body));
const imports = new Map(), unknown = new Set(), defined = new Set(), missing = new Set();

traverse(file, {
  CallExpression(p) {
    const c = p.node.callee;
    if (!(t.isMemberExpression(c) && t.isIdentifier(c.object, { name: param }) && !p.scope.hasBinding(param, true))) return;
    const prop = c.property.name;
    if (prop === "i" && t.isNumericLiteral(p.node.arguments[0])) {
      const id = String(p.node.arguments[0].value);
      if (ids.includes(id)) { p.replaceWith(t.identifier("m" + id)); return; } // a sibling in this group
      if (!map[id]) missing.add(id);
      imports.set(id, map[id]);
      p.replaceWith(t.identifier("m" + id));
      return;
    }
    if (prop === "s" && p.parentPath.isExpressionStatement()) {
      const [arr, idArg] = p.node.arguments;
      const id = idArg && t.isNumericLiteral(idArg) ? String(idArg.value) : String(modId);
      defined.add(id);
      const el = arr.elements, pre = [], props = [];
      for (let k = 0; k < el.length;) {
        const name = el[k].value, second = el[k + 1];
        const key = /^[A-Za-z_$][\w$]*$/.test(name) ? t.identifier(name) : t.stringLiteral(name);
        let getter;
        if (t.isNumericLiteral(second) && second.value === 0) {
          const local = p.scope.generateUidIdentifier("x");
          pre.push(t.variableDeclaration("const", [t.variableDeclarator(local, el[k + 2])]));
          getter = t.arrowFunctionExpression([], local); k += 3;
        } else {
          getter = second; k += 2;
          if (el[k] && t.isFunction(el[k])) k += 1; // a setter: Turbopack's live re-assignment, not used by importers
        }
        props.push(t.objectProperty(key, t.objectExpression([
          t.objectProperty(t.identifier("enumerable"), t.booleanLiteral(true)),
          t.objectProperty(t.identifier("get"), getter)])));
      }
      p.parentPath.replaceWithMultiple([...pre, t.expressionStatement(t.callExpression(
        t.memberExpression(t.identifier("Object"), t.identifier("defineProperties")),
        [t.identifier("m" + id), t.objectExpression(props)]))]);
      return;
    }
    unknown.add(prop);
  },
});
if (missing.size) { console.error("ids not in the import map:", [...missing].join(" ")); process.exit(2); }

const lines = [
  `// @ts-nocheck -- mechanical port of stripe.press module${ids.length > 1 ? "s " + ids.join(", ") : " " + modId} (${note || ""}),`,
  `// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.`,
  `// Plan and status: docs/stripe-port/PLAN.md.`,
];
for (const [id, entry] of imports) {
  lines.push(entry.kind === "group" ? `import { m${id} } from ${JSON.stringify(entry.path)};`
    : `import * as m${id} from ${JSON.stringify(entry.path)};`);
}
lines.push("");
for (const id of ids) if (defined.has(id)) lines.push(`export const m${id} = {};`);
const code = generate(file.program, { compact: false }).code;
fs.writeFileSync(out, lines.join("\n") + "\n\n" + code + "\n");
console.log("wrote", path.basename(out), "| ids:", ids.filter((id) => defined.has(id)).join(","),
  "| imports:", [...imports.keys()].join(",") || "none", "| other e.* uses:", [...unknown].join(",") || "none");
