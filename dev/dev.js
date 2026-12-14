/* The Hollow Estate: dev harness. NOT part of the shipped game.
   index.html loads this file only when the URL has ?seed=, ?fixture=, ?smoke= or ?compare=.
   It is a classic script that runs BEFORE js/core.js (so the seed is in place for every Math.random call)
   and wires its fixtures/smoke test to window 'load' (after js/init.js has rendered the title screen).

   URLs (open index.html with these query strings, e.g. file:///.../index.html?dev=1&speed=4&seed=1&fixture=combat):
     ?seed=N                         deterministic Math.random (mulberry32)
     ?fixture=hub[&tab=roster][&manor=1][&done=N]  (manor discovered, N manor expeditions counted: quests posted as in play)
     ?fixture=hub[&tab=roster]       new campaign, village, optional tab (estate|roster|coach|upgrades|relief|graveyard)
     ?fixture=embark                 embark screen
     ?fixture=explore                inside a fresh expedition, first room
     ?fixture=combat                 in a fight. Optional: &enemies=hound,servant,doll  &hp=1,.6,.3,1  &stress=20,75,120,170
     ?fixture=summary                expedition summary after a successful return
     ?smoke=1                        runs every scenario; result in document.title ("SMOKE PASS 38/38") and window.__smoke
   Recommended extras for tests: &dev=1&speed=4 (faster animations, see core.js). */
