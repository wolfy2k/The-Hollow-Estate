/* One location mission played through the game's own interior flow: startExpedition (genMap, missionScale), moveToRoom (corridor
   events: torch, traps, hunger, the summit's storm), room fights, stashes, rest rooms, objective checks, finishExpedition.
   The bot's mission policy:
     route    only what the doors show at this light (doorSight), remembered: boss / captive: the set-piece room once seen, else
              explore; every other kind: the nearest unvisited room, a door that reads as foes counting a step further.
     rooms    stashes and rest spots are used; curios: the ones the objective needs (the summit's beacon crosses; every curio on a gather
              mission: curios give relics), and with --can=curios any that is worth it (curioWorth); with the matching provision if packed.
     supplies oil when the light is under 40; a ration when a hero is under 50% HP (two left at least: hunger takes the rest).
     fights   the fight bot with FLEE on: it falls back to the room before; the fled foes hold theirs, which counts as unvisited again
     asleep   sleepers are struck first while the party is in good shape (mean HP 85 %+, stress 25 or less), else it sneaks past;
              in a rescue (The Cold Keep) only weak groups are struck (HP x mean damage under 750), at mean HP 80 %+ and stress 30 or less.
     ending   Return in Triumph as soon as the objective is done; RETREAT (no reward, +retreat stress) when a hero has died, when two
              heroes are under 30% HP, or when every room is visited and the objective is still open. */
import { playFight } from './fight.mjs';
import { curioWorth } from './player.mjs';
import { feedBeforeHome } from './road.mjs';

/** Next room id to step to (adjacent), or -1 when there is nowhere useful to go. The bot sees the layout (the map draws every
    room) but a room's contents only as the light shows them (the game's doorSight), and it remembers what it once saw:
    boss / captive: the boss's room once seen, else the nearest unvisited room; every other kind: the nearest unvisited room,
    a door that reads as foes counting one step further. */
function nextStep(ctx, mem) {
  const E = ctx.EXP, M = E.map, boss = ctx.bossObjective(ctx.mission());
  M.rooms.forEach(r => { const sight = ctx.doorSight(r); if (sight === 2) mem.seen.set(r.id, r.type);
    else if (sight === 1 && !mem.seen.has(r.id)) mem.seen.set(r.id, r.type === 'battle' || r.type === 'boss' ? 'foes' : '?'); });
  const isFoe = id => ['battle', 'boss', 'foes'].includes(mem.seen.get(id));
  const prev = new Map([[E.room, -1]]), cost = new Map([[E.room, 0]]), q = [E.room];
  while (q.length) { q.sort((a, b) => cost.get(a) - cost.get(b)); const a = q.shift();
    for (const b of M.adj[a]) { const c = cost.get(a) + 1 + (!M.rooms[b].cleared && isFoe(b) ? 1 : 0);
      if (!cost.has(b) || c < cost.get(b)) { cost.set(b, c); prev.set(b, a); q.push(b); } } }
  const bossId = boss ? [...mem.seen].find(([, t]) => t === 'boss')?.[0] : undefined;
  let goal = -1;
  if (bossId !== undefined && cost.has(bossId)) goal = bossId;
  else for (const r of M.rooms) if (r.id !== E.room && (!r.visited || r.owed) && cost.has(r.id) && (goal < 0 || cost.get(r.id) < cost.get(goal))) goal = r.id;
  if (goal < 0) return -1;
  let s = goal; while (prev.get(s) !== E.room) s = prev.get(s);
  return s;
}

function wantRetreat(ctx, startN) {
  const hs = ctx.partyHeroes();
  return hs.length < startN || hs.filter(h => h.hp < ctx.maxHp(h) * 0.3).length >= 2;
}

/** Before sleepers: a party in good shape strikes, a worn one sneaks past; in a rescue it also sneaks past strong groups. */
function strikes(ctx) {
  const hs = ctx.partyHeroes(), rescue = ctx.mission().objective === 'captive';
  const hp = hs.reduce((a, h) => a + h.hp / ctx.maxHp(h), 0) / hs.length, stress = hs.reduce((a, h) => a + h.stress, 0) / hs.length;
  if (!rescue) return hp >= 0.85 && stress <= 25;
  const power = ctx.EXP.map.rooms[ctx.EXP.room].asleep.reduce((a, f) => { const e = ctx.ENEMIES[f.key]; return a + e.hp * (e.dmg[0] + e.dmg[1]) / 2 * (f.sup ? 1.5 : 1); }, 0);
  return power < 750 && hp >= 0.8 && stress <= 30;
}

/** Play the mission set up in UI (party, mission, prov). Returns {result: 'win'|'retreat'|'wipe', fights, wins}. */
export async function playMission(w, bot, flee = true, feed = 0) {
  const ctx = w.ctx; ctx.startExpedition(); await w.settle();
  const E = ctx.EXP, m = ctx.mission(), startN = E.party.length, rec = { result: '', fights: 0, wins: 0 };
  const mem = { seen: new Map() }; // what the bot has read on the doors (nextStep)
  for (let guard = 0; !E.over && guard < 3000; guard++) {
    if (E.combat) { rec.fights++; const r = await playFight(w, bot, { flee }); rec.wins += +r.win;
      if (r.stalemate && !E.over) { ctx.finishExpedition(false); } continue; }
    if (E.objectiveDone) { await feedBeforeHome(w, feed); ctx.finishExpedition(true); await w.settle(); break; }
    const s = ctx.scene(), room = E.map.rooms[E.room];
    if (ctx.blockHere()) { await ctx.clearBlock(true); await w.settle(); continue; } // the shovel, else bare hands
    if (ctx.asleepHere()) { await (strikes(ctx) ? ctx.strikeAsleep() : ctx.sneakAsleep()); await w.settle(); continue; }
    if (s.curioChoice) { ctx.approachObject(); await w.settle(); continue; }
    const curio = room.type === 'curio' && !room.cleared && ctx.findCurio(room.curio);
    const want = curio && ((curio.beacon && (E.torch > 0 || E.prov.oil > 0)) || m.objective === 'gather' || (w.can && w.can.has('curios') && curioWorth(ctx, curio)));
    if (!room.cleared && (room.type === 'treasure' || room.type === 'rest' || want)) {
      await ctx.approachObject(); await w.settle(); if (!ctx.scene().curioChoice) room.cleared = true; continue; }
    if (wantRetreat(ctx, startN)) { await feedBeforeHome(w, feed); ctx.retreat(); await w.settle(); break; }
    if (E.torch < 40 && E.prov.oil > 0) { ctx.useOil(); continue; }
    if (E.prov.food >= 2 && ctx.partyHeroes().some(h => h.hp < ctx.maxHp(h) * 0.5)) { ctx.eatFood(); continue; }
    const next = nextStep(ctx, mem);
    if (next < 0) { ctx.retreat(); await w.settle(); break; }
    if (process.env.SIM_TRACE) process.stderr.write(`  ${E.missionId} room ${E.room} -> ${next} (${E.map.rooms[next].type})\n`);
    ctx.moveToRoom(next); await w.settle();
  }
  if (!E.over) throw new Error('mission stuck: ' + E.missionId + ' room ' + E.room);
  rec.result = !ctx.partyHeroes().length ? 'wipe' : E.objectiveDone ? 'win' : 'retreat';
  return rec;
}
