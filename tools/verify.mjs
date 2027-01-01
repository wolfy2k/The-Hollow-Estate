#!/usr/bin/env node
/* Change-aware verification: the one command to run after an edit (replaces "run the whole smoke suite").
   Looks at what git says changed (working tree + staged + untracked, vs --base, default HEAD), then runs in parallel:
     - tsc (only if a js/dev/ts file changed), tools/check.mjs (always, ~0.5 s)
     - only the smoke suites that cover the changed files (map: RULES below). Nothing for docs, sound and most art.
     - the balance simulator's selftest (`npm run sim -- selftest`, ~1 s) and `npm run balance` when a file they load changes (SIM_RE below)
   Usage: npm run verify [-- [--full] [--dry] [--base=<ref>] [--jobs=N] [--no-types] [suite ...]]
     --full      every smoke suite instead of the changed-file map: at most once, before a push (when: CLAUDE.md, workflow 4)
     --dry       print the plan, run nothing
     suite ...   force these suites on top (campaign road village location control errand mine summit save economy visit perf), or parts
                 of them (FILTER below) or phone
   Output: one line per task, then "verify: OK" or the failing output. Exit 0 = pass. */
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = ['campaign', 'road', 'village', 'location', 'control', 'errand', 'mine', 'summit', 'save', 'economy', 'visit', 'perf'];
/* The tags of a suite's parts (dev/dev-smoke.js, `suites`). */
const FILTER = { campaign: ['hub', 'combat', 'replay'], road: ['exterior', 'camp', 'ways', 'people', 'wager'], control: ['keyboard', 'skills', 'foes', 'motion', 'legs'], perf: ['ahead', 'frames', 'finds'] }; // a long suite runs in its parts, side by side
/* The longest first, so that none of them is left running alone at the end (seconds: `npm run smoke -- <suite> --steps`). */
const LONG = ['ahead', 'village', 'combat', 'phone', 'frames', 'summit', 'camp', 'economy', 'finds', 'mine', 'people', 'location', 'exterior', 'wager', 'motion', 'legs', 'foes'];
const partsOf = s => FILTER[s] || [s], PARTS = ALL.flatMap(partsOf);
/* The files that hold several suites: only the parts whose functions were edited run (testParts below). An edit anywhere else in them
   (the runner, a shared helper) falls through to RULES. */
