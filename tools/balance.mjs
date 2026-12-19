#!/usr/bin/env node
/* Balance table from the REAL game code (no copied formulas): loads data-tuning, data-missions, locations and expedition-camp
   into a Node vm and prints, per best camp, each location mission's effective camp, foe HP/damage multipliers, authored gold,
   and the embark "Fit" label (`partyFit`) for a party of a stated gear tier and level.
   Usage: npm run balance -- [--best=5,10,15,20] [--gear=0,2,4] [--level=3] [--loc=manor]
   DEFINITIONS (state these whenever a number from here is quoted):
     gear tier g  = every hero has weapon = armour = g (Blacksmith upgrade levels); level L = shown hero level (1..4)
     foe HP / damage = the mission's missionScale at that best camp (a boss/captors take only TUNE.locations.bossShare of it)
     gold = authored reward x scale loot factor (missionReward); Fit = partyFit(): foe HP multiplier vs what the party can take
   It does NOT simulate fights: completion rates, deaths and economy curves need a combat simulation with a stated hero policy
   (naive vs focused/healing), a completion definition (deaths allowed or clean) and spending assumptions. */
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1].split(',') : d; };
const bests = arg('best', ['5', '10', '15', '20']).map(Number), gears = arg('gear', ['0', '2', '4']).map(Number);
const level = +arg('level', ['3'])[0], locId = arg('loc', ['manor'])[0];

const ctx = vm.createContext({ console, Math, registerFns() {}, G: { path: { best: 0 } } });
ctx.heroById = id => ctx.__party[id]; ctx.shownLevel = h => h.level + 1;
for (const f of ['data-tuning', 'data-missions', 'locations', 'expedition-camp'])
  vm.runInContext(readFileSync(join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f });
const run = code => vm.runInContext(code, ctx);
const loc = run(`LOCATIONS.find(l=>l.id==='${locId}')`);
if (!loc) { console.log('no such location: ' + locId); process.exit(1); }

const party = g => { const p = {}; for (let i = 0; i < 4; i++) p['h' + i] = { level: level - 1, weapon: g, armor: g }; return p; };
console.log(`${loc.n}: foe multipliers and Fit for a party of Level ${level}; Fit columns = gear tier ${gears.join(' / ')}`);
console.log('best  mission   camp  foeHP  foeDmg  gold  ' + gears.map(g => ('gear' + g).padEnd(18)).join(''));
for (const best of bests) for (const id of loc.missions) {
  ctx.G.path.best = best;
  const m = run(`MISSIONS.find(m=>m.id==='${id}')`), s = run(`missionScale(MISSIONS.find(m=>m.id==='${id}'))`);
  const fits = gears.map(g => { ctx.__party = party(g); const f = run(`partyFit(MISSIONS.find(m=>m.id==='${id}'),['h0','h1','h2','h3'])`);
    return (f.label + ' ' + f.ratio.toFixed(2)).padEnd(18); });
  console.log(String(best).padEnd(6) + id.padEnd(10) + String(s.camp).padEnd(6) + s.hp.toFixed(2).padEnd(7) + s.dmg.toFixed(2).padEnd(8)
    + String(run(`missionReward(MISSIONS.find(m=>m.id==='${id}'))`)).padEnd(6) + fits.join(''));
}
