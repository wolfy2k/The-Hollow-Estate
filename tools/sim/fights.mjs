/* `npm run sim -- fights`: win rate and cost of single fights for a party of a stated strength, from the real combat code.
   A cell = one party x one foe source (a road camp, or a location mission's fight), n fights, each from --hp % HP (default
   100) and --stress stress (default 0). */
import { makeWorld } from './engine.mjs';
import { playFight } from './fight.mjs';
import { setupParty } from './party.mjs';
import { hashSeed, pct, fx, table } from './util.mjs';

/** Put the world into a fresh fight of the given source. src: {camp, threat} (road) or {mission, best} (location). */
export function startFight(w, ids, src, torch) {
  const ctx = w.ctx, base = { party: [...ids], prov: { food: 0, oil: 0, bandage: 0, antivenom: 0, key: 0, shovel: 0, flare: 0 },
    torch, room: 0, loot: [], gold: 0, crests: 0, busts: 0, relics: 0, explored: 1, goal: 0, storm: 0, objectiveDone: false, log: [],
    over: false, combat: null, turns: 0, prevRoom: -1, startCamp: 0, newBest: false, roadLeg: null, extractedBy: null, lookSeed: 0,
    wins: 0, start: {} };
  if (src.mission) {
    const m = ctx.MISSIONS.find(x => x.id === src.mission); if (!m) throw new Error('no such mission: ' + src.mission);
    const loc = ctx.missionLocation(m); if (!loc) throw new Error(src.mission + ' is not a location mission');
    ctx.G.path.best = src.best; ctx.G.locations[loc.id] = 'discovered';
    const type = ctx.bossObjective(m) ? 'boss' : 'battle';
    ctx.EXP = { ...base, missionId: m.id, mode: 'interior', tier: m.tier, locScale: null, depth: 0, maxDepth: 0, foeDepth: 0, camp: 0,
      map: { rooms: [{ id: 0, type, depth: 1, visited: true, cleared: false }], adj: [[]], edges: [], depth: [1] } };
    ctx.EXP.locScale = ctx.missionScale(m);
  } else {
    const map = { rooms: [], adj: [[]], edges: [], depth: [], campSeed: 1 + Math.floor(w.rand() * 2e9) };
    const d = ctx.campDepthOf(src.camp, map) + 1;
    map.rooms.push({ id: 0, type: 'battle', threat: src.threat, depth: d, visited: true, cleared: false }); map.depth.push(d);
    ctx.G.path.best = src.camp;
    ctx.EXP = { ...base, missionId: 'exterior', mode: 'exterior', tier: 1, locScale: null, map, depth: d, maxDepth: d, foeDepth: d,
      camp: src.camp };
  }
  ctx.enterRoomCombat();
}

/** One cell: n fights. Returns aggregated metrics. */
export async function fightCell(w, spec, classes, src, o) {
  const ctx = w.ctx, acc = { n: 0, win: 0, hpLost: 0, stress: 0, deaths: 0, rounds: 0, gold: 0, stale: 0, aff: 0 };
  for (let i = 0; i < o.n; i++) {
    w.reseed(hashSeed(o.seed, src.key, spec.label, classes.join(), o.bot, i));
    const ids = setupParty(w, spec, classes, o.stress || 0);
    const hs = ids.map(id => ctx.heroById(id)), max = hs.reduce((a, h) => a + h.hp, 0);
    hs.forEach(h => { h.hp = Math.max(1, Math.round(h.hp * (o.hp ?? 100) / 100)); });
    const hp0 = hs.reduce((a, h) => a + h.hp, 0), s0 = hs.map(h => h.stress);
    const graves = ctx.G.graveyard.length;
    startFight(w, ids, src, o.torch);
    const r = await playFight(w, o.bot);
    const hpEnd = hs.reduce((a, h) => a + (ctx.G.roster.includes(h) ? Math.max(0, h.hp) : 0), 0);
    acc.n++; acc.win += +r.win; acc.stale += +r.stalemate; acc.rounds += r.rounds;
    acc.hpLost += (hp0 - hpEnd) / max; acc.deaths += ctx.G.graveyard.length - graves;
    acc.stress += hs.reduce((a, h, k) => a + h.stress - s0[k], 0) / hs.length;
    acc.aff += hs.filter(h => h.affliction).length; acc.gold += r.win ? ctx.EXP.gold : 0;
  }
  return acc;
}

