/* One Mountain Road run played through the game's own flow: startExpedition, the stretches (layStretch), moveToRoom
   (ambushes, road curios, torch drain, fights), camps (campRecordArrival, restAtCamp, eatFood, useOil) and extractAtMilestone /
   finishExpedition. The bot decides only what a player decides:
     boards   'read' (default): weighs every way to the next camp by what the lantern has shown of it (pickBoard): gold and heirlooms
              against the risk of its fights and the light its length costs. 'dodge': the way with the fewest foes on it that is known;
              'fight': the shortest way, foes and all.
     curios   'skip' (default): walk past (a road curio is left at once); 'take': investigate, with the matching provision if packed.
     camp     rest by the fire (once), then one ration if a hero is under 75% HP or over 30 stress, then oil while the light is
              under --oilCamp (at a crossroads: --oilAt); then TURN HOME (Ride Home) if a hero has died, a hero is under --hp% HP, a hero is at --stress or more,
              the next stretch's Foes board reads worse than --press (default Fair; 'off' = ignore) for the party as it is now,
              or the run's last camp (TUNE.exterior.runCamps, or fewer: --maxCamps) was reached; else march on.
     fights   the smart/naive bot of fight.mjs; FLEE on (p.flee) unless --flee=0; --flee=avoid flees every roadside ambush at once and
              each Foes board the first time it is met (a second meeting is fought), to dodge as many fights as the road allows
     retreat  between camps, after a fight: RETREAT (the game's retreat: 60% of carried gold kept, +retreat stress) when a hero
              has died or two heroes are under 30% HP. FLARE (with --flare on, the default, and a flare packed) at a quiet crossroads
              when a hero is under 30% HP or the next Weak board would read Brutal: the run ends and keeps its gold. */
import { playFight } from './fight.mjs';
import { curioWorth } from './player.mjs';

export const ROAD_DEFAULTS = { oilAt: 50, oilCamp: 50, flee: true, boards: 'read', curios: 'skip', hp: 50, feed: 0, stress: 80, maxCamps: 40, press: 'Fair', flare: true };
const FITS = ['Comfortable', 'Fair', 'Hard', 'Brutal'];
/** Fit index (0 Comfortable .. 3 Brutal) of a Foes board `threat` ahead by `dd` steps, for the party as it is now (the signpost). */
const fitAt = (ctx, threat, dd) => { const f = ctx.roadBoardFit({ threat, depth: (ctx.EXP.depth || 0) + dd }); return f ? FITS.indexOf(f.label) : 3; };

/** What a stop is worth to the party, in gold: what it pays, less the risk of a fight. `worn` = fights
    already on this way. A hard wager wants its foes. */
function stopWorth(ctx, r, worn, P) {
  const X = ctx.TUNE.exterior, H = 255, k = ctx.extScale(ctx.EXP.depth || 0).loot, sum = ctx.TUNE.expedition; // H: gold worth of a crest or bust
  if (r.type === 'milestone') return 0;
  if (r.known === 1) return r.type === 'battle' ? -60 * (1 + worn) : 20; // Flickering light told only the kind
  if (r.type === 'treasure') return 85 * k * X.findGoldMult + H * X.paths.stashHeirlooms;
  if (r.type === 'rest') return (P.low < 0.5 ? 160 : P.low < 0.7 ? 90 : P.hp < 0.75 ? 60 : 5) * (1 + X.paths.leanToHeal) + (P.stress > 40 ? 40 : 0);
  if (r.type !== 'battle') return r.who === 'gambler' && !r.turning ? 140 : r.type === 'person' ? 45 : r.type === 'curio' ? 35 : 8;
  const t = (r.threat || 2) - 1, g = ctx.roadBoardGold(r), fit = FITS.indexOf(ctx.roadBoardFit(r).label), w = ctx.EXP.wager;
  if (P.dodge) return -1000 - t;
  const risk = [0.03, 0.08, 0.17][t] * [1, 2, 4, 7][fit] * (1 + 1.1 * worn) * (P.low < 0.5 ? 2.2 : P.hp < 0.75 ? 1.4 : 1);
  const bet = w && fit < 3 && (w.kind === 'hard' ? t === 2 : !w.won) ? w.stake : 0;
  return (g[0] + g[1]) / 2 + sum.victoryHeirloomChance * H + (t === 2 ? H * X.paths.hardHeirlooms : 0) + bet - risk * 1500;
}
/** The way on: adds up every way to the next camp as far as the lantern has shown it (Room.known; what is not known counts little) and takes
    the best; each crossroads costs its light, more dearly when little oil is left. 'dodge': the way with the fewest foes; 'fight': the shortest. */