const TESTS = {
  'dev/dev-smoke.js': { smokeCampaign: 'hub', smokeFights: 'combat', smokeRoad: 'exterior', smokeCamps: 'camp', smokeVillage: 'village' },
  'dev/dev-checks.js': { smokeLocationsAndQuests: 'location', smokeSaves: 'save', smokeEconomy: 'economy', controlChecks: 'keyboard',
    combatItemsCheck: 'keyboard', turnedCheck: 'keyboard', phoneFightCheck: 'phone', expeditionLayoutCheck: 'keyboard', portraitControlsCheck: 'keyboard' },
};
/* First matching rule wins. [pattern, suites or parts of them it needs]. [] = check only. */
const RULES = [
  /* balance numbers only: fights, week economy, locations; the rest is caught by the one --full run before a push */
  [/^js\/data-tuning\.js$/, ['campaign', 'location', 'economy']],
  [/^js\/(core|i18n|state|skills|init|ui[\w-]*|data[\w-]*)\.js$|^dev\/dev-(clock|core|smoke|fixtures)\.js$|^tools\/smoke\.mjs$|^index\.html$/, ALL],
  [/^dev\/dev-checks\.js$/, ['location', 'control', 'save', 'economy']],
  [/^dev\/dev-skills\.js$/, ['skills']],
  [/^dev\/dev-foes\.js$/, ['foes']],
  [/^dev\/dev-motion\.js$/, ['motion']],
  [/^dev\/dev-errand\.js$/, ['errand']],
  [/^dev\/dev-wager\.js$/, ['wager']],
  [/^dev\/dev-keeps\.js$/, ['save']],
  [/^dev\/dev-looks\.js$/, ['village', 'location', 'exterior', 'phone']],
  [/^dev\/dev-same\.js$/, ['village', 'exterior', 'skills']],
  [/^dev\/dev-road\.js$/, ['ways']],
  [/^dev\/dev-people\.js$/, ['people']],
  [/^dev\/dev-(works|archive)\.js$/, ['economy']],
  [/^dev\/dev-visits\.js$/, ['visit']],
  [/^dev\/dev-replay\.js$/, ['replay']],
  [/^dev\/dev-perf\.js$/, ['perf']],
  [/^tools\/browser\.mjs$/, ['perf', 'economy']],
  [/^dev\/dev-mine\.js$|^js\/scene-(interior|props)-mine[\w-]*\.js$/, ['mine', 'errand']],
  [/^js\/(data-prisons|scene-interior-prison|scene-freed)\.js$/, ['location', 'errand', 'village']],
  [/^js\/expedition-summary\.js$/, ['location', 'errand', 'village', 'exterior', 'mine', 'summit']],
  [/^dev\/dev-summit\.js$|^js\/scene-(interior|props)-summit[\w-]*\.js$/, ['summit', 'errand']],
  [/^js\/(record|record-store|replay|replay-mini)\.js$/, ['campaign', 'control', 'economy', 'save']],
  [/^js\/skill-show\.js$/, ['replay']],
  [/^(assets\/fig\/|tools\/figheads)/, ['village', 'ahead', 'combat']],
  [/^js\/village-ready\.js$/, ['village', 'campaign', 'perf']],
  [/^js\/(archive|village[\w-]*|hub[\w-]*)\.js$|^css\/village\.css$|^assets\/v-/, ['village', 'economy', 'visit', 'perf']],
  [/^js\/zoom\.js$/, ['village', 'exterior', 'combat', 'keyboard', 'economy']],
  [/^js\/embark(-drag|-party)?\.js$/, ['campaign', 'road']],
  [/^js\/(expedition-errand|scene-errand)\.js$/, ['errand']],
  [/^js\/(expedition-(exterior|camp|paths|people|map-land|dark|gate|curio|walk|finish|map|map-plan|wager)|locations|scene-exterior[\w-]*|scene-land|scene-camp-gather)\.js$/, ['road', 'location', 'mine', 'summit', 'perf', 'legs']],
  [/^js\/expedition-summit\.js$/, ['summit', 'campaign', 'location']],
  [/^js\/(combat[\w-]*|scene-omens|expedition|expedition-input)\.js$/, ['campaign', 'control', 'mine', 'summit']],
  [/^js\/scene-interior[\w-]*\.js$/, ['campaign', 'control', 'errand', 'mine', 'summit', 'perf']],
  [/^js\/scene-fx-(draw|shots|aura)\.js$/, ['perf', 'campaign', 'mine', 'summit']],
  [/^js\/scene-(press|paint|poses|footwork|sprites|figures)[\w-]*\.js$/, ['perf', 'campaign', 'road', 'errand', 'control']],
  [/^js\/(pictures|scene-(still|sheet|ahead|bg|bg-fx|quality|render|plates|passes|fx|lantern-art))\.js$/,
    ['perf', 'campaign', 'road', 'errand', 'mine', 'legs']],
  [/^js\/(scene|data)-ink\.js$|^js\/scene-signpost-ink\.js$|^assets\/ink-/, ['road', 'errand', 'mine', 'summit', 'campaign', 'perf']],
  [/^js\/scene-ways\.js$/, ['campaign', 'road', 'location', 'control', 'errand', 'mine', 'summit']],
  [/^js\/scene-[\w-]*\.js$/, ['campaign', 'road', 'errand']],
  [/^css\/(base|expedition|fonts)\.css$/, ['control']],
  [/^js\/dev-(stats|sound)\.js$/, ['perf']],
  [/^js\/dev-(menu|levels|stage)\.js$/, ['location', 'exterior']],
  [/^js\/(audio[\w-]*)\.js$|^assets\/|^docs\/|^dev\/|^tools\/|^sw\.js$|^[\w.-]+\.(md|json|webmanifest|ya?ml)$|^\./, []],
];

/* Files the balance simulator (tools/sim.mjs) loads or is: a change runs its selftest (~1 s), so a game edit that breaks the vm
   loader (a new DOM call in a logic file, a renamed function) is caught here. Its file list: FILES in tools/sim/engine.mjs. */
const SIM_RE = new RegExp('^js/(core|i18n|data[\\w-]*|state|skills|skill-show|locations|archive|record|replay|hub|hub-roster|hub-town|hub-works|village-state|village-job|village-visit|village-visit-cause|village-growth|embark|embark-party'
  + '|expedition[\\w-]*|combat[\\w-]*)\\.js$|^tools/(sim|balance)');
const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = (n, d) => (args.find(a => a.startsWith(n + '=')) || '').slice(n.length + 1) || d;
const forced = args.filter(a => ALL.includes(a) || PARTS.includes(a) || a === 'phone');
const base = opt('--base', 'HEAD');
const jobs = Math.max(1, +opt('--jobs', Math.min(4, cpus().length)));

const git = a => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
const changed = [...new Set([...git(['diff', '--name-only', base]), ...git(['ls-files', '-o', '--exclude-standard'])])];

/** The parts whose test functions hold every changed line of file f ('phone' too for a step named 'upright phone'), or null: something else
    changed as well, so the file's rule decides. */
