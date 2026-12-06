// Static checks over src/ with no dependencies beyond the bundler's own parser:
//   - names used but never declared or imported (a ReferenceError waiting for the code path)
//   - imports of names the other module does not export
//   - imports, variables and functions that are never used
//   - exports nobody imports, and methods nobody calls (reported as notes: check before deleting)
// Run with `npm run check:code`. Exits non-zero on the first two kinds only.
import { parseAst } from 'rollup/parseAst';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');

const GLOBALS = new Set(`
  window document console navigator location localStorage sessionStorage caches Response performance globalThis
  Math JSON Object Array Number String Boolean Symbol Set Map WeakMap WeakSet Promise Error TypeError
  RegExp Date Float32Array Float64Array Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array
  Int16Array Int32Array ArrayBuffer parseInt parseFloat isNaN isFinite undefined NaN Infinity
  setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame
  queueMicrotask structuredClone fetch URL URLSearchParams Image ImageData OffscreenCanvas
  HTMLCanvasElement HTMLElement Event CustomEvent AudioContext OfflineAudioContext
  getComputedStyle matchMedia devicePixelRatio innerWidth innerHeight alert confirm arguments
  MessageChannel
`.split(/\s+/).filter(Boolean));

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.js')) files.push(p);
  }
})(SRC);

const rel = (p) => path.relative(ROOT, p).replace(/\\/g, '/');
const lineOf = (text, pos) => text.slice(0, pos).split('\n').length;

/** Every name bound by a pattern (the left side of a declaration, or a parameter). */
function patternNames(node, out = []) {
  if (!node) return out;
  switch (node.type) {
    case 'Identifier': out.push(node); break;
    case 'ObjectPattern': for (const p of node.properties) patternNames(p.type === 'RestElement' ? p.argument : p.value, out); break;
    case 'ArrayPattern': for (const e of node.elements) patternNames(e, out); break;
    case 'AssignmentPattern': patternNames(node.left, out); break;
    case 'RestElement': patternNames(node.argument, out); break;
    default: break;
  }
  return out;
}

