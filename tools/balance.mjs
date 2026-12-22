#!/usr/bin/env node
/* Balance table from the REAL game code (no copied formulas): loads data-tuning, data-missions, locations and expedition-camp
   into a Node vm and prints, per best camp, each location mission's effective camp, foe HP/damage multipliers, authored gold,
   and the embark "Fit" label (`partyFit`) for a party of a stated gear tier and level.
   Usage: npm run balance -- [--best=5,10,15,20] [--gear=0,2,4] [--level=3] [--loc=estate]
   DEFINITIONS (state these whenever a number from here is quoted):
     gear tier g  = every hero has weapon = armour = g (Blacksmith upgrade levels); level L = shown hero level (1..4)
     foe HP / damage = the mission's missionScale at that best camp (a boss/captors take only TUNE.locations.bossShare of it)
     gold = authored reward x scale loot factor (missionReward); Fit = partyFit(): foe HP multiplier vs what the party can take
   --works: the worksite table (docs/PLAN-WORKSITES.md) from the real TUNE.works: weekly output, weeks until each stop line, both sites
   against half of one expedition's gold (DESIGN-ECONOMY.md estimates, low end), and the Tavern upkeep a worker adds.
   It does NOT simulate fights: completion rates, deaths and economy curves need a combat simulation with a stated hero policy
   (naive vs focused/healing), a completion definition (deaths allowed or clean) and spending assumptions. */
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1].split(',') : d; };
const bests = arg('best', ['5', '10', '15', '20']).map(Number), gears = arg('gear', ['0', '2', '4']).map(Number);
const level = +arg('level', ['3'])[0], locId = arg('loc', ['estate'])[0];

const ctx = vm.createContext({ console, Math, registerFns() {}, stableKeys() {}, localize() {}, Tx: s => s, Txn: (n, one, many) => (n === 1 ? one : many), G: { path: { best: 0 } } });
ctx.heroById = id => ctx.__party[id]; ctx.shownLevel = h => h.level + 1;
for (const f of ['data-tuning', 'data-enemies', 'data-missions', 'locations', 'expedition-camp'])
  vm.runInContext(readFileSync(join(ROOT, 'js', f + '.js'), 'utf8'), ctx, { filename: f });
const run = code => vm.runInContext(code, ctx);
if (process.argv.includes('--works')) { worksTable(); process.exit(0); }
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

/* ---- worksites: weekly output and weeks-to-stop from TUNE.works (the same formulas as weekYield / weekStress in js/hub-works.js) ---- */
function worksTable() {
  const T = run('TUNE.works'), R = run('TUNE.relief.tavern'), RS = run('TUNE.reliefScale'), goods = T.goods;
  const out = (id, k, lv) => { const p = T.sites[id].plans[k];
    return { gold: p.gold ? Math.round(p.gold * T.yieldMult[lv]) : 0, goods: p.goods ? goods[lv] : 0, xp: p.xp || 0, stress: Math.round(p.stress * T.stressMult[lv]) }; };
  const weeks = (stress, line) => (stress ? Math.floor(line / stress) : Infinity); // from stress 0: weeks that fit under the line
  console.log('Worksites: output per week by hero level (shown Level 1..4); "weeks" = weeks from stress 0 before the stop line ends the plan');
  console.log('site      plan   Lv  output         stress  weeks: ' + Object.entries(T.stops).map(([k, v]) => k + ' ' + v).join(' / '));
  for (const id of Object.keys(T.sites)) for (const k of Object.keys(T.sites[id].plans)) for (let lv = 0; lv < 4; lv++) {
    const o = out(id, k, lv), txt = [o.gold ? o.gold + 'g' : '', o.goods ? o.goods + ' supplies' : '', o.xp ? '+' + o.xp + ' XP' : ''].filter(Boolean).join(' + ');
    console.log(id.padEnd(10) + k.padEnd(7) + String(lv + 1).padEnd(4) + txt.padEnd(15) + ('+' + o.stress).padEnd(8)
      + Object.values(T.stops).map(l => String(weeks(o.stress, l)).padEnd(4)).join(' / ')); }
  // the best a site can earn a week (gold plans, Level 4); the lodge's supplies are not gold, so only its pelts count here
  const best = id => Math.max(...Object.keys(T.sites[id].plans).map(k => out(id, k, 3).gold));
  const bestSum = best('lodge') + best('mine'), EXP = { 3: 1800, 5: 2100, 10: 2300 }; // gold a road run brings (npm run sim -- runs, 2026-12)
  console.log(`\nBest case a week (Level 4 on the best gold plan): lodge ${best('lodge')}g, mine ${best('mine')}g, together ${bestSum}g`);
  for (const [camp, gold] of Object.entries(EXP)) {
    console.log(`  best camp ${camp}: both sites ${bestSum}g/week vs half an expedition ${gold / 2}g -> ${bestSum <= gold / 2 ? 'OK' : 'TOO RICH'}`); }
  console.log('\nTavern visit a worker may need (heals ' + R.heal + '), by best camp: price = max(min, base + perLevel x level) x min(cap, 1 + perCamp x best)');
  for (const best of [0, 5, 10, 20]) console.log(`  best ${String(best).padEnd(3)}` + [0, 1, 2, 3].map(lv => 'L' + (lv + 1) + ' '
    + Math.round(Math.max(R.min, R.base + R.perLevel * lv) * Math.min(RS.cap, 1 + RS.perCamp * best)) + 'g').join('  ')); }
