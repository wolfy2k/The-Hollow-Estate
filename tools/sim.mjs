#!/usr/bin/env node
/* Deterministic balance simulator: the REAL game rules in a Node vm (tools/sim/engine.mjs), played by a stated bot.
   Same command = same numbers (seeded). Docs: docs/BALANCE-TOOLS.md.
   Usage:
     npm run sim -- fights   [--camps=5,10,15,20] [--missions=long,boss] [--best=N,..] [--party=L4g5s5,..] [--n=50] [--threat=2]
                             [--torch=60] [--classes=knight,warden,hunter,cantor] [--bot=smart|naive] [--seed=1] [--set=path=v,..]
   Common flags: --seed (default 1), --bot (default smart), --set=a.b=1,c.d=2 (TUNE overrides, JSON values), --classes. */
import { parseFlags, list } from './sim/util.mjs';
import { parseSets } from './sim/engine.mjs';
import { parseParty, DEFAULT_CLASSES } from './sim/party.mjs';
import { BOTS } from './sim/fight.mjs';

const f = parseFlags(process.argv.slice(2)), cmd = f._[0];
const common = { seed: +(f.seed ?? 1), bot: f.bot === true || !f.bot ? 'smart' : f.bot, set: parseSets(f.set === true ? '' : f.set),
  setText: f.set === true ? '' : f.set || '', classes: list(f.classes, DEFAULT_CLASSES) };
if (!BOTS.includes(common.bot)) { console.log(`--bot must be one of ${BOTS.join(', ')}`); process.exit(1); }

function print(res, t0) {
  console.log(res.head);
  console.log(res.table(res.cols, res.rows));
  console.log('\ncolumns:\n' + res.defs.map(d => '  ' + d).join('\n'));
  console.log(`(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}

const t0 = Date.now();
if (cmd === 'fights') {
  const { runFights } = await import('./sim/fights.mjs');
  const missions = list(f.missions, []), camps = list(f.camps, missions.length ? [] : ['5', '10', '15', '20']).map(Number);
  print(await runFights({ ...common, camps, missions, best: list(f.best, ['0']).map(Number),
    parties: list(f.party, ['L2g2s1', 'L3g3s2', 'L4g4s4', 'L4g5s5']).map(parseParty), n: +(f.n ?? 50),
    threat: +(f.threat ?? 2), torch: f.torch !== undefined ? +f.torch : undefined }), t0);
} else {
  console.log('usage: npm run sim -- fights|runs|campaign [flags]   (docs/BALANCE-TOOLS.md)');
  process.exit(cmd ? 1 : 0);
}