function analyse(file) {
  const text = readFileSync(file, 'utf8');
  const ast = parseAst(text);
  const problems = [];
  const unused = [];
  const imports = []; // { source, imported, local, line }
  const exports = new Set();
  const props = []; // property names read or called anywhere in the file
  const methods = []; // { name, line }
  let starExport = false;

  const scopes = [];
  const declare = (id, kind) => {
    const scope = scopes[scopes.length - 1];
    if (!scope.has(id.name)) scope.set(id.name, { node: id, kind, uses: 0 });
  };
  const declareIn = (scope, id, kind) => {
    if (!scope.has(id.name)) scope.set(id.name, { node: id, kind, uses: 0 });
  };
  const use = (id) => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const b = scopes[i].get(id.name);
      if (b) { b.uses++; return; }
    }
    if (!GLOBALS.has(id.name)) problems.push(`${rel(file)}:${lineOf(text, id.start)}  '${id.name}' is not defined`);
  };
  const open = () => { scopes.push(new Map()); return scopes[scopes.length - 1]; };
  const close = () => {
    const scope = scopes.pop();
    for (const [name, b] of scope) {
      if (b.uses === 0 && b.kind !== 'param' && !name.startsWith('_')) {
        unused.push(`${rel(file)}:${lineOf(text, b.node.start)}  ${b.kind} '${name}' is never used`);
      }
    }
  };

  /** Declarations that belong to the block being entered (let, const, class, function). */
  const hoistBlock = (body) => {
    for (const st of body) {
      const d = st.type === 'ExportNamedDeclaration' || st.type === 'ExportDefaultDeclaration' ? st.declaration : st;
      if (!d) continue;
      if (d.type === 'VariableDeclaration' && d.kind !== 'var') for (const v of d.declarations) for (const id of patternNames(v.id)) declare(id, 'variable');
      if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) declare(d.id, d.type === 'ClassDeclaration' ? 'class' : 'function');
    }
  };
  /** `var` declarations anywhere in a function body belong to the function. */
  const hoistVars = (node, scope) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const n of node) hoistVars(n, scope); return; }
    if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') return;
    if (node.type === 'VariableDeclaration' && node.kind === 'var') for (const v of node.declarations) for (const id of patternNames(v.id)) declareIn(scope, id, 'variable');
    for (const key of Object.keys(node)) if (key !== 'type') hoistVars(node[key], scope);
  };

  const visitFunction = (fn) => {
    const scope = open();
    if (fn.type === 'FunctionExpression' && fn.id) declare(fn.id, 'param');
    for (const p of fn.params) for (const id of patternNames(p)) declare(id, 'param');
    for (const p of fn.params) visitPatternDefaults(p);
    if (fn.body.type === 'BlockStatement') {
      hoistVars(fn.body.body, scope);
      hoistBlock(fn.body.body);
      for (const st of fn.body.body) visit(st);
    } else visit(fn.body);
    close();
  };
  /** Default values and computed keys inside a pattern are ordinary expressions. */
  const visitPatternDefaults = (node) => {
    if (!node) return;
    if (node.type === 'AssignmentPattern') { visit(node.right); visitPatternDefaults(node.left); }
    else if (node.type === 'ObjectPattern') for (const p of node.properties) { if (p.computed) visit(p.key); visitPatternDefaults(p.type === 'RestElement' ? p.argument : p.value); }
    else if (node.type === 'ArrayPattern') for (const e of node.elements) visitPatternDefaults(e);
    else if (node.type === 'RestElement') visitPatternDefaults(node.argument);
    else if (node.type === 'MemberExpression') visit(node);
  };
  /** An assignment target: plain names are uses, members are expressions. */
  const visitTarget = (node) => {
    if (node.type === 'Identifier') use(node);
    else if (node.type === 'MemberExpression') visit(node);
    else { for (const id of patternNames(node)) use(id); visitPatternDefaults(node); }
  };

  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (const n of node) visit(n); return; }
    switch (node.type) {
      case 'Identifier': use(node); return;
      case 'ImportDeclaration': return;
      case 'ExportNamedDeclaration':
        if (node.declaration) visit(node.declaration);
        else if (!node.source) for (const s of node.specifiers) use(s.local);
        return;
      case 'ExportAllDeclaration': return;
      case 'VariableDeclaration':
        for (const v of node.declarations) { visitPatternDefaults(v.id); visit(v.init); }
        return;
      case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression':
        visitFunction(node); return;
      case 'ClassDeclaration': case 'ClassExpression':
        visit(node.superClass);
        for (const m of node.body.body) {
          if (m.computed) visit(m.key);
          else if (m.key && m.key.type === 'Identifier' && m.type === 'MethodDefinition' && m.kind === 'method') methods.push({ name: m.key.name, line: lineOf(text, m.start) });
          visit(m.value);
        }
        return;
      case 'BlockStatement': case 'StaticBlock':
        open(); hoistBlock(node.body); for (const st of node.body) visit(st); close(); return;
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        open();
        const head = node.type === 'ForStatement' ? node.init : node.left;
        if (head && head.type === 'VariableDeclaration') {
          for (const v of head.declarations) for (const id of patternNames(v.id)) declare(id, 'variable');
          // (a loop variable counts as used: `for (const _ of list)` style counters are common)
          if (node.type !== 'ForStatement') for (const v of head.declarations) for (const id of patternNames(v.id)) use(id);
          visit(head);
        } else if (head) (node.type === 'ForStatement' ? visit : visitTarget)(head);
        if (node.type === 'ForStatement') { visit(node.test); visit(node.update); } else visit(node.right);
        visit(node.body);
        close();
        return;
      }
      case 'SwitchStatement':
        visit(node.discriminant);
        open();
        hoistBlock(node.cases.flatMap((c) => c.consequent));
        for (const c of node.cases) { visit(c.test); for (const st of c.consequent) visit(st); }
        close();
        return;
      case 'CatchClause':
        open();
        for (const id of patternNames(node.param)) declare(id, 'param');
        visit(node.body);
        close();
        return;
      case 'MemberExpression':
        visit(node.object);
        if (node.computed) visit(node.property);
        else if (node.property.type === 'Identifier') props.push(node.property.name);
        return;
      case 'Property':
        if (node.computed) visit(node.key);
        else if (node.method && node.key.type === 'Identifier') methods.push({ name: node.key.name, line: lineOf(text, node.start) });
        visit(node.value);
        return;
      case 'PropertyDefinition':
        if (node.computed) visit(node.key);
        visit(node.value);
        return;
      case 'AssignmentExpression':
        visitTarget(node.left); visit(node.right); return;
      case 'UpdateExpression':
        visitTarget(node.argument); return;
      case 'LabeledStatement': visit(node.body); return;
      case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': return;
      default:
        for (const key of Object.keys(node)) if (key !== 'type') visit(node[key]);
    }
  };

  const top = open();
  for (const st of ast.body) {
    if (st.type === 'ImportDeclaration') {
      for (const s of st.specifiers) {
        declare(s.local, 'import');
        imports.push({ source: st.source.value, imported: s.type === 'ImportSpecifier' ? s.imported.name : s.type === 'ImportDefaultSpecifier' ? 'default' : '*', local: s.local.name, line: lineOf(text, st.start) });
      }
    } else if (st.type === 'ExportNamedDeclaration') {
      if (st.declaration) {
        const d = st.declaration;
        if (d.type === 'VariableDeclaration') for (const v of d.declarations) for (const id of patternNames(v.id)) exports.add(id.name);
        else if (d.id) exports.add(d.id.name);
      }
      for (const s of st.specifiers) {
        exports.add(s.exported.name);
        if (st.source) imports.push({ source: st.source.value, imported: s.local.name, local: null, line: lineOf(text, st.start) });
      }
    } else if (st.type === 'ExportAllDeclaration') starExport = true;
    else if (st.type === 'ExportDefaultDeclaration') exports.add('default');
  }
  hoistVars(ast.body, top);
  hoistBlock(ast.body);
  for (const st of ast.body) visit(st);
  // An exported name is used by definition here; whether anyone imports it is checked across files
  for (const name of exports) { const b = top.get(name); if (b) b.uses++; }
  close();
  return { file, text, problems, unused, imports, exports, props, methods, starExport };
}

