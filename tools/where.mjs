#!/usr/bin/env node
/* Find a symbol fast.  Usage: node tools/where.mjs [-b|--body] <name> [more names...]   (or: npm run where -- <name>)
   Prints where it is defined (file:line + the signature line) and where it is used (grouped by file, max 12 lines each).
   A setting (`TUNE.stress.roadMult`, or just `stress.roadMult`) is answered with its line in js/data-tuning.js and the comment above it.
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

/** Print a setting of TUNE: its lines, with the comment that belongs to it. False when there is none of that name. */
function setting(path) {
  const file = 'js/data-tuning.js', text = readFileSync(join(ROOT, file), 'utf8'), L = text.split('\n');
  const code = text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|'[^'\n]*'/g, m => m.replace(/[^\n]/g, ' '));
  const close = i => { let d = 0; do { if ('{['.includes(code[i])) d++; else if ('}]'.includes(code[i])) d--; i++; } while (d); return i; };
  let at = code.indexOf('const TUNE={') + 11, end = close(at), key = at;
  for (const k of path.replace(/^TUNE\./, '').split('.')) {
    let i = at + 1, d = 0; key = -1;
    for (; i < end - 1 && key < 0; i++) {
      if ('{['.includes(code[i])) d++; else if ('}]'.includes(code[i])) d--;
      else if (!d && code.startsWith(k + ':', i) && !/[\w$]/.test(code[i - 1])) key = i; }
    if (key < 0) return false;
    at = key + k.length + 1; const v = /[{[]/.exec(code[at] || ''); end = v ? close(at) : at; if (!v) at = end; }
  const line = i => code.slice(0, i).split('\n').length, to = Math.min(line(end), line(key) + 40); let from = line(key);
  while (/^\s*\/\//.test(L[from - 2])) from--;
  console.log(`== ${path}\n${file}:${line(key)}\n` + L.slice(from - 1, to).join('\n')); return true; }

for (const name of names) {
  if (name.includes('.') && setting(name)) continue;
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const word = new RegExp(`(?<![\\w$])${esc}(?![\\w$])`);
  const def = new RegExp(`^\\s*(?:async\\s+)?(?:function\\s+${esc}\\b|(?:const|let|var|interface|type)\\b[^;]*?(?:^|[\\s,])${esc}\\s*(?:=|[:(]))|^\\s*${esc}\\s*:\\s*(?:async\\s*)?(?:\\(|function|[\\w$]+\\s*=>)`);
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
    end = L.findIndex((l, i) => i > start && /^(?:async\s+)?function\b|^(?:const|let|var|interface|type|registerFns)\b|^\/\*/.test(l));
    end = end < 0 ? Math.min(L.length, start + 65) : Math.min(end, start + 65);
    while (end > start + 1 && !L[end - 1].trim()) end--;
    console.log(`--- ${f}:${at}-${end}\n` + L.slice(start, end).map((l, i) => `${start + i + 1}\t${l}`).join('\n'));
  }
  console.log(defs.length ? 'defined:\n  ' + defs.join('\n  ') : 'defined: (no top-level definition found; maybe a property, CSS class or data key)');
  const total = Object.values(uses).reduce((a, b) => a + b.length, 0);
  console.log(`used: ${total} reference(s) in ${Object.keys(uses).length} file(s)`);
  for (const [f, ls] of Object.entries(uses)) console.log(`  ${f}: ${ls.slice(0, 12).join(',')}${ls.length > 12 ? ` (+${ls.length - 12})` : ''}`);
}
