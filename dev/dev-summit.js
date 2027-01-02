/* The Hollow Estate: Summit regression checks (run inside smoke(); suite tag "summit").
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
    await step('summit: a finger\'s tap on its sign, or on the carriage, opens a window that stays open', async () => {
      await DEV.toExterior({ camp: String(TUNE.exterior.summitCamp), estate: 1 }); await waitFor(() => !scene().busy && scene().objectRect);
      const cv = $('#game'), r = cv.getBoundingClientRect(), a = toVirtual(cv, r.left, r.top), b = toVirtual(cv, r.right, r.bottom);
      const tap = async o => { const clientX = r.left + (o.x + o.w / 2 - a.x) / (b.x - a.x) * r.width, clientY = r.top + (o.y + o.h / 2 - a.y) / (b.y - a.y) * r.height;
        const at = { clientX, clientY, bubbles: true, cancelable: true };
        for (const t of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { ...at, pointerType: 'touch' }));
        if (!$('#modal-root .modal')) return 'nothing opened';
        // the click of a touch goes to what lies under the finger by now
        const under = document.elementFromPoint(clientX, clientY); if (under === cv) return 'the window does not cover the stage';
        let hit = false; const got = () => { hit = true; }; document.addEventListener('click', got);
        under.dispatchEvent(new MouseEvent('click', { ...at, detail: 1 })); document.removeEventListener('click', got); await sleep(40);
        if (hit || !$('#modal-root .modal')) return 'its own click reached the window';
        const wrap = $('#modal-root .modal-wrap'), away = { bubbles: true, detail: 1 }; // the next tap, beside the window, closes it
        wrap.dispatchEvent(new PointerEvent('pointerdown', away)); wrap.dispatchEvent(new MouseEvent('click', away));
        return $('#modal-root .modal') ? 'a tap beside it does not close it' : ''; };
      const sign = await tap(scene().doors.find(d => String(d.id) === 'loc:summit')); if (sign) return 'the sign: ' + sign;
      const coach = await tap(scene().objectRect); return !coach || 'the carriage: ' + coach;
    });
    await step('summit: every quest is its estate counterpart moved to the summit\'s camp (tier, offset, heirlooms)', async () => {
      await DEV.toHub({ estate: 1 }); const a = locationById('estate'), b = locationById('summit');
      const clear = (l, id) => JSON.stringify((l.firstClear || TUNE.quests.firstClear)[id]);
      const shift = locationCamp(b) - locationCamp(a);
      for (const best of [15, 20, 30]) for (const id of IDS) {
        G.path.best = best; const x = M(id), y = M(TWINS[id]), sx = missionScale(x), sy = missionScale(y);
        if (sx.camp !== sy.camp + shift || x.tier !== y.tier || x.reward !== y.reward || !(missionReward(x) > missionReward(y))) return id + ' at ' + best;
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
        if (id === 'steps') { const p = R.filter(r => r.peak); if (p.length !== 1 || p[0].type !== 'empty') return 'peak ' + p.length;
          if (roomTitle(p[0]) !== 'The Summit Cross' || !/iron cross/.test(roomFlavor(p[0]))) return 'the top has no name';
          if (roomPropKind(p[0]) !== 'summitcross') return 'no cross at the top'; }
        if (id === 'crosses' && R.filter(r => r.type === 'curio' && findCurio(r.curio).beacon).length !== m.need + 1) return 'beacons';
        const foes = R.filter(r => r.type === 'battle').length, alpha = R.filter(r => r.alpha).length;
        if (foes < (id === 'wolfroad' ? m.need + 1 : 2) || !R.some(r => r.type === 'treasure')) return id + ': foe rooms ' + foes + ', or no stash'; // the beacons take neither
        if (id === 'wolfroad' && (alpha < m.need || alpha >= foes)) return 'alpha rooms ' + alpha + ' of ' + foes;
        if (!summitProgress(m) || summitDone(m)) return id + ': progress';
      }
      return true;
    });
    await step('summit: ascent ends at the summit cross', async () => {
      await DEV.toExplore({ mission: 'steps' }); const p = EXP.map.rooms.find(r => r.peak);
      if (summitProgress(mission()).cur !== 0) return 'starts high';
      const other = EXP.map.rooms.find(r => r.id && !r.peak); EXP.map.depth[other.id] = ascentTop(); other.visited = true; // as high as the cross
      if (summitProgress(mission()).cur >= ascentTop()) return 'another clearing reads as the top'; summitEnter(p);
      return (summitDone(mission()) && summitProgress(mission()).cur === ascentTop()) || 'not done at the cross';
    });
    await step('summit: a lit beacon feeds the lantern; oil is asked for only when that is out', async () => {
      const b = SUMMIT_CURIOS.find(c => c.beacon);
      for (const use of [false, true]) {
        await DEV.toExplore({ mission: 'crosses' }); scene().speed = 8; const room = EXP.map.rooms[EXP.room];
        room.type = 'curio'; room.curio = b.n; room.cleared = false; _intSlots.clear(); EXP.prov.oil = 2; EXP.torch = use ? 0 : 50;
        if (toolReady(activeCurio()) !== use) return 'oil wanted: ' + !use; await resolveCurio(use);
        if (EXP.goal !== 1 || !room.cleared) return 'not lit (' + use + ')';
        if (EXP.torch !== (use ? 0 : 50) + TUNE.summit.beaconLight || EXP.prov.oil !== (use ? 1 : 2)) return 'cost ' + EXP.torch + ' ' + use;
      }
      return true;
    });
    await step('summit: a lantern that is out lights no beacon, one that is nearly out does, and burns up again', async () => {
      const b = SUMMIT_CURIOS.find(c => c.beacon); await DEV.toExplore({ mission: 'crosses' }); scene().speed = 8;
      const room = EXP.map.rooms[EXP.room]; room.type = 'curio'; room.curio = b.key; room.cleared = false; _intSlots.clear();
      EXP.prov.oil = 1; EXP.torch = 0; scene().curioChoice = true; updateHUD(); const cards = $$('.curio-btn');
      if (!cards[0].disabled || cards[1].disabled || !/is out/.test(cards[0].textContent)) return 'cards: ' + cards.map(c => c.textContent + c.disabled);
      await resolveCurio(false); if (EXP.goal || room.cleared) return 'lit from a dead lantern';
      EXP.torch = 4; await resolveCurio(false); return (EXP.goal === 1 && EXP.torch === 4 + TUNE.summit.beaconLight) || 'not lit from the last light: ' + EXP.torch;
    });
    await step('summit: when the hunt is won the Alpha is nowhere: no tracks, no fight, no pay', async () => {
      await DEV.toExplore({ mission: 'wolfroad' }); const r = EXP.map.rooms.find(a => a.alpha);
      if (!summitMapMark(r) || !huntComposition(r)) return 'no tracks before'; EXP.goal = mission().need;
      if (summitMapMark(r) || huntComposition(r) || /Alpha/.test(summitSignInfo(r).lbl)) return 'the tracks stayed';
      huntWin(r); return EXP.goal === mission().need || 'paid again: ' + EXP.goal;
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
    await step('summit: a clearing is the road\'s landscape, its ways out are boards on a signpost', async () => {
      await DEV.toExplore({ mission: 'steps' }); await sleep(400); const s = scene(), adj = EXP.map.adj[EXP.room];
      if (!summitOn() || isExterior()) return 'not the summit in its own mode';
      const ids = s.doors.map(d => d.id).sort().join(); if (ids !== [...adj].sort().join()) return 'boards ' + ids + ' vs ' + adj;
      const back = EXP.map.rooms[adj[0]]; back.visited = true; EXP.prevRoom = adj[0];
      if (!/Back/.test(summitSignInfo(back).lbl) && intBackId(EXP.room) === adj[0]) return 'no way back named';
      return walkOnHint() === 'Tap a signpost to walk on' || walkOnHint();
    });
    await step('dark: doors, summit boards, the map and spoken names tell the same in every light', async () => {
      const words = r => { const out = [], ctx = document.createElement('canvas').getContext('2d'); // what the door plaque writes
        ctx.fillText = x => { out.push(x); }; doorPlaque(ctx, r, doorSight(r), 200, 200, 400, false, 0); return out[0]; };
      for (const mission of ['short', 'steps']) { await DEV.toExplore({ mission }); await sleep(300);
        const id = EXP.map.adj[EXP.room].find(i => !EXP.map.rooms[i].visited), r = EXP.map.rooms[id];
        for (const [band, t] of [0, 10, 30, 60, 90].entries()) for (const scouted of [false, true])
          for (const type of ['battle', 'boss', 'curio', 'treasure', 'rest', 'empty']) {
            EXP.torch = t; Object.assign(r, { type, scouted, visited: false, cleared: false, peak: false, alpha: false });
            r.curio = type === 'curio' ? CURIOS[0].n : null; scene().mapOpen = true; renderMinimap();
            const b = $(`#minimap [data-a1="${id}"]`), sign = summitOn() ? summitSignInfo(r).ic : doorWords(r, doorSight(r)).icon, map = b.dataset.ic[0];
            const at = `${mission} ${type} light ${band} ${scouted ? 'scouted' : 'unscouted'}: sign ${sign}, map ${map}`;
            const same = map === sign || summitOn() && doorSight(r) === 2; // the Summit's signs have marks of their own (☠)
            if (!same || (sign === '?') !== (map === '?') || (sign === '✧') !== (map === '✧')) return at;
            if (band < 4 && !scouted && sign !== '?') return 'unscouted but read: ' + at;
            const said = doorName(id); if (summitOn() ? !said.includes(summitSignInfo(r).lbl) : (said === 'Unexplored door') !== (sign === '?')) return said + ' · ' + at;
          }
        if (summitOn()) { EXP.torch = 0; const seen = ['battle', 'boss', 'empty'].map(type => { Object.assign(r, { type, scouted: false }); return summitSignInfo(r).lbl; });
          if (new Set(seen).size !== 1) return 'Pitch Black gives the boss away: ' + seen; }
        scene().mapOpen = false; renderMinimap(); }
      return true;
    });
    await step('summit: a clearing the party is done with wears a tick on its board and its pouch, like a door; a quiet one unseen does not', async () => {
      await DEV.toExplore({ mission: 'steps' }); const s = scene(), id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id], w = /** @type {any} */(window), f = w.doneBadge;
      Object.assign(r, { type: 'empty', cleared: true, scouted: true }); EXP.torch = 95; let ticks = 0; w.doneBadge = (...a) => { ticks++; f(...a); };
      try { for (const visited of [false, true]) { r.visited = visited; ticks = 0; s.doors = []; updateHUD();
        if (!await waitFor(() => s.doors.length > 0 && (ticks > 0 || !visited), 4000)) return 'no tick on the board';
        await sleep(60); const pouch = $(`.way[data-a1="${id}"]`).textContent.includes('✓');
        if (!!ticks !== visited || pouch !== visited) return `visited ${visited}: board ${ticks}, pouch ${pouch}`; }
      } finally { w.doneBadge = f; }
      return true;
    });
    await step('summit: walk to the next clearing and back', async () => {
      await DEV.toExplore({ mission: 'storm' }); scene().speed = 6; const from = EXP.room, to = EXP.map.adj[from][0], r = EXP.map.rooms[to];
      r.type = 'empty'; r.cleared = true; moveToRoom(to); if (!await waitFor(() => EXP.room === to && !scene().busy, 12000)) return 'never arrived';
      if (!EXP.storm) return 'the storm did not rise';
      moveToRoom(from); return (await waitFor(() => EXP.room === from && !scene().busy, 12000)) || 'never came back';
    });
    await step('summit: a slide lies out on the trail: no signpost there, a saved game comes back to it, then the walk goes on', async () => {
      await DEV.toExplore({ mission: 'steps' }); hideGuide(); scene().speed = 6; const from = EXP.room, to = EXP.map.adj[from][0], r = EXP.map.rooms[to], w = /** @type {any} */(window), post = w.drawSignpost;
      r.type = 'empty'; r.cleared = true; EXP.prov.shovel = 1; DEV.event = 'blocked'; let posts = 0, fell = false;
      try { moveToRoom(to); if (!await waitFor(() => { fell = fell || (scene().blockFall ?? 1) < 1; return blockHere() && !scene().busy; }, 15000)) return 'nothing blocks the way';
        DEV.event = null; if (fell) return 'it falls from the sky'; if (EXP.room !== from) return 'the party walked past it';
        G = /** @type {Game} */ (normalizeSave(JSON.parse(JSON.stringify(G)))); EXP = G.expedition; render(); hideGuide(); scene().speed = 6;
        if (!await waitFor(() => blockHere() && !scene().busy && scene().objectRect, 8000)) return 'a saved game forgets the slide';
        w.drawSignpost = (...a) => { posts++; post(...a); }; await sleep(150); w.drawSignpost = post; if (posts || scene().doors.length) return 'a signpost stands on the trail';
        void clearBlock(true); return (await waitFor(() => EXP.room === to && !scene().busy, 20000)) && !EXP.block && !EXP.prov.shovel || 'never arrived';
      } finally { DEV.event = null; w.drawSignpost = post; }
    });
    await step('summit, upright phone: going back every hero turns round, both signposts slide by, the way back points back', async () => {
      await DEV.toExplore({ mission: 'steps' }); const s = scene(), from = EXP.room, to = EXP.map.adj[from][0], r = EXP.map.rooms[to], w = /** @type {any} */(window);
      r.type = 'empty'; r.cleared = true; r.visited = true; EXP.prevRoom = from; EXP.room = to; _intSlots.clear(); updateHUD(); s.speed = 2; await sleep(150);
      const looks = () => partyHeroes().map(h => (s.heroAnim[h.id] || {}).back ? -1 : 1), place = w.summitPlace, posts = /** @type {Record<string,number[]>} */({});
      const q = { back: true }, st = /** @type {any} */({ walking: 1, facing: 1 });
      if (!heroBack(q, st, false) || heroBack(q, st, true)) return 'a hero turns on the spot, not with his step';
      if (!summitSignInfo(EXP.map.rooms[from]).back) return 'the board of the way back points ahead';
      const b = s.doors[s.doors.length - 1]; if (b.id !== from || b.x + b.w / 2 > extPostX(r)) return 'the way back is not the stub under the ways on, behind the post';
      if (looks().some(l => l !== 1)) return 'standing, they look ' + looks();
      w.summitPlace = (c, t, id, off, D) => { if (s.facing < 0) (posts[id] = posts[id] || []).push(off); place(c, t, id, off, D); };
      try { moveToRoom(from);
        if (!await waitFor(() => s.walking && looks().every(l => l === -1), 3000)) return 'walking back, they look ' + looks();
        if (!await waitFor(() => s.walking < 0 && looks().every(l => l === 1), 12000)) return 'they do not turn on the last step';
        if (!await waitFor(() => EXP.room === from && !s.busy, 12000)) return 'never came back';
      } finally { w.summitPlace = place; }
      for (const id of [from, to]) { const p = posts[id] || []; if (p.length < 2) return 'no signpost of ' + id + ' on the way';
        if (p.some((x, i) => i && x < p[i - 1] - 1)) return 'the signpost of ' + id + ' slides the wrong way'; }
      return (await waitFor(() => looks().every(l => l === 1), 2000)) || 'there, they still look ' + looks();
    });
    await step('summit, upright phone: one landmark at a time, the clearing left behind is off the screen before the next one shows', async () => {
      await DEV.toExplore({ mission: 'steps' }); const from = EXP.room, to = EXP.map.adj[from][0], M = EXP.map.rooms;
      for (const [a, b] of [['empty', 'empty'], ['treasure', 'empty'], ['empty', 'treasure'], ['treasure', 'curio']]) {
        Object.assign(M[from], { type: a }); Object.assign(M[to], { type: b, curio: b === 'curio' ? 'The Hay Rack' : null });
        const D = summitLeg(from, to, false); if (D !== summitLeg(to, from, true)) return `${a} > ${b}: another way back`;
        if (!PORTRAIT) { if (D < VW * TUNE.summit.legMin) return `${a} > ${b}: only ${D} px on a wide screen`; continue; } // there it dissolves behind the party
        for (let d = 0; d <= D; d += 4) if (summitReach(M[from])[1] - d > 0 && summitReach(M[to])[0] + D - d < VW - 1) return `${a} > ${b}: both in view after ${d} of ${D} px`; }
      return true;
    });
    await step('summit, upright phone: a trail wide enough for every foot, finds and signposts stand on its far edge, who goes up to them in its middle', async () => {
      for (const go of [() => DEV.toExplore({ mission: 'steps' }), () => DEV.toExterior({ camp: '4' })]) { await go();
        if (pathUp() < 12 || pathDn() < 8) return 'the path is a thread: ' + [pathUp(), pathDn()]; // boots reach some 9 px up from the line
        const up = EFLOOR - vergeY(); if (up < 9 || up > pathUp()) return 'finds stand off the far edge of the path: ' + up;
        const feet = objFeetY(objY()) - EFLOOR; if (objY() !== vergeY() || PORTRAIT && feet) return 'the hero at a find stands off the path: ' + feet; }
      return true;
    });
    await step('summit: the weather of the next clearing comes on the way there, not at a stroke on arrival', async () => {
      const f = summitMix, off = QUAL.off, was = QUAL.step; QUAL.off = true; QUAL.step = 0;
      try { await DEV.toExplore({ mission: 'storm' }); const s = scene(), to = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[to]; r.type = 'empty'; r.cleared = true;
        EXP.storm = TUNE.summit.stormHard - 1; await sleep(120); if (f().join() !== '1,1,0') return 'before: ' + f(); s.speed = 3; moveToRoom(to);
        if (!await waitFor(() => s.transit, 3000)) return 'no walk'; const tr = s.transit; // every point of the walk, however few frames a busy machine draws
        const at = p => { s.transit = { ...tr, p }; const [x, , k] = f(); s.transit = tr; return k || (x === 2 ? 1 : 0); }, seen = Array.from({ length: 101 }, (_, i) => at(i / 100));
        if (seen[0] !== 0 || seen[100] !== 1) return `from ${seen[0]} to ${seen[100]}`;
        const jump = Math.max(...seen.map((k, i) => i ? k - seen[i - 1] : 0)); if (seen.some((k, i) => i && k < seen[i - 1]) || jump > .06) return 'at a stroke: ' + jump;
        if (!await waitFor(() => !s.busy, 12000)) return 'never arrived'; await sleep(120);
        return f().join() === '2,2,0' && !SUM_OVER || 'after: ' + f() + (SUM_OVER ? ', its canvas is kept' : '');
      } finally { QUAL.off = off; QUAL.step = was; }
    });
    await step('summit, upright phone: no board reaches the find beside it, the summit cross and Krakonoš’s seat included', async () => {
      for (const [mission, set] of /** @type {[string, any][]} */([['steps', { peak: 1 }], ['krakonos', { type: 'boss' }], ['steps', { type: 'treasure' }], ['steps', { type: 'curio', curio: 'The Hay Rack' }]])) {
        await DEV.toExplore({ mission }); const s = scene(), m = EXP.map, r = m.rooms.find(q => set.peak ? q.peak : set.type === 'boss' ? q.type === 'boss' : q.id && m.adj[q.id].length > 1);
        if (!set.peak) Object.assign(r, set); r.cleared = set.type === 'boss' || !!set.peak; r.visited = true; EXP.prevRoom = m.adj[r.id][0]; EXP.room = r.id; s.suppressAuto = r.id; _intSlots.clear(); updateHUD();
        await sleep(150); if (!s.signBox) return 'no signpost: ' + JSON.stringify(set);
        const k = clamp(L.sprite / 272, .52, 1.18), half = { summitcross: 62, boss: 104 }[roomPropKind(r)] || -FOOT_ROOM[roomPropKind(r)]; // its body, not its snow
        const gap = roomObjX(r.type) - half * k - s.signBox.r; if (gap < 0) return `${roomPropKind(r)}: the boards reach ${Math.round(-gap)} px into it`; }
      return true;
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
    await step('curio cards: a weather cross says it always lights and what it gives, a quirk counts on both sides', async () => {
      await DEV.toExplore({ mission: 'crosses' }); const room = EXP.map.rooms[EXP.room]; room.type = 'curio'; room.curio = SUMMIT_CURIOS.find(c => c.beacon).key;
      room.cleared = false; EXP.prov.oil = 2; scene().curioChoice = true; const n = TUNE.summit.beaconLight, cards = torch => { EXP.torch = torch; updateHUD(); return $$('.curio-btn').map(b => b.textContent); };
      const lit = cards(50); if (lit.length !== 1 || !lit[0].includes(`+${n} light`)) return 'a burning lantern: ' + lit.join(' | '); const t = cards(0);
      if (t.length !== 2 || t.some(x => !x.includes('Lights the beacon') || /Reward|Harm/.test(x))) return 'cards: ' + t.join(' | ');
      if (!t[0].includes('lantern is out') || !t[1].includes(`+${n} light`)) return 'the gain is not said: ' + t.join(' | ');
      const odds = curioOdds([['stress', .5, ''], ['quirk', .5, '']]).join(); return odds === 'possible,likely' || 'a quirk left out: ' + odds;
    });
    await step('a seal is told once: on the summary, or in the village when the game was closed there', async () => {
      await DEV.toExplore({ mission: 'krakonos' }); G.sealsSeen = sealsHeld(); finishExpedition(true); await sleep(200);
      if (!/Seal \d of/.test($('#summary').innerText)) return 'the summary does not say it';
      if (G.sealsSeen >= sealsHeld()) return 'marked before it was read';
      returnToVillage(); await sleep(150); if ($('[data-vh="seal"]')) return 'the village says it again';
      G.sealsSeen--; render(); const again = !!$('[data-vh="seal"]'); closeModal(); return again || 'a seal nobody was told of stays silent';
    });
  }

  async function smokeSummit(step) {
    await smokeSummitRules(step); await smokeSummitMaps(step); await smokeSummitPlay(step); await smokeSummitRooms(step);
  }
  Object.assign(DEV, { smokeSummit, summitState });
})(window.DEV);
