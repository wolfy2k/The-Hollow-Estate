/* `npm run sim -- runs`: how far a party walks on one road run before it should turn home, from the real road and camp rules. */
import { makeWorld } from './engine.mjs';
import { setupParty } from './party.mjs';
import { playRoad, ROAD_DEFAULTS } from './road.mjs';
import { hashSeed, pct, fx, table } from './util.mjs';

export const RUN_COLS = [
  'party   L shown level, g weapon = armour tier, s skill tier; every run starts at full HP, 0 stress, no quirks/trinkets',
  'from    start camp (0 = village edge; N = setting out from camp N, as Continue from best does)',
  'camps   camps reached beyond the start: mean / median / 90th percentile (0 = turned home or fell before the first camp)',
  'home    why the run ended: hp (a hero under --hp% after camp care), st (a hero at --stress+), death (a hero died on the',
  '        way into camp: Ride Home), fit (the next stretch reads worse than --press), flare (a Signal Flare between camps),',
  '        ret (retreat between camps: a hero died, or two heroes under 30% HP), wipe (the party fell:',
  '        everything carried lost), cap (the last camp of a run: TUNE.exterior.runCamps, or --maxCamps)',
  'fights  fights per run (crossroads + ambushes), how many were won (w) and fled (f)',
  'dead    mean heroes lost per run',
  'hp/st/light  at the end: mean HP share, highest stress, light (a wipe counts 0 HP)',
  'gold    mean gold banked per run (a wipe banks 0); crests / busts = heirlooms banked',
];

export async function runRuns(args) {
  const w = makeWorld({ seed: args.seed, set: args.set }); w.can = args.can;
  const p = { ...ROAD_DEFAULTS, ...args.policy }, rows = [], pack = args.pack;
  const perCamp = args.detail ? new Map() : null;
  for (const spec of args.parties) for (const from of args.from) {
    const recs = [];
    for (let i = 0; i < args.n; i++) {
      w.reseed(hashSeed(args.seed, 'run', spec.label, args.classes.join(), from, args.bot, i));
      const ids = setupParty(w, spec, args.classes);
      w.ctx.G.path.best = from; w.ctx.G.village.houses.shop = [0, 0]; // a standing Supplies: the pack can be packed
      const onCamp = perCamp && ((c, ctx) => { const k = spec.label + ' camp ' + c, hs = ctx.partyHeroes(),
        a = perCamp.get(k) || { n: 0, hp: 0, st: 0, light: 0, alive: 0 };
        a.n++; a.alive += hs.length; a.hp += hs.reduce((x, h) => x + h.hp / ctx.maxHp(h), 0) / Math.max(1, hs.length);
        a.st += Math.max(0, ...hs.map(h => h.stress)); a.light += ctx.EXP.torch; perCamp.set(k, a); });
      recs.push(await playRoad(w, ids, from, pack, p, args.bot, onCamp));
    }
    const camps = recs.map(r => r.camps).sort((a, b) => a - b), q = f => camps[Math.min(camps.length - 1, Math.floor(f * camps.length))];
    const why = k => recs.filter(r => r.why === k).length, m = f => recs.reduce((a, r) => a + f(r), 0) / recs.length;
    rows.push([spec.label, from, `${fx(m(r => r.camps), 1)}/${q(.5)}/${q(.9)}`,
      `hp ${why('hp')} st ${why('stress')} death ${why('death')} ret ${why('retreat')} wipe ${why('wipe')}`
        + `${why('fit') ? ' fit ' + why('fit') : ''}${why('flare') ? ' flare ' + why('flare') : ''}`
        + `${why('cap') ? ' cap ' + why('cap') : ''}${why('stale') ? ' stale ' + why('stale') : ''}`,
      `${fx(m(r => r.fights), 1)} (w ${fx(m(r => r.wins), 1)} f ${fx(m(r => r.fled), 1)})`, fx(m(r => r.dead), 2), pct(m(r => r.hpPct)),
      fx(m(r => r.stressMax), 0), fx(m(r => r.torch), 0),
      Math.round(m(r => r.gold)), `${fx(m(r => r.crests), 1)}/${fx(m(r => r.busts), 1)}`]);
  }
  const P = p, head = `runs · bot ${args.bot} · ${args.n} runs per row · seed ${args.seed} · boards ${P.boards} · curios ${P.curios}`
    + ` · flee ${P.flee ? 'on' : 'off'} · home at hp<${P.hp}% or stress>=${P.stress} or a death`
    + ` · pack ${Object.entries(pack).map(([k, v]) => k + ' ' + v).join(', ')}`
    + ` · classes ${args.classes.join(',')}${args.setText ? ' · set ' + args.setText : ''}`;
  let extra = '';
  if (perCamp) {
    const drows = [...perCamp.entries()].map(([k, a]) => [k, a.n, fx(a.alive / a.n, 2), pct(a.hp / a.n), fx(a.st / a.n, 0),
      fx(a.light / a.n, 0)]);
    extra = '\nper camp (after rest, food, oil; runs that got there):\n'
      + table(['camp', 'runs', 'heroes', 'hp', 'maxStress', 'light'], drows);
  }
  return { head, cols: ['party', 'from', 'camps', 'home', 'fights', 'dead', 'hp', 'st', 'light', 'gold', 'crests/busts'], rows,
    defs: RUN_COLS, table, extra };
}
