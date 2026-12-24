#!/usr/bin/env node
/* Change-aware verification: the one command to run after an edit (replaces "run the whole smoke suite").
   Looks at what git says changed (working tree + staged + untracked, vs --base, default HEAD), then runs in parallel:
     - tsc (only if a js/dev/ts file changed), tools/check.mjs (always, ~0.5 s)
     - only the smoke suites that cover the changed files (map: RULES below). Nothing for docs / art / audio.
     - the speed limits of the scenes a change can slow down (map: PERF_RULES below; `npm run perf`)
     - the balance simulator's selftest (`npm run sim -- selftest`, ~1 s) when a file it loads changes (SIM_RE below)
   Usage: npm run verify [-- [--full] [--dry] [--base=<ref>] [--jobs=N] [--no-types] [suite ...]]
     --full      every smoke suite instead of the changed-file map: at most once, before a push (when: CLAUDE.md, workflow 4)
     --dry       print the plan, run nothing
     suite ...   force these suites on top (campaign road village location control errand mine save economy visit)
   Output: one line per task, then "verify: OK" or the failing output. Exit 0 = pass. */
import { spawn, execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = ['campaign', 'road', 'village', 'location', 'control', 'errand', 'mine', 'summit', 'save', 'economy', 'visit'];
/* smoke.mjs matches tags by substring, so 'campaign' would also pull in the 'camp' (road) suite: use a tag unique to the suite. */
const FILTER = { campaign: 'combat' };
/* First matching rule wins. [pattern, suites it needs]. [] = check only. */
const RULES = [
  /* balance numbers only: fights, week economy, locations; the rest is caught by the one --full run before a push */
  [/^js\/data-tuning\.js$/, ['campaign', 'location', 'economy']],
  [/^js\/(core|i18n|state|skills|init|ui[\w-]*|data[\w-]*)\.js$|^dev\/dev-(core|smoke|fixtures)\.js$|^tools\/smoke\.mjs$|^index\.html$/, ALL],
  [/^dev\/dev-checks\.js$/, ['location', 'control', 'save', 'economy']],
  [/^dev\/dev-(skills|foes)\.js$/, ['control']],
  [/^dev\/dev-errand\.js$/, ['errand']],
  [/^dev\/dev-wager\.js$/, ['road']],
  [/^dev\/dev-works\.js$/, ['economy']],
  [/^dev\/dev-visits\.js$/, ['visit']],
  [/^dev\/dev-mine\.js$|^js\/scene-(interior|props)-mine[\w-]*\.js$/, ['mine', 'errand']],
  [/^dev\/dev-summit\.js$|^js\/scene-(interior|props)-summit[\w-]*\.js$/, ['summit', 'errand']],
  [/^js\/(village[\w-]*|hub[\w-]*)\.js$|^css\/village\.css$|^assets\/v-/, ['village', 'economy', 'visit']],
  [/^js\/embark(-drag)?\.js$/, ['campaign', 'road']],
  [/^js\/(expedition-errand|scene-errand)\.js$/, ['errand']],
  [/^js\/(expedition-(exterior|camp|dark|gate|curio|walk|finish|map|wager)|locations|scene-exterior[\w-]*)\.js$/, ['road', 'location', 'mine', 'summit']],
  [/^js\/expedition-summit\.js$/, ['summit', 'campaign', 'location']],
  [/^js\/(combat[\w-]*|scene-omens|expedition|expedition-input)\.js$/, ['campaign', 'control', 'mine', 'summit']],
  [/^js\/scene-interior[\w-]*\.js$/, ['campaign', 'control', 'errand', 'mine', 'summit']],
  [/^js\/scene-fx-draw\.js$/, ['campaign', 'mine', 'summit']],
  [/^js\/scene-ways\.js$/, ['campaign', 'road', 'location', 'control', 'errand', 'mine', 'summit']],
  [/^js\/scene-[\w-]*\.js$/, ['campaign', 'road', 'errand']],
  [/^css\/(base|expedition|fonts)\.css$/, ['control']],
  [/^js\/(audio|dev-menu)\.js$|^assets\/|^docs\/|^dev\/|^tools\/|^[\w.-]+\.(md|json|ya?ml)$|^\./, []],
];

/* Files the balance simulator (tools/sim.mjs) loads or is: a change runs its selftest (~1 s), so a game edit that breaks the vm
   loader (a new DOM call in a logic file, a renamed function) is caught here. Its file list: FILES in tools/sim/engine.mjs. */
const SIM_RE = new RegExp('^js/(core|i18n|data[\\w-]*|state|skills|locations|hub|hub-roster|hub-town|hub-works|village-state|village-job|village-visit|village-growth|embark'
  + '|expedition[\\w-]*|combat[\\w-]*)\\.js$|^tools/sim');
/* What a change can slow down: these scenes are counted and held to the limits in tools/perf.mjs (~3 s a scene). First match wins. */
const PAGES = ['title', 'newGame', 'village', 'embark'], ROAD = ['roadStand', 'roadWalk', 'roadStorm', 'camp', 'roadFight', 'fightStart'];
const HOUSE = ['estate', 'estateWalk', 'roomFight', 'fight', 'mine', 'mineWalk', 'summit', 'summitWalk'];
const PERF_RULES = [[/^js\/(village|hub|embark|title)[\w-]*\.js$|^css\//, PAGES], [/^js\/scene-exterior[\w-]*\.js$|^js\/scene-camp-art\.js$/, ROAD],
  [/^js\/scene-interior[\w-]*\.js$|^js\/scene-props[\w-]*\.js$/, HOUSE], [/^js\/scene-[\w-]*\.js$/, [...ROAD, ...HOUSE]],
  [/^js\/expedition-(walk|exterior)\.js$/, ['roadWalk', 'estateWalk', 'mineWalk', 'summitWalk']],
  [/^tools\/perf|^index\.html$/, [...PAGES, ...ROAD, ...HOUSE]]];
const args = process.argv.slice(2);
const flag = n => args.includes(n);
const opt = (n, d) => (args.find(a => a.startsWith(n + '=')) || '').slice(n.length + 1) || d;
const forced = args.filter(a => ALL.includes(a));
const base = opt('--base', 'HEAD');
const jobs = Math.max(1, +opt('--jobs', Math.min(4, Math.ceil(cpus().length / 2))));

const git = a => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
const changed = [...new Set([...git(['diff', '--name-only', base]), ...git(['ls-files', '-o', '--exclude-standard'])])];

const suites = new Set(forced), notes = [];
let needTypes = false;
for (const f of changed) {
  if (/^(js|dev)\/.*\.(js|ts)$|^tsconfig\.json$/.test(f)) needTypes = true;
  const rule = RULES.find(([re]) => re.test(f));
  if (rule) rule[1].forEach(s => suites.add(s));
  else if (f.startsWith('js/')) { ALL.forEach(s => suites.add(s)); notes.push(`unmapped ${f}: running every suite (add it to RULES in tools/verify.mjs)`); }
}
if (flag('--full')) ALL.forEach(s => suites.add(s));
const wanted = ALL.filter(s => suites.has(s));

const tasks = [];
if (needTypes && !flag('--no-types')) tasks.push({ name: 'types', cmd: 'npx', argv: ['tsc', '-p', 'tsconfig.json'], shell: true });
tasks.push({ name: 'check', cmd: process.execPath, argv: ['tools/check.mjs'] });
if (changed.some(f => SIM_RE.test(f)) || flag('--full'))
  tasks.push({ name: 'sim', cmd: process.execPath, argv: ['tools/sim.mjs', 'selftest'] });
for (const s of wanted) tasks.push({ name: 'smoke ' + s, cmd: process.execPath, argv: ['tools/smoke.mjs', FILTER[s] || s], smoke: true });
if (wanted.includes('road') || wanted.includes('visit')) tasks.push({ name: 'smoke phone', cmd: process.execPath, argv: ['tools/smoke.mjs', 'upright phone', '--phone'], smoke: true });

const slow = new Set(flag('--full') ? [...PAGES, ...ROAD, ...HOUSE] : []);
for (const f of changed) (PERF_RULES.find(([re]) => re.test(f)) || [0, []])[1].forEach(x => slow.add(x));
if (slow.size) tasks.push({ name: `perf (${slow.size} scenes)`, cmd: process.execPath, argv: ['tools/perf.mjs', ...slow, '--jobs=2'] });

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
