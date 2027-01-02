#!/usr/bin/env node
/* Change-aware verification: the one command to run after an edit (replaces "run the whole smoke suite").
   Looks at what changed since its last green run, committed or not (none remembered: since origin/main; what is pushed counts as tested, so
   --full before a push), says who else uses the edited functions (tools/uses.mjs), then runs in parallel:
     - tsc (only if a js/dev/ts file changed), tools/check.mjs (always, ~0.5 s)
     - only the smoke suites that cover the changed files (map: RULES below). Nothing for docs, sound and most art.
     - the balance simulator's selftest (`npm run sim -- selftest`, ~1 s) and `npm run balance` when a file they load changes (SIM_RE below)
   Usage: npm run verify [-- [--full] [--dry] [--base=<ref>] [--jobs=N] [--no-types] [suite ...]]
     --base=ref  everything that differs from this commit instead
     --full      every smoke suite instead of the changed-file map: at most once, before a push (when: CLAUDE.md, workflow 4)
     --quick     types, check, the simulator and the rule steps that need no page (tools/quick.mjs): about three seconds, no browser
     --again     also the suites whose files are the same as in their last green run
     --dry       print the plan, run nothing
     suite ...   force these suites on top (campaign road village location control errand mine summit save economy visit perf), or parts
                 of them (FILTER below) or phone
   Output: one line per task, then "verify: OK" or the failing output. Exit 0 = pass. */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SLOTS } from './browser.mjs';
import { git as gitText, treeNow, usesOf } from './uses.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ALL = ['campaign', 'road', 'village', 'location', 'control', 'errand', 'mine', 'summit', 'save', 'economy', 'visit', 'perf'];
/* The tags of a suite's parts (dev/dev-smoke.js, `suites`). */
const FILTER = { campaign: ['hub', 'combat', 'replay'], village: ['vtown', 'vlife'], road: ['exterior', 'camp', 'ways', 'people', 'wager'], control: ['keyboard', 'skills', 'foes', 'motion', 'legs'], perf: ['ahead', 'frames', 'finds'] }; // a long suite runs in its parts, side by side
/* The longest first, so that none of them is left running alone at the end (seconds: `npm run smoke -- <suite> --steps`). */
const LONG = ['phone', 'location', 'ahead', 'vtown', 'vlife', 'summit', 'combat', 'frames', 'summit', 'camp', 'economy', 'finds', 'mine', 'people', 'exterior', 'wager', 'motion', 'legs', 'foes'];
const partsOf = s => FILTER[s] || [s], PARTS = ALL.flatMap(partsOf);
/* The files that serve several suites: only the parts whose functions were edited run (testParts below). An edit anywhere else in them
   (the runner, a shared helper) falls through to RULES. */
