/* One Mountain Road run played through the game's own flow: startExpedition, the signpost boards (expandCrossroadsOn), moveToRoom
   (ambushes, road curios, torch drain, fights), camps (campRecordArrival, restAtCamp, eatFood, useOil) and extractAtMilestone /
   finishExpedition. The bot decides only what a player decides:
     boards   'read' (default): what the signpost says (roadBoardFit: the Fit word for the party as it is now): the safest Foes board
              that reads --press or better (lowest threat on a tie), else a non-fight board, a worse Foes board only when nothing else.
              'auto' (the old bot): 'fight' while every hero is above 60% HP, else 'dodge'. 'fight': the lowest-threat Foes board when
              one is offered, else a stash, a Quiet Track, a curio, an Uncharted board; 'dodge': any non-fight board first (fights only
              when every board is foes).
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

/** Board choice at the current crossroads. */
/** What the bot can read of a board at this light (the game's signHidden / signVeil): {kind, threat, fit} — kind 'hidden' (nothing),
    'foes' (threat 0 when unread), 'find' (a stash or a curio, unread which), or the board's type; fit only from Bright up. */
function seen(ctx, r) {
  const band = ctx.torchBand();
  if (r.type === 'milestone') return { kind: 'milestone' };
  if (ctx.signHidden(r)) return { kind: 'hidden' };
  if (r.type === 'battle') return { kind: 'foes', threat: band >= 2 ? r.threat || 2 : 0, fit: band >= 3 ? ctx.roadBoardFit(r) : null };
  if (band === 1) return { kind: r.type === 'curio' || r.type === 'treasure' ? 'find' : 'empty' };
  return { kind: r.type };
}

/** The bot's board: it reads only what the light shows (seen); a tie keeps the board order (the crossroads is shuffled). */
function pickBoard(ctx, p) {
  const ids = ctx.EXP.map.adj[ctx.EXP.room] || [], rooms = ids.map(id => ctx.EXP.map.rooms[id]);
  const plain = { treasure: 2, find: 2.5, empty: 3, curio: 4, hidden: 6 };
  const mode = p.boards === 'read' ? 'read' : p.boards !== 'auto' ? p.boards
    : ctx.partyHeroes().every(h => h.hp > ctx.maxHp(h) * 0.6) ? 'fight' : 'dodge';
  const ok = FITS.indexOf(p.press === 'off' ? 'Brutal' : p.press), hard = ctx.EXP.wager && ctx.EXP.wager.kind === 'hard';
  const rank = r => { const v = seen(ctx, r);
    if (v.kind === 'milestone') return 0;
    if (v.kind !== 'foes') return plain[v.kind] ?? 5;
    if (hard && v.threat === 3 && !(v.fit && FITS.indexOf(v.fit.label) > 2)) return 0.5; // the wager wants this one
    if (mode === 'read') { if (v.fit) return (FITS.indexOf(v.fit.label) <= ok ? 1 : 7) + FITS.indexOf(v.fit.label) / 10 + v.threat / 100;
      return v.threat === 0 ? 5 : v.threat < 3 ? 1 + v.threat / 100 : 7; } // unread Fit: take Weak/Foes, avoid Hard; unread size: wary
    return (mode === 'fight' ? 1 : 7) + (v.threat || 2) / 10; };
  return rooms.map((r, i) => [rank(r) + i / 1000, r]).sort((a, b) => a[0] - b[0])[0][1];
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

/** The fire's wager: a careless player (w.sloppy) tosses a coin; the others take it when it looks won, so they skip some. */
function takeWager(w, p) {
  const ctx = w.ctx, E = ctx.EXP, o = ctx.wagerOffer(); if (!o) return;
  const low = Math.min(...ctx.partyHeroes().map(h => h.hp / ctx.maxHp(h))), fit = fitAt(ctx, 2, 3);
  const good = o.kind === 'hard' ? fitAt(ctx, 3, 3) <= 1 && low > 0.7 : o.kind === 'quick' ? fit === 0 : low > 0.8 && fit === 0;
  if (w.sloppy ? w.srand() < 0.5 : good || (p.dodge && o.kind === 'whole')) ctx.takeWager();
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
      takeWager(w, p);
    }
    if (!room.cleared && (room.type === 'treasure' || (room.type === 'curio' && takes(w, p, ctx.findCurio(room.curio))))) {
      await ctx.approachObject(); await w.settle(); room.cleared = true; continue; }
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
