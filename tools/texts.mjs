#!/usr/bin/env node
/* Collects every player-facing text and checks the language packs. Zero dependencies. Guide: docs/TEXTS.md.
   Usage: npm run texts [-- --list | --todo=<code> | --check]
     (none)       how many texts there are, and how complete each pack js/lang/<code>.js is
     --list       every text, one per line, with the file it was first seen in
     --todo=cs    the entries still missing in js/lang/cs.js, ready to paste (works before the pack exists)
     --check      only errors (run by tools/check.mjs): a Tx() whose text is not a literal, a pack entry with wrong slots or plural forms */
import vm from 'node:vm';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), read = p => readFileSync(join(ROOT, p), 'utf8');
const errors = [], texts = new Map(); // key -> file; the key of a counting text is 'one|many'
const add = (k, f) => { if (k && !texts.has(k)) texts.set(k, f); };

/** String literals among the characters of `s` from `i` until the argument ends: [[literals], index after it]. */
function argument(s, i) {
  const lits = []; let d = 0, dynamic = false, joined = false;
  for (; i < s.length; i++) {
    const c = s[i];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1, slot = false;
      while (s[j] !== c) { if (s[j] === '\\') j++; else if (c === '`' && s[j] === '$' && s[j + 1] === '{') slot = true; j++; }
      const lit = slot ? '' : vm.runInNewContext(s.slice(i, j + 1));
      if (slot) dynamic = true;
      else if (joined) lits[lits.length - 1] += lit; // 'a '+'b': one long text over two lines
      else if (!/[=!]==?\s*$/.test(s.slice(0, i))) lits.push(lit);
      const plus = /^\s*\+\s*(.?)/.exec(s.slice(j + 1)); joined = !!plus && "'\"`".includes(plus[1]) && !!plus[1];
      if (plus && !joined) dynamic = true; // 'a'+b: a text is never built from pieces
      i = j; continue;
    }
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (!d) break; d--; }
    else if (c === ',' && !d) break;
  }
  return [lits, i, dynamic];
}

/* 1. Tx('..'), Tx(x?'..':'..'), Txn(n,'one','many') and TxList([..]) in the code */
const files = readdirSync(join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'i18n.js' && !/^dev-(menu|stats|levels|stage)\.js$/.test(f));
const lineOf = (s, i) => s.slice(0, i).split('\n').length;
for (const f of ['i18n.js', ...files]) {
  const s = read('js/' + f).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));
  for (const m of s.matchAll(/(?<!function )\b(Txn?|TxList)\(/g)) {
    let i = m.index + m[0].length;
    if (m[1] === 'Txn') {
      i = argument(s, i)[1] + 1; const [one, j, d1] = argument(s, i), [many, , d2] = argument(s, j + 1);
      if (one.length === 1 && many.length === 1 && !d1 && !d2) add(one[0] + '|' + many[0], f);
      else if (f !== 'i18n.js') errors.push(`js/${f}:${lineOf(s, m.index)}  Txn() needs two plain literals after the count`);
    } else {
      const [lits, , dyn] = argument(s, i); lits.forEach(k => add(k, f));
      if (dyn && f !== 'i18n.js') errors.push(`js/${f}:${lineOf(s, m.index)}  Tx() text must be a plain literal with {slots}, not built from pieces`);
      if (!lits.length && f !== 'i18n.js' && !/^\s*[\w.]*roadName\b/.test(s.slice(i)))
        errors.push(`js/${f}:${lineOf(s, m.index)}  Tx() of a variable: mark its source with TxList() or use a data table (localize)`);
    }
  }
}

/* 2. The data tables: load the data files with localize() reporting what it meets */
const DATA = ['core', 'i18n', 'data', 'data-classes', 'data-enemies', 'data-missions', 'data-narration', 'data-places', 'data-tuning', 'data-prisons', 'data-summit'];
const nop = () => {}, seen = [];
const ctx = vm.createContext({ console, URLSearchParams, location: { search: '' }, localStorage: { getItem: () => null }, __seen: s => seen.push(s),
  document: { addEventListener: nop, querySelector: () => null, querySelectorAll: () => [], documentElement: {} }, window: {} });
for (const f of DATA) vm.runInContext(read(`js/${f}.js`) + (f === 'i18n' ? '\nlocalize.seen=__seen;' : ''), ctx, { filename: f });
seen.forEach(k => add(k, 'data tables'));

/* The mountain has no name in the game (docs/TEXTS.md), in any language. */
const named = t => /je[sš]t[eě]d/i.test(t.normalize('NFC'));
for (const [k, f] of texts) if (named(k)) errors.push(`${f}: a text names the mountain: '${k.slice(0, 60)}'`);
if (named(/<title>(.*?)<\/title>/.exec(read('index.html'))?.[1] || '')) errors.push('index.html: the title names the mountain');

