#!/usr/bin/env node
/* Who else uses what was just changed? For every function and top-level constant of js/ that a change edited or removed: the places that name it
   in files the change did NOT touch (js/, dev/, tools/ and the scripts inside index.html, which tsc never reads). `npm run verify` prints this
   by itself; by hand for any two states: npm run uses -- [from, default origin/main] [to, default the files as they are now] [--all].
   Names are matched as words, so a local variable of the same name is listed too. */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WIDE = 8, LINES = 14; // used in more files than this: only counted; lines printed at most
export const git = (argv, more = {}) => execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['pipe', 'pipe', 'pipe'], ...more });
const list = argv => git(argv).split('\n').filter(Boolean);

/** The files as they are now, also those not committed or new, as a git tree. Neither the index nor any file is touched. */
export function treeNow() {
  const tmp = join(tmpdir(), `hollow-index-${process.pid}`), env = { ...process.env, GIT_INDEX_FILE: tmp };
  const index = resolve(ROOT, git(['rev-parse', '--git-path', 'index']).trim());
  try { if (existsSync(index)) copyFileSync(index, tmp);
    git(['add', '-A'], { env }); return git(['write-tree'], { env }).trim(); } finally { rmSync(tmp, { force: true }); } }

/** Texts of many files of a tree at once: path -> text. */
function texts(tree, paths) {
  const out = new Map(); if (!paths.length) return out;
  const buf = execFileSync('git', ['cat-file', '--batch'], { cwd: ROOT, maxBuffer: 1 << 28, input: paths.map(p => `${tree}:${p}\n`).join('') });
  let at = 0;
  for (const p of paths) { const nl = buf.indexOf(10, at), head = buf.toString('utf8', at, nl); at = nl + 1;
    const m = / blob (\d+)$/.exec(head); if (!m) continue; // not in this tree
    out.set(p, buf.toString('utf8', at, at + +m[1])); at += +m[1] + 1; }
  return out; }

const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

/** Top-level declarations of a script: name -> { code, head }. Each statement that starts at the edge of the file is a piece of its own. */
function decls(text) {
  const out = new Map(); if (!text) return out;
  for (const piece of bare(text).split(/^(?=[A-Za-z_$(])/m)) {
    const code = piece.replace(/\s+/g, ' ').trim(), fn = /^(?:async )?function\*? ?([\w$]+) ?(\([^{]*)/.exec(code);
    if (fn) { out.set(fn[1], { code, head: fn[2].trim() }); continue; }
    const v = /^(?:const|let|var) (.*)/.exec(code); if (!v) continue;
    let depth = 0, seg = '', quote = '';
    const add = () => { const m = /^\s*([\w$]+)\s*(?:=|$|;)/.exec(seg); if (m) { const a = /=\s*(?:async )?(\([^)]*\)|[\w$]+) ?=>/.exec(seg); out.set(m[1], { code: seg.trim(), head: a ? a[1] : '' }); } seg = ''; };
    for (const ch of v[1]) {
      if (quote) { if (ch === quote) quote = ''; } else if ('\'"`'.includes(ch)) quote = ch;
      else if ('([{'.includes(ch)) depth++; else if (')]}'.includes(ch)) depth--;
      if (ch === ',' && !depth && !quote) add(); else seg += ch; }
    add(); }
  return out; }

/** Lines to print: what the change between two trees (or commits) edited and who else names it. */
export function usesOf(from, to, most = LINES) {
  const changed = list(['diff', '--name-only', '--no-renames', from, to]), js = changed.filter(f => /^js\/[\w.-]+\.js$/.test(f)); if (!js.length) return [];
  const was = texts(from, js), now = texts(to, js), old = new Map(), cur = new Map();
  for (const f of js) { decls(was.get(f)).forEach((d, n) => old.set(n, d)); decls(now.get(f)).forEach((d, n) => cur.set(n, d)); }
  const edited = [...old].map(([n, d]) => { const c = cur.get(n); return [n, !c ? 'GONE' : c.head !== d.head ? 'NEW ARGUMENTS' : c.code !== d.code ? 'changed' : '']; }).filter(e => e[1]);
  if (!edited.length) return [];
  const all = list(['ls-tree', '-r', '--name-only', to]).filter(f => /^(js|dev|tools)\/[\w./-]+\.m?js$|^index\.html$/.test(f) && f !== 'dev/baseline.js');
  const kind = new Map(edited), hits = new Map(edited.map(([n]) => [n, new Map()]));
  for (const [f, text] of texts(to, all)) bare(text).split('\n').forEach((l, i) => {
    // not `x.name` (a field of something) and not `{name:` (a key)
    for (const m of l.matchAll(/(?<![\w$])(?<!(?<!window|DEV)\.)(?<![{,]\s*(?=[\w$]+\s*:))([A-Za-z_$][\w$]*)/g)) { const h = hits.get(m[1]);
      if (h && (kind.get(m[1]) === 'GONE' || !changed.includes(f))) h.set(f, [...(h.get(f) || []), i + 1]); } });
  const rank = ['GONE', 'NEW ARGUMENTS', 'changed'], wide = [], out = [];
  for (const [n, k] of edited.sort((a, b) => rank.indexOf(a[1]) - rank.indexOf(b[1]))) { const h = hits.get(n); if (!h.size) continue;
    if (k === 'changed' && h.size > WIDE) { wide.push(`${n} (${h.size} files)`); continue; }
    const at = [...h].map(([f, ls]) => `${f}:${[...new Set(ls)].slice(0, 3).join(',')}${ls.length > 3 ? '…' : ''}`);
    out.push(`${n} ${k === 'GONE' ? 'is GONE, still named in' : k === 'changed' ? '<-' : 'has ' + k + ' <-'} ${at.slice(0, WIDE).join('  ')}${at.length > WIDE ? `  +${at.length - WIDE} files` : ''}`); }
  const more = out.length - most; if (more > 0) out.splice(most, more, `… and ${more} more: npm run uses -- ${from.slice(0, 9)} --all`);
  if (wide.length) out.push('used nearly everywhere: ' + wide.slice(0, 10).join(', ') + (wide.length > 10 ? ` +${wide.length - 10}` : ''));
  return out; }

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [from = 'origin/main', to] = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const out = usesOf(from, to || treeNow(), process.argv.includes('--all') ? Infinity : LINES); console.log(out.length ? out.join('\n') : 'nothing changed in js/ that another file uses'); }