function testParts(f) {
  const map = TESTS[f]; if (!map || !existsSync(join(ROOT, f))) return null;
  const lines = readFileSync(join(ROOT, f), 'utf8').split('\n'), out = new Set();
  const hunks = git(['diff', '-U0', base, '--', f]).map(l => /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(l)).filter(Boolean);
  if (!hunks.length) return null;
  for (const [, at, n] of hunks) for (let i = +at - 1, end = i + Math.max(1, +(n ?? 1)); i < end; i++) {
    let j = i, step = ''; const head = /^  (?:async )?function (\w+)/;
    while (j >= 0 && !head.test(lines[j]) && !(j < i && lines[j] === '  }')) { if (!step && /^    await step\(/.test(lines[j])) step = lines[j]; j--; }
    const name = j >= 0 && (head.exec(lines[j]) || [])[1]; if (!name || !map[name]) return null;
    out.add(map[name]); if (step.includes('upright phone')) out.add('phone'); }
  return [...out];
}

const suites = new Set(forced), notes = [];
let needTypes = false;
for (const f of changed) {
  if (/^(js|dev)\/.*\.(js|ts)$|^tsconfig\.json$/.test(f)) needTypes = true;
  const rule = RULES.find(([re]) => re.test(f));
  const parts = testParts(f);
  if (parts) parts.forEach(s => suites.add(s));
  else if (rule) rule[1].forEach(s => suites.add(s));
  else if (f.startsWith('js/')) { ALL.forEach(s => suites.add(s)); notes.push(`unmapped ${f}: running every suite (add it to RULES in tools/verify.mjs)`); }
}
if (flag('--full')) ALL.forEach(s => suites.add(s));
const wanted = PARTS.filter(p => suites.has(p) || ALL.some(s => suites.has(s) && partsOf(s).includes(p)));

const tasks = [];
/** The installed TypeScript: of this checkout, or of the one a git worktree was made from (npx would fetch another version there). */
const tsc = [ROOT, join(resolve(ROOT, git(['rev-parse', '--git-common-dir'])[0]), '..')].map(d => join(d, 'node_modules/typescript/bin/tsc')).find(existsSync);
if (needTypes && !flag('--no-types')) tasks.push({ name: 'types', ...(tsc ? { cmd: process.execPath, argv: [tsc, '-p', 'tsconfig.json'] }
  : { cmd: 'npx', argv: ['tsc', '-p', 'tsconfig.json'], shell: true }) });
tasks.push({ name: 'check', cmd: process.execPath, argv: ['tools/check.mjs'] });
if (changed.some(f => SIM_RE.test(f)) || flag('--full'))
  tasks.push({ name: 'sim', cmd: process.execPath, argv: ['tools/sim.mjs', 'selftest'] }, { name: 'balance', cmd: process.execPath, argv: ['tools/balance.mjs'] });
for (const part of wanted) tasks.push({ name: 'smoke ' + (!ALL.includes(part) ? ALL.find(s => partsOf(s).includes(part)) + ' ' : '') + part,
  cmd: process.execPath, argv: ['tools/smoke.mjs', part], smoke: true });
if (['phone', 'road', 'visit', 'perf'].some(s => suites.has(s))) tasks.push({ name: 'smoke phone', cmd: process.execPath, argv: ['tools/smoke.mjs', 'upright phone', '--phone'], smoke: true });

const rank = t => { const i = LONG.findIndex(n => t.name.endsWith(n)); return t.smoke ? (i < 0 ? LONG.length : i) : -1; };
tasks.sort((a, b) => rank(a) - rank(b));

const plan = `${changed.length} changed file(s) -> ${wanted.length ? 'smoke ' + wanted.join(', ') : 'no smoke needed'}`;
console.log('verify: ' + plan + (needTypes ? '' : ' (types skipped)'));
notes.forEach(n => console.log('  note: ' + n));
if (flag('--dry')) { console.log(tasks.map(t => '  would run ' + t.name).join('\n')); process.exit(0); }

const run = t => new Promise(res => {
  const t0 = Date.now(); let out = '';
  const p = spawn(t.cmd, t.argv, { cwd: ROOT, shell: !!t.shell, stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { if (!t.smoke) out += d; });
  p.on('close', code => {
    const secs = ((Date.now() - t0) / 1000).toFixed(1) + 's';
    const m = /SMOKE PASS (\d+\/\d+)/.exec(out);
    const ok = code === 0 && (!t.smoke || !!m);
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${t.name}${m ? ' ' + m[1] : ''} (${secs})`);
    res({ t, ok, out });
  });
});

const t0 = Date.now(), queue = [...tasks], results = [];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  for (let t; (t = queue.shift());) results.push(await run(t));
}));
const bad = results.filter(r => !r.ok);
for (const r of bad) console.log(`\n--- ${r.t.name} ---\n` + r.out.trim().split('\n').slice(0, 40).join('\n'));
console.log(`verify: ${bad.length ? 'FAIL (' + bad.map(b => b.t.name).join(', ') + ')' : 'OK'} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(bad.length ? 1 : 0);
