// Scope-aware renames for the converted stripe.press modules (docs/stripe-port/PLAN.md, "Readable modules").
//   BABEL_DIR=<scratch>/node_modules node rename.js <file.ts> props            destructured aliases take their key's name
//   BABEL_DIR=<scratch>/node_modules node rename.js <file.ts> map <map.json>   {"<old>": "<new>"} for top-level names, or
//                                                                              {"<old>@<line>": "<new>"} for a binding declared on that line
// A rename is skipped (and listed) when the new name is already declared or referenced anywhere in the binding's scope,
// so nothing is captured. Check every pass with normalize.js: the normalized output must not change.
const fs = require("fs"), path = require("path");
const dir = process.env.BABEL_DIR || "";
const need = (name) => require(path.join(dir, "@babel", name));
const parser = need("parser"), traverse = need("traverse").default, generate = need("generator").default, t = need("types");

const [file, mode, mapFile] = process.argv.slice(2);
const code = fs.readFileSync(file, "utf8");
const ast = parser.parse(code, { sourceType: "module", plugins: ["typescript"] });

// Every name declared or referenced inside a scope's block (its own bindings included).
function namesIn(scope) {
  const names = new Set(Object.keys(scope.bindings));
  scope.path.traverse({
    Identifier(p) {
      if (p.isReferencedIdentifier() || p.isBindingIdentifier()) names.add(p.node.name);
    },
  });
  return names;
}
function blocked(binding, to) {
  if (!t.isValidIdentifier(to)) return "not a valid identifier";
  if (binding.scope.hasBinding(to, { noGlobals: true }) && binding.scope.getBinding(to) !== binding) return "already bound here or above";
  if (namesIn(binding.scope).has(to)) return "used in this scope";
  return null;
}
const skipped = [];
let renamed = 0;
function rename(binding, to, where) {
  const why = blocked(binding, to);
  if (why) { skipped.push(`${where}: ${binding.identifier.name} -> ${to} (${why})`); return false; }
  binding.scope.rename(binding.identifier.name, to);
  renamed++;
  return true;
}