const results = files.map(analyse);
const byPath = new Map(results.map((r) => [r.file, r]));
const errors = results.flatMap((r) => r.problems);
const unused = results.flatMap((r) => r.unused);

// Imports must name something the other module exports
const imported = new Map(results.map((r) => [r.file, new Set()]));
for (const r of results) {
  for (const im of r.imports) {
    if (!im.source.startsWith('.')) continue;
    const target = path.resolve(path.dirname(r.file), im.source);
    const other = byPath.get(target);
    if (!other) { errors.push(`${rel(r.file)}:${im.line}  cannot find module '${im.source}'`); continue; }
    if (im.imported === '*') { for (const name of other.exports) imported.get(target).add(name); continue; }
    imported.get(target).add(im.imported);
    if (!other.exports.has(im.imported) && !other.starExport) errors.push(`${rel(r.file)}:${im.line}  '${im.imported}' is not exported by '${im.source}'`);
  }
}

// Notes: things that look dead from inside src/ (HTML pages and the console can still use them)
const notes = [];
const allText = results.map((r) => r.text).join('\n') + readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const entry = new Set(['src/main.js']);
for (const r of results) {
  if (entry.has(rel(r.file)) || rel(r.file).startsWith('src/dev/')) continue;
  for (const name of r.exports) {
    if (!imported.get(r.file).has(name)) notes.push(`${rel(r.file)}  export '${name}' is not imported anywhere in src/`);
  }
}
const propUse = new Map();
for (const r of results) for (const p of r.props) propUse.set(p, (propUse.get(p) || 0) + 1);
for (const r of results) {
  if (rel(r.file).startsWith('src/dev/')) continue;
  for (const m of r.methods) {
    if (propUse.has(m.name) || m.name === 'constructor') continue;
    // (a name that appears as a string, e.g. in a dispatch table, still counts as used)
    const quoted = new RegExp(`['"\`]${m.name}['"\`]`).test(allText);
    if (!quoted) notes.push(`${rel(r.file)}:${m.line}  method '${m.name}' is never called`);
  }
}

// Style rules for classes and ids that neither the page nor any script mentions
const css = readFileSync(path.join(SRC, 'style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const cssNames = new Set();
for (const block of css.split('}')) {
  for (const m of block.split('{')[0].matchAll(/[.#]([a-zA-Z_][\w-]*)/g)) cssNames.add(m[0]);
}
for (const name of cssNames) {
  const used = new RegExp(`(?<![\\w-])${name.slice(1)}(?![\\w-])`).test(allText);
  if (!used) notes.push(`src/style.css  '${name}' is styled but never used in index.html or src/`);
}

const show = (title, list) => { if (list.length) { console.log(`\n${title} (${list.length})`); for (const l of list) console.log('  ' + l); } };
show('ERRORS', errors);
show('UNUSED', unused);
show('NOTES', notes);
console.log(`\ncheck:code  ${files.length} files, ${errors.length} errors, ${unused.length} unused, ${notes.length} notes`);
process.exit(errors.length ? 1 : 0);
