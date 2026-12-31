/* `npm run sim -- fun`: how the fights feel from the first week to the fall of Krakonoš, for two players: careless (three turns in ten
   at random, a cautious start camp, no worksites) and strong. Both judge a fight before they run from it.
   easy = won for under 10 % of the party's HP and nobody at Death's Door; close = won with a hero at Death's Door or over 45 % lost;
   lost = lost or fled; repeat = the same skill as this hero's turn before; knight = share of his most used skill; foes = kinds met.
   "last" = only the weeks between Perkmistr and Krakonoš. The careless player needs 30+ campaigns: 8-10 swing by half (docs/DESIGN-FOES.md). */
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { oneCampaign, POLICY } from './campaign.mjs';
import { ROAD_DEFAULTS } from './road.mjs';
import { parseCan } from './player.mjs';
import { parseSets } from './engine.mjs';

const PLAYERS = { careless: { par: 0.55, works: [], sloppy: 0.3 }, strong: { par: 0.6 }, sly: { par: 0.6 } }; // sly = strong, and dodges fights to win a wager

if (!isMainThread) parentPort.on('message', async j => {
  const c = await oneCampaign({ weeks: j.weeks, every: 1e9, bot: 'smart', record: true },
    { ...POLICY, ...PLAYERS[j.player], judge: true, can: parseCan('player') }, { ...ROAD_DEFAULTS, dodge: j.player === 'sly' }, j.set, j.seed);
  parentPort.postMessage({ i: j.i, r: { hist: c.hist, fights: c.fights, wagers: c.wagers } }); });

const med = v => (v.length ? [...v].sort((a, b) => a - b)[(v.length - 1) >> 1] : '-');
const pct = (a, b) => (b ? Math.round(100 * a / b) + '%' : '-');
const won = (c, id) => (c.hist.find(h => h.trip === id + ' win') || {}).wk;

/** One line about the fights of campaigns G between two weeks (functions of the campaign). */
function fightsLine(G, from, to) {
  const inside = c => c.fights.filter(f => f.week > from(c) && f.week <= to(c)), F = G.flatMap(inside), n = F.length, knight = {}, kinds = {};
  let same = 0, pairs = 0;
  for (const f of F) { const before = {};
    for (const k in f.kinds) kinds[k] = (kinds[k] || 0) + f.kinds[k];
    for (const [cls, id, key, slip] of f.turns) { if (slip) continue;
      if (cls === 'knight') knight[key] = (knight[key] || 0) + 1;
      if (before[id]) { pairs++; same += +(before[id] === key); } before[id] = key; } }
  const ks = Object.values(knight), shadows = Object.values(kinds).reduce((a, b) => a + b, 0);
  return `fights ${Math.round(n / G.length)}  easy ${pct(F.filter(f => f.win && f.lost < 0.1 && !f.dd).length, n)}`
    + `  close ${pct(F.filter(f => f.win && (f.dd || f.lost > 0.45)).length, n)}  lost ${pct(F.filter(f => !f.win).length, n)}  repeat ${pct(same, pairs)}`
    + `  knight ${pct(Math.max(0, ...ks), ks.reduce((a, b) => a + b, 0))}  foes ${med(G.map(c => new Set(inside(c).flatMap(f => f.foes)).size))}`
    + `  shadows/fight ${(shadows / n).toFixed(1)} (${Object.entries(kinds).map(([k, v]) => k + ' ' + pct(v, shadows)).join(', ')})`
    + `  opened/fight ${(F.reduce((a, f) => a + f.opened, 0) / n).toFixed(2)}`;
}

/** Print the comparison. vs = "name:path=v,..;name2:.." (variants on top of --set), or '' = the game as it is. */
export async function runFun({ seeds, seed, set, vs, players, weeks }) {
  const variants = (vs || 'the game:').split(';').map(v => { const i = v.indexOf(':'); return [v.slice(0, i), { ...set, ...parseSets(v.slice(i + 1)) }]; });
  const jobs = variants.flatMap(([, s]) => players.flatMap(player => Array.from({ length: seeds }, (_, i) => ({ player, weeks, set: s, seed: seed + i })))), out = [];
  await new Promise((ok, bad) => { let next = 0, left = jobs.length;
    for (let k = 0; k < Math.min(jobs.length, cpus().length); k++) { const w = new Worker(fileURLToPath(import.meta.url));
      const go = () => (next < jobs.length ? w.postMessage({ i: next, ...jobs[next++] }) : w.terminate());
      w.on('message', m => { out[m.i] = m.r; go(); if (!--left) ok(); }); w.on('error', bad); go(); } });
  variants.forEach(([name], v) => players.forEach((player, p) => {
    const at = (v * players.length + p) * seeds, G = out.slice(at, at + seeds), end = c => won(c, 'krakonos') || weeks, mid = c => won(c, 'perkmistr') || weeks;
    const boss = (id, label) => { const w = G.map(c => won(c, id)).filter(Boolean); return `${label} week ${med(w)} (${w.length}/${seeds})`; };
    const until = f => med(G.map(c => c.hist.filter(h => h.wk <= end(c)).reduce((a, h) => a + f(h), 0)));
    console.log(`${name} | ${player}: ${boss('boss', 'Steward')}  ${boss('perkmistr', 'Perkmistr')}  ${boss('krakonos', 'Krakonoš')}  heroes lost ${until(h => h.dead)}`);
    console.log('   all   ' + fightsLine(G, () => 0, end)); console.log('   last  ' + fightsLine(G, mid, end));
    const W = G.flatMap(c => c.wagers.filter(x => x.week <= end(c))), one = (V, n) => `${n} ${V.length ? `${pct(V.filter(x => x.end === 'won').length, V.length)} of ${V.length}` : '-'}`;
    console.log(`   wagers a campaign ${(W.length / seeds).toFixed(1)}  won: ${one(W, 'all')}, ${['quick', 'hard', 'whole'].map(k => one(W.filter(x => x.kind === k), k)).join(', ')}`
      + `  gold a campaign ${Math.round(W.reduce((a, x) => a + (x.end === 'won' ? x.stake : -x.stake), 0) / seeds)}`); }));
}
