// usage: BABEL_DIR=<scratch>/node_modules node lazy-exports.js <modules dir>
//
// Run after convert-group.js (and after any hand edits): turns each converted module's export objects into hoisted
// accessors, so circular imports behave as in Turbopack. Turbopack registers a module's exports as getters before the
// module body runs, so a module in an import cycle can read another's exports (functions, hoisted) while that one is
// still loading. In ES modules, `export const m<id> = {}` is in its temporal dead zone until its file evaluates. Here each
// `Object.defineProperties(m<id>, {...})` becomes a case of `export function m<id>$(name)` (a function declaration, so
// initialized before any module in the cycle runs), `export const m<id>` stays for code that reads after loading, and
// every reference to a group module inside these files reads through `__ns(m<id>$)` (./ns.ts). Idempotent per file.
const fs = require("fs");
const path = require("path");
const B = process.env.BABEL_DIR ? process.env.BABEL_DIR.replace(/\/?$/, "/") : "";
const parser = require(B + "@babel/parser"), traverse = require(B + "@babel/traverse").default;
const generate = require(B + "@babel/generator").default, t = require(B + "@babel/types");

const dir = process.argv[2];
fs.writeFileSync(path.join(dir, "ns.ts"), `// @ts-nocheck -- a converted module's exports read through its hoisted accessor (scripts/stripe-press-port/lazy-exports.js).
// Plan and status: docs/stripe-port/PLAN.md.
export function __ns(get) {
  return new Proxy({}, {
    get: (_target, key) => (typeof key === "string" ? get(key) : undefined),
    has: (_target, key) => typeof key === "string" && get(key) !== undefined,
  });
}
`);
const files = fs.readdirSync(dir).filter((f) => /^m\d+\.ts$/.test(f));
// The ids each file defines (export const m<id> = {} or an accessor already made).
const defines = new Map();
for (const f of files) {
  const s = fs.readFileSync(path.join(dir, f), "utf8");
  for (const m of s.matchAll(/^export (?:const m(\d+) = \{\};|function m(\d+)\$\()/gm)) defines.set(m[1] ?? m[2], f.replace(/\.ts$/, ""));
}
for (const f of files) {
  const file = path.join(dir, f);
  const src = fs.readFileSync(file, "utf8");
  if (src.includes("// lazy-exports: done")) continue;
  const header = src.slice(0, src.indexOf("\n", src.indexOf("Plan and status")) + 1);
  const ast = parser.parse(src.slice(header.length), { sourceType: "module", errorRecovery: true });
  const cases = new Map(); // id -> [[name, expression]]
  traverse(ast, {
    ExportNamedDeclaration(p) { // export const m<id> = {};
      const d = p.node.declaration;
      if (t.isVariableDeclaration(d) && d.declarations.length === 1 && /^m\d+$/.test(d.declarations[0].id.name || "")
        && t.isObjectExpression(d.declarations[0].init) && d.declarations[0].init.properties.length === 0) {
        cases.set(d.declarations[0].id.name.slice(1), cases.get(d.declarations[0].id.name.slice(1)) ?? []);
        p.remove();
      }
    },
    ImportDeclaration(p) { // import { m<id> } from "./mX"  ->  import { m<id>$ } from "./mX"
      for (const spec of p.node.specifiers) {
        if (t.isImportSpecifier(spec) && /^m\d+$/.test(spec.local.name) && defines.has(spec.local.name.slice(1))) {
          spec.imported = t.identifier(spec.local.name + "$"); spec.local = t.identifier(spec.local.name + "$");
        }
      }
    },
    CallExpression(p) { // Object.defineProperties(m<id>, {...})  ->  cases
      const c = p.node.callee;
      if (!(t.isMemberExpression(c) && t.isIdentifier(c.object, { name: "Object" }) && t.isIdentifier(c.property, { name: "defineProperties" }))) return;
      const [target, props] = p.node.arguments;
      if (!(t.isIdentifier(target) && /^m\d+$/.test(target.name) && t.isObjectExpression(props))) return;
      const list = cases.get(target.name.slice(1)) ?? [];
      for (const prop of props.properties) {
        const name = t.isIdentifier(prop.key) ? prop.key.name : prop.key.value;
        const get = prop.value.properties.find((q) => (q.key.name ?? q.key.value) === "get").value;
        const expr = t.isArrowFunctionExpression(get) && !t.isBlockStatement(get.body) ? get.body : t.callExpression(get, []);
        list.push([name, expr]);
      }
      cases.set(target.name.slice(1), list);
      p.parentPath.isExpressionStatement() ? p.parentPath.remove() : p.replaceWith(t.identifier("undefined"));
    },
  });
  // Every remaining reference to a group module reads through its accessor.
  traverse(ast, { Identifier(p) {
    const name = p.node.name;
    if (!/^m\d+$/.test(name) || !defines.has(name.slice(1))) return;
    if (p.parentPath.isImportSpecifier() || p.parentPath.isExportSpecifier()) return;
    if (p.parentPath.isMemberExpression({ property: p.node }) && !p.parent.computed) return;
    if (p.parentPath.isObjectProperty({ key: p.node }) && !p.parent.computed) return;
    p.replaceWith(t.callExpression(t.identifier("__ns"), [t.identifier(name + "$")]));
    p.skip();
  } });
  let out = generate(ast.program).code;
  const tail = [];
  for (const [id, list] of cases) {
    tail.push(`export function m${id}$(name) {\n  switch (name) {\n` + list.map(([name, expr]) =>
      `    case ${JSON.stringify(name)}:\n      return ${generate(expr).code};`).join("\n") + `\n  }\n  return undefined;\n}`);
    tail.push(`export const m${id} = __ns(m${id}$);`);
    if (!defines.has(id)) defines.set(id, f.replace(/\.ts$/, ""));
  }
  fs.writeFileSync(file, header + `import { __ns } from "./ns";\n// lazy-exports: done\n` + out + "\n\n" + tail.join("\n\n") + "\n");
  console.log(f, "accessors:", [...cases.keys()].join(","));
}