export const FIGHT_COLS = [
  'party   L shown level, g weapon = armour tier, s skill (Guild) tier; classes as listed in the header',
  'foes    camp N = a road crossroads fight on the stretch after camp N (Foes board unless --threat); a mission id = one fight',
  '        of that location mission at --best (a normal room; boss/captive missions: the set-piece boss room)',
  'scale   foe HP x / damage x of that fight (extScaleAt / missionScale; the captors of a rescue take bossShares)',
  'win     fights won (no stalemate: a fight past 40 rounds counts as lost; "st" = how many of those)',
  'hpLost  mean share of the party\'s full HP lost in the fight (dead heroes count all they had); start: --hp % HP, --stress',
  'stress  mean stress gained per hero, after the victory heal (combat stress, crits, deaths, Death\'s Door, light)',
  'deaths  mean heroes killed per fight; aff = afflictions per fight; rounds = mean rounds; gold = mean loot of a won fight',
];

export async function runFights(args) {
  const w = makeWorld({ seed: args.seed, set: args.set }); w.can = args.can;
  w.run('checkObjective=function(){}; finishExpedition=function(){};'); // a single fight: no run to finish
  const rows = [], torch = args.torch ?? 60;
  const srcs = [...args.camps.map(c => ({ camp: c, threat: args.threat, key: 'camp' + c })),
    ...args.missions.flatMap(m => args.best.map(b => ({ mission: m, best: b, key: m + '@' + b })))];
  for (const spec of args.parties) for (const src of srcs) {
    const a = await fightCell(w, spec, args.classes, src, { n: args.n, seed: args.seed, bot: args.bot, torch, hp: args.hp, stress: args.stress });
    let sc;
    if (src.mission) { w.run(`G.path.best=${src.best}`);
      const m = w.ctx.MISSIONS.find(x => x.id === src.mission), s = w.ctx.missionScale(m);
      const b = w.ctx.bossObjective(m) ? w.ctx.bossShares(m) : { hp: 1, dmg: 1 };
      sc = `c${s.camp} ${fx(1 + (s.hp - 1) * b.hp, 2)}/${fx(1 + (s.dmg - 1) * b.dmg, 2)}`; }
    else { const s = w.ctx.extScaleAt(src.camp); sc = `${fx(s.hp, 2)}/${fx(s.dmg, 2)}`; }
    rows.push([spec.label, src.mission ? `${src.mission} best ${src.best}` : `camp ${src.camp}`, sc,
      `${a.win}/${a.n}${a.stale ? ' st' + a.stale : ''}`, pct(a.hpLost / a.n), fx(a.stress / a.n, 1), fx(a.deaths / a.n, 2),
      fx(a.aff / a.n, 2), fx(a.rounds / a.n, 1), Math.round(a.gold / Math.max(1, a.win))]);
  }
  const head = `fights · bot ${args.bot} · ${args.n} per row · seed ${args.seed} · light ${torch} · threat ${args.threat}`
    + `${args.hp !== undefined && args.hp !== 100 ? ' · hp ' + args.hp + '%' : ''}${args.stress ? ' · stress ' + args.stress : ''}`
    + ` · classes ${args.classes.join(',')}${args.setText ? ' · set ' + args.setText : ''}`;
  return { head, cols: ['party', 'foes', 'scale', 'win', 'hpLost', 'stress', 'deaths', 'aff', 'rounds', 'gold'], rows,
    defs: FIGHT_COLS, table };
}