function pickBoard(ctx, p) {
  const E = ctx.EXP, M = E.map, hs = ctx.partyHeroes(), share = hs.map(h => h.hp / ctx.maxHp(h)); ctx.roadLook();
  const P = { low: Math.min(...share), hp: share.reduce((a, b) => a + b, 0) / hs.length, stress: hs.reduce((a, h) => a + h.stress, 0) / hs.length,
    dodge: p.boards === 'dodge' };
  const ids = M.adj[E.room] || [], X = ctx.TUNE.exterior, stock = E.torch + ctx.TUNE.torch.oilGain * (E.prov.oil || 0);
  if (p.boards === 'fight') { const n = id => M.rooms[id].type === 'milestone' ? 0 : 1 + Math.min(...M.adj[id].map(n)); return M.rooms[[...ids].sort((a, b) => n(a) - n(b))[0]]; }
  const leg = (X.torchStep[0] + X.torchStep[1]) / 2 * (stock < 60 ? 8 : stock < 130 ? 4 : 2);
  const best = (id, worn) => { const r = M.rooms[id]; if (r.type !== 'milestone' && !r.known) return 20 - leg;
    const v = stopWorth(ctx, r, worn, P) - leg; return r.type === 'milestone' ? v : v + Math.max(...M.adj[id].map(x => best(x, worn + +(r.type === 'battle')))); };
  return M.rooms[ids.map((id, i) => [best(id, 0) - i / 1000, id]).sort((a, b) => b[0] - a[0])[0]?.[1]];
}

/** --feed=N (default 0 = off): before the way home the pack feeds a hero under N% HP, while the rations can still lift one over it.
    Of use only where wounds outlast the trip (docs/PLAN-PACE.md, option C); in today's game every hero heals fully at home. */
export async function feedBeforeHome(w, pct) {
  const ctx = w.ctx, E = ctx.EXP, near = h => h.hp < ctx.maxHp(h) * pct / 100 && h.hp > ctx.maxHp(h) * pct / 100 - 5 * E.prov.food;
  while (pct && E && !E.over && E.prov.food > 0 && ctx.partyHeroes().some(near)) {
    const had = E.prov.food; ctx.eatFood(); await w.settle(); if (E.prov.food === had) break; }
}

/** Turn-home reason at a camp ('' = march on). */
function homeWhy(ctx, p, startN) {
  const hs = ctx.partyHeroes();
  if (ctx.atLastCamp() || (ctx.EXP.camp || 0) - (ctx.EXP.startCamp || 0) >= p.maxCamps) return 'cap';
  if (hs.length < startN) return 'death';
  if (hs.some(h => h.hp < ctx.maxHp(h) * p.hp / 100)) return 'hp';
  if (hs.some(h => h.stress >= p.stress)) return 'stress';
  if (p.press !== 'off' && fitAt(ctx, 2, 3) > FITS.indexOf(p.press)) return 'fit';
  return '';
}

/** Work this curio? --curios=take: always; with `curios` in --can: when its odds are worth it. */
const takes = (w, p, curio) => p.curios === 'take' || !!(w.can && w.can.has('curios') && curio && curioWorth(w.ctx, curio));

/** Camp routine: rest, a ration, oil. */
async function campCare(w, p) {
  const ctx = w.ctx; ctx.restAtCamp(); await w.settle();
  const hs = ctx.partyHeroes();
  if (hs.some(h => h.hp < ctx.maxHp(h) * 0.75 || h.stress > 30)) { ctx.eatFood(); await w.settle(); }
  while (ctx.EXP.torch < p.oilCamp && ctx.EXP.prov.oil > 0) { ctx.useOil(); await w.settle(); }
}

