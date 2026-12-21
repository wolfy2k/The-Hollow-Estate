/* One location mission played through the game's own interior flow: startExpedition (genMap, missionScale), moveToRoom (corridor
   events: torch, traps, hunger, the summit's storm), room fights, stashes, rest rooms, objective checks, finishExpedition.
   The bot's mission policy:
     route    boss / captive: the shortest way to the set-piece room; every other kind: the nearest unvisited room (map order on a tie).
     rooms    stashes and rest spots are used; curios are left alone, except the ones the objective needs (the summit's beacon crosses;
              every curio on a gather mission: curios give relics), which are worked with the matching provision if packed.
     supplies oil when the light is under 40; a ration when a hero is under 50% HP (two left at least: hunger takes the rest).
     fights   the fight bot with FLEE on (a fled room keeps its wounded foes: the route may lead back through it)
     ending   Return in Triumph as soon as the objective is done; RETREAT (no reward, +retreat stress) when a hero has died, when two
              heroes are under 30% HP, or when every room is visited and the objective is still open. */
import { playFight } from './fight.mjs';

/** Next room id to step to (adjacent), or -1 when there is nowhere useful to go. */
function nextStep(ctx) {
  const E = ctx.EXP, M = E.map, m = ctx.mission(), boss = ctx.bossObjective(m);
  const prev = new Map([[E.room, -1]]), q = [E.room]; let goal = -1;
  while (q.length) { const a = q.shift(), r = M.rooms[a];
    if (a !== E.room && (boss ? r.type === 'boss' : !r.visited)) { goal = a; break; }
    for (const b of M.adj[a]) if (!prev.has(b)) { prev.set(b, a); q.push(b); } }
  if (goal < 0) return -1;
  let s = goal; while (prev.get(s) !== E.room) s = prev.get(s);
  return s;
}

function wantRetreat(ctx, startN) {
  const hs = ctx.partyHeroes();
  return hs.length < startN || hs.filter(h => h.hp < ctx.maxHp(h) * 0.3).length >= 2;
}

/** Play the mission set up in UI (party, mission, prov). Returns {result: 'win'|'retreat'|'wipe', fights, wins}. */
export async function playMission(w, bot, flee = true) {
  const ctx = w.ctx; ctx.startExpedition(); await w.settle();
  const E = ctx.EXP, m = ctx.mission(), startN = E.party.length, rec = { result: '', fights: 0, wins: 0 };
  for (let guard = 0; !E.over && guard < 3000; guard++) {
    if (E.combat) { rec.fights++; const r = await playFight(w, bot, { flee }); rec.wins += +r.win;
      if (r.stalemate && !E.over) { ctx.finishExpedition(false); } continue; }
    if (E.objectiveDone) { ctx.finishExpedition(true); await w.settle(); break; }
    const s = ctx.scene(), room = E.map.rooms[E.room];
    if (s.curioChoice) { ctx.approachObject(); await w.settle(); continue; }
    const curio = room.type === 'curio' && !room.cleared && ctx.findCurio(room.curio);
    const want = curio && (curio.beacon || m.objective === 'gather');
    if (!room.cleared && (room.type === 'treasure' || room.type === 'rest' || want)) {
      await ctx.approachObject(); await w.settle(); if (!ctx.scene().curioChoice) room.cleared = true; continue; }
    if (wantRetreat(ctx, startN)) { ctx.retreat(); await w.settle(); break; }
    if (E.torch < 40 && E.prov.oil > 0) { ctx.useOil(); continue; }
    if (E.prov.food >= 2 && ctx.partyHeroes().some(h => h.hp < ctx.maxHp(h) * 0.5)) { ctx.eatFood(); continue; }
    const next = nextStep(ctx);
    if (next < 0) { ctx.retreat(); await w.settle(); break; }
    if (process.env.SIM_TRACE) process.stderr.write(`  ${E.missionId} room ${E.room} -> ${next} (${E.map.rooms[next].type})\n`);
    ctx.moveToRoom(next); await w.settle();
  }
  if (!E.over) throw new Error('mission stuck: ' + E.missionId + ' room ' + E.room);
  rec.result = !ctx.partyHeroes().length ? 'wipe' : E.objectiveDone ? 'win' : 'retreat';
  return rec;
}
