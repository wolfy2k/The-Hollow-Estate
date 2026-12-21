/* One Ještěd Road run played through the game's own flow: startExpedition, the signpost boards (expandCrossroadsOn), moveToRoom
   (ambushes, road curios, torch drain, fights), camps (campRecordArrival, restAtCamp, eatFood, useOil) and extractAtMilestone /
   finishExpedition. The bot decides only what a player decides:
     boards   'auto' (default): 'fight' while every hero is above 60% HP, else 'dodge'. 'fight': the lowest-threat Foes board when
              one is offered, else a stash, a Quiet Track, a curio, an Uncharted board; 'dodge': any non-fight board first (fights only
              when every board is foes).
     curios   'skip' (default): walk past (a road curio is left at once); 'take': investigate, with the matching provision if packed.
     camp     rest by the fire (once), then one ration if a hero is under 75% HP or over 30 stress, then oil while the light is
              under 75; then TURN HOME (Ride Home) if a hero has died, a hero is under --hp% HP, a hero is at --stress or more,
              or --maxCamps camps were reached; else march on.
     fights   the smart/naive bot of fight.mjs; FLEE on (p.flee) unless --flee=0
     retreat  between camps, after a fight: RETREAT (the game's retreat: 60% of carried gold kept, +retreat stress) when a hero
              has died or two heroes are under 30% HP. Never fires a Signal Flare. */
import { playFight } from './fight.mjs';

export const ROAD_DEFAULTS = { flee: true, boards: 'auto', curios: 'skip', hp: 50, stress: 80, maxCamps: 40 };

/** Board choice at the current crossroads. */
function pickBoard(ctx, p) {
  const mode = p.boards !== 'auto' ? p.boards : ctx.partyHeroes().every(h => h.hp > ctx.maxHp(h) * 0.6) ? 'fight' : 'dodge';
  const ids = ctx.EXP.map.adj[ctx.EXP.room] || [], rooms = ids.map(id => ctx.EXP.map.rooms[id]);
  const rank = r => r.type === 'milestone' ? 0 : r.uncharted ? 6 : r.type === 'battle' ? (mode === 'fight' ? 1 : 7) + (r.threat || 2) / 10
    : { treasure: 2, empty: 3, curio: 4 }[r.type] ?? 5;
  return rooms.sort((a, b) => rank(a) - rank(b))[0];
}

/** Turn-home reason at a camp ('' = march on). */
function homeWhy(ctx, p, startN) {
  const hs = ctx.partyHeroes();
  if (hs.length < startN) return 'death';
  if (hs.some(h => h.hp < ctx.maxHp(h) * p.hp / 100)) return 'hp';
  if (hs.some(h => h.stress >= p.stress)) return 'stress';
  if ((ctx.EXP.camp || 0) - (ctx.EXP.startCamp || 0) >= p.maxCamps) return 'cap';
  return '';
}

/** Camp routine: rest, a ration, oil. */
async function campCare(w) {
  const ctx = w.ctx; ctx.restAtCamp(); await w.settle();
  const hs = ctx.partyHeroes();
  if (hs.some(h => h.hp < ctx.maxHp(h) * 0.75 || h.stress > 30)) { ctx.eatFood(); await w.settle(); }
  while (ctx.EXP.torch < 75 && ctx.EXP.prov.oil > 0) { ctx.useOil(); await w.settle(); }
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
  const startN = ids.length;
  let guard = 0;
  while (!E.over && ++guard < 2000) {
    if (E.combat) {
      rec.fights++; const r = await playFight(w, bot, { flee: p.flee }); rec.wins += +r.win; rec.fled += +r.fled;
      if (r.stalemate) { rec.why = 'stale'; snap(ctx, rec); ctx.finishExpedition(false); continue; }
      await w.settle();
      const hs = ctx.partyHeroes();
      if (!E.over && !E.combat && (hs.length < startN || hs.filter(h => h.hp < ctx.maxHp(h) * 0.3).length >= 2)) {
        rec.why = 'retreat'; snap(ctx, rec); if (ctx.extAtCamp()) ctx.extractAtMilestone(); else ctx.retreat(); await w.settle();
        if (!E.over) throw new Error('retreat did not end the run'); }
      continue; }
    const s = ctx.scene();
    if (E.roadLeg && E.roadLeg.eventKind === 'curio' && !E.roadLeg.resolved) { // a road curio stands in the way
      if (p.curios === 'take') { await ctx.approachObject(); await w.settle(); ctx.approachObject(); }
      else ctx.resumeExteriorLeg();
      await w.settle(); continue; }
    if (s.curioChoice) { ctx.approachObject(); await w.settle(); continue; }
    const room = E.map.rooms[E.room];
    if (room.type === 'milestone' && room.camp > (E.startCamp || 0) && !room.simDone) {
      room.simDone = true; await campCare(w);
      rec.camps = E.camp - (E.startCamp || 0);
      if (onCamp) onCamp(E.camp, ctx);
      const why = homeWhy(ctx, p, startN);
      if (why) { rec.why = why; snap(ctx, rec); ctx.extractAtMilestone(); await w.settle();
        if (!E.over) throw new Error('Ride Home did not end the run (scene busy?)');
        break; }
    }
    if (!room.cleared && (room.type === 'treasure' || (room.type === 'curio' && p.curios === 'take'))) {
      await ctx.approachObject(); await w.settle(); room.cleared = true; continue; }
    if (!room.expanded) ctx.expandCrossroads(E.room);
    const next = pickBoard(ctx, p); if (!next) break;
    ctx.moveToRoom(next.id); await w.settle();
  }
  if (!rec.why) { if (!E.over) throw new Error('road run stuck at room ' + E.room); rec.why = 'wipe'; snap(ctx, rec); }
  rec.steps = (E.maxDepth || 0) - ctx.campDepthOf(E.startCamp || 0, E.map);
  rec.gold = G.gold - g0.gold; rec.crests = G.crests - g0.crests; rec.busts = G.busts - g0.busts;
  return rec;
}

function snap(ctx, rec) {
  const hs = ctx.partyHeroes();
  rec.hpPct = hs.length ? hs.reduce((a, h) => a + Math.max(0, h.hp) / ctx.maxHp(h), 0) / hs.length : 0;
  rec.stressMax = hs.length ? Math.max(...hs.map(h => h.stress)) : 0; rec.torch = ctx.EXP.torch;
}