/* 3. The packs */
const slots = t => [...new Set([...t.matchAll(/\{(\w+)/g)].map(m => m[1]))].sort();
const listed = vm.runInContext('Object.keys(LANGS)', ctx).filter(l => l !== 'en');
const packs = existsSync(join(ROOT, 'js/lang')) ? readdirSync(join(ROOT, 'js/lang')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)) : [];
for (const l of listed) if (!packs.includes(l)) errors.push(`js/i18n.js LANGS lists '${l}' but js/lang/${l}.js does not exist`);
const packOf = l => { const c = vm.createContext({}); vm.runInContext('let LANG_PACK=null;\n' + read(`js/lang/${l}.js`), c); return vm.runInContext('LANG_PACK', c); };
const report = {};
for (const l of packs) {
  const P = packOf(l), missing = [...texts.keys()].filter(k => !(k in P.words)), stale = Object.keys(P.words).filter(k => !texts.has(k));
  report[l] = { missing, stale, P };
  for (const [k, v] of Object.entries(P.words)) {
    if (!texts.has(k)) continue;
    const many = !/^\s/.test(k) && k.includes('|') && Array.isArray(v), want = new Set(slots(k).concat('g', many ? 'n' : []));
    if (Array.isArray(v) && v.length !== P.plurals.length) errors.push(`js/lang/${l}.js: '${k}' has ${v.length} plural forms, needs ${P.plurals.length} (${P.plurals})`);
    for (const t of [].concat(v)) if (named(t)) errors.push(`js/lang/${l}.js: '${k}' names the mountain`);
    for (const t of [].concat(v)) for (const x of slots(t)) if (!want.has(x)) errors.push(`js/lang/${l}.js: '${k}' uses unknown slot {${x}}`);
  }
}

// one name per number, in whole words (docs/TEXTS.md): "+5 accuracy", never "+5 ACC"; a minus is "−", never "-"
for (const [k, f] of texts) { const t = k.replace(/\{\w+\}/g, 'X');
  if (/\b(PROT|ACC|SPD|DMG)\b|\bdmg\b/.test(t)) errors.push(`js/${f.replace(/^js\//, '')}: '${k}' shortens a stat: write damage, protection, accuracy, speed`);
  if (/(^|[\s(])-\d/.test(t)) errors.push(`js/${f.replace(/^js\//, '')}: '${k}' has a hyphen for a minus, use −`); }

// one name per thing (docs/TEXTS.md, 'One thing, one name'): the words that crept in for things that already have a name. Stories keep theirs.
const NAMES = [[/\b(arrivals?|volunteers?|for hire)\b/i, 'recruit'], [/\bmissions?\b/i, 'quest'], [/\b(keeps?|more|all|the) loot\b/i, 'spoils'],
  [/\bbattles?\b/i, 'fight'], [/\b(enemy|enemies)\b/i, 'foe'], [/\bhealth\b|\bhit points\b/i, 'HP'], [/\bexperience\b/i, 'XP'],
  [/(?<!Party )\blevel (\{|\d)/, 'Level, with a capital, before a number']];
const TOLD = /^(data tables|village-archive\.js|hub-works\.js|village-visit\.js|village-visit-cause\.js)$/; // tales, letters and what visitors say
for (const [k, f] of texts) if (!TOLD.test(f)) for (const [re, say] of NAMES)
  if (re.test(k)) errors.push(`js/${f}: '${k.slice(0, 80)}' has another name for a thing: write ${say}`);
// a button is a sentence; capitals belong to names. Gold goes through gFmt (12,840g on every screen), as numbers in a slot do by themselves
const NAMED = /\b(Camp|Level|Week|Roster|Roadside Stash|Stagecoach|Supplies|Road Gate|Notice Board|Signal Flare|Guild Hall|Blacksmith|Tavern|Abbey|Sanitarium|Archive|Mountain Road|Enter|HP|XP)\b/g;
for (const f of files) { const s = read('js/' + f);
  for (const m of s.matchAll(/\b(?:label|btn)[:=][^,\n]{0,60}?Tx\('([^'\n]+)'/g)) if (/\s\p{Lu}/u.test(m[1].replace(NAMED, 'x').replace(/[.!?:] \p{Lu}/gu, '')))
    errors.push(`js/${f}:${lineOf(s, m.index)}  button '${m[1]}': only the first word and names take a capital`);
  for (const m of s.matchAll(/\$\{[^{}`]*\}g(?![a-zA-Z])|\+ ?'g'/g))
    errors.push(`js/${f}:${lineOf(s, m.index)}  a price put together by hand (${m[0].slice(0, 30)}): use gFmt()`); }

const arg = process.argv.slice(2), todo = arg.find(a => a.startsWith('--todo='))?.slice(7);
if (arg.includes('--list')) for (const [k, f] of texts) console.log(f + '\t' + k);
else if (todo) {
  const miss = report[todo] ? report[todo].missing : [...texts.keys()]; let at = '';
  for (const k of miss) { if (texts.get(k) !== at) console.log(` // ${at = texts.get(k)}`); console.log(` ${JSON.stringify(k)}:${k.includes('|') ? '[]' : '""'},`); }
} else if (!arg.includes('--check')) {
  const words = [...texts.keys()].join(' ').split(/\s+/).filter(w => /\p{L}{2}/u.test(w)).length;
  console.log(`texts: ${texts.size} (about ${words} words)`);
  for (const [l, r] of Object.entries(report)) console.log(`  ${l}: ${texts.size - r.missing.length}/${texts.size} translated, ${r.stale.length} no longer used` +
    (r.stale.length ? '\n' + r.stale.map(k => '    unused: ' + k).join('\n') : ''));
  if (!packs.length) console.log('  no language pack yet (see docs/TEXTS.md)');
}
for (const e of errors) console.log('ERROR ' + e);
process.exit(errors.length ? 1 : 0);
