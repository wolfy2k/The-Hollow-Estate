#!/usr/bin/env node
/* Find a symbol fast.  Usage: node tools/where.mjs [-b|--body] <name> [more names...]   (or: npm run where -- <name>)
   Prints where it is defined (file:line + the signature line) and where it is used (grouped by file, max 12 lines each).
   Replaces several grep round-trips. Zero dependencies. */
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = [...readdirSync(join(ROOT, 'js')).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f),
  ...readdirSync(join(ROOT, 'css')).filter(f => f.endsWith('.css')).sort().map(f => 'css/' + f), 'index.html',
  ...readdirSync(join(ROOT, 'dev')).filter(f => f !== 'baseline.js' && (f.endsWith('.js') || f.endsWith('.d.ts'))).sort().map(f => 'dev/' + f)];
const body = process.argv.includes('-b') || process.argv.includes('--body');
const names = process.argv.slice(2).filter(a => a !== '-b' && a !== '--body');
if (!names.length) { console.log('usage: node tools/where.mjs <symbol> [symbol...]'); process.exit(1); }

for (const name of names) {
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const word = new RegExp(`(?<![\\w$])${esc}(?![\\w$])`);
  const def = new RegExp(`^\\s*(?:async\\s+)?(?:function\\s+${esc}\\b|(?:const|let|var|interface|type)\\s+${esc}\\b)|^\\s*${esc}\\s*:\\s*(?:async\\s*)?(?:\\(|function|[\\w$]+\\s*=>)`);
  const defs = [], uses = {};
  for (const f of files) {
    const lines = readFileSync(join(ROOT, f), 'utf8').split('\n');
    lines.forEach((l, i) => {
      if (!word.test(l)) return;
      if (def.test(l) && (f.startsWith('js/') || f.startsWith('dev/'))) defs.push(`${f}:${i + 1}  ${l.trim().slice(0, 110)}`);
      else (uses[f] ||= []).push(`${i + 1}`);
    });
  }
  console.log(`== ${name}`);
  if (body) for (const d of defs) {
    const [f, at] = d.split('  ')[0].split(':'); const L = readFileSync(join(ROOT, f), 'utf8').split('\n');
    let end = +at; const start = +at - 1;
    if (/^\s*(?:async\s+)?function\b/.test(L[start])) { /* top-level function: runs to the next top-level declaration */
      end = L.findIndex((l, i) => i > start && /^(?:async\s+)?function\b|^(?:const|let|var|\/\*)/.test(l)); end = end < 0 ? L.length : end;
      while (end > start + 1 && !L[end - 1].trim()) end--;
    } else end = Math.min(L.length, start + 40);
    console.log(`--- ${f}:${at}-${end}\n` + L.slice(start, end).map((l, i) => `${start + i + 1}\t${l}`).join('\n'));
  }
  console.log(defs.length ? 'defined:\n  ' + defs.join('\n  ') : 'defined: (no top-level definition found; maybe a property, CSS class or data key)');
  const total = Object.values(uses).reduce((a, b) => a + b.length, 0);
  console.log(`used: ${total} reference(s) in ${Object.keys(uses).length} file(s)`);
  for (const [f, ls] of Object.entries(uses)) console.log(`  ${f}: ${ls.slice(0, 12).join(',')}${ls.length > 12 ? ` (+${ls.length - 12})` : ''}`);
}
