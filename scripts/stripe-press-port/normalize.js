// Prints a module in a canonical form, so two versions that differ only in naming print the same. A rename pass is
// behaviour-preserving when normalize(before) and normalize(after) are identical.
//   BABEL_DIR=<scratch>/node_modules node normalize.js <file.ts>
//
// The canonical form:
// - every use of an import is written as the export it reaches: `__imp__<package>__<name>`, with the port's letter shims
//   (scene/lib/*.ts, `export { Real as letter } from "pkg"`) read through to the package export they re-export, and a
//   module-level alias of a namespace import (`var r = m91788;`) read as that import; the import declarations and the
//   aliases themselves are dropped;
// - `(0, f)(…)` calls are written `f(…)` (the same call when f is an import binding);
// - every remaining local binding is renamed $1, $2, … in traversal order.
const fs = require("fs"), path = require("path");
const dir = process.env.BABEL_DIR || "";
const need = (name) => require(path.join(dir, "@babel", name));
const parser = need("parser"), traverse = need("traverse").default, generate = need("generator").default, t = need("types");

const file = path.resolve(process.argv[2]);
const parse = (code) => parser.parse(code, { sourceType: "module", plugins: ["typescript"] });

// The letter shims: <absolute shim path> -> { letter: [package, exported name] }.
const shims = new Map();
function shim(source) {
  if (!source.startsWith(".")) return null;
  const abs = path.resolve(path.dirname(file), source).replace(/\.ts$/, "") + ".ts";
  if (!/[\\/]scene[\\/]lib[\\/]/.test(abs) || !fs.existsSync(abs)) return null;
  if (!shims.has(abs)) {
    const table = {};
    for (const node of parse(fs.readFileSync(abs, "utf8")).program.body)
      if (t.isExportNamedDeclaration(node) && node.source)
        for (const s of node.specifiers) table[s.exported.name] = [node.source.value, s.local.name];
    shims.set(abs, Object.keys(table).length ? table : null);
  }
  return shims.get(abs);
}
const canon = (source, name) => {
  const table = shim(source);
  if (table && name in table) [source, name] = table[name];
  return "__imp__" + source.replace(/\.ts$/, "").replace(/[^A-Za-z0-9]/g, "_") + "__" + name;
};

const ast = parse(fs.readFileSync(file, "utf8"));
let program;
traverse(ast, { Program(p) { program = p; p.stop(); } });
// Names the module uses without declaring or importing them (globals, and anything a pass dropped the import of). Printed
// first, so a lost import shows as a difference even though the canonical print below reads imports through.
const unboundSet = new Set();
program.traverse({ ReferencedIdentifier(p) { if (!p.scope.hasBinding(p.node.name, { noGlobals: true })) unboundSet.add(p.node.name); } });
const unbound = [...unboundSet].sort();

// Import bindings: local name -> { source, imported } (imported null for a namespace).
const imports = new Map();
for (const node of ast.program.body) if (t.isImportDeclaration(node))
  for (const s of node.specifiers) imports.set(s.local.name, { source: node.source.value,
    imported: t.isImportNamespaceSpecifier(s) ? null : t.isImportDefaultSpecifier(s) ? "default" : s.imported.name ?? s.imported.value });
// Module-level aliases of a namespace import.
const aliases = new Map();
for (const p of program.get("body")) {
  if (!p.isVariableDeclaration() || p.node.declarations.length !== 1) continue;
  const d = p.node.declarations[0];
  if (!t.isIdentifier(d.id) || !t.isIdentifier(d.init)) continue;
  const target = imports.get(d.init.name);
  const binding = program.scope.getBinding(d.id.name);
  if (target && target.imported === null && binding && binding.constantViolations.length === 0) aliases.set(d.id.name, { path: p, target });
}
const resolve = (name) => imports.get(name) ?? aliases.get(name)?.target ?? null;

traverse(ast, {
  CallExpression(p) {
    const c = p.node.callee;
    if (t.isSequenceExpression(c) && c.expressions.length === 2 && t.isNumericLiteral(c.expressions[0], { value: 0 }))
      p.node.callee = c.expressions[1];
  },
});
traverse(ast, {
  ReferencedIdentifier(p) {
    const name = p.node.name;
    const binding = p.scope.getBinding(name);
    if (!binding || binding.scope !== program.scope) return;
    const target = resolve(name);
    if (!target) return;
    if (target.imported !== null) { p.replaceWith(t.identifier(canon(target.source, target.imported))); return; }
    const parent = p.parentPath;
    if (parent.isMemberExpression({ object: p.node }) && !parent.node.computed && t.isIdentifier(parent.node.property))
      parent.replaceWith(t.identifier(canon(target.source, parent.node.property.name)));
    else p.replaceWith(t.identifier(canon(target.source, "*")));
  },
});
for (const { path: p } of aliases.values()) p.remove();
for (const p of program.get("body")) if (p.isImportDeclaration()) p.remove();
program.scope.crawl();

let next = 0;
traverse(ast, {
  Scope(scopePath) {
    for (const name of Object.keys(scopePath.scope.bindings)) scopePath.scope.rename(name, "$" + ++next);
  },
});
process.stdout.write("// unbound: " + unbound.join(", ") + "\n" + generate(ast, { comments: false, compact: false }).code);
