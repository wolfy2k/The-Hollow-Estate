/* The Hollow Estate: Drowned Mine regression checks (run inside smoke(); suite tag "mine").
   Covers: discovery at its camp, quest posting per location, every chamber's look, the six curios used for real,
   walking on and back, fight pools, the Perkmistr's turn at half HP, and what winning the mine does to the campaign. */
'use strict';
(function (DEV) {
  const { sleep, waitFor } = DEV;
  const IDS = ['adit', 'votive', 'pumps', 'level13', 'lastshift', 'perkmistr'];

  async function smokeMineRules(step) {
    await step('mine: its camp shows a board, tapping discovers it and posts its first quests', async () => {
      await DEV.toExterior({ camp: String(TUNE.exterior.mineCamp), estate: 1 }); await sleep(250);
      if (G.locations.mine !== 'discovered') return 'not discovered on arrival';
      if (!scene().doors.some(d => String(d.id) === 'loc:mine')) return 'no sign: ' + scene().doors.map(d => d.id);
      if (EXP.mode !== 'exterior') return 'left the road';
      return (questRevealed('adit') && !questRevealed('perkmistr')) || 'first quests: ' + G.quests.revealed;
    });
    await step('mine: its sign stands at its own camp only; it lists the posted quests and goes in after the road summary', async () => {
      const mc = TUNE.exterior.mineCamp, ec = TUNE.exterior.estateCamp;
      await DEV.toExterior({ start: String(mc - 1), estate: 1 }); G.locations.mine = 'discovered'; revealInitialQuests();
      const camp = c => locationBoardOf({ type: 'milestone', camp: c });
      if (camp(mc - 1) || camp(mc + 1) || !camp(mc) || !camp(ec) || camp(ec).id !== 'loc:estate') return 'signs at the wrong camps';
      await DEV.toExterior({ start: String(mc), estate: 1 }); await sleep(250); const party = [...EXP.party], g0 = G.gold, w0 = G.week;
      EXP.gold = 120; EXP.fought = true; await moveToRoom('loc:mine'); await sleep(60);
      const cards = [...document.querySelectorAll('#modal-root [data-act="pickGate"]')].map(e => /** @type {HTMLElement} */ (e).dataset.a1);
      if (cards.join() !== gateQuests(locationById('mine')).map(m => m.id).join() || !cards.length) return 'chooser lists ' + cards;
      pickGate('votive'); $('#modal-root [data-act="enterGate"]').click(); await sleep(250);
      if (!/Spoils sent home/.test($('#summary').innerHTML) || G.gold < g0 + 120 || G.week !== w0 + 1) return 'road not banked: ' + (G.gold - g0);
      $('#summary [data-act="goThroughGate"]').click();
      if (!await waitFor(() => EXP && EXP.missionId === 'votive' && !scene().busy, 10000)) return 'did not go in';
      return (EXP.mode === 'interior' && EXP.party.join() === party.join()) || 'wrong run: ' + EXP.mode + ' ' + EXP.party;
    });
    await step('mine: an idle party at the sign walks straight in (no summary, no week)', async () => {
      await DEV.toExterior({ start: String(TUNE.exterior.mineCamp), estate: 1 }); await sleep(250); DEV.mineState(0); const w0 = G.week, oil = EXP.prov.oil;
      openLocationGate('mine'); pickGate('adit'); enterGate();
      if (!await waitFor(() => EXP && EXP.missionId === 'adit' && !scene().busy, 10000)) return 'did not go in';
      return (G.week === w0 && EXP.prov.oil === oil && $('#summary').hidden !== false) || 'week ' + (G.week - w0) + ' oil ' + EXP.prov.oil + '/' + oil;
    });
    await step('mine: quests and the boss count per location; the estate is untouched', async () => {
      await DEV.toHub({ estate: 1 }); G.locations.mine = 'discovered'; questExpeditionDone('mine');
      if (G.quests.estateDone !== 0 || G.quests.done.mine !== 1) return 'counted wrong: ' + JSON.stringify(G.quests);
      for (let i = 0; i < 30; i++) questExpeditionDone('mine');
      if (!questRevealed('perkmistr')) return 'mine boss never opened: ' + G.quests.revealed;
      if (questRevealed('boss') || G.bossUnlocked) return 'mine expeditions opened the estate boss';
      return IDS.every(id => G.quests.revealed.includes(id)) || 'not all posted: ' + G.quests.revealed;
    });
    await step('mine: saves keep its progress, old saves load without it, junk is dropped', async () => {
      await DEV.toHub({ estate: 1 }); DEV.mineState(2); const g = normalizeSave(JSON.parse(JSON.stringify(G)));
      if (g.locations.mine !== 'discovered' || g.quests.done.mine !== 2 || !g.quests.revealed.includes('perkmistr')) return 'lost on load';
      const old = JSON.parse(JSON.stringify(G)); delete old.locations.mine; delete old.quests.done; const o = normalizeSave(old);
      if (o.locations.mine !== 'hidden' || !o.quests.done || (o.quests.done.mine || 0) !== 0) return 'old save: ' + JSON.stringify(o.quests);
      old.quests.done = { mine: 'x' }; return !normalizeSave(old).quests.done.mine || 'junk counter kept';
    });
    await step('mine: the board and the embark screen list it under its own name', async () => {
      await DEV.toHub({ estate: 1 }); DEV.mineState(0); UI.vBoardOpen = false; UI.vBoardTab = 'quests'; villageToggleBoard();
      if (!/The Drowned Mine/.test(($('#vboard-panel') || {}).innerHTML || '')) return 'not on the notice board';
      villageToggleBoard(); gotoEmbark(); await sleep(60); const c = $('[data-act="pickDest"][data-a1="mine"]'); if (!c) return 'not in embark'; c.click();
      return (curDest() === 'mine' && missionLocation(MISSIONS.find(m => m.id === UI.mission)).id === 'mine') || 'not picked: ' + UI.mission;
    });
    await step('mine: the two locations never share words, and both define all of them', async () => {
      const a = Object.keys(PLACES.estate).sort().join(), b = Object.keys(PLACES.mine).sort().join(); if (a !== b) return 'keys differ';
      for (const k of ['rooms', 'flavor']) {
        if (Object.keys(PLACES.estate[k]).sort().join() !== Object.keys(PLACES.mine[k]).sort().join()) return k + ' differ';
      }
      const t = JSON.stringify(PLACES.mine) + JSON.stringify(MISSIONS.filter(m => IDS.includes(m.id)));
      return !/steward/i.test(t) || 'the mine speaks of the Steward';
    });
    await step('mine: every quest is its estate counterpart moved to the mine\'s camp (tier, offset, heirlooms), harder and better paid', async () => {
      await DEV.toHub({ estate: 1 }); const M = id => MISSIONS.find(m => m.id === id), clear = (l, id) => JSON.stringify((l.firstClear || TUNE.quests.firstClear)[id]);
      const a = locationById('estate'), b = locationById('mine'), twins = { adit: 'short', votive: 'gather', pumps: 'medium', level13: 'long', lastshift: 'captive', perkmistr: 'boss' };
      const shift = locationCamp(b) - locationCamp(a);
      for (const best of [10, 15, 25]) for (const id of IDS) {
        G.path.best = best; const x = M(id), y = M(twins[id]), sx = missionScale(x), sy = missionScale(y);
        if (sx.camp !== sy.camp + shift || x.tier !== y.tier || x.reward !== y.reward) return id + ' at ' + best + ': ' + JSON.stringify([sx, sy]);
        if (!(sx.hp > sy.hp && missionReward(x) > missionReward(y)) || clear(b, id) !== clear(a, twins[id])) return id + ': not harder and better paid, or other heirlooms';
        if (sx.hp <= extScaleAt(locationCamp(b)).hp) return id + ': softer than the road at its camp';
      }
      return true;
    });
    await step('mine: fights draw only from its own pools', async () => {
      await DEV.toExplore({ mission: 'pumps' }); const l = locationById('mine');
      const ok = new Set([...Object.values(l.foes).flat(2), ...l.heavy.slice(1).flat(2)].map(String));
      for (let i = 0; i < 60; i++) for (const k of locationComposition(1 + i % 3)) if (!ENEMIES[k] || !ok.has(k)) return 'stranger: ' + k;
      return true;
    });
  }

  async function smokeMineRooms(step) {
    await step('mine: every chamber draws in its own look, boss chamber by mission', async () => {
      await DEV.toExplore({ mission: 'adit' }); const r = EXP.map.rooms[EXP.room], was = r.type, id = EXP.missionId, seen = [];
      try {
        for (const [type, mis] of [...['entrance', 'battle', 'curio', 'treasure', 'rest', 'empty'].map(k => [k, id]),
          ['boss', 'perkmistr']]) {
          r.type = type; EXP.missionId = mis; _intSlots.clear(); const look = intLook(r);
          if (seen.includes(look) || !INT_PAL[look].rock) return 'look ' + look; seen.push(look);
          for (const back of [null, EXP.map.adj[EXP.room][0]]) {
            const a = intRoomArt(EXP.room, back); if (!a.wall.width || !a.pool || (INT_ROOMS[look].lit && !a.flames.length)) return look + ': nothing drawn';
            if ((look === 'wheel') !== !!a.wheel) return look + ': wheel ' + !!a.wheel;
          }
        }
      } finally { r.type = was; EXP.missionId = id; _intSlots.clear(); }
      return seen.length === 7 || seen.join();
    });
    await step('mine: walk to the next chamber and back', async () => {
      await DEV.toExplore({ mission: 'adit' }); scene().speed = 6; const from = EXP.room, to = EXP.map.adj[from][0], r = EXP.map.rooms[to];
      r.type = 'empty'; r.cleared = true; moveToRoom(to); if (!await waitFor(() => EXP.room === to && !scene().busy, 12000)) return 'never arrived';
      moveToRoom(from); return (await waitFor(() => EXP.room === from && !scene().busy, 12000)) || 'never came back';
    });
    await step('mine: all six curios work with and without their tool', async () => {
      for (const c of MINE_CURIOS) for (const use of c.item ? [true, false] : [false]) {
        await DEV.toExplore({ mission: 'votive' }); const s = scene(), room = EXP.map.rooms[EXP.room]; s.speed = 8;
        room.type = 'curio'; room.curio = c.n; room.cleared = false; _intSlots.clear(); if (activeCurio().n !== c.n) return 'not found: ' + c.n;
        if (c.item) EXP.prov[c.item] = 2; const relics = EXP.relics; await resolveCurio(use);
        if (!room.cleared || EXP.relics !== relics + 1 || (use && EXP.prov[c.item] !== 1)) return c.n + (use ? ' +tool' : ' bare');
      }
      return true;
    });
  }

  async function smokeMineBoss(step) {
    await step('mine: the Perkmistr puts the lamps out at half HP, once', async () => {
      const C = await DEV.toCombat({ enemies: 'miner,perkmistr,permonik,permonik', mission: 'perkmistr' }), u = C.enemies.find(e => e.key === 'perkmistr');
      scene().speed = 8; EXP.torch = 90; await damageUnit(u, u.hp - Math.floor(u.maxHp / 2) + 1, {});
      if (!u.phase2 || u.dead || EXP.torch !== BOSS_ACTS.perkmistr.torch) return 'no turn: torch ' + EXP.torch + ' hp ' + u.hp + '/' + u.maxHp;
      EXP.torch = 80; await damageUnit(u, 1, {}); return EXP.torch === 80 || 'it happened twice';
    });
    await step('mine: the first win pays its lamp and does not end the campaign', async () => {
      await DEV.toExplore({ mission: 'perkmistr' }); G.campaignWon = false; finishExpedition(true); await sleep(200);
      if (!G.trinkets.includes('t17')) return 'no trinket'; if (G.campaignWon) return 'the campaign ended';
      return (bossWon(MISSIONS.find(m => m.id === 'perkmistr')) && !bossWon(MISSIONS.find(m => m.id === 'boss')) && !!$('#summary')) || 'win not recorded';
    });
  }

  async function smokeMine(step) { await smokeMineRules(step); await smokeMineRooms(step); await smokeMineBoss(step); }
  Object.assign(DEV, { smokeMine });
})(window.DEV);
