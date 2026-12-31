#!/usr/bin/env node
/* docs/RULES.md says how the game works, all of it, in one place. This keeps it so (part of `npm run check`):
   1. every setting of TUNE is named there (or in NOT_RULES below, with the reason);
   2. so is every function that changes gold, heirlooms, HP, stress, light, XP, quirks or trinkets (TOUCH);
   3. and every kind of quest, curio outcome, skill effect, hero bonus, person, visitor, provision, worksite and house;
   4. every function on a **Code:** line exists;
   5. its code is still the one its chapter was compared with (tools/rules-lock.json). Words, sounds and pictures do not count (COSMETIC).
   Usage: node tools/rules.mjs            after reading the chapters it names: note the code as it is now (`npm run rules`)
          node tools/rules.mjs --check    exit 1 and say what is missing or has changed (in the deploy, CI=true, a changed rule is only told of) */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { ROOT, makeWorld } from './sim/engine.mjs';

/* Settings that are not rules: only how long or how fast something is shown, or read for old saves alone. */
const NOT_RULES = {
  ms: 'waits of the animation', errand: 'the walk of the hero who goes to an object',
  'expedition.stepLen': 'walking pace', 'expedition.cadence': 'walking pace', 'expedition.walkRamp': 'walking pace',
  'expedition.walkSteps': 'walking pace', 'expedition.campSettle': 'walking pace', 'expedition.board': 'walking pace',
  'expedition.runHurry': 'walking pace', 'expedition.hintRuns': 'how long the hints are shown (docs/SUBSYSTEMS.md)',
  'exterior.plainLenMul': 'walking pace', 'exterior.walkSteps': 'walking pace', 'exterior.legSplit': 'where on the way an event waits',
  'exterior.partMin': 'walking pace', 'exterior.campInterval': 'saves older than rolled distances',
  'summit.legMin': 'length of a walk on a wide screen', 'combat.dodgeThreshold': 'whether a miss is drawn as a dodge', 'combat.heavyDmgAbs': 'whether a blow is drawn as heavy',
  'combat.heavyDmgFrac': 'whether a blow is drawn as heavy', 'growth.stages': 'how the village is painted (docs/VILLAGE.md)' };
