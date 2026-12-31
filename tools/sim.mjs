#!/usr/bin/env node
/* Deterministic balance simulator: the REAL game rules in a Node vm (tools/sim/engine.mjs), played by a stated bot.
   Same command = same numbers (seeded). Docs: docs/BALANCE-TOOLS.md.
   Usage:
     npm run sim -- fights   [--camps=5,10,15,20] [--missions=long,boss] [--best=N,..] [--party=L4g5s5,..] [--n=50] [--threat=2]
                             [--hp=100] [--stress=0] [--torch=60] [--classes=knight,warden,hunter,cantor] [--bot=smart|naive] [--seed=1] [--set=path=v,..]
     npm run sim -- runs     [--party=..] [--from=0,10] [--n=40] [--boards=fight|dodge] [--curios=skip|take] [--hp=50] [--stress=80]
                             [--maxCamps=40] [--pack=food:4,oil:6,...] [--detail]
     npm run sim -- campaign [--weeks=60] [--every=1] [--build=coach,shop,..] [--ups=smith,guild,..] [--roster=8] [--reserve=150]
                             [--broker=800] [--fit=Comfortable|Fair|Hard] [--from=push|par|fit|best|best-N|N] [--par=.65] [--boards=..] [--hp=..] [--stress=..]
                             [--vs="a.b=1;c.d=2"] [--seeds=1]   (variants side by side: one milestone row each, median over seeds)
     npm run sim -- fun      [--seeds=8] [--weeks=60] [--players=careless,strong] [--vs="name:a.b=1;name2:c.d=2"]   (easy / close / lost fights, repeats, bosses
                             up to Krakonoš's fall, for a careless and a strong player)
     npm run sim -- report   [--seeds=40] [--weeks=80] [--out=file.md]   (measures the whole game again into docs/BALANCE-DATA.md)
     npm run sim -- selftest (fights, runs and 4 campaign weeks once, the same fights twice: identical, 60 recorded fights played again; used by npm run verify)
   Common flags: --seed (default 1), --bot (default smart), --set=a.b=1,c.d=2 (TUNE overrides, JSON values), --classes. */
import { parseFlags, list } from './sim/util.mjs';
import { parseSets } from './sim/engine.mjs';
import { parseParty, DEFAULT_CLASSES } from './sim/party.mjs';
import { BOTS } from './sim/fight.mjs';

const f = parseFlags(process.argv.slice(2)), cmd = f._[0];
const { parseCan } = await import('./sim/player.mjs');
const common = { can: parseCan(f.can, cmd === 'campaign' ? 'player' : 'none'), seed: +(f.seed ?? 1), bot: f.bot === true || !f.bot ? 'smart' : f.bot, set: parseSets(f.set === true ? '' : f.set),
  setText: f.set === true ? '' : f.set || '', classes: list(f.classes, DEFAULT_CLASSES) };
if (!BOTS.includes(common.bot)) { console.log(`--bot must be one of ${BOTS.join(', ')}`); process.exit(1); }

