#!/usr/bin/env node
/* Dev-only: move top-level statements between js/ files WITHOUT retyping them (byte-for-byte), using a real JS parser.
   The parser is TypeScript's; it is not a project dependency. Point TS_PATH at a typescript install, e.g.
     TS_PATH=C:/some/dir/node_modules/typescript/lib/typescript.js node tools/split.mjs --list js/combat.js
   Usage:
     --list  <file>                 inventory of top-level statements (index, kind, name, lines)
     --apply <map.json> [--dry]     perform the split described by the map (see tools/split-map.json)
   Map: { "js/a.js": { "residual": "purpose text for what stays", "out": { "js/new.js": { "purpose": "...", "order": 1, "take": ["fnName","CONST","#12"] } } } }
   Everything not taken stays in the original ("residual") file. "#N" selects an unnamed statement by its --list index.
   Safety: the tool fails if the move would change the relative order of any two NON-function top-level statements
   (those run at load time), and updates the <script> list in index.html (new files go in by "order"; residual = 0). */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsPath = process.env.TS_PATH || 'typescript';
const ts = (await import(tsPath.includes('/') || tsPath.includes('\\') ? pathToFileURL(tsPath).href : tsPath)).default;
const args = process.argv.slice(2);

/** A constant whose initialiser has no calls and no references to other names: its load position cannot matter. */
function isPure(node) {
  let pure = true;
  (function walk(n) {
    if (!pure) return;
    if (ts.isCallExpression(n) || ts.isNewExpression(n) || ts.isAwaitExpression(n) || ts.isTaggedTemplateExpression(n) || ts.isFunctionLike(n) && false) { pure = false; return; }
    if (ts.isIdentifier(n)) {
      const p = n.parent;
      const isKey = (ts.isPropertyAssignment(p) || ts.isPropertyAccessExpression(p) || ts.isMethodDeclaration(p)) && p.name === n;
      if (!isKey && !['undefined', 'NaN', 'Infinity'].includes(n.text)) { pure = false; return; }
    }
    ts.forEachChild(n, walk);
  })(node);
  return pure;
}

function parse(rel) {
  const text = readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
  const sf = ts.createSourceFile(rel, text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  const stmts = sf.statements.map((s, i) => {
    let name = null, kind = ts.SyntaxKind[s.kind];
    if (ts.isFunctionDeclaration(s) && s.name) { name = s.name.text; kind = 'function'; }
    else if (ts.isVariableStatement(s)) { name = s.declarationList.declarations.map(d => d.name.getText()).join(','); kind = 'var';
      if (s.declarationList.declarations.every(d => !d.initializer || isPure(d.initializer))) kind = 'const-pure'; }
    const isUse = ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression) && s.expression.text === 'use strict';
    return { i, name, kind, isUse, full: text.slice(s.getFullStart(), s.end), start: sf.getLineAndCharacterOfPosition(s.getStart()).line + 1,
      lines: sf.getLineAndCharacterOfPosition(s.end).line - sf.getLineAndCharacterOfPosition(s.getStart()).line + 1, head: s.getText().slice(0, 56).replace(/\s+/g, ' ') };
  });
  const useStmt = stmts.find(s => s.isUse);
  const header = useStmt ? useStmt.full.replace(/\s*$/, '').replace(/'use strict';?\s*$/, '').trimEnd() : '';
  return { text, stmts: stmts.filter(s => !s.isUse), header, tail: text.slice(sf.statements.length ? sf.statements[sf.statements.length - 1].end : 0) };
}

if (args[0] === '--list') {
  const { stmts } = parse(args[1]);
  for (const s of stmts) console.log(`#${s.i}\t${s.kind}\t${s.name ?? '-'}\t@${s.start}\t${s.lines}L\t${s.kind === 'function' ? '' : s.head}`);
  process.exit(0);
}