/* What a rule function does to the campaign or the party. */
const TOUCH = [/addStress\(|\.stress\s*[-+]?=(?!=)|visitStress\(/, /EXP\.torch\s*[-+]?=(?!=)/, /(?:G|EXP)\.gold\s*[-+]?=(?!=)|gainLoot\(/,
  /(?:G|EXP)\.(?:crests|busts)\s*(?:[-+]?=(?!=)|\+\+)/, /\.hp\s*[-+]?=(?!=)|hurtHero\(|healUnit\(|damageUnit\(/, /\.xp\s*[-+]?=(?!=)|\.winXp\s*=/,
  /trinkets\.push|G\.trinkets\s*=(?!=)/, /quirks\s*=(?!=)|quirks\.push|addQuirk\(/];
/* Functions that match TOUCH but hold no rule. */
const NO_RULE = { combatFrom: 'puts a saved fight back', startReplay: 'plays a record', serializeExp: 'writes the save' };
/* Calls whose change changes no rule: they are left out of what the lock remembers. */
const COSMETIC = ['SFX\\.\\w+', 'floater', 'sayOver', 'burst', 'motes', 'groundRing', 'ring', 'shake', 'flash', 'vignette', 'showEvent', 'showGain', 'narrate',
  'narrRelease', 'clog', 'expLog', 'msgLine', 'msgNote', 'toast', 'hint', 'howTo', 'tut', 'srSay', 'updateHUD', 'gsleep', 'msgHold', 'fxMoment', 'fxStain',
  'fxAura', 'fxImpact', 'updateTopBar', 'render', 'Tx', 'Txn'];

const md = readFileSync(join(ROOT, 'docs/RULES.md'), 'utf8'), bad = [];
const files = readdirSync(join(ROOT, 'js')).filter(f => f.endsWith('.js') && !/^dev-/.test(f));
/* ---- the code: name -> its lines (a table that is added to elsewhere: both parts) ---- */
const body = {}, home = {};
for (const f of files) {
  let name = '';
  for (const l of readFileSync(join(ROOT, 'js', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const def = l.match(/^(?:async )?function (\w+)|^(?:const|let) (\w+)\s*=|^Object\.assign\((\w+),/);
    if (def) { name = def[1] || def[2] || def[3]; body[name] ??= ''; home[name] ??= f; }
    else if (/^[^\s}\])]/.test(l)) name = '';
    if (name) body[name] += l.replace(/(^|\s)\/\/.*$/, '') + '\n';
  }
}
/** Take calls of the given functions out of a piece of code, with all that stands between their brackets. */
function without(code, names) {
  const re = new RegExp(`(?<![\\w.$])(?:${names.join('|')})\\(`, 'g'); let out = '', from = 0;
  for (let m; (m = re.exec(code));) {
    let i = re.lastIndex, depth = 1, quote = '';
    for (; i < code.length && depth; i++) { const c = code[i];
      if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; }
      else if (c === "'" || c === '"') quote = c; else if (c === '(') depth++; else if (c === ')') depth--; }
    out += code.slice(from, m.index); from = re.lastIndex = i; }
  return out + code.slice(from);
}
const print = n => createHash('sha256').update(without(body[n], COSMETIC).replace(/[\s;]+/g, '')).digest('hex').slice(0, 12);

/* ---- what the book names ---- */
const spans = new Set([...md.matchAll(/`([^`\n]+)`/g)].map(m => m[1])), chapter = {};
let head = '';
for (const l of md.split('\n')) {
  if (l.startsWith('## ')) head = l.slice(3);
  if (l.startsWith('**Code:**')) for (const [, n] of l.matchAll(/`(\w+)`/g)) {
    (chapter[n] ??= new Set()).add(head);
    if (!body[n]) bad.push(`"${head}" names the function \`${n}\`, which is not in js/ any more`); }
}
for (const s of spans) if (body[s] && /^[a-z]/.test(s) && /^(?:async )?function|=>/.test(body[s].split('\n')[0]) && !chapter[s])
  bad.push(`\`${s}\` is told of in the text but stands on no **Code:** line, so nobody would notice when it changes`);

/* 1. settings */
const w = makeWorld({ seed: 1 }); w.run('G=freshGame()');
const named = new Set([...spans].map(s => s.replace(/^TUNE\./, '').replace(/=.*$/, '')));
const leaves = (o, at = '') => Object.entries(o).flatMap(([k, v]) => v && typeof v === 'object' && !Array.isArray(v) ? leaves(v, at + k + '.') : [at + k]);
const above = p => { const a = p.split('.'); return a.map((_, i) => a.slice(0, i + 1).join('.')); };
for (const p of leaves(w.run('TUNE'))) {
  if (above(p).some(x => x in NOT_RULES)) continue;
  if (!above(p).slice(1).some(x => named.has(x))) bad.push(`the setting \`${p}\` is not explained`); }
for (const p in NOT_RULES) if (p.split('.').reduce((o, k) => o?.[k], w.run('TUNE')) === undefined) bad.push(`tools/rules.mjs excuses \`${p}\`, which is no setting any more`);

/* 2. functions that change what the player has */
const scanned = files.filter(f => !/^(?:scene|ui|audio|replay|record|skill-show|i18n)/.test(f));
for (const n in body) if (scanned.includes(home[n]) && !NO_RULE[n] && !chapter[n] && TOUCH.some(re => re.test(body[n])))
  bad.push(`\`${n}\` (js/${home[n]}) changes gold, heirlooms, HP, stress, light, XP, quirks or trinkets, and no chapter names it`);

/* 3. words of the game's data */
const list = (what, code, mark = true) => { for (const k of new Set(w.run(code))) if (!(mark ? spans.has(k) : md.includes(k))) bad.push(`the ${what} ${mark ? `\`${k}\`` : `"${k}"`} is not explained`); };
list('kind of quest', 'MISSIONS.map(m=>m.objective)');
list('curio outcome', '[...CURIOS,...EXT_CURIOS,...PRISON_CURIOS,...LOCATIONS.flatMap(l=>l.curios||[])].flatMap(c=>[...c.bare,...(c.withItem||[])].map(o=>o[0]))');
list('skill effect', 'Object.values(CLASSES).concat(Object.values(ENEMIES)).flatMap(c=>c.skills.flatMap(s=>Object.keys(s.fx||{})))');
list('hero bonus', '[...QUIRKS_POS,...QUIRKS_NEG,...AFFLICTIONS,...VIRTUES,...TRINKETS].flatMap(q=>Object.keys(q.mod))');
list('person of the road', 'Object.values(PEOPLE).map(p=>p.n)', false);
list('visitor', 'Object.values(VISITORS).map(v=>v.n)', false);
list('provision', 'Object.values(PROVISIONS).map(p=>p.n)', false);
list('worksite', 'Object.values(WORKSITES).map(s=>s.n)', false);
list('house', 'VBUILD.map(b=>b.n)', false);

/* 5. the lock */
const LOCK = join(ROOT, 'tools/rules-lock.json'), now = Object.fromEntries(Object.keys(chapter).filter(n => body[n]).sort().map(n => [n, print(n)]));
const was = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {};
const changed = Object.keys(now).filter(n => was[n] !== now[n]), gone = Object.keys(was).filter(n => !now[n]);
const say = n => `  ${n} (js/${home[n]}): ${[...chapter[n]].map(c => `"${c}"`).join(', ')}`;
if (process.argv.includes('--check')) {
  const old = []; // the lock alone
  if (changed.length) old.push(`the code of these rules has changed since it was last compared with its chapter. Read the chapter, correct it if the rule is another now, `
    + `then \`npm run rules\`:\n${changed.map(say).join('\n')}`);
  else if (gone.length) old.push(`tools/rules-lock.json still holds ${gone.join(', ')}: \`npm run rules\``);
  if (process.env.CI && old.length) console.log('NOTE  docs/RULES.md  ' + old[0]); else bad.push(...old);
  if (bad.length) { console.log(bad.map(b => 'docs/RULES.md  ' + b).join('\n')); process.exit(1); }
} else {
  if (bad.length) console.log(bad.map(b => 'docs/RULES.md  ' + b).join('\n'));
  writeFileSync(LOCK, JSON.stringify(now, null, 1) + '\n');
  console.log(changed.length ? `noted ${changed.length} of ${Object.keys(now).length} rules:\n${changed.map(say).join('\n')}` : `nothing had changed (${Object.keys(now).length} rules)`);
  if (bad.length) process.exit(1);
}