const TESTS = {
  'dev/dev-smoke.js': { smokeCampaign: 'hub', smokeFights: 'combat', smokeRoad: 'exterior', smokeCamps: 'camp', smokeVillage: 'vtown', smokeVillageLife: 'vlife' },
  'dev/dev-checks.js': { smokeLocationsAndQuests: 'location', smokeSaves: 'save', smokeEconomy: 'economy', controlChecks: 'keyboard',
    combatItemsCheck: 'keyboard', turnedCheck: 'keyboard', phoneFightCheck: 'phone', expeditionLayoutCheck: 'keyboard', portraitControlsCheck: 'keyboard' },
  /* A fixture: the suites that start from it most. What all of them share (runFixture, buildAll) is not here, so it runs every suite. */
  'dev/dev-fixtures.js': { toVillage: ['hub', 'village', 'economy', 'visit'], jobFixture: ['village', 'economy'], moodFixture: ['village'], restFixture: ['village'],
    visitFixture: ['village', 'visit'], bookFixture: ['village', 'economy'], worksFixture: ['village', 'economy'], estateState: ['hub', 'village'],
    mineState: ['village', 'mine'], toHub: ['hub', 'village', 'location', 'economy', 'save', 'mine'], toEmbark: ['hub', 'exterior'], swapParty: ['location'],
    prisonState: ['location'], toRescue: ['location', 'save'], toExplore: ['location', 'errand', 'mine', 'summit', 'finds'], toSummary: ['hub'],
    toCombat: ['combat', 'keyboard', 'skills', 'foes', 'motion'], toExterior: ['exterior', 'camp', 'ways', 'people', 'wager', 'keyboard'],
    meetPerson: ['people'], toCurio: ['exterior'], toStash: ['exterior'] },
};
/* First matching rule wins. [pattern, suites or parts of them it needs]. [] = check only. */
const RULES = [
  /* balance numbers only: fights, week economy, locations; the rest is caught by the one --full run before a push */
  [/^js\/data-tuning\.js$/, ['campaign', 'location', 'economy']],
  /* Files used nearly everywhere: the suites that lean on them most, not all. The rest is caught by the --full run before a push. */
  [/^js\/data-prisons\.js$/, ['location', 'errand', 'village', 'save']],
  [/^js\/scene-foes-ahead\.js$/, ['exterior', 'summit', 'combat', 'people', 'frames']],
  [/^js\/data-ink\.js$/, ['road', 'errand', 'mine', 'summit', 'combat', 'finds', 'frames']],
  [/^js\/data-summit\.js$/, ['summit', 'errand', 'location', 'foes', 'finds']],
  [/^js\/data-enemies\.js$/, ['combat', 'replay', 'foes', 'skills', 'motion', 'mine', 'summit', 'people', 'location', 'economy']],
  [/^js\/data-classes\.js$/, ['hub', 'combat', 'replay', 'skills', 'foes', 'motion', 'legs', 'keyboard', 'village', 'save', 'exterior']],
  [/^js\/skills\.js$/, ['hub', 'combat', 'replay', 'skills', 'foes', 'keyboard', 'village', 'save']],
  [/^js\/state\.js$/, ['hub', 'combat', 'camp', 'location', 'village', 'save', 'economy', 'visit', 'skills']],
  [/^js\/ui-modal\.js$/, ['hub', 'village', 'keyboard', 'economy', 'visit', 'people', 'wager', 'replay', 'phone']],
  [/^js\/ui-widgets\.js$/, ['hub', 'combat', 'camp', 'village', 'keyboard', 'skills', 'economy', 'visit', 'phone']],
  [/^js\/ui-toast\.js$/, ['hub', 'village', 'economy', 'visit', 'phone']],
  [/^js\/(core|i18n|init|ui|data[\w-]*)\.js$|^dev\/dev-(clock|core|smoke|fixtures)\.js$|^tools\/smoke\.mjs$|^index\.html$/, ALL],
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
  [/^js\/(scene-interior-prison|scene-freed)\.js$/, ['location', 'errand', 'village']],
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
  [/^js\/(expedition|scene)-asleep\.js$/, ['errand', 'campaign', 'mine']],
  [/^js\/(expedition-block|scene-block|scene-block-fall)\.js$/, ['exterior', 'summit', 'skills', 'errand']],
  [/^js\/(expedition|scene)-block\.js$|^assets\/ink-(slide|rubble)/, ['errand', 'exterior', 'mine', 'summit']],
  [/^js\/(expedition-(exterior|camp|paths|people|map-land|map-country|dark|gate|curio|walk|finish|map|map-plan|wager)|locations|scene-exterior[\w-]*|scene-land|scene-camp-gather)\.js$/, ['road', 'location', 'mine', 'summit', 'perf', 'legs']],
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
  [/^js\/dev-bugs\.js$/, ['save']],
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
const jobs = Math.max(1, +opt('--jobs', SLOTS));

const git = a => gitText(a).split('\n').filter(Boolean);
const gitOk = a => { try { return gitText(a).trim() || 'yes'; } catch { return ''; } };
/* What is compared: `now`, the files as they are (a git tree, so a commit in between changes nothing), with `base`: the files of the last green
   run, if it was on this line of commits and nothing was pulled or pushed since; else the last commit shared with origin/main; else HEAD. */
const KEPT = join(ROOT, '.tmp/verify-green.json'), kept = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : {};
const green = kept.parts || {}, last = kept.last, now = treeNow(), shared = gitOk(['merge-base', 'origin/main', 'HEAD']) || 'HEAD';
const since = last && last.shared === shared && gitOk(['cat-file', '-e', last.tree]) && gitOk(['merge-base', '--is-ancestor', last.head, 'HEAD']);
const base = opt('--base', since ? last.tree : shared);
const changed = git(['diff', '--name-only', '--no-renames', base, now]);

/** The parts whose test functions hold every changed line of file f ('phone' too for a step named 'upright phone'), or null: something else
    changed as well, so the file's rule decides. */
function testParts(f) {
  const map = TESTS[f]; if (!map || !existsSync(join(ROOT, f))) return null;
  const lines = readFileSync(join(ROOT, f), 'utf8').split('\n'), out = new Set();
  const hunks = git(['diff', '-U0', base, now, '--', f]).map(l => /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(l)).filter(Boolean);
  if (!hunks.length) return null;
  for (const [, at, n] of hunks) for (let i = +at - 1, end = i + Math.max(1, +(n ?? 1)); i < end; i++) {
    let j = i, step = ''; const head = /^  (?:async )?function (\w+)/;
    while (j >= 0 && !head.test(lines[j]) && !(j < i && lines[j] === '  }')) { if (!step && /^    await step\(/.test(lines[j])) step = lines[j]; j--; }
    const name = j >= 0 && (head.exec(lines[j]) || [])[1]; if (!name || !map[name]) return null;
    [map[name]].flat().forEach(p => out.add(p)); if (step.includes('upright phone')) out.add('phone'); }
  return [...out];
}

/** Did only the list of scripts change in index.html? Then it is enough that the game boots and a road opens: a file that is missing or in the
    wrong place breaks every suite at once, and the files themselves pick their own suites. */
const scriptsOnly = f => f === 'index.html' && git(['diff', '-U0', base, now, '--', f]).filter(l => /^[-+](?![-+])/.test(l))
  .every(l => /^[-+]\s*(<script src="[^"]+"[^>]*><\/script>|<script>if\(\/\[\?&\]\(seed.*)?\s*$/.test(l));

const suites = new Set(forced), notes = [];
let needTypes = false;
for (const f of changed) {
  if (/^(js|dev)\/.*\.(js|ts)$|^tsconfig\.json$/.test(f)) needTypes = true;
  const rule = RULES.find(([re]) => re.test(f));
  const parts = testParts(f);
  if (parts) parts.forEach(s => suites.add(s));
  else if (scriptsOnly(f)) ['hub', 'exterior'].forEach(s => suites.add(s));
  else if (rule) rule[1].forEach(s => suites.add(s));
  else if (f.startsWith('js/')) { ALL.forEach(s => suites.add(s)); notes.push(`unmapped ${f}: running every suite (add it to RULES in tools/verify.mjs)`); }
}
if (flag('--full')) ALL.forEach(s => suites.add(s));
const wanted = PARTS.filter(p => suites.has(p) || ALL.some(s => suites.has(s) && partsOf(s).includes(p)));

/* What was green stays green: the suites play the same game with the same seed every time, so a part whose files are the very ones of its last
   green run has nothing new to tell. Kept in .tmp/verify-green.json: for each part the sum of the files that pick it (RULES), and, for --full,
   the sum of all files any suite looks at. --again runs them all the same. */
const blobs = tree => new Map(git(['ls-tree', '-r', tree]).map(l => { const m = /^\S+ \S+ (\S+)\t(.*)$/.exec(l) || []; return [m[2], m[1]]; }));
const picks = f => { const r = RULES.find(([re]) => re.test(f)); return r ? r[1] : f.startsWith('js/') ? ALL : []; };
const sumOf = (test, files = sums) => { const h = createHash('sha1'); for (const [f, id] of files) if (test(picks(f))) h.update(f + id); return h.digest('hex'); };
const sums = blobs(now), allSum = sumOf(p => p.length), sumFor = part => part === 'phone' ? allSum : sumOf(p => p.includes(part) || ALL.some(s => p.includes(s) && partsOf(s).includes(part)));
const known = part => !flag('--again') && (green[part] || []).includes(flag('--full') ? allSum : sumFor(part));

const tasks = [];
/** The installed TypeScript: of this checkout, or of the one a git worktree was made from (npx would fetch another version there). */
const tsc = [ROOT, join(resolve(ROOT, git(['rev-parse', '--git-common-dir'])[0]), '..')].map(d => join(d, 'node_modules/typescript/bin/tsc')).find(existsSync);
if (needTypes && !flag('--no-types')) tasks.push({ name: 'types', ...(tsc ? { cmd: process.execPath, argv: [tsc, '-p', 'tsconfig.json'] }
  : { cmd: 'npx', argv: ['tsc', '-p', 'tsconfig.json'], shell: true }) });
tasks.push({ name: 'check', cmd: process.execPath, argv: ['tools/check.mjs'] });
if (changed.some(f => SIM_RE.test(f)) || flag('--full'))
  tasks.push({ name: 'sim', cmd: process.execPath, argv: ['tools/sim.mjs', 'selftest'] }, { name: 'balance', cmd: process.execPath, argv: ['tools/balance.mjs'] });
const stays = wanted.filter(known); if (needTypes || flag('--full') || changed.some(f => f.startsWith('tools/quick'))) tasks.push({ name: 'quick', cmd: process.execPath, argv: ['tools/quick.mjs'] }); // the rule steps, without a browser
if (!flag('--quick')) for (const part of wanted.filter(p => !stays.includes(p))) tasks.push({ name: 'smoke ' + (!ALL.includes(part) ? ALL.find(s => partsOf(s).includes(part)) + ' ' : '') + part,
  cmd: process.execPath, argv: ['tools/smoke.mjs', part], smoke: true, part });
if (!flag('--quick') && ['phone', 'road', 'visit', 'perf'].some(s => suites.has(s)) && !known('phone')) tasks.push({ name: 'smoke phone', cmd: process.execPath, argv: ['tools/smoke.mjs', 'upright phone', '--phone'], smoke: true, part: 'phone' });

const rank = t => { const i = LONG.findIndex(n => t.name.endsWith(n)); return t.smoke ? (i < 0 ? LONG.length : i) : -1; };
tasks.sort((a, b) => rank(a) - rank(b));

const from = opt('--base', '') || (since ? 'the last green run' : shared === 'HEAD' ? 'the last commit' : 'origin/main');
const plan = `${changed.length} file(s) changed since ${from} -> ${wanted.length ? 'smoke ' + wanted.join(', ') : 'no smoke needed'}`;
console.log('verify: ' + plan + (needTypes ? '' : ' (types skipped)'));
if (stays.length) console.log(`  green already, files unchanged: ${stays.join(', ')} (--again runs them)`);
notes.forEach(n => console.log('  note: ' + n));
const uses = usesOf(base, now);
if (uses.length) console.log('  used elsewhere (in files you did not change; read those places):\n' + uses.map(u => '    ' + u).join('\n'));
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
/* Note what was green, unless a file was edited meanwhile: then nobody knows which state a suite saw. */
const end = treeNow(), same = sumOf(p => p.length, blobs(end)) === allSum && !git(['diff', '--name-only', now, end, '--', 'js', 'dev', 'css', 'index.html']).length;
if (same) {
  for (const { t, ok } of results) if (t.part) { const mine = [sumFor(t.part), allSum], old = (green[t.part] || []).filter(x => !mine.includes(x));
    green[t.part] = [...(ok ? mine : []), ...old].slice(0, 12); } // the last few, so a change taken back is known again
  const whole = !bad.length && !['--quick', '--no-types'].some(flag) && (!opt('--base', '') || flag('--full'));
  mkdirSync(join(ROOT, '.tmp'), { recursive: true });
  writeFileSync(KEPT, JSON.stringify({ parts: green, last: whole ? { tree: end, head: git(['rev-parse', 'HEAD'])[0], shared } : last }));
} else console.log('  note: files were edited while this ran, so it is not remembered as green: run it again');
for (const r of bad) console.log(`\n--- ${r.t.name} ---\n` + r.out.trim().split('\n').slice(0, 40).join('\n'));
console.log(`verify: ${bad.length ? 'FAIL (' + bad.map(b => b.t.name).join(', ') + ')' : 'OK'} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
process.exit(bad.length ? 1 : 0);