/** Somebody on the way (js/expedition-people.js): a careless player (w.sloppy) tosses a coin; the others take what helps now and can be spared. */
function meetPerson(w, p) {
  const ctx = w.ctx, E = ctx.EXP, r = ctx.personHere(); if (!r) return; const opts = ctx.personOpts(r.who), free = opts.map((o, i) => o.why ? -1 : i).filter(i => i >= 0); if (!free.length) return;
  if (w.met) w.met.push(r.who); if (w.sloppy) { if (w.srand() < 0.5) ctx.personTake(free[Math.floor(w.srand() * free.length)]); return; }
  const hs = ctx.partyHeroes(), low = Math.min(...hs.map(h => h.hp / ctx.maxHp(h))), stress = hs.reduce((a, h) => a + h.stress, 0) / hs.length, P = E.prov, can = i => free.includes(i), fit = fitAt(ctx, 2, 1), bet = r.wager;
  const good = bet && (bet.kind === 'hard' ? fitAt(ctx, 3, 1) <= 1 && low > 0.7 : bet.kind === 'quick' ? fit === 0 : low > 0.8 && fit === 0);
  const take = { gambler: () => good || (p.dodge && bet.kind === 'whole') ? 0 : -1, charcoal: () => E.torch + 25 * P.oil > 160 ? -1 : can(0) && E.gold > 150 ? 0 : P.food > 2 ? 1 : -1, wounded: () => P.bandage > 1 ? 0 : -1,
    messenger: () => E.torch + 25 * P.oil > 90 ? 0 : -1, smuggler: () => low < 0.5 || E.torch + 25 * P.oil < 50 ? 0 : -1, scribe: () => P.food > 1 ? 0 : -1, hurdy: () => stress < 25 ? -1 : can(1) && E.gold > 100 ? 1 : 0,
    ferry: () => E.gold > 200 ? 0 : -1, surgeon: () => opts.length > 1 || P.bandage < 2 ? 0 : -1, soldier: () => P.food > 3 ? 0 : -1 }[r.who]();
  const alt = opts.findIndex(o => o.alt), spare = { smuggler: () => stress < 50 && (low < 0.5 || E.torch + 25 * P.oil < 50), scribe: () => stress < 25, ferry: () => low > 0.7, surgeon: () => stress < 60, soldier: () => E.torch + 25 * P.oil > 80 };
  if (take >= 0 && can(take)) ctx.personTake(take); else if (alt >= 0 && can(alt) && spare[r.who]()) ctx.personTake(alt);
}
/** Play one road run from the party's current state (G already set up; ids = 4 ready heroes). Returns a record of the run. */
export async function playRoad(w, ids, startCamp, pack, p, bot, onCamp) {
  const ctx = w.ctx, G = ctx.G;
  for (const k in pack) G.store[k] = Math.max(G.store[k] || 0, pack[k]);
  ctx.UI.party = [...ids]; ctx.UI.mission = 'exterior'; ctx.UI.startCamp = startCamp; ctx.UI.prov = { ...pack };
  ctx.UI.screen = 'hub';
  const g0 = { gold: G.gold, crests: G.crests, busts: G.busts };
  ctx.startExpedition(); await w.settle();
  const E = ctx.EXP, rec = { fights: 0, wins: 0, fled: 0, camps: 0, why: '', hpPct: 0, stressMax: 0, torch: 0, steps: 0 };
  const startN = ids.length, fled = new Set();
  // --dodge: once a "whole" wager has its won fight, take every way round the foes (fleeing would lose it)
  const dodging = () => !!(p.dodge && E.wager && E.wager.kind === 'whole' && E.wager.won);
  let guard = 0;
  while (!E.over && ++guard < 2000) {
    if (!E.combat && p.oilAt && E.torch < p.oilAt && E.prov.oil > 0 && !E.roadLeg && ctx.TUNE.torch.oilOnRoad) { ctx.useOil(); await w.settle(); }
    if (E.combat) {
      const C0 = E.combat, board = C0.roadAmbush ? null : C0.roomId; rec.fights++;
      // --flee=avoid: flee every roadside ambush, and a Foes board the first time (a second meeting is fought)
      const avoid = p.flee === 'avoid' ? C => !ctx.isBossFight() && (C.roadAmbush || !fled.has(C.roomId)) : null;
      const r = await playFight(w, bot, { flee: !!p.flee, avoid }); rec.wins += +r.win; rec.fled += +r.fled;
      if (r.fled && board != null) fled.add(board);
      if (r.stalemate) { rec.why = 'stale'; snap(ctx, rec); ctx.finishExpedition(false); continue; }
      await w.settle();
      const hs = ctx.partyHeroes();
      if (!E.over && !E.combat && (hs.length < startN || hs.filter(h => h.hp < ctx.maxHp(h) * 0.3).length >= 2)) {
        rec.why = 'retreat'; snap(ctx, rec); if (ctx.extAtCamp()) ctx.extractAtMilestone(); else ctx.retreat(); await w.settle();
        if (!E.over) throw new Error('retreat did not end the run'); continue; }
      if (!E.over && !E.combat && p.flare && E.prov.flare > 0 && !E.roadLeg
        && (hs.some(h => h.hp < ctx.maxHp(h) * 0.3) || fitAt(ctx, 1, 1) >= 3)) {
        snap(ctx, rec); await ctx.useFlare(); await w.settle(); if (E.over) rec.why = 'flare'; }
      continue; }
    const s = ctx.scene();
    if (ctx.blockHere()) { await ctx.clearBlock(true); await w.settle(); continue; } // the shovel, else bare hands
    if (E.roadLeg && E.roadLeg.eventKind === 'curio' && !E.roadLeg.resolved) { // a road curio stands in the way
      if (takes(w, p, ctx.findCurio(E.roadLeg.curioName))) { await ctx.approachObject(); await w.settle(); ctx.approachObject(); }
      else ctx.resumeExteriorLeg();
      await w.settle(); continue; }
    if (s.curioChoice) { ctx.approachObject(); await w.settle(); continue; }
    const room = E.map.rooms[E.room];
    if (room.type === 'milestone' && room.camp > (E.startCamp || 0) && !room.simDone) {
      room.simDone = true; await campCare(w, p);
      rec.camps = E.camp - (E.startCamp || 0);
      if (onCamp) onCamp(E.camp, ctx);
      const why = homeWhy(ctx, p, startN);
      if (why) { await feedBeforeHome(w, p.feed); rec.why = why; snap(ctx, rec); ctx.extractAtMilestone(); await w.settle();
        if (!E.over) throw new Error('Ride Home did not end the run (scene busy?)');
        break; }
    }
    if (!room.cleared && (room.type === 'treasure' || room.type === 'rest' || (room.type === 'curio' && takes(w, p, ctx.findCurio(room.curio))))) {
      await ctx.approachObject(); await w.settle(); room.cleared = true; continue; }
    if (room.type === 'person' && !room.cleared && !room.simMet) { room.simMet = true; meetPerson(w, p); await w.settle(); }
    if (!room.expanded) ctx.expandCrossroads(E.room);
    const next = pickBoard(ctx, dodging() ? { ...p, boards: 'dodge' } : p); if (!next) break;
    ctx.moveToRoom(next.id); await w.settle();
  }
  if (!rec.why) { if (!E.over) throw new Error('road run stuck at room ' + E.room); rec.why = 'wipe'; snap(ctx, rec); }
  rec.steps = (E.maxDepth || 0) - ctx.campDepthOf(E.startCamp || 0, E.map);
  rec.dead = ids.filter(id => !G.roster.some(h => h.id === id)).length;
  rec.gold = G.gold - g0.gold; rec.crests = G.crests - g0.crests; rec.busts = G.busts - g0.busts;
  return rec;
}

function snap(ctx, rec) {
  const hs = ctx.partyHeroes();
  rec.hpPct = hs.length ? hs.reduce((a, h) => a + Math.max(0, h.hp) / ctx.maxHp(h), 0) / hs.length : 0;
  rec.stressMax = hs.length ? Math.max(...hs.map(h => h.stress)) : 0; rec.torch = ctx.EXP.torch;
}