'use strict';
(function () {
  const q = new URLSearchParams(location.search);

  /* ---- deterministic randomness ---- */
  let a = (parseInt(q.get('seed') || '1', 10) || 1) >>> 0;
  /** Restart the generator from a known state (used by ?compare= to give OLD and NEW the same randomness). */
  const reseed = n => { a = n >>> 0; };
  if (q.has('seed') || q.has('smoke') || q.has('compare')) {
    /** @type {any} */ (window).__fxRandom = Math.random.bind(Math); // cosmetic randomness stays unseeded (see fxRandom in core.js)
    Math.random = function () {          // mulberry32
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---- error capture (shared by smoke) ---- */
  /** @type {string[]} */ const pageErrors = [];
  window.addEventListener('error', e => pageErrors.push(String(e.message)));
  window.addEventListener('unhandledrejection', e => pageErrors.push('promise: ' + String(e.reason && e.reason.message || e.reason)));

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  /** Poll until fn() is truthy; resolves true, or false on timeout. */
  async function waitFor(fn, ms = 8000, step = 40) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { try { if (fn()) return true; } catch (e) { /* not ready yet */ } await sleep(step); }
    return false;
  }
  const nums = s => (s || '').split(',').filter(x => x !== '').map(Number);

  /* ---- fixtures ---- */
  async function toHub(p) {
    localStorage.clear(); newGame(); await sleep(60); closeModal();
    if (p.manor || p.done != null) { manorState(parseInt(p.done || '0', 10) || 0); render(); }
    if (p.tab) hubTab(p.tab);
  }
  /** Manor discovered with the initial quests posted, then `done` counted manor expeditions (reveals quests as in play). */
  function manorState(done) {
    G.locations.manor = 'discovered'; G.quests = defaultQuests(); revealInitialQuests();
    for (let i = 0; i < done; i++) questExpeditionDone(true);
  }
  async function toEmbark() { await toHub({}); gotoEmbark(); await sleep(60); }
  async function toExplore() {
    await toHub({ manor: 1 }); gotoEmbark(); await sleep(60); startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000);
    hideGuide();
  }
  /** Enter a fight with chosen enemies; hp/stress are per hero (fractions of max / absolute). */
  async function toCombat(p) {
    await toExplore();
    const keys = (p.enemies || 'hound,servant,servant,doll').split(',');
    const room = EXP.map.rooms[EXP.room];
    room.type = 'battle'; room.cleared = false;
    room.fled = keys.map(key => ({ key, hp: 9999 }));   // reuses the "fled room keeps its enemies" path
    scene().busy = false; enterRoomCombat();
    await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    const C = EXP.combat, hp = nums(p.hp), st = nums(p.stress);
    C.heroes.forEach((u, i) => {
      if (hp[i] != null) { u.hp = Math.max(1, Math.round(u.maxHp * hp[i])); u.dispHp = u.hp; u.trailHp = u.hp; u.hero.hp = u.hp; }
      if (st[i] != null) { u.hero.stress = st[i]; u.dispStress = st[i]; }
    });
    return C;
  }
  async function toSummary() { await toExplore(); finishExpedition(true); await sleep(200); }
  /** Exterior expedition fixture ("The Ještěd Road"). Optional: &depth=N &camp=N (alias milestone=1 = camp 1) &start=N (start the run from camp N; default scratch) &road=curio|ambush */
  async function toExterior(p) {
    await toEmbark();
    const startN = Math.max(0, parseInt(p.start || '0', 10) || 0);
    if (G.path.best < startN) G.path.best = startN;
    UI.startCamp = startN; UI.mission = 'exterior'; applySuggestedProv(); startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && EXP.mode === 'exterior' && !scene().busy, 10000);
    hideGuide(); scene().enterT = 1;
    const campN = parseInt(p.camp || (p.milestone === '1' ? '1' : '0'), 10) || 0;
    const targetDepth = campN > 0 ? campN * TUNE.exterior.campInterval : Math.max(0, parseInt(p.depth || '0', 10) || 0);
    for (let d = EXP.depth || 0; d < targetDepth; d++) {
      const nextId = (EXP.map.adj[EXP.room] || [])[0];
      if (nextId == null) break;
      const nxt = EXP.map.rooms[nextId];
      nxt.visited = true; nxt.uncharted = false; nxt.cleared = true;
      EXP.prevRoom = EXP.room; EXP.room = nextId; EXP.turns++; EXP.explored++;
      EXP.depth = nxt.depth || (d + 1); EXP.maxDepth = Math.max(EXP.maxDepth || 0, EXP.depth);
      EXP.foeDepth = EXP.depth;
      EXP.gold += 65;
      expandCrossroads(nextId);
    }
    { const r = EXP.map.rooms[EXP.room]; if (r.type === 'milestone') campRecordArrival(r); }
    if ((EXP.depth || 0) > 0 && !p.road) {
      showBanner('THE JEŠTĚD ROAD', `Depth ${EXP.depth} · ${extDangerText(EXP.depth)} — push deeper, return via a Camp or Signal Flare.`, false, 2200);
    }
    if (p.road === 'curio') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'curio', curioName: EXT_CURIOS[0].n, resolved: false };
      startRoadCurio(EXP.roadLeg);
    } else if (p.road === 'ambush') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'ambush', resolved: false };
      enterRoadAmbush(EXP.roadLeg);
      await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    }
    updateHUD(); await sleep(80);
  }

  const FIXTURES = { hub: toHub, embark: toEmbark, explore: toExplore, combat: toCombat, summary: toSummary, exterior: toExterior };
  async function runFixture(name, p) {
    const f = FIXTURES[name];
    if (!f) throw new Error('unknown fixture ' + name + ' (have: ' + Object.keys(FIXTURES).join(', ') + ')');
    return f(p || Object.fromEntries(q.entries()));
  }
  /* console/automation hook: jump between fixtures in one page, e.g. __dev.runFixture('exterior', {road: 'curio'}) */
  /** @type {any} */ (window).__dev = { runFixture };

  /* ---- smoke test ---- */
  /** Play the current fight until it ends: first usable skill on the first valid target each turn. */
  async function autoPlay(maxMs = 40000) {
    const t0 = Date.now();
    while (EXP && EXP.combat && Date.now() - t0 < maxMs) {
      const C = EXP.combat;
      if (C.phase === 'player') {
        const u = activeUnit();
        const i = skillsOf(u).findIndex(sk => !skillDisabledReason(u, sk));
        if (i >= 0) { selectSkill(i); confirmSkill(); } else passTurn();
      }
      await sleep(80);
    }
    return !(EXP && EXP.combat);
  }

  /** Embark offer as one list: the quests of each listed location (shown via its destination card), then 'exterior' for the road card. */
  function embarkOffer() {
    const dests = $$('[data-act="pickDest"]').map(b => b.dataset.a1), q = [];
    dests.filter(d => d !== 'road').forEach(d => { pickDest(d); q.push(...$$('[data-act="pickMission"]').map(b => b.dataset.a1)); });
    return [...q, ...(dests.includes('road') ? ['exterior'] : [])].join();
  }
  async function smoke() {
    /** @type {[string, boolean, string][]} */ const R = [];
    const step = async (name, fn) => {
      const before = pageErrors.length;
      try { const r = await fn(); const bad = pageErrors.length > before ? ' | page error: ' + pageErrors[pageErrors.length - 1] : '';
        R.push([name, r === true && !bad, (r === true ? '' : String(r)) + bad]); }
      catch (e) { R.push([name, false, 'threw: ' + (e && e.message || e)]); }
    };
    await step('boot: title screen', () => UI.screen === 'title' || 'screen=' + UI.screen);
    await step('new campaign -> village', async () => { await toHub({}); return (UI.screen === 'hub' && G && G.roster.length >= 4) || 'screen=' + UI.screen; });
    await step('every hub tab renders', async () => {
      for (const t of ['estate', 'roster', 'coach', 'upgrades', 'relief', 'graveyard']) {
        hubTab(t); if (!(document.querySelector('#app').innerHTML.length > 300)) return 'empty tab ' + t; }
      return true; });
    await step('real button clicks dispatch (registerFns + ACTIONS)', async () => {
      await toHub({ manor: 1 }); const tab = $('[data-act="hubTab"][data-a1="roster"]');
      if (!tab) return 'no roster tab button'; tab.click();
      if (UI.hubTab !== 'roster') return 'registered function not dispatched (hubTab)';
      gotoEmbark(); await sleep(60);
      const other = $$('[data-act="pickMission"]').find(b => b.dataset.a1 !== UI.mission);
      if (!other) return 'no second mission button'; const want = other.dataset.a1; other.click();
      if (UI.mission !== want) return 'ACTIONS entry not dispatched (pickMission)';
      $('[data-act="pickDest"][data-a1="road"]').click(); if (UI.mission !== 'exterior' || !$('.start-picker')) return 'road destination not picked';
      $('[data-act="pickDest"][data-a1="manor"]').click(); return (curDest() === 'manor' && UI.mission !== 'exterior') || 'manor destination not picked'; });
    await step('hero detail modal opens', () => { heroDetail(G.roster[0].id); const ok = !!document.querySelector('#modal-root .modal, #modal-root [role=dialog]'); closeModal(); return ok || 'no modal'; });
    await step('embark screen', async () => { await toEmbark(); return (UI.screen === 'embark' && UI.party.length > 0) || 'screen=' + UI.screen; });
    await step('start expedition -> first room', async () => { await toExplore(); return (UI.screen === 'expedition' && !!EXP && !EXP.combat) || 'screen=' + UI.screen; });
    await step('retreat while exploring ends the run', async () => {
      retreatClick(); await sleep(150); confirmRetreat(); await waitFor(() => EXP && EXP.over, 6000);
      const ok = EXP && EXP.over; return ok || 'EXP.over=' + (EXP && EXP.over); });
    await step('forced fight starts (hound,servant,doll)', async () => { const C = await toCombat({ enemies: 'hound,servant,doll' });
      return (C && C.enemies.length === 3 && C.enemies[0].key === 'hound') || 'combat not as requested'; });
    await step('retreat is refused in combat', async () => { retreatClick(); await sleep(150);
      return (!!EXP.combat && !EXP.over) || 'retreat ended the fight'; });
    await step('flee keeps the same enemies', async () => {
      const room = EXP.map.rooms[EXP.room]; const keys = EXP.combat.enemies.map(u => u.key).join();
      // flee can fail (stress, stay in fight): retry a few times
      for (let i = 0; i < 12 && EXP.combat; i++) { if (EXP.combat.phase === 'player') fleeCombat(); await waitFor(() => !EXP.combat || EXP.combat.phase === 'player', 8000); }
      if (EXP.combat) return 'could not flee in 12 tries';
      return (room.fled && room.fled.map(f => f.key).join() === keys) || 'fled=' + JSON.stringify(room.fled); });
    await step('fight to victory (auto-play)', async () => {
      await toCombat({ enemies: 'servant,doll' });
      const ended = await autoPlay(60000);
      return (ended && EXP && !EXP.over) || (ended && EXP && EXP.over && 'party wiped') || 'fight did not end'; });
    await step('expedition summary renders', async () => { await toSummary(); return !!document.querySelector('#modal-root, #app') && (UI.screen !== 'expedition' || !!document.querySelector('.summary, #summary, .modal')) ; });
    await step('exterior: embark + signal flare cap', async () => {
      await toEmbark();
      UI.mission = 'short'; applySuggestedProv();
      if ((UI.prov.flare || 0) !== 0) return 'interior suggested flare=' + UI.prov.flare;
      UI.mission = 'exterior'; applySuggestedProv();
      if (UI.prov.flare !== 1) return 'exterior suggested flare=' + UI.prov.flare;
      adjProv('flare', 5);
      return Number(UI.prov.flare) === 2 || 'flare cap failed: ' + UI.prov.flare;
    });
    await step('exterior: forward-only move + 1-step map', async () => {
      await toExterior({});
      const startAdj = EXP.map.adj[0];
      if (!startAdj || startAdj.length < 2) return 'no branches';
      // force a quiet target so walk completes without random ambush blocking smoke timing
      const tgt = EXP.map.rooms[startAdj[0]]; tgt.type = 'rest'; tgt.cleared = true;
      const oldCurio = TUNE.exterior.roadCurioChance;
      TUNE.exterior.roadCurioChance = 0;
      try { await moveToRoom(tgt.id); } finally { TUNE.exterior.roadCurioChance = oldCurio; }
      if (EXP.depth !== 1 || EXP.room !== tgt.id) return 'depth/room=' + EXP.depth + '/' + EXP.room;
      if (EXP.map.adj[EXP.room].includes(0)) return 'backtracking edge exists';
      toggleMap();
      const backBtn = document.querySelector('#minimap button[data-a1="0"]');
      toggleMap();
      return !backBtn || 'back button clickable on minimap';
    });
    await step('exterior: fleeing a Foes crossroads falls back to the last signpost', async () => {
      await toExterior({});
      const tgt = EXP.map.rooms[EXP.map.adj[0][0]]; tgt.type = 'battle'; tgt.cleared = false;
      const oldCurio = TUNE.exterior.roadCurioChance, oldFlee = TUNE.combat.fleeChance;
      TUNE.exterior.roadCurioChance = 0; TUNE.combat.fleeChance = 1;
      try {
        await moveToRoom(tgt.id);
        if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000)) return 'no fight at the Foes crossroads';
        fleeCombat();
        if (!await waitFor(() => !EXP.combat && !scene().busy, 10000)) return 'flight did not finish';
      } finally { TUNE.exterior.roadCurioChance = oldCurio; TUNE.combat.fleeChance = oldFlee; }
      if (EXP.room !== 0 || EXP.depth !== 0) return 'stayed past the foes: room/depth=' + EXP.room + '/' + EXP.depth;
      return (tgt.fled && tgt.fled.length > 0 && !tgt.cleared && EXP.map.adj[0].includes(tgt.id)) || 'foes did not keep the crossroads';
    });
    await step('exterior: clicking roadside carriage investigates & resumes road', async () => {
      await toExterior({ depth: '1', road: 'curio' });
      const destId = EXP.roadLeg.to;
      const dest = EXP.map.rooms[destId]; dest.type = 'rest'; dest.cleared = true;
      await waitFor(() => !!scene().objectRect, 3000);
      if (scene().curioChoice) return 'started in curioChoice before clicking carriage';
      const tapObj = () => {
        const cv = $('#game'), r = cv.getBoundingClientRect(), o = scene().objectRect;
        const cx = r.left + (o.x + o.w / 2) * (r.width / VW), cy = r.top + (o.y + o.h / 2) * (r.height / VH);
        cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true }));
        cv.dispatchEvent(new PointerEvent('pointerup', { clientX: cx, clientY: cy, bubbles: true }));
      };
      tapObj();
      const opened = await waitFor(() => scene().curioChoice && !scene().busy, 5000);
      if (!opened) return 'clicking carriage did not open curio choices';
      $('#action-bar .curio-btn').click();
      const arrived = await waitFor(() => !EXP.roadLeg && EXP.room === destId && !scene().busy, 8000);
      return arrived || `did not finish road leg (room=${EXP.room}, dest=${destId}, leg=${!!EXP.roadLeg})`;
    });
    await step('exterior: signal flare extraction + depth bonus', async () => {
      await toExterior({ depth: '0' });
      const f0 = EXP.prov.flare; await useFlare();
      if (EXP.over || EXP.prov.flare !== f0) return 'flare allowed at depth 0';
      await toExterior({ depth: '4' });
      const curR = EXP.map.rooms[EXP.room]; curR.type = 'rest'; curR.cleared = true;
      const goldBefore = G.gold, found = EXP.gold, flaresBefore = EXP.prov.flare;
      await useFlare();
      const expected = found + exteriorDepthBonus(4).gold;
      return (EXP.over && EXP.extractedBy === 'flare' && EXP.prov.flare === flaresBefore - 1 && G.gold === goldBefore + expected)
        || `over=${EXP.over} by=${EXP.extractedBy} gold=${G.gold - goldBefore} exp=${expected}`;
    });
    await step('exterior: retreat drops 40% gold', async () => {
      await toExterior({ depth: '2' });
      const goldBefore = G.gold, crestsBefore = G.crests;
      EXP.gold = 200; EXP.crests = 2;
      retreat();
      return (EXP.over && EXP.extractedBy === 'retreat' && G.gold === goldBefore + 120 && G.crests === crestsBefore + 2)
        || `goldDelta=${G.gold - goldBefore} crestsDelta=${G.crests - crestsBefore}`;
    });
    await step('camps: fight budget per stretch (1-2 fights, never adjacent, never before a camp)', async () => {
      for (let i = 0; i < 300; i++) {
        const f = planStretchFights(i % 7), n = TUNE.exterior.campInterval, base = (i % 7) * n;
        if (f.length < 1 || f.length > 2) return 'fights=' + f.length;
        if (f.some(d => d <= base || d >= base + n - 1)) return 'fight at forbidden depth ' + f;
        if (f.length === 2 && Math.abs(f[0] - f[1]) < 2) return 'back-to-back ' + f;
      }
      for (let i = 0; i < 200; i++) {
        const n = 2, rs = /** @type {any[]} */ (Array.from({ length: n }, () => ({ type: 'battle' }))); assignThreats(rs);
        if (new Set(rs.map(r => r.threat)).size !== n || rs.some(r => !(r.threat >= 1 && r.threat <= 3))) return 'threats not distinct: ' + rs.map(r => r.threat);
      }
      const fm = { fights: {} };
      for (let d = 1; d < 60; d++) {
        for (let rep = 0; rep < 20; rep++) {
          const m = { rooms: [{ depth: d - 1, y: 0, expanded: false, roadName: '' }], edges: [], adj: [[]], depth: [0], fights: fm.fights };
          expandCrossroadsOn(m, 0);
          const foes = m.rooms.filter((r, i) => i && r.type === 'battle').length, fightDay = isFightDepth(fm, d);
          if (fightDay ? (foes < 1 || foes > 2) : foes !== 0) return `depth ${d}: ${foes} foes boards (fight depth ${fightDay})`;
        }
      }
      await toExterior({ depth: '1' });
      return (campAtDepth(5) === 1 && campAtDepth(10) === 2 && campAtDepth(4) === 0 && !isFightDepth(EXP.map, 5)) || 'camp depth maths';
    });
    await step('camps: reach camp 1, best persists, summary + return', async () => {
      G.path.best = 0; save(); await toExterior({ camp: '1' });
      const r = EXP.map.rooms[EXP.room];
      if (r.type !== 'milestone' || r.camp !== 1 || EXP.depth !== 5) return 'not at camp 1: ' + r.type + '/' + r.camp + '/' + EXP.depth;
      if (G.path.best !== 1 || !EXP.newBest) return 'best=' + G.path.best + ' newBest=' + EXP.newBest;
      if (!r.cleared) return 'camp room holds a fight';
      await extractAtMilestone(); await waitFor(() => EXP.over, 6000);
      if (!/Camp 1 reached/.test($('#summary').innerHTML)) return 'summary lacks "Camp 1 reached"';
      returnToVillage(); await sleep(150);
      const g = load();
      return (g && g.path && g.path.best === 1 && UI.screen === 'hub' && /Furthest camp reached: <b[^>]*>1</.test($('#app').innerHTML.replace(/\s+/g, ' ')))
        || 'best not persisted/shown: ' + JSON.stringify(g && g.path);
    });
    await step('camps: lower camp keeps best; depth bonus counts steps walked', async () => {
      await toExterior({ camp: '1' }); G.path.best = 3; EXP.newBest = false;
      if (campRecordArrival(EXP.map.rooms[EXP.room]) || G.path.best !== 3 || EXP.newBest) return 'best changed to ' + G.path.best;
      const bonus = extStepsWalked(); EXP.startCamp = 1;
      const walked = extStepsWalked(); EXP.startCamp = 0;
      return (bonus === 5 && walked === 0) || `steps walked ${bonus}/${walked}`;
    });
    await step('camps: oil/food/rest only at camps; new best gives a crest', async () => {
      await toExterior({ depth: '2' });
      EXP.torch = 40; const oil0 = EXP.prov.oil; EXP.prov.oil = Math.max(1, oil0); const o1 = EXP.prov.oil; useOil();
      if (EXP.prov.oil !== o1 || EXP.torch !== 40) return 'oil usable on the road';
      await toExterior({ camp: '1' });
      if (EXP.crests < TUNE.exterior.newBestCrests) return 'no new-best crest: ' + EXP.crests;
      EXP.torch = 40; EXP.prov.oil = Math.max(1, EXP.prov.oil); const o2 = EXP.prov.oil; useOil();
      if (EXP.prov.oil !== o2 - 1) return 'oil refused at camp';
      const h = partyHeroes()[0]; h.hp = 1; await restAtCamp();
      if (h.hp <= 1) return 'camp rest did not heal';
      const hp = h.hp; await restAtCamp();
      return h.hp === hp || 'camp rest repeatable';
    });
    await step('start-from picker: continue from best, lower camp keeps best, scratch', async () => {
      await toHub({}); G.path.best = 3; gotoEmbark(); UI.mission = 'exterior'; render();
      if (Number(UI.startCamp) !== 3 || !/Continue from Camp 3/.test($('#app').innerHTML)) return 'default not best: ' + UI.startCamp;
      pickStart(2); stepStart(-1); if (Number(UI.startCamp) !== 1) return 'stepper: ' + UI.startCamp;
      pickStart(99); if (Number(UI.startCamp) !== 3) return 'not clamped to best: ' + UI.startCamp;
      pickStart(2); startExpedition(); await sleep(60);
      const r = EXP.map.rooms[EXP.room], step5 = TUNE.exterior.campInterval;
      if (Number(EXP.startCamp) !== 2 || EXP.depth !== 2 * step5 || r.type !== 'milestone' || r.camp !== 2) return 'bad start room ' + JSON.stringify([EXP.startCamp, EXP.depth, r.type, r.camp]);
      if (Number(G.path.best) !== 3 || EXP.newBest || extStepsWalked() !== 0) return 'best/newBest/steps off: ' + G.path.best + EXP.newBest;
      if (campRecordArrival({ camp: 3, depth: 3 * step5 }) || Number(G.path.best) !== 3 || EXP.newBest) return 'camp 3 (= best) counted as new';
      if (!campRecordArrival({ camp: 4, depth: 4 * step5 }) || G.path.best !== 4) return 'camp beyond best not recorded';
      await toExterior({ start: '0' }); // scratch: depth 0, entrance room
      return (Number(EXP.startCamp) === 0 && EXP.depth === 0 && EXP.map.rooms[EXP.room].type === 'entrance') || 'scratch start wrong';
    });
    await step('locations: new game hides the manor in embark; village shows a rumour', async () => {
      await toHub({}); if (G.locations.manor !== 'hidden') return 'manor not hidden: ' + JSON.stringify(G.locations);
      if (!/Rumours of a manor/.test($('#app').innerHTML) || !$('.dest-unknown')) return 'no rumour card on the estate tab';
      const road = $('[data-act="embarkTo"][data-a1="road"]'); if (!road || $('[data-act="embarkTo"][data-a1="manor"]')) return 'village destinations wrong';
      road.click(); await sleep(40); if (UI.screen !== 'embark') return 'village road card did not open embark';
      const ids = embarkOffer();
      return (ids === 'exterior' && UI.mission === 'exterior') || 'embark lists ' + ids; });
    await step('locations: camp 3 shows a board, tapping discovers the manor, embark lists its missions', async () => {
      await toExterior({ camp: '3' }); await sleep(250); const s = scene(), room = EXP.map.rooms[EXP.room];
      const d = s.doors.find(x => String(x.id) === 'loc:manor');
      if (room.loc !== 'manor' || !d) return 'no location board at camp 3: ' + room.loc + ' doors=' + s.doors.map(x => x.id);
      const n = s.doors.length; await discoverLocation('manor');
      if (G.locations.manor !== 'discovered' || EXP.room !== room.id) return 'not discovered / party moved';
      await sleep(250); if (s.doors.some(x => String(x.id) === 'loc:manor') || s.doors.length !== n - 1) return 'board still drawn';
      if (JSON.parse(localStorage.getItem(SAVE_KEY)).locations.manor !== 'discovered') return 'not saved';
      finishExpedition(true); await sleep(200); UI.screen = 'hub'; gotoEmbark(); await sleep(60);
      const ids = embarkOffer();
      return (ids === 'short,gather,exterior' && G.quests.revealed.join() === 'short,gather') || 'embark lists ' + ids + ' / ' + G.quests.revealed; });
    await step('quests: discovery posts exactly 2; the board marks them NEW until embark is viewed', async () => {
      await toHub({ manor: 1 }); hubTab('estate'); const h = () => $('#app').innerHTML;
      if (G.quests.revealed.join() !== 'short,gather') return 'revealed ' + G.quests.revealed;
      if ((h().match(/nb-new/g) || []).length < 2 || !/More notices will be pinned/.test(h())) return 'board lacks NEW markers / teaser';
      gotoEmbark(); await sleep(40); hubTab('estate'); if (/class="nb-new"/.test(h())) return 'NEW not cleared after viewing embark';
      return unseenQuests().length === 0 || 'unseen left';
    });
    await step('quests: every 2 finished expeditions post one (medium, long); boss needs all + 3 manor missions', async () => {
      await toHub({ manor: 1 }); const rev = () => G.quests.revealed.join();
      questExpeditionDone(false); if (rev() !== 'short,gather') return 'revealed after 1: ' + rev();
      questExpeditionDone(false); if (rev() !== 'short,gather,medium') return 'after 2: ' + rev();
      gotoEmbark(); await sleep(40);
      const ids = embarkOffer(); if (ids !== 'short,gather,medium,exterior') return 'embark lists ' + ids;
      questExpeditionDone(false); questExpeditionDone(false); if (rev() !== 'short,gather,medium,long') return 'after 4: ' + rev();
      if (G.bossUnlocked || G.quests.manorDone !== 0) return 'boss open without manor missions';
      questExpeditionDone(true); questExpeditionDone(true); if (G.bossUnlocked) return 'boss open at 2 manor missions';
      const out = questExpeditionDone(true); if (!G.bossUnlocked || !out.includes('Dismiss the Steward')) return 'boss not opened at 3: ' + out;
      return questRevealed('boss') || 'boss not posted';
    });
    await step('quests: summary announces a newly posted quest; old saves load; unknown ids dropped', async () => {
      await toHub({ manor: 1 }); G.quests.sinceReveal = 1; gotoEmbark(); UI.mission = 'short'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      finishExpedition(true); await sleep(200);
      if (!/New quest posted: The Servants/.test($('#summary').innerHTML)) return 'no announcement';
      const old = JSON.parse(JSON.stringify(G)); old.quests = undefined; old.bossUnlocked = true;
      const g = normalizeSave(old); if (g.quests.revealed.join() !== 'short,gather' || g.bossUnlocked) return 'old save: ' + JSON.stringify(g.quests);
      return defaultQuests({ revealed: ['x', 'long'], sinceReveal: -3 }).revealed.join() === 'long' || 'unknown id kept';
    });
    await step('locations: no board on replayed camps', async () => {
      await toExterior({ start: '5' }); await sleep(150);
      return (!EXP.map.rooms[EXP.room].loc && !scene().doors.some(x => String(x.id) === 'loc:manor')) || 'board on a replayed camp'; });
    await step('endless scaling: one step per camp, larger groups deeper, lower camps easier', async () => {
      await toExterior({}); const hp = d => { EXP.foeDepth = d; return makeEnemyUnit('ghoul', 0, 1).maxHp; };
      const lo = [1, 2, 3, 4, 5].map(() => hp(5)).reduce((a, b) => a + b), hi = [1, 2, 3, 4, 5].map(() => hp(60)).reduce((a, b) => a + b);
      if (!(hi > lo * 2.5)) return 'hp does not scale: ' + lo + ' vs ' + hi;
      if (!(extScale(80).dmg > extScale(10).dmg && extScale(10).dmg > extScale(1).dmg)) return 'dmg not monotonic';
      if (extScale(16).hp !== extScale(19).hp || !(extScale(20).hp > extScale(19).hp)) return 'strength must step once per camp';
      const sz = (d, th) => { EXP.foeDepth = d; return Math.max(...Array.from({ length: 30 }, () => enemyComposition({ type: 'battle', threat: th }).length)); };
      if (sz(1, 1) > 2 || sz(1, 2) > 3 || sz(25, 2) < 4) return 'group sizes: ' + [sz(1, 1), sz(1, 2), sz(25, 2)];
      EXP.foeDepth = 25; const all = new Set(); for (let i = 0; i < 80; i++) enemyComposition({ type: 'battle', threat: 3 }).forEach(k => all.add(k));
      return (all.has('widow') && !all.has('steward')) || 'deep pool lacks widows: ' + [...all];
    });
    await controlChecks(step);
    await step('save round-trip', async () => { await toHub({}); G.gold = 777; save(); const g = load(); return (g && g.gold === 777 && g.roster.length === G.roster.length) || 'mismatch'; });
    await step('corrupt save recovers from backup', async () => {
      save(); save(); localStorage.setItem(SAVE_KEY, '{not json'); const g = load();
      return (g && g.roster.length > 0 && saveCorrupt === true) || 'no recovery from backup'; });
    await step('corrupt save + corrupt backup falls back to null', async () => {
      localStorage.setItem(SAVE_KEY, '{not json'); localStorage.setItem(SAVE_KEY + '-backup', '{also bad');
      const g = load(); localStorage.clear(); return g === null || 'returned a game'; });
    await step('no page errors overall', () => pageErrors.length === 0 || pageErrors.join(' / ').slice(0, 300));

    const passed = R.filter(r => r[1]).length;
    const report = { passed, total: R.length, failures: R.filter(r => !r[1]).map(r => r[0] + ': ' + r[2]), steps: R.map(r => (r[1] ? 'ok   ' : 'FAIL ') + r[0]) };
    /** @type {any} */ (window).__smoke = report;
    document.title = (passed === R.length ? 'SMOKE PASS ' : 'SMOKE FAIL ') + passed + '/' + R.length;
    console.log('SMOKE ' + JSON.stringify(report));
    return report;
  }

  /* Playtest regressions: these run at the browser's real viewport, including phone text scaling. */
  async function controlChecks(step) {
    await step('combat: Enter confirms the previewed target', async () => {
      const C = await toCombat({ enemies: 'servant', hp: '.6,.3,1,1' });
      const cantor = C.heroes.find(u => u.hero.cls === 'cantor');
      if (!cantor) return 'no cantor';
      C.activeUid = cantor.uid; updateHUD();
      const i = skillsOf(cantor).findIndex(sk => sk.to === 'ally' && sk.fx && sk.fx.heal);
      selectSkill(i);
      const target = C.heroes[0], hp = target.hp, s = scene();
      if (s.selTargetUid === target.uid) return 'fixture needs two different targets';
      s.hoverUid = target.uid; renderPreview();
      if (!$('#preview').textContent.includes(target.name.split(' ')[0])) return 'hover absent from preview';
      cycleTarget(-1);
      const targets = validTargets(cantor, curSkill());
      if (s.selTargetUid !== targets[targets.length - 1].uid) return 'cycling ignored the hovered target';
      cycleTarget(1);
      if (s.selTargetUid !== target.uid) return 'target cycling did not wrap';
      // Re-create the mismatch after cycling, so confirmation is independently covered.
      s.selTargetUid = targets[1].uid; s.hoverUid = target.uid; renderPreview();
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
      await waitFor(() => target.hp > hp || C.phase === 'player');
      const healed = target.hp > hp;
      await waitFor(() => C.phase === 'player');
      return healed || 'Enter healed a different hero from the preview';
    });
    await step('combat: unavailable skill cancels the previous selection', async () => {
      const C = await toCombat({ enemies: 'servant' });
      const u = C.heroes.find(h => h.hero.cls === 'cantor'); C.activeUid = u.uid;
      const sks = skillsOf(u), good = sks.findIndex(sk => !skillDisabledReason(u, sk));
      const bad = sks.findIndex(sk => !!skillDisabledReason(u, sk));
      if (good < 0 || bad < 0) return 'fixture needs usable and unavailable skills';
      selectSkill(good); selectSkill(bad);
      const clear = C.selSkill == null && scene().selTargetUid == null;
      confirmSkill();
      await waitFor(() => C.phase === 'player');
      return (clear && C.activeUid === u.uid) || 'unavailable preview leaves a hidden actionable skill';
    });
    await step('modal: Escape closes help without cancelling the combat choice', () => {
      const C = EXP.combat, u = activeUnit(), i = skillsOf(u).findIndex(sk => !skillDisabledReason(u, sk));
      selectSkill(i); showHelp();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      const ok = !$('#modal-root').innerHTML && C.selSkill === i;
      closeModal(); cancelTargeting();
      return ok || 'Escape leaked through the modal to combat';
    });
    await step('combat: portrait controls and rows fit every text size', portraitControlsCheck);
    await step('combat: Items dialog preserves provision rules and focus', combatItemsCheck);
    await step('expedition: menu at every screen size and portrait staging', expeditionLayoutCheck);
  }

  async function combatItemsCheck() {
    const C = await toCombat({ enemies: 'servant', hp: '.5,.5,.5,.5' }), u = activeUnit(), mode = EXP.mode;
    const button = k => $('#modal-root [data-act="useCombatItem"][data-a1="' + k + '"]');
    Object.assign(EXP.prov, { bandage: 2, antivenom: 0, food: 2, oil: 2 }); C.provUsed = false;
    updateHUD();
    const opener = $('#action-bar [data-act="showCombatItems"]');
    if (!opener) return 'no Items button';
    opener.focus(); opener.click();
    try {
      if ($$('#modal-root [data-act="useCombatItem"]').length !== 4) return 'missing combat items';
      if (!button('antivenom').disabled || !button('antivenom').textContent.includes('none left'))
        return 'empty item has no visible disabled reason';
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if ($('#modal-root').innerHTML || document.activeElement !== opener) return 'Items did not restore focus';
      opener.click();
      const hp = u.hp, uid = C.activeUid;
      u.dots.bleed = { dmg: 2, rounds: 3 };
      button('bandage').click();
      if (EXP.prov.bandage !== 1 || !C.provUsed || u.hp <= hp || u.dots.bleed) return 'bandage did not apply once';
      if (C.phase !== 'player' || C.activeUid !== uid) return 'item consumed the combat turn';
      if ($('#modal-root').innerHTML || document.activeElement !== $('#action-bar [data-act="showCombatItems"]'))
        return 'using an item did not return focus to Items';
      showCombatItems();
      if ($$('#modal-root [data-act="useCombatItem"]').some(b => !b.disabled)) return 'second provision still available';
      if (!button('bandage').textContent.includes('already used')) return 'missing once-per-turn explanation';
      if (document.activeElement !== $('.combat-items [data-act="closeModal"]')) return 'empty Items has no keyboard focus';
      useCombatItem('bandage');
      if (EXP.prov.bandage !== 1) return 'second provision consumed';
      C.provUsed = false; EXP.mode = 'exterior'; showCombatItems();
      for (const k of ['food', 'oil']) {
        if (!button(k).disabled || !button(k).textContent.includes('camps only')) return k + ' not camp-only';
      }
      useCombatItem('food');
      if (EXP.prov.food !== 2 || C.provUsed) return 'road combat allowed food';
      showCombatItems(); C.phase = 'anim'; useCombatItem('bandage');
      if (EXP.prov.bandage !== 1) return 'stale dialog consumed an item outside the player turn';
      showCombatItems();
      return !$('#modal-root').innerHTML || 'Items opened outside the player turn';
    } finally { closeModal(); C.phase = 'player'; EXP.mode = mode; updateHUD(); }
  }

  async function expeditionLayoutCheck() {
    await toExterior({}); await sleep(400);
    const visible = el => el && el.getClientRects().length > 0;
    const menu = $('#btn-menu');
    if (!visible(menu)) return 'no expedition menu';
    if ($$('.hud-utility').some(visible)) return 'utility buttons still occupy the toolbar';
    for (const id of ['btn-menu', 'btn-map', 'btn-retreat']) {
      const b = $('#' + id), r = b.getBoundingClientRect();
      if (!visible(b) || r.left < 0 || r.right > innerWidth) return id + ' is off-screen';
      if (PORTRAIT && (r.width < 44 || r.height < 44)) return id + ' has a small touch target';
    }
    menu.focus(); menu.click();
    try {
      const acts = ['showHelp', 'showSettings', 'toggleMuteScene', 'closeModal'];
      if (fsAvailable()) acts.push('toggleFullscreen');
      for (const act of acts) {
        if (!visible($('#modal-root [data-act="' + act + '"]'))) return 'menu missing ' + act;
      }
      const sound = $('#modal-root [data-act="toggleMuteScene"]'), oldMuted = muted;
      sound.click();
      const toggled = muted !== oldMuted && sound.getAttribute('aria-pressed') === String(muted);
      sound.click();
      if (!toggled) return 'menu sound toggle does not stay in sync';
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if ($('#modal-root').innerHTML || document.activeElement !== menu) return 'menu did not restore focus';
    } finally { closeModal(); }
    if (!PORTRAIT) return true;
    const st = settings(), oldText = st.text;
    try {
      for (const text of [1, 1.28]) {
        st.text = text; applySettings(); updateHUD(); await sleep(400);
        // walking staging anchors to the fixed reference dock (never the live one), and the live dock never reaches the feet
        const foreground = VH - L.dockRef - FLOOR;
        if (foreground > 60 || foreground < 20) return 'unused foreground=' + foreground + ', text=' + text;
        if (VH - L.dock < FLOOR) return 'the dock covers the party\'s feet: text=' + text;
        if (L.top > 140 * text) return 'toolbar is too tall: ' + L.top;
        if (FLOOR - L.sprite - 68 < EFLOOR + 54) return 'party plates crowd the upper row';
      }
      return true;
    } finally { st.text = oldText; applySettings(); updateHUD(); }
  }

  async function portraitControlsCheck() {
    if (!matchMedia('(orientation:portrait)').matches) return true;
    const C = EXP.combat, st = settings(), oldText = st.text, oldActive = C.activeUid;
    try {
      for (const text of [.92, 1, 1.14, 1.28]) {
        st.text = text; applySettings();
        for (const u of C.heroes) {
          C.activeUid = u.uid; updateHUD(); await sleep(350);
          if ($$('.skill-card').length !== 4) return 'not all four skills are available';
          for (const card of $$('.skill-card')) {
            const r = card.getBoundingClientRect();
            if (r.height < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight)
              return 'skill touch target clipped or under 44px at text size ' + text;
            for (const child of card.querySelectorAll('.sk-name,.sk-tags,.sk-pips')) {
              const c = child.getBoundingClientRect();
              if (c.top < r.top || c.bottom > r.bottom) return 'clipped ' + child.textContent + ' at text size ' + text;
            }
          }
          const enemyBottom = Math.max(...C.enemies.map(e => combatBadgeY(e) + 14));
          if (C.heroes.some(h => !h._plate || h._plate.top - enemyBottom < 31.9)) // 32 is the design minimum; allow float noise
            return `formation gap under 32px: text=${text}, top=${L.top}`;
          const tops = C.heroes.map(h => h._plate.top);
          if (Math.max(...tops) - Math.min(...tops) > 1) return 'hero nameplates are not aligned';
          if (C.enemies.some(e => !e._plate || e._plate.bot + (compactCombatRanks() ? 7 : 10) > e.homeY - UH(e)))
            return 'enemy nameplate covers its figure';
          if (C.heroes.some(h => combatBadgeY(h) + 14 > VH - L.dock + 2)) return 'hero rank badges overlap the dock';
          for (const id of ['btn-map', 'btn-retreat', 'loot-tray'])
            if ($('#' + id).getClientRects().length) return id + ' still occupies the combat header';
          const actions = $$('#action-bar button'), row = actions[0].getBoundingClientRect().top;
          if (actions.length !== 5) return 'combat needs movement, Pass, Flee and Items';
          for (const b of actions) {
            const r = b.getBoundingClientRect();
            if (Math.abs(r.top - row) > 1 || r.width < 44 || r.height < 44 || r.right > innerWidth)
              return 'combat actions do not fit one accessible row';
          }
        }
        const floor = FLOOR, enemyFloor = L.efloor;
        C.phase = 'anim'; updateHUD(); await sleep(350);
        const stable = Math.abs(FLOOR - floor) < 1 && Math.abs(L.efloor - enemyFloor) < 1;
        C.phase = 'player'; updateHUD();
        if (!stable) return 'floor moves when the skill bar collapses';
      }
      return true;
    } finally {
      st.text = oldText; C.activeUid = oldActive; C.phase = 'player';
      applySettings(); updateHUD();
    }
  }

  /* ---- differential render test (?compare=drawBG,drawDoors | all) ----
     Refactor safety net for canvas code: `node tools/baseline.mjs <old-git-ref> fn...` writes dev/baseline.js with the OLD
     functions as NAME_B. Here each scenario is rendered with the NEW function, then with the OLD one swapped in, from the
     identical state, time and random seed; the canvas pixels must be identical. Needs http:// (file:// taints the canvas).
     Result: document.title "COMPARE PASS n/n" and window.__compare. */
  /** Render one frame from a fixed state/time/seed and return its pixels (needs an untainted canvas: http://). */
  function snap(dt = 0) {
    const s = scene(); if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    reseed(12345); /** @type {any} */ (window).drawScene(12.345, dt);
    const cv = $('#game'); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  }
  /* What drawing is allowed to mutate: scene fields and combat-unit fields (not private `_x` caches, functions or `hero`). */
  const skip = k => k !== '' && (k[0] === '_' || k === 'hero');
  const plain = o => JSON.stringify(o, (k, v) => (skip(k) || typeof v === 'function') ? undefined : v);
  const stateOf = () => { const C = EXP && EXP.combat; return { sc: plain(scene()), un: C ? [...C.heroes, ...C.enemies].map(plain) : [] }; };
  function restore(snapshot) {
    const put = (obj, json) => { const src = JSON.parse(json); for (const k of Object.keys(obj)) if (!skip(k) && typeof obj[k] !== 'function' && !(k in src)) delete obj[k]; Object.assign(obj, src); };
    put(scene(), snapshot.sc); const C = EXP && EXP.combat; if (C) [...C.heroes, ...C.enemies].forEach((u, i) => put(u, snapshot.un[i]));
  }
  /** Which top-level fields differ between two serialised scenes (for failure messages). */
  const diffKeys = (x, y) => { const a = JSON.parse(x), b = JSON.parse(y); return Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])).slice(0, 6).join(','); };
  /** Compare two pixel buffers: how many pixels differ by more than `thr` (sum of RGB deltas) and the largest delta. */
  function pixDiff(A, B, thr) {
    let big = 0, max = 0;
    for (let i = 0; i < A.length; i += 4) {
      const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]);
      if (d > max) max = d; if (d > thr) big++;
    }
    return { big, max };
  }
  function loadBaseline() {
    if (/** @type {any} */ (window).__baseline) return Promise.resolve();
    return new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'dev/baseline.js?' + Date.now(); sc.onload = () => res(); sc.onerror = () => rej(new Error('dev/baseline.js missing: run tools/baseline.mjs <git-ref> <fn...>')); document.head.appendChild(sc); });
  }
  /** @returns {Array<{name:string, apply:()=>Promise<void>|void}>} */
  function compareScenarios() {
    const room = () => EXP.map.rooms[EXP.room], list = [];
    const calm = () => { const s = scene(); Object.assign(s, { mapOpen: false, flash: 0, vig: 0, enterT: 1, dark: 0, hitStop: 0, shakeAmp: 0, shakeT: 9, bgDip: 0, trapT: 0, recoilT: 0, celebrate: 0, particles: [] }); };
    const ex = (name, fn) => list.push({ name: 'explore ' + name, apply: () => { EXP.combat = null; calm(); EXP.torch = 100; fn(); } });
    for (const tier of [1, 2, 3]) for (const type of ['entrance', 'battle', 'treasure', 'rest', 'boss'])
      ex(`tier${tier} ${type}`, () => { EXP.tier = tier; const r = room(); r.type = type; r.cleared = false; r.curio = null; });
    for (const c of CURIOS) ex('curio ' + c.n, () => { EXP.tier = 1; const r = room(); r.type = 'curio'; r.cleared = false; r.curio = c.n; });
    ex('map open', () => { EXP.tier = 2; room().type = 'battle'; scene().mapOpen = true; });
    ex('dark torch', () => { EXP.tier = 1; room().type = 'entrance'; EXP.torch = 8; });
    ex('effects on', () => { EXP.tier = 2; room().type = 'battle'; EXP.torch = 20; Object.assign(scene(), { flash: .4, vig: .5, enterT: .6, dark: .2, hitStop: .03, shakeAmp: 3, shakeT: .02, bgDip: .3 }); burst(VW * .5, FLOOR - 120, 14, '255,220,160', 130, .7, 3); });
    const sets = [['hound', 'ghoul', 'leech', 'doll'], ['servant', 'widow', 'servant', 'servant'], ['steward', 'servant', 'doll', 'widow']];
    sets.forEach((enemies, k) => {
      const cb = (name, fn) => list.push({ name: `combat set${k} ${name}`, apply: async () => { if (!fn) return; fn(EXP.combat, scene()); } });
      list.push({ name: `combat set${k} base`, apply: async () => { await toCombat({ enemies: enemies.join(','), hp: '1,.6,.3,1', stress: '20,75,120,170' }); EXP.tier = k + 1; } });
      cb('select target', (C, s) => { C.selSkill = 0; s.selTargetUid = C.enemies[0].uid; });
      cb('hover enemy', (C, s) => { s.hoverUid = C.enemies[1].uid; });
      cb('hero down', C => { C.heroes[1].hp = 0; C.heroes[1].dispHp = 0; C.heroes[1].dd = true; });
      cb('enemy dissolving', C => { C.enemies[1].dead = true; C.enemies[1].deathP = .5; });
      cb('stun + mark', C => { C.enemies[0].stun = true; C.enemies[0].mark = 2; });
      cb('effects on', () => { Object.assign(scene(), { flash: .4, vig: .5, hitStop: .03, shakeAmp: 3, shakeT: .02 }); burst(VW * .5, FLOOR - 120, 14, '255,220,160', 130, .7, 3); });
    });
    return list;
  }
  async function compare(spec) {
    await loadBaseline();
    const all = /** @type {string[]} */ (/** @type {any} */ (window).__baseline);
    const names = (spec === 'all' ? all : spec.split(',')).filter(n => typeof /** @type {any} */ (window)[n + '_B'] === 'function');
    const g = /** @type {any} */ (window), fails = [], flaky = /** @type {string[]} */ ([]); let frames = 0, scenarios = 0;
    await toExplore();
    for (const sc of compareScenarios()) {
      await sc.apply(); scenarios++;
      const saved = stateOf();
      for (const dt of [0, 1 / 60]) {                 // dt=0 isolates pixels; dt>0 runs easing, timers, particles and unit animation
        const once = () => { restore(saved); const px = snap(dt).slice(); return { px, st: stateOf() }; };
        once();                                        // warm-up (bakes sprite caches)
        const A = once(), B = once();
        if (A.st.sc !== B.st.sc || A.st.un.join() !== B.st.un.join()) { flaky.push(`${sc.name} dt=${dt.toFixed(3)}`); continue; }
        const noise = pixDiff(A.px, B.px, 1e9).max, thr = Math.max(12, noise * 3 + 1);   // GPU filters shimmer by a few levels between identical frames
        for (const n of names) {
          const cur = g[n]; g[n] = g[n + '_B']; let C; try { C = once(); } finally { g[n] = cur; } frames++;
          const r = pixDiff(A.px, C.px, thr), tag = `${sc.name} dt=${dt.toFixed(3)} :: ${n}`;
          if (r.big > 0) fails.push(`${tag} (${r.big} px differ, max delta ${r.max})`);
          else if (C.st.sc !== A.st.sc) fails.push(`${tag} (scene state differs: ${diffKeys(A.st.sc, C.st.sc)})`);
          else if (C.st.un.join() !== A.st.un.join()) fails.push(`${tag} (unit state differs)`);
        }
      }
      restore(saved);
    }
    const report = { functions: names, scenarios, frames, nondeterministic: flaky, failures: fails };
    g.__compare = report;
    document.title = (fails.length ? 'COMPARE FAIL ' : 'COMPARE PASS ') + (frames - fails.length) + '/' + frames + (flaky.length ? ' (' + flaky.length + ' skipped)' : '');
    console.log('COMPARE ' + JSON.stringify(report));
    return report;
  }

  /** @type {any} */ (window).DEV = {
    runFixture, smoke, waitFor, autoPlay, pageErrors, compare, snap, reseed,
    expeditionLayoutCheck, portraitControlsCheck, combatItemsCheck
  };
  window.addEventListener('load', () => {
    if (q.has('compare')) compare(q.get('compare') || 'all').catch(e => { document.title = 'COMPARE ERROR'; console.error(e); });
    else if (q.has('smoke')) smoke();
    else if (q.has('fixture')) runFixture(q.get('fixture') || '').catch(e => { document.title = 'FIXTURE FAIL'; console.error(e); });
  });
})();