function print(res, t0) {
  console.log(res.head);
  console.log(res.table(res.cols, res.rows));
  console.log('\ncolumns:\n' + res.defs.map(d => '  ' + d).join('\n'));
  if (res.extra) console.log(res.extra);
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

const t0 = Date.now();
if (cmd === 'fights') {
  const { runFights } = await import('./sim/fights.mjs');
  const missions = list(f.missions, []), camps = list(f.camps, missions.length ? [] : ['5', '10', '15', '20']).map(Number);
  print(await runFights({ ...common, camps, missions, best: list(f.best, ['0']).map(Number),
    parties: list(f.party, ['L2g2s1', 'L3g3s2', 'L4g4s4', 'L4g5s5']).map(parseParty), n: +(f.n ?? 50),
    threat: +(f.threat ?? 2), hp: f.hp !== undefined ? +f.hp : undefined, stress: +(f.stress ?? 0), torch: f.torch !== undefined ? +f.torch : undefined }), t0);
} else if (cmd === 'runs') {
  const { runRuns } = await import('./sim/runs.mjs');
  const pol = {}; for (const k of ['boards', 'curios', 'press']) if (typeof f[k] === 'string') pol[k] = f[k];
  for (const k of ['hp', 'feed', 'stress', 'maxCamps', 'oilAt', 'oilCamp']) if (f[k] !== undefined) pol[k] = +f[k];
  if (f.flee !== undefined) pol.flee = f.flee === 'avoid' ? 'avoid' : f.flee !== '0' && f.flee !== 'false';
  if (f.flare !== undefined) pol.flare = f.flare !== '0' && f.flare !== 'false';
  const pack = Object.fromEntries(list(f.pack, ['food:4', 'oil:6', 'bandage:2', 'antivenom:2', 'key:1', 'shovel:2']).map(x => x.split(':'))
    .map(([k, v]) => [k, +v]));
  print(await runRuns({ ...common, policy: pol, pack, detail: !!f.detail, from: list(f.from, ['0']).map(Number),
    parties: list(f.party, ['L2g2s1', 'L3g3s2', 'L4g4s4', 'L4g5s5']).map(parseParty), n: +(f.n ?? 40) }), t0);
} else if (cmd === 'campaign') {
  const { runCampaign } = await import('./sim/campaign.mjs');
  const pol = { can: common.can }, road = {};
  for (const k of ['build', 'ups', 'works']) if (typeof f[k] === 'string') pol[k] = f[k].split(',').filter(x => x && x !== 'none');
  for (const k of ['roster', 'reserve', 'broker', 'retry', 'par']) if (f[k] !== undefined) pol[k] = +f[k];
  for (const k of ['fit', 'bossFit', 'from']) if (typeof f[k] === 'string') pol[k] = f[k];
  if (f.home !== undefined) pol.home = f.home !== '0' && f.home !== 'false';
  if (f.visits !== undefined) pol.visits = f.visits !== '0' && f.visits !== 'false';
  if (f.rot !== undefined) pol.rot = f.rot !== '0' && f.rot !== 'false';
  if (f.healer !== undefined) pol.healer = f.healer !== '0' && f.healer !== 'false';
  if (typeof f.boards === 'string') road.boards = f.boards;
  for (const k of ['hp', 'feed', 'stress', 'oilAt', 'oilCamp']) if (f[k] !== undefined) road[k] = +f[k];
  if (typeof f.press === 'string') road.press = f.press;
  if (f.flare !== undefined) road.flare = f.flare !== '0' && f.flare !== 'false';
  if (f.flee === 'judge') pol.judge = true; if (f.sloppy !== undefined) pol.sloppy = +f.sloppy;
  if (f.flee !== undefined) road.flee = f.flee === 'avoid' ? 'avoid' : f.flee !== '0' && f.flee !== 'false';
  print(await runCampaign({ ...common, policy: pol, road, weeks: +(f.weeks ?? 60), every: +(f.every ?? 1), seeds: +(f.seeds ?? 1),
    vs: typeof f.vs === 'string' ? f.vs : '' }), t0);
} else if (cmd === 'fun') {
  const { runFun } = await import('./sim/fun.mjs');
  await runFun({ seeds: +(f.seeds ?? 8), weeks: +(f.weeks ?? 60), seed: +(f.seed ?? 11001), set: common.set, vs: typeof f.vs === 'string' ? f.vs : '',
    players: list(f.players, ['careless', 'strong']) });
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)}s)`); process.exit(0);
} else if (cmd === 'replays') { // recorded fights played again must run as written (docs/SUBSYSTEMS.md, "Recorded fights")
  if (f.shows) { const { runShows } = await import('./sim/replays.mjs'), s = await runShows(common.seed); console.log(s.text + '\n' + (s.bad.length ? 'BAD ' + s.bad.join('\n ') : 'all previews play')); process.exit(s.bad.length ? 1 : 0); }
  const { runReplays } = await import('./sim/replays.mjs'), r = await runReplays({ ...common, out: typeof f.out === 'string' ? f.out : '', n: +(f.n ?? 300), reload: +(f.reload ?? 0) });
  console.log(r.text + `\n(${((Date.now() - t0) / 1000).toFixed(1)}s)`); if (r.bad.length) process.exit(1);
} else if (cmd === 'report') { // refresh the measured tables of docs/BALANCE-DATA.md (~3 min on 4 cores)
  const { writeReport } = await import('./sim/report.mjs');
  await writeReport({ seeds: +(f.seeds ?? 40), weeks: +(f.weeks ?? 80), seed: common.seed, set: common.set, out: typeof f.out === 'string' ? f.out : '' });
  console.log(`(${((Date.now() - t0) / 1000).toFixed(0)}s)`);
} else if (cmd === 'selftest') { // npm run verify runs this when game logic or the simulator changes (~1 s)
  const { runFights } = await import('./sim/fights.mjs'), { runRuns } = await import('./sim/runs.mjs');
  const { runCampaign } = await import('./sim/campaign.mjs');
  const party = [parseParty('L3g3s2')], fa = { ...common, camps: [5], missions: ['boss'], best: [5], parties: party, n: 3, threat: 2 };
  const a = await runFights(fa), b = await runFights(fa);
  const r = await runRuns({ ...common, policy: { oilAt: 95, oilCamp: 95, flee: 'avoid' }, pack: { food: 4, oil: 6 }, from: [0], parties: party, n: 2 });
  const c = await runCampaign({ ...common, policy: {}, road: {}, weeks: 4, every: 1, seeds: 1, vs: '' });
  const { runReplays, runShows } = await import('./sim/replays.mjs'), sh = await runShows(common.seed);
  if (sh.bad.length) { console.log('sim selftest FAIL: previews of skills (npm run sim -- replays --shows)\n' + sh.bad.join('\n')); process.exit(1); }
  const rp = await runReplays({ ...common, n: 60, reload: .1 });
  if (rp.bad.length) { console.log('sim selftest FAIL: recorded fights do not play as written (npm run sim -- replays)\n' + rp.text); process.exit(1); }
  const same = JSON.stringify(a.rows) === JSON.stringify(b.rows);
  if (!same || a.rows.length !== 2 || r.rows.length !== 1 || c.rows.length !== 4) {
    console.log('sim selftest FAIL', { same, fights: a.rows.length, runs: r.rows.length, weeks: c.rows.length }); process.exit(1); }
  console.log(`sim selftest OK (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
} else {
  console.log('usage: npm run sim -- fights|runs|campaign|fun|replays|report [flags]   (docs/BALANCE-TOOLS.md)');
  process.exit(cmd ? 1 : 0);
}