if (args[0] === '--apply') {
  const map = JSON.parse(readFileSync(join(ROOT, args[1]), 'utf8'));
  const dry = args.includes('--dry');
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  let scripts = [...html.matchAll(/<script src="(js\/[\w.-]+)"><\/script>/g)].map(m => m[1]);
  const writes = new Map();
  const headerFor = (rel, purpose) => `/* The Hollow Estate — Ještěd · ${rel}\n   ${purpose}\n   Classic script (not a module): all js/ files share one global scope\n   and must load in the order listed in index.html. */\n'use strict';`;

  for (const [rel, cfg] of Object.entries(map)) {
    const { stmts, header, tail } = parse(rel);
    const byName = new Map();
    for (const s of stmts) for (const n of (s.name ? s.name.split(',') : [])) byName.set(n, s);
    const outs = Object.entries(cfg.out).map(([orel, o], k) => ({ rel: orel, ...o, order: o.order ?? (k + 1), items: [] }));
    const owner = new Map(); // stmt index -> out
    for (const o of outs) for (const t of o.take) {
      const s = t.startsWith('#') ? stmts.find(x => x.i === +t.slice(1)) : byName.get(t);
      if (!s) throw new Error(`${rel}: '${t}' not found at top level`);
      if (owner.has(s.i)) throw new Error(`${rel}: '${t}' taken twice`);
      owner.set(s.i, o); o.items.push(s);
    }
    // order safety: relative order of non-function statements must not change
    const place = s => { const o = owner.get(s.i); return o ? o.order : 0; };
    const final = [...stmts].sort((a, b) => place(a) - place(b) || a.i - b.i);
    const loadTime = s => s.kind !== 'function' && s.kind !== 'const-pure';
    const execOrig = stmts.filter(loadTime), execNew = final.filter(loadTime);
    if (execOrig.map(s => s.i).join() !== execNew.map(s => s.i).join())
      throw new Error(`${rel}: this move would reorder load-time statements: ` + execNew.map(s => '#' + s.i + (s.name ? ':' + s.name : '')).join(' '));
    const body = items => items.map(s => s.full.replace(/^\n+/, '').replace(/\s+$/, '')).join('\n') + '\n';
    const resid = stmts.filter(s => !owner.has(s.i));
    const residHeader = cfg.residual ? header.replace(/(\* js\/[\w.-]+\s*[-—:·]*\s*)[\s\S]*?(\n\s+Classic script)/, (m, a, b) => `${a}${cfg.residual}${b}`) : header;
    writes.set(rel, residHeader + "\n'use strict';\n" + body(resid) + (tail.trim() ? tail.replace(/^\n*/, '\n') : ''));
    for (const o of outs) writes.set(o.rel, headerFor(o.rel, o.purpose) + '\n' + body(o.items.sort((a, b) => a.i - b.i)));
    // script list: residual at order 0, new files by order
    const idx = scripts.indexOf(rel); if (idx < 0) throw new Error(`${rel} not in index.html`);
    const seq = [{ rel, order: 0 }, ...outs.map(o => ({ rel: o.rel, order: o.order }))].sort((a, b) => a.order - b.order).map(x => x.rel);
    scripts = [...scripts.slice(0, idx), ...seq, ...scripts.slice(idx + 1)];
    console.log(`${rel}: ${stmts.length} statements -> ${[rel, ...outs.map(o => o.rel)].map(r => `${r}(${writes.get(r).split('\n').length}L)`).join(' ')}`);
  }
  const nl = html.includes('\r\n') ? '\r\n' : '\n'; // index.html may use CRLF
  const newHtml = html.replace(/(?:<script src="js\/[\w.-]+"><\/script>\r?\n?)+/, scripts.map(s => `<script src="${s}"></script>`).join(nl) + nl);
  if (dry) { console.log('(dry run: nothing written)'); process.exit(0); }
  for (const [rel, text] of writes) writeFileSync(join(ROOT, rel), text);
  writeFileSync(join(ROOT, 'index.html'), newHtml);
  console.log('written. index.html script order:\n  ' + scripts.join('\n  '));
  process.exit(0);
}
console.log('usage: --list <file> | --apply <map.json> [--dry]');