if (mode === "props") {
  // Passes until nothing changes: a rename can unblock another.
  for (let changed = true; changed;) {
    changed = false;
    traverse(ast, {
      ObjectPattern(p) {
        for (const prop of p.get("properties")) {
          if (!prop.isObjectProperty() || prop.node.computed || !t.isIdentifier(prop.node.key)) continue;
          const value = prop.get("value");
          const id = value.isAssignmentPattern() ? value.get("left") : value;
          if (!id.isIdentifier()) continue;
          const key = prop.node.key.name;
          if (id.node.name === key) continue;
          const binding = p.scope.getBinding(id.node.name);
          if (!binding || binding.identifier !== id.node) continue;
          if (rename(binding, key, "line " + (id.node.loc?.start.line ?? "?"))) changed = true;
        }
      },
    });
    // Restore shorthand where key and value now match.
    traverse(ast, { ObjectProperty(p) {
      const v = p.node.value, inner = t.isAssignmentPattern(v) ? v.left : v;
      if (!p.node.computed && t.isIdentifier(p.node.key) && t.isIdentifier(inner) && inner.name === p.node.key.name
        && (p.parentPath.isObjectPattern() || t.isIdentifier(v))) p.node.shorthand = true;
    } });
  }
} else if (mode === "map") {
  const map = JSON.parse(fs.readFileSync(mapFile, "utf8"));
  const program = (() => { let s; traverse(ast, { Program(p) { s = p.scope; p.stop(); } }); return s; })();
  for (const [from, to] of Object.entries(map)) {
    const [name, line] = from.split("@");
    let binding = null;
    if (!line) binding = program.getOwnBinding(name);
    else traverse(ast, { Identifier(p) {
      if (binding || p.node.name !== name || String(p.node.loc?.start.line) !== line || !p.isBindingIdentifier()) return;
      const b = p.scope.getBinding(name);
      if (b && b.identifier === p.node) binding = b;
    } });
    if (!binding) { skipped.push(`${from}: no such binding`); continue; }
    rename(binding, to, from);
  }
} else if (mode === "imports") {
  // {"<alias or namespace import>": {"named": true} | {"namespace": "<name>"}, …}: a module-level namespace (`var r =
  // m91788;` or `import * as m50016 from "../hub"`) becomes named imports (`r.useRef` -> `useRef`) or one namespace import
  // under a real name. Through a letter shim (scene/lib), a letter becomes the package export it re-exports, imported from
  // the package; `unmapped` names a letter the shim defines itself ({"dZ": "CubeUVReflectionMapping"}).
  const config = JSON.parse(fs.readFileSync(mapFile, "utf8"));
  let program;
  traverse(ast, { Program(p) { program = p; p.stop(); } });
  // The file's header comment stays first.
  const header = ast.program.body[0].leadingComments ?? [];
  ast.program.body[0].leadingComments = [];
  const importOf = (name) => {
    for (const node of ast.program.body) if (t.isImportDeclaration(node))
      for (const s of node.specifiers) if (s.local.name === name && t.isImportNamespaceSpecifier(s)) return node;
    return null;
  };
  const shimTable = (source) => {
    if (!source.startsWith(".")) return null;
    const abs = path.resolve(path.dirname(path.resolve(file)), source).replace(/\.ts$/, "") + ".ts";
    if (!/[\\/]scene[\\/]lib[\\/]/.test(abs) || !fs.existsSync(abs)) return null;
    const table = {};
    for (const node of parser.parse(fs.readFileSync(abs, "utf8"), { sourceType: "module", plugins: ["typescript"] }).program.body)
      if (t.isExportNamedDeclaration(node) && node.source) for (const s of node.specifiers) table[s.exported.name] = [node.source.value, s.local.name];
    // A lib module that defines its exports itself (ktx2.ts) is not a shim.
    return Object.keys(table).length ? table : null;
  };
  const programNames = namesIn(program.scope);
  const added = new Map(); // "<source>\0<imported>" -> local
  const addNamed = (source, imported, local) => {
    const key = source + "\0" + imported;
    if (added.has(key)) return added.get(key);
    if (programNames.has(local)) throw new Error(`${local} is already used in this module`);
    programNames.add(local);
    const spec = imported === "default" ? t.importDefaultSpecifier(t.identifier(local))
      : t.importSpecifier(t.identifier(local), t.identifier(imported));
    program.unshiftContainer("body", t.importDeclaration([spec], t.stringLiteral(source)));
    added.set(key, local);
    return local;
  };
  const addNamespace = (source, local) => {
    const key = source + "\0*";
    if (added.has(key)) return added.get(key);
    if (programNames.has(local)) throw new Error(`${local} is already used in this module`);
    programNames.add(local);
    program.unshiftContainer("body", t.importDeclaration([t.importNamespaceSpecifier(t.identifier(local))], t.stringLiteral(source)));
    added.set(key, local);
    return local;
  };
  for (const [name, how] of Object.entries(config)) {
    const binding = program.scope.getBinding(name);
    if (!binding) { skipped.push(`${name}: no such binding`); continue; }
    let decl = null, nsName = name;
    if (binding.kind !== "module") {
      const init = binding.path.node.init;
      if (!t.isIdentifier(init) || binding.constantViolations.length) { skipped.push(`${name}: not an alias`); continue; }
      decl = binding.path; nsName = init.name;
    }
    const imp = importOf(nsName);
    if (!imp) { skipped.push(`${name}: not a namespace import`); continue; }
    const source = imp.source.value, table = shimTable(source);
    const target = (member) => table && member in table ? table[member] : [source, member];
    const refs = binding.referencePaths.slice();
    const bad = refs.filter((r) => !(r.parentPath.isMemberExpression({ object: r.node }) && !r.parentPath.node.computed));
    if (bad.length) { skipped.push(`${name}: ${bad.length} uses that are not member reads`); continue; }
    for (const ref of refs) {
      const member = ref.parentPath.node.property.name;
      let [src, imported] = target(member);
      if (how.unmapped && member in how.unmapped && !(table && member in table)) {
        ref.parentPath.replaceWith(t.identifier(addNamed(source, member, how.unmapped[member])));
        continue;
      }
      if (how.named) {
        const local = imported === "default" ? how.default : imported;
        ref.parentPath.replaceWith(t.identifier(addNamed(src, imported, local)));
      } else {
        if (table && !(member in table)) throw new Error(`${name}.${member} is not in the shim; name it under unmapped`);
        ref.parentPath.replaceWith(t.memberExpression(t.identifier(addNamespace(src, how.namespace)), t.identifier(imported)));
      }
      renamed++;
    }
    if (decl) decl.parentPath.remove();
    program.scope.crawl();
    const left = program.scope.getBinding(nsName);
    if (!left || left.referencePaths.length === 0) {
      const p = program.get("body").find((b) => b.node === imp);
      p?.remove();
    }
    program.scope.crawl();
  }
  // One declaration per source for named imports, packages first, then local modules, each group in source order.
  const named = new Map();
  for (const p of program.get("body")) {
    if (!p.isImportDeclaration() || p.node.specifiers.some((s) => t.isImportNamespaceSpecifier(s))) continue;
    const first = named.get(p.node.source.value);
    if (first) { first.specifiers.push(...p.node.specifiers); p.remove(); } else named.set(p.node.source.value, p.node);
  }
  for (const node of named.values()) node.specifiers.sort((a, b) => (t.isImportDefaultSpecifier(b) - t.isImportDefaultSpecifier(a)) || a.local.name.localeCompare(b.local.name));
  const body = ast.program.body, imports = body.filter((n) => t.isImportDeclaration(n)), rest = body.filter((n) => !t.isImportDeclaration(n));
  const rank = (n) => (n.source.value.startsWith(".") ? 1 : 0);
  imports.sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? a.source.value.localeCompare(b.source.value) : 0));
  ast.program.body = [...imports, ...rest];
  // Marker comments that sat on an import (e.g. "lazy-exports: done") join the header.
  for (const node of ast.program.body.slice(1)) if (t.isImportDeclaration(node) && node.leadingComments?.length) {
    header.push(...node.leadingComments); node.leadingComments = [];
  }
  ast.program.body[0].leadingComments = [...header, ...(ast.program.body[0].leadingComments ?? [])];
  program.scope.crawl();
  // `(0, f)(…)` on a named import is f(…).
  traverse(ast, { CallExpression(p) {
    const c = p.node.callee;
    if (t.isSequenceExpression(c) && c.expressions.length === 2 && t.isNumericLiteral(c.expressions[0], { value: 0 })
      && t.isIdentifier(c.expressions[1]) && program.scope.getBinding(c.expressions[1].name)?.kind === "module"
      && p.scope.getBinding(c.expressions[1].name) === program.scope.getBinding(c.expressions[1].name)) p.node.callee = c.expressions[1];
  } });
} else {
  console.error("mode: props | map <map.json> | imports <config.json>"); process.exit(2);
}
fs.writeFileSync(file, generate(ast, { comments: true, retainLines: false }, code).code + "\n");
console.log(`renamed ${renamed}; skipped ${skipped.length}`);
for (const line of skipped.slice(0, 60)) console.log("  skip " + line);
