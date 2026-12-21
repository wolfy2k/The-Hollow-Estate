/* The Hollow Estate: Ještěd Summit regression checks (run inside smoke(); suite tag "summit").
   Covers: discovery at its camp, parity of its quests with the estate's, its four new quest kinds (ascent, kindle, hunt, race)
   on the map and in play, every clearing's look, its curios, Krakonoš's turn at half HP, and what winning it does. */
'use strict';
(function (DEV) {
  const { sleep, waitFor } = DEV;
  const IDS = ['steps', 'crosses', 'wolfroad', 'storm', 'hermit', 'krakonos'];
  const TWINS = { steps: 'short', crosses: 'gather', wolfroad: 'medium', storm: 'long', hermit: 'captive', krakonos: 'boss' };
  const M = id => MISSIONS.find(m => m.id === id);
  /** The summit discovered with every one of its quests posted; done = completed summit missions. */
  function summitState(done) {
    G.locations.summit = 'discovered'; revealInitialQuests(); G.quests.done.summit = done || 0;
    for (const id of IDS) if (!G.quests.revealed.includes(id)) G.quests.revealed.push(id);
    G.path.best = Math.max(G.path.best, TUNE.exterior.summitCamp);
  }

  async function smokeSummitRules(step) {
    await step('summit: its camp discovers it, its sign stands there only, its first quests are posted', async () => {
      await DEV.toExterior({ camp: String(TUNE.exterior.summitCamp), estate: 1 }); await sleep(250);
      if (G.locations.summit !== 'discovered') return 'not discovered on arrival';
      if (!scene().doors.some(d => String(d.id) === 'loc:summit')) return 'no sign: ' + scene().doors.map(d => d.id);
      const camp = c => locationBoardOf({ type: 'milestone', camp: c }), at = TUNE.exterior.summitCamp;
      if (camp(at - 1) || !camp(at) || camp(at).id !== 'loc:summit') return 'signs at the wrong camps';
      return (questRevealed('steps') && questRevealed('crosses') && !questRevealed('krakonos')) || 'first quests: ' + G.quests.revealed;
    });
    await step('summit: every quest is as hard and pays the same as its estate counterpart', async () => {
      await DEV.toHub({ estate: 1 }); const a = locationById('estate'), b = locationById('summit');
      const clear = (l, id) => JSON.stringify((l.firstClear || TUNE.quests.firstClear)[id]);
      for (const best of [15, 20, 30]) for (const id of IDS) {
        G.path.best = best; const x = M(id), y = M(TWINS[id]), sx = missionScale(x), sy = missionScale(y);
        if (JSON.stringify(sx) !== JSON.stringify(sy) || missionReward(x) !== missionReward(y) || x.tier !== y.tier) return id + ' at ' + best;
        if (clear(b, id) !== clear(a, TWINS[id])) return id + ': other heirlooms';
      }
      return true;
    });
    await step('summit: its words cover every place key and never speak of the other locations', async () => {
      if (Object.keys(PLACES.estate).sort().join() !== Object.keys(PLACES.summit).sort().join()) return 'keys differ';
      for (const k of ['rooms', 'flavor']) {
        if (Object.keys(PLACES.estate[k]).sort().join() !== Object.keys(PLACES.summit[k]).sort().join()) return k + ' differ';
      }
      const t = JSON.stringify(PLACES.summit) + JSON.stringify(MISSIONS.filter(m => IDS.includes(m.id)));
      return !/steward|perkmistr/i.test(t) || 'the summit speaks of another place';
    });
    await step('summit: quests and the boss count per location; the estate and the mine are untouched', async () => {
      await DEV.toHub({ estate: 1 }); G.locations.summit = 'discovered'; questExpeditionDone('summit');
      if (G.quests.estateDone !== 0 || G.quests.done.summit !== 1 || (G.quests.done.mine || 0)) return 'counted wrong';
      for (let i = 0; i < 30; i++) questExpeditionDone('summit');
      if (!questRevealed('krakonos')) return 'summit boss never opened';
      if (questRevealed('boss') || questRevealed('perkmistr')) return 'summit expeditions opened another boss';
      return IDS.every(id => G.quests.revealed.includes(id)) || 'not all posted: ' + G.quests.revealed;
    });
    await step('summit: fights draw only from its own pools', async () => {
      await DEV.toExplore({ mission: 'storm' }); const l = locationById('summit');
      const ok = new Set([...Object.values(l.foes).flat(2), ...l.heavy.slice(1).flat(2)].map(String));
      for (let i = 0; i < 60; i++) for (const k of locationComposition(1 + i % 3)) if (!ENEMIES[k] || !ok.has(k)) return 'stranger: ' + k;
      return true;
    });
  }

  async function smokeSummitMaps(step) {
    await step('summit: maps climb (entrance lowest), and each quest kind marks its rooms', async () => {
      for (const id of ['steps', 'crosses', 'wolfroad']) {
        await DEV.toExplore({ mission: id }); const R = EXP.map.rooms, m = mission(), e = R[0];
        if (R.some(r => r.y > e.y + .5)) return id + ': a room a row below the entrance'; // rows jitter by ±.22
        if (id === 'steps') { const p = R.filter(r => r.peak); if (p.length !== 1 || p[0].type !== 'empty') return 'peak ' + p.length; }
        if (id === 'crosses' && R.filter(r => r.type === 'curio' && findCurio(r.curio).beacon).length !== m.need + 1) return 'beacons';
        if (id === 'wolfroad' && R.filter(r => r.alpha).length < m.need) return 'alpha rooms ' + R.filter(r => r.alpha).length;
        if (!summitProgress(m) || summitDone(m)) return id + ': progress';
      }
      return true;
    });
    await step('summit: ascent ends at the summit cross', async () => {
      await DEV.toExplore({ mission: 'steps' }); const p = EXP.map.rooms.find(r => r.peak);
      if (summitProgress(mission()).cur !== 0) return 'starts high'; summitEnter(p);
      return (summitDone(mission()) && summitProgress(mission()).cur === ascentTop()) || 'not done at the cross';
    });
    await step('summit: a beacon lit from the lantern costs light, from oil costs nothing more', async () => {
      const b = SUMMIT_CURIOS.find(c => c.beacon);
      for (const use of [false, true]) {
        await DEV.toExplore({ mission: 'crosses' }); scene().speed = 8; const room = EXP.map.rooms[EXP.room];
        room.type = 'curio'; room.curio = b.n; room.cleared = false; _intSlots.clear(); EXP.prov.oil = 2; EXP.torch = 80;
        await resolveCurio(use);
        if (EXP.goal !== 1 || !room.cleared) return 'not lit (' + use + ')';
        if (EXP.torch !== (use ? 80 : 80 - TUNE.summit.beaconLight) || EXP.prov.oil !== (use ? 1 : 2)) return 'cost ' + EXP.torch + ' ' + use;
      }
      return true;
    });
    await step('summit: the storm rises with each step, eats light and, as a blizzard, nerve', async () => {
      await DEV.toExplore({ mission: 'storm' }); const T = TUNE.summit, h = partyHeroes()[0];
      EXP.torch = 100; summitStormStep(); if (EXP.storm !== 1 || EXP.torch >= 100) return 'step 1: ' + EXP.storm + ' ' + EXP.torch;
      EXP.storm = T.stormHard - 1; EXP.torch = 100; const s0 = h.stress; summitStormStep();
      return (h.stress > s0 && /BLIZZARD/.test(summitProgress(mission()).long)) || 'no blizzard: ' + h.stress;
    });
  }

  async function smokeSummitPlay(step) {
    await step('summit: the White Alpha runs off before its last beating, then falls', async () => {
      const C = await DEV.toCombat({ enemies: 'alpha,wolf,shade', mission: 'wolfroad' }); scene().speed = 8; EXP.goal = 0;
      let u = C.enemies.find(e => e.key === 'alpha'); await damageUnit(u, u.hp + 50, {});
      if (C.enemies.includes(u) || EXP.goal !== 0) return 'did not run: goal ' + EXP.goal;
      const D = await DEV.toCombat({ enemies: 'alpha,wolf,shade', mission: 'wolfroad' }); EXP.goal = mission().need - 1;
      u = D.enemies.find(e => e.key === 'alpha'); await damageUnit(u, u.hp + 50, {});
      return u.dead || 'the last beating did not kill it';
    });
    await step('summit: Krakonoš throws the party into a new order at half HP, once', async () => {
      const C = await DEV.toCombat({ enemies: 'alpha,krakonos,shade,widow', mission: 'krakonos' }); scene().speed = 8;
      const u = C.enemies.find(e => e.key === 'krakonos'), order = () => C.heroes.map(h => h.uid).join();
      const was = order(); await damageUnit(u, u.hp - Math.floor(u.maxHp / 2) + 1, {});
      if (!u.phase2 || u.dead || order() === was) return 'no turn: ' + order();
      const now = order(); await damageUnit(u, 1, {}); return order() === now || 'it happened twice';
    });
    await step('summit: the first win pays the staff and does not end the campaign', async () => {
      await DEV.toExplore({ mission: 'krakonos' }); G.campaignWon = false; finishExpedition(true); await sleep(200);
      if (!G.trinkets.includes('t18')) return 'no trinket'; if (G.campaignWon) return 'the campaign ended';
      return (bossWon(M('krakonos')) && !bossWon(M('boss'))) || 'win not recorded';
    });
  }

  async function smokeSummitRooms(step) {
    await step('summit: every clearing draws under a sky, in its own look', async () => {
      await DEV.toExplore({ mission: 'steps' }); const r = EXP.map.rooms[EXP.room], was = r.type, id = EXP.missionId, seen = [];
      try {
        for (const [type, mis] of [...['entrance', 'battle', 'curio', 'treasure', 'rest', 'empty'].map(k => [k, id]),
          ['boss', 'krakonos'], ['boss', 'hermit']]) {
          r.type = type; EXP.missionId = mis; _intSlots.clear(); const look = intLook(r);
          if (seen.includes(look) || !INT_PAL[look].sky) return 'look ' + look; seen.push(look);
          for (const back of [null, EXP.map.adj[EXP.room][0]]) if (!intRoomArt(EXP.room, back).wall.width) return look + ': nothing drawn';
        }
      } finally { r.type = was; EXP.missionId = id; _intSlots.clear(); }
      return seen.length === 8 || seen.join();
    });
    await step('summit: walk to the next clearing and back', async () => {
      await DEV.toExplore({ mission: 'storm' }); scene().speed = 6; const from = EXP.room, to = EXP.map.adj[from][0], r = EXP.map.rooms[to];
      r.type = 'empty'; r.cleared = true; moveToRoom(to); if (!await waitFor(() => EXP.room === to && !scene().busy, 12000)) return 'never arrived';
      if (!EXP.storm) return 'the storm did not rise';
      moveToRoom(from); return (await waitFor(() => EXP.room === from && !scene().busy, 12000)) || 'never came back';
    });
    await step('summit: all its curios work with and without their tool', async () => {
      for (const c of SUMMIT_CURIOS) for (const use of c.item ? [true, false] : [false]) {
        await DEV.toExplore({ mission: 'steps' }); const room = EXP.map.rooms[EXP.room]; scene().speed = 8;
        room.type = 'curio'; room.curio = c.n; room.cleared = false; _intSlots.clear(); if (activeCurio().n !== c.n) return 'not found: ' + c.n;
        if (c.item) EXP.prov[c.item] = 2; await resolveCurio(use);
        if (!room.cleared || (use && EXP.prov[c.item] !== 1)) return c.n + (use ? ' +tool' : ' bare');
      }
      return true;
    });
  }

  async function smokeSummit(step) {
    await smokeSummitRules(step); await smokeSummitMaps(step); await smokeSummitPlay(step); await smokeSummitRooms(step);
  }
  Object.assign(DEV, { smokeSummit, summitState });
})(window.DEV);
