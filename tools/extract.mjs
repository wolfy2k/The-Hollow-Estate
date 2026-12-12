#!/usr/bin/env node
/* Dev-only: extract whole-line ranges of a function into new top-level functions, byte-for-byte (no retyping).
   Usage: TS_PATH=<typescript.js> node tools/extract.mjs <spec.json> [--dry]
   Spec: [{ "file":"js/scene-bg.js", "fn":"drawBG", "from":167, "to":175, "name":"bgWash", "params":"ctx,room,roomA",
            "ret":"x" | "a,b" (optional: names declared inside the block and needed afterwards), "doc":"one line" }]
   Line numbers are 1-based, inclusive, and refer to the file AS IT IS NOW. Several items per file are applied bottom-up.
   The block is replaced by `name(params);` (or `const x=name(params);`) and the new function is inserted right after `fn`.
   Not checked here (tsc / the compare test catch them): locals the block needs but are not in `params`; a block that
   contains `return`, `break` or `continue` crossing the cut. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsPath = process.env.TS_PATH || 'typescript';
const ts = (await import(tsPath.includes('/') || tsPath.includes('\\') ? pathToFileURL(tsPath).href : tsPath)).default;
const spec = JSON.parse(readFileSync(resolve(ROOT, process.argv[2]), 'utf8')), dry = process.argv.includes('--dry');

const byFile = new Map();
for (const it of spec) (byFile.get(it.file) || byFile.set(it.file, []).get(it.file)).push(it);

for (const [file, items] of byFile) {
  const raw = readFileSync(join(ROOT, file), 'utf8'), crlf = raw.includes('\r\n');
  let lines = raw.replace(/\r\n/g, '\n').split('\n');
  const sf = ts.createSourceFile(file, lines.join('\n'), ts.ScriptTarget.ES2022, true, ts.ScriptKind.JS);
  // end line (1-based) of each top-level function
  const endOf = new Map(), startOf = new Map();
  for (const s of sf.statements) if (ts.isFunctionDeclaration(s) && s.name) {
    endOf.set(s.name.text, sf.getLineAndCharacterOfPosition(s.end).line + 1);
    startOf.set(s.name.text, sf.getLineAndCharacterOfPosition(s.getStart()).line + 1);
  }
  const newFns = new Map(); // fn -> [text]
  for (const it of items.sort((a, b) => b.from - a.from)) {
    const fs = startOf.get(it.fn), fe = endOf.get(it.fn);
    if (!fs) throw new Error(`${file}: function ${it.fn} not found`);
    if (it.from <= fs || it.to >= fe) throw new Error(`${file}: ${it.name} range ${it.from}-${it.to} is not inside ${it.fn} (${fs}-${fe})`);
    const block = lines.slice(it.from - 1, it.to);
    const indent = (block.find(l => l.trim()) || '').match(/^ */)[0];
    const retNames = it.ret ? it.ret.split(',').map(x => x.trim()) : [];
    const lhs = !retNames.length ? '' : retNames.length === 1 ? `const ${retNames[0]}=` : `const {${retNames.join(',')}}=`;
    const call = `${indent}${lhs}${it.name}(${it.params});`;
    const retLine = !retNames.length ? [] : [retNames.length === 1 ? ` return ${retNames[0]};` : ` return {${retNames.join(',')}};`];
    const fn = [...(it.doc ? [`/* ${it.doc} */`] : []), `function ${it.name}(${it.params}){`, ...block, ...retLine, '}'];
    lines.splice(it.from - 1, it.to - it.from + 1, call);
    (newFns.get(it.fn) || newFns.set(it.fn, []).get(it.fn)).unshift(fn.join('\n'));
    // later (smaller-from) items in this file refer to lines above this one: unaffected by the splice
    for (const [n, e] of endOf) if (e >= it.to) endOf.set(n, e - (it.to - it.from));
  }
  for (const [fn, texts] of newFns) {
    const e = endOf.get(fn);
    lines.splice(e, 0, ...texts.join('\n').split('\n'));
    // shift the end markers of functions after it
    const added = texts.join('\n').split('\n').length;
    for (const [n, en] of endOf) if (n !== fn && en > e) endOf.set(n, en + added);
  }
  console.log(`${file}: ${items.length} extraction(s): ${items.map(i => i.name).reverse().join(', ')}`);
  if (!dry) writeFileSync(join(ROOT, file), lines.join(crlf ? '\r\n' : '\n'));
}
if (dry) console.log('(dry run: nothing written)');
