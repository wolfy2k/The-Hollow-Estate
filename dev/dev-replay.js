/* The Hollow Estate: checks of recorded fights (run inside smoke(); suite tag "replay").
   A real fight is written down (js/record.js, js/record-store.js: the browser's store of tests), read back after a reload in the middle of it,
   and played again from the Archive (js/replay.js). That every foe, class and place plays as written: npm run sim -- replays. */
'use strict';
(function (DEV) {
  const { sleep, waitFor } = DEV;
  /** The party fights on its own: the first skill that has a target. Ends when `until` says so or the fight is over. */
  const fightOn = until => waitFor(() => { const C = EXP && EXP.combat; if (!C || until && until(C)) return true;
    const u = C.phase === 'player' && activeUnit(); if (!u || u.side !== 'hero') return false;
    const sk = usableSkills(u).find(s => validTargets(u, s).length); if (!sk) { passTurn(); return false; }
    const ts = validTargets(u, sk); executeSkill(u, sk, sk.to === 'party' || sk.aoe ? ts : [ts[0]]); return false; }, 60000, 20);
  const press = act => { const b = $(`[data-act="${act}"]`); if (b) b.click(); return !!b; };
  const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const text = s => ($(s) || { textContent: '' }).textContent;
  let week = 0; const round = () => EXP.combat.round, speed = () => RP.speed;
  /** The page of the recorded week, open and paid for, with its button to watch. */
  async function toPage() { if (!bookHas('page', week)) { G.gold = 9999; bookBuy('page', week); } UI.archTab = 'weeks'; archiveFresh();
    archivePick(week, true); return waitFor(() => $('#modal-root [data-act="replayOpen"]'), 4000); }

  async function replayChecks(step) { const was = REC_STORE.off; REC_STORE.off = false; await recClear();
    try { await record(step); await play(step); await old(step); await way(step); await shows(step); } finally { if (RP) replayClose(); await recClear(); REC_STORE.off = was; } }

  async function record(step) {
    await step('replay: a fight is written down, also over a reload in the middle of it, and the way walked with it', async () => {
      await DEV.toCombat({ enemies: 'hound,servant' }); week = G.week;
      if (!await fightOn(C => C.round >= 2 && C.phase === 'player')) return 'the fight stands still';
      const mark = EXP.combatState.rec; if (!mark || !mark.len) return 'the save does not know the record';
      await sleep(80); EXP = deserializeExp(JSON.parse(JSON.stringify(EXP))); render(); // as a reload does (js/hub.js)
      if (!EXP.combat || !REC || REC.n !== mark.n) return 'the record does not go on after a reload';
      if (!await fightOn()) return 'the fight stands still after the reload';
      await sleep(80); const o = await recGet(recKey(week, mark.n)), f = (EXP.fights || [])[0];
      if (!o || !o.end || !o.start || o.wait) return 'record: ' + JSON.stringify(o).slice(0, 80);
      const rounds = Array.from({ length: o.end.r }, (_, i) => i + 1).join();
      if (o.acts.filter(a => a.r).map(a => a.r).join() !== rounds) return 'rounds are missing or double';
      if (!f || f.how !== o.end.how || f.r !== o.end.r) return 'line: ' + JSON.stringify(f);
      return EXP.route.some(s => s.e.some(e => e.k === 'fight')) || 'the way does not know of the fight';
    });
    await step('replay: the page of the week lists its fights with a button to watch', async () => {
      const cid = G.cid; if (!EXP.over) finishExpedition(true); await sleep(200);
      const t = bookData().weeks[week].trip; if (!t.fights || !t.fights.length) return 'no fights in the book';
      const way = await recGet(recKey(week, 0)); if (!way || !way.stops.length || !way.rooms.length) return 'the way walked is not kept';
      const fight = await recGet(recKey(week, 1)); EXP = null; await DEV.toVillage({ book: '3', freeze: '1', estate: '1' });
      if (await recHave(week).then(l => l.length)) return 'a new campaign keeps the old records';
      G.week = Math.max(G.week, week + 1); G.cid = cid; await recPut(recKey(week, 1), fight);
      bookData().weeks[week] = { ev: [], trip: t }; return await toPage() || 'no button: ' + text('#modal-root .ros-detail').slice(0, 200);
    });
  }

  async function play(step) {
    await step('replay: the small view plays on the page itself, and any press outside it puts it away first', async () => {
      const g = JSON.stringify(G), line = window.stageAhead; let big = 0; window.stageAhead = (...a) => { if (!RP) big++; return line(...a); };
      try { press('replayOpen'); if (!await waitFor(() => RP && EXP && EXP.combat && round() > 0, 8000)) return 'did not open'; } finally { window.stageAhead = line; }
      if (big) return 'the small view waits for the whole big stage';
      if (!RP.mini || !$('.arch .rp-mini #game') || !$('#vdock') || $('.game-shell')) return 'not in the window';
      if (!/Round 1 of/.test(text('#rp-round')) || $$('.rp-bar [data-act]').length !== 5) return 'head: ' + text('#rp-round');
      if (soundWhere().air !== 'village') return 'the village went silent'; await sleep(200);
      if (VW !== MINI.w) return 'layout ' + VW;
      for (const u of allUnits()) if (!u.dead && (u.x < 20 || u.x > VW - 20)) return u.name + ' stands outside';
      key('Escape'); await sleep(100); if (RP || EXP || !$('.arch [data-act="replayOpen"]')) return 'Esc does not lead back to the page';
      press('replayOpen'); if (!await waitFor(() => RP && EXP && EXP.combat, 8000)) return 'did not open again';
      $('#vdock [data-act]').click(); await sleep(150); if (RP || EXP || UI.screen !== 'hub') return 'a press outside does not end it';
      const real = G; if (!await toPage()) return 'no page'; press('replayOpen'); if (!await waitFor(() => RP && EXP && EXP.combat, 8000)) return 'did not open a third time';
      onBackButton(); if (RP || EXP || G !== real) return 'the back button closes the window and the fight goes on without it';
      if (!await toPage()) return 'no page'; press('replayOpen'); archiveTab('foes'); await sleep(2800); if (RP || $('.rp-mini')) return 'it plays on a page turned to meanwhile';
      if (JSON.stringify(G) !== g) return 'the campaign has changed'; return await toPage() || 'no page after it';
    });
    await step('replay: enlarged it runs as it was written, the keys lead through it, and the village is untouched', async () => {
      const g = JSON.stringify(G), saved = localStorage.getItem(SAVE_KEY), state = () => JSON.stringify(recState(EXP.combat, [])); press('replayOpen');
      if (!await waitFor(() => RP && $('.rp-mini [data-act="replayBig"]'), 8000)) return 'no button to enlarge'; press('replayBig');
      if (!await waitFor(() => RP && EXP && EXP.combat && EXP.combat.round > 0, 8000)) return 'did not open';
      if (speed() !== 2 || !/Round 1 of/.test(text('#hud-title'))) return 'head: ' + text('#hud-title') + ' ×' + speed();
      if ($$('#skill-bar .skill-card').length || !$('.rp-bar')) return 'the dock of a fight is there';
      key(' '); await sleep(50); const at = RP.i, seen = state(); await sleep(700);
      if (!RP.paused || RP.i !== at || state() !== seen) return 'a pause does not stand still';
      key('ArrowRight'); if (round() !== 2 || !RP.paused) return 'next round: ' + round();
      key('ArrowLeft'); key('ArrowLeft'); if (round() !== 0) return 'back to the start: ' + round();
      key(' '); press('replaySpeed'); if (speed() !== 4) return 'speed ×' + speed();
      if (!await waitFor(() => RP.over && $('#modal-root .foot [data-act="replayClose"]'), 60000)) return 'no end';
      const { lost, drift } = RP; if (lost || drift) return `not as written: lost ${lost}, drift ${drift}`;
      press('replayClose'); await sleep(150);
      if (RP || EXP || UI.screen !== 'hub' || !$('#modal-root .arch [data-act="replayOpen"]')) return 'not back on the page';
      if (JSON.stringify(G) !== g) return 'the campaign has changed';
      return localStorage.getItem(SAVE_KEY) === saved || 'something was saved';
    });
  }

  async function old(step) {
    await step('replay: a record from older rules still plays; one of a foe that is gone says so; a new campaign forgets them', async () => {
      const k = recKey(week, 1), o = await recGet(k); o.acts.find(a => a.u < 10 && a.s).s = 'No Such Skill';
      o.acts.filter(a => a.r)[1].st.heroes[0].hp = 7; await recPut(k, o); await toPage(); press('replayOpen');
      if (!await waitFor(() => RP && EXP && EXP.combat, 8000)) return 'did not open'; replaySpeed();
      if (!await waitFor(() => RP.over, 60000)) return 'no end with a missing skill';
      if (!RP.drift) return 'the drift was not seen'; replayClose();
      o.start.foes[0] = 'nobody'; await recPut(k, o); await sleep(100); press('replayOpen'); await sleep(400);
      if (RP || UI.screen !== 'hub' || !/faded/.test(document.body.textContent)) return 'no word about a page that cannot be shown';
      await recClear(); return (await recHave(week)).length === 0 || 'records are still there';
    });
  }
  async function way(step) {
    await step('replay: the map of the way shows every stop, walks by itself, and its fights are where they were fought', async () => {
      for (const [id, camp, n] of /** @type {[string, number, number][]} */ ([['exterior', 0, 14], ['long', 0, 12]])) {
        let got = 0; for (let k = 0; k < 9 && !got; k++) { await demoWay(2, id, camp, n); got = bookData().weeks[2].trip.fights.length; } // the map is another every time
        hubTab('archive'); archivePick(2, true);
        if (!await waitFor(() => $('.way-map'), 3000)) return id + ': no map';
        const w = archHave.way, box = $('.way-map').getBoundingClientRect(), on = w.rooms.filter(r => r.on).length;
        if ($$('.way-b').length !== on) return `${id}: ${$$('.way-b').length} stops of ${on}`;
        for (const b of $$('.way-b')) {
          const r = b.getBoundingClientRect(), out = r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1;
          if (out) return id + ': a stop lies outside the map: ' + b.getAttribute('aria-label');
        }
        const f = w.stops.findIndex(s => s.e.some(e => e.k === 'fight')); if (f < 0) return id + ': no fight on the way';
        wayStop(f); if (!$('.way-ev .arch-fight')) return id + ': the fight is not at its stop';
        wayStop(0); if (!text('.way-now').includes('Stop 1 of ' + w.stops.length)) return id + ': ' + text('.way-now').slice(0, 60);
        wayStop(99); await waitFor(() => _way.at === w.stops.length - 1, 4000); press('wayWalk'); // from the end: at the start at once, never backwards
        if (UI.archStop !== 0 || _way.at !== 0) return `${id}: the lantern walks back from ${_way.at}`; if (!await waitFor(() => UI.archStop >= 1, 4000)) return id + ': it does not walk'; press('wayWalk');
        const at = UI.archStop; await sleep(WAY.ms + 200); if (UI.archWalk || UI.archStop !== at) return id + ': it does not stop';
        wayStep(99); if (UI.archStop !== w.stops.length - 1 || !$('.way-now [data-act="wayStep"][disabled]')) return id + ': no end of the way';
      }
      closeModal(); return true;
    });
  }
  async function shows(step) {
    await step('replay: every skill has a preview; it plays on the hero page, steps from skill to skill, and leads back to its place', async () => {
      closeModal(); const h = G.roster[0], g = JSON.stringify(G), saved = localStorage.getItem(SAVE_KEY); heroDetail(h.id);
      const was = { level: h.level, pick: h.pick }, btns = () => $$('#modal-root .sk-row [data-act="skillShow"]');
      h.level = 0; heroDetail(h.id);
      const n = [0, 1, 2, 3].map(p => { $(`#modal-root [data-act="skillPlace"][data-a2="${p}"]`).click(); return btns().length; }).join();
      const playing = i => waitFor(() => RP && RP.show && RP.show.i === i && EXP && EXP.combat && $('.rp-show #game'), 8000);
      if (n !== '1,1,1,3') return 'previews: ' + n; const master = btns().find(b => b.dataset.a2 === '5');
      master.scrollIntoView(); const top = $('.ros-detail').scrollTop; master.click(); if (!await playing(5)) return 'did not open';
      if (text('.rp-show h3') !== CLASSES[h.cls].skills[5].n || $$('.rp-show .rp-bar [data-act]').length !== 3) return 'head: ' + text('.rp-show h3');
      scene().speed = 12; if (!await waitFor(() => RP.over, 20000)) return 'no end';
      if (RP.lost || RP.rec.acts.length > RP.i) return 'not to its end'; if (!/Again/.test(text('#rp-bar'))) return 'no way to see it again';
      press('replayPause'); if (RP.over || !EXP.combat) return 'again does not start it';
      const l = showOrder(h); key('ArrowRight'); if (!await playing(l[0])) return 'the next after the last is not the first';
      press('skillShowStep'); if (!await playing(5)) return 'back does not lead to the last'; key('Escape'); await sleep(100);
      if (RP || EXP || UI.screen !== 'hub' || btns().length !== 3) return 'not back on the page';
      if (Math.abs($('.ros-detail').scrollTop - top) > 60 || (/** @type {any} */ (document.activeElement)).dataset.a2 !== '5') return 'not back at its card';
      btns()[0].click(); btns()[1].click(); if (!await playing(4)) return 'two presses: ' + (RP && RP.show.i);
      $('#vdock [data-act]').click(); await sleep(150); if (RP || EXP || UI.screen !== 'hub') return 'a press outside does not end it';
      heroDetail(h.id); btns()[0].click(); closeModal(); await sleep(2800); if (RP || $('.rp-show')) return 'it plays in a window that is closed';
      Object.assign(h, was); return JSON.stringify(G) === g && localStorage.getItem(SAVE_KEY) === saved || 'the campaign has changed';
    });
  }
  /** A made-up expedition of week w for pictures and checks: a real map, walked by the real writer (js/record.js), with one of everything
      on it; `fights`: records to play, put on its fights in turn. */
  async function demoWay(w, id = 'exterior', camp = 0, stops = 14, fights = []) {
    const was = EXP, week0 = G.week, road = id === 'exterior', m = missionById(id), map = road ? genExteriorMap(camp) : genMap(m);
    const lines = [], b = bookData(), start = map.rooms[0]; G.week = w;
    EXP = /** @type {any} */ ({ missionId: id, mode: road ? 'exterior' : 'interior', map, room: 0, depth: start.depth || 0, startCamp: camp,
      torch: 100, gold: 0, party: G.roster.slice(0, 4).map(h => h.id), route: [] }); routeStop();
    const seen = new Set([0]), hurt = partyHeroes().map(h => ({ h, hp: h.hp, stress: h.stress }));
    for (let i = 1; i < stops; i++) {
      if (road) expandCrossroads(EXP.room); const near = (map.adj[EXP.room] || []).filter(x => !road || map.rooms[x].depth > EXP.depth);
      const to = near.find(x => !seen.has(x)) ?? near[0]; if (to == null) break; const r = map.rooms[to]; seen.add(to);
      if (road && i % 4 === 1) { EXP.roadLeg = /** @type {any} */ ({ to }); routeNote('find', { c: CURIOS[0].key, o: CURIOS[0].bare[0][0] }); EXP.roadLeg = null; }
      EXP.room = to; EXP.depth = r.depth || 0; EXP.torch = Math.max(8, EXP.torch - 9); EXP.gold += r.type === 'battle' ? 60 : 25;
      partyHeroes().forEach((h, k) => { h.hp = Math.max(2, h.hp - (i + k) % 4); h.stress += (i * k) % 5; }); routeStop();
      if (r.type === 'milestone') { routeNote('camp', { c: r.camp }); routeNote('rest'); } else if (r.type === 'rest') routeNote('rest');
      else if (r.type === 'treasure') routeNote('chest'); else if (r.type === 'curio') routeNote('find', { c: CURIOS[1].key, o: CURIOS[1].bare[0][0] });
      if (r.type === 'battle' || r.type === 'boss' || road && i % 5 === 3) { const n = lines.length + 1, rec = fights[(n - 1) % (fights.length || 1)];
        lines.push({ n, how: rec ? rec.end.how : 'won', r: rec ? rec.end.r : 3, foes: rec ? rec.start.foes : ['wolf', 'ghoul'], left: 70,
          ...(r.type === 'boss' ? { boss: true } : {}), ...(n === 3 ? { fell: [partyHeroes()[1].name] } : {}) });
        routeNote('fight', { n }); if (rec) await recPut(recKey(w, n), { ...rec, w, n }); }
    }
    routeEnd('done'); await sleep(60); const t = { m: id, how: road ? 'camp' : 'done', from: camp, ...(road ? { camp: stretchOf(EXP.depth) } : {}), gold: EXP.gold,
      crests: 2, busts: 1, finds: [], who: partyHeroes().map(h => ({ n: h.name, c: h.cls })), fights: lines };
    hurt.forEach(({ h, hp, stress }) => Object.assign(h, { hp, stress })); b.weeks[w] = { ev: (b.weeks[w] || {}).ev || [], trip: /** @type {any} */ (t) };
    if (!b.read.includes(w)) b.read.push(w); EXP = was; G.week = week0; archiveFresh();
  }
  Object.assign(DEV, { replayChecks, demoWay });
})(window.DEV);
