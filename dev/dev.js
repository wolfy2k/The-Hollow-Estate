/* The Hollow Estate: dev harness. NOT part of the shipped game.
   index.html loads this file only when the URL has ?seed=, ?fixture=, ?smoke= or ?compare=.
   It is a classic script that runs BEFORE js/core.js (so the seed is in place for every Math.random call)
   and wires its fixtures/smoke test to window 'load' (after js/init.js has rendered the title screen).

   URLs (open index.html with these query strings, e.g. file:///.../index.html?dev=1&speed=4&seed=1&fixture=combat):
     ?seed=N                         deterministic Math.random (mulberry32)
     ?fixture=hub[&tab=roster]       new campaign, village, optional tab (estate|roster|coach|upgrades|relief|graveyard)
     ?fixture=embark                 embark screen
     ?fixture=explore                inside a fresh expedition, first room
     ?fixture=combat                 in a fight. Optional: &enemies=hound,servant,doll  &hp=1,.6,.3,1  &stress=20,75,120,170
     ?fixture=summary                expedition summary after a successful return
     ?smoke=1                        runs every scenario; result in document.title ("SMOKE PASS 14/14") and window.__smoke
   Recommended extras for tests: &dev=1&speed=4 (faster animations, see core.js). */
'use strict';
(function () {
  const q = new URLSearchParams(location.search);

  /* ---- deterministic randomness ---- */
  let a = (parseInt(q.get('seed') || '1', 10) || 1) >>> 0;
  /** Restart the generator from a known state (used by ?compare= to give OLD and NEW the same randomness). */
  const reseed = n => { a = n >>> 0; };
  if (q.has('seed') || q.has('smoke') || q.has('compare')) {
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
    if (p.tab) hubTab(p.tab);
  }
  async function toEmbark() { await toHub({}); gotoEmbark(); await sleep(60); }
  async function toExplore() {
    await toEmbark(); startExpedition();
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

  const FIXTURES = { hub: toHub, embark: toEmbark, explore: toExplore, combat: toCombat, summary: toSummary };
  async function runFixture(name, p) {
    const f = FIXTURES[name];
    if (!f) throw new Error('unknown fixture ' + name + ' (have: ' + Object.keys(FIXTURES).join(', ') + ')');
    return f(p || Object.fromEntries(q.entries()));
  }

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
      await toHub({}); const tab = $('[data-act="hubTab"][data-a1="roster"]');
      if (!tab) return 'no roster tab button'; tab.click();
      if (UI.hubTab !== 'roster') return 'registered function not dispatched (hubTab)';
      gotoEmbark(); await sleep(60);
      const other = $$('[data-act="pickMission"]').find(b => b.dataset.a1 !== UI.mission);
      if (!other) return 'no second mission button'; const want = other.dataset.a1; other.click();
      return UI.mission === want || 'ACTIONS entry not dispatched (pickMission)'; });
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

  /* ---- differential render test (?compare=drawBG,drawDoors | all) ----
     Refactor safety net for canvas code: `node tools/baseline.mjs <old-git-ref> fn...` writes dev/baseline.js with the OLD
     functions as NAME_B. Here each scenario is rendered with the NEW function, then with the OLD one swapped in, from the
     identical state, time and random seed; the canvas pixels must be identical. Needs http:// (file:// taints the canvas).
     Result: document.title "COMPARE PASS n/n" and window.__compare. */
  /** Render one frame from a fixed state/time/seed and return its pixels (needs an untainted canvas: http://). */
  function snap() {
    const s = scene(); if (s.raf) { cancelAnimationFrame(s.raf); s.raf = 0; }
    reseed(12345); /** @type {any} */ (window).drawScene(12.345, 0);
    const cv = $('#game'); return cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  }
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
    const ex = (name, fn) => list.push({ name: 'explore ' + name, apply: () => { EXP.combat = null; const s = scene(); s.mapOpen = false; EXP.torch = 100; fn(); } });
    for (const tier of [1, 2, 3]) for (const type of ['entrance', 'battle', 'treasure', 'rest', 'boss'])
      ex(`tier${tier} ${type}`, () => { EXP.tier = tier; const r = room(); r.type = type; r.cleared = false; r.curio = null; });
    for (const c of CURIOS) ex('curio ' + c.n, () => { EXP.tier = 1; const r = room(); r.type = 'curio'; r.cleared = false; r.curio = c.n; });
    ex('map open', () => { EXP.tier = 2; room().type = 'battle'; scene().mapOpen = true; });
    ex('dark torch', () => { EXP.tier = 1; room().type = 'entrance'; EXP.torch = 8; });
    const sets = [['hound', 'ghoul', 'leech', 'doll'], ['servant', 'widow', 'servant', 'servant'], ['steward', 'servant', 'doll', 'widow']];
    sets.forEach((enemies, k) => {
      const cb = (name, fn) => list.push({ name: `combat set${k} ${name}`, apply: async () => { if (!fn) return; fn(EXP.combat, scene()); } });
      list.push({ name: `combat set${k} base`, apply: async () => { await toCombat({ enemies: enemies.join(','), hp: '1,.6,.3,1', stress: '20,75,120,170' }); EXP.tier = k + 1; } });
      cb('select target', (C, s) => { C.selSkill = 0; s.selTargetUid = C.enemies[0].uid; });
      cb('hover enemy', (C, s) => { s.hoverUid = C.enemies[1].uid; });
      cb('hero down', C => { C.heroes[1].hp = 0; C.heroes[1].dispHp = 0; C.heroes[1].dd = true; });
      cb('enemy dissolving', C => { C.enemies[1].dead = true; C.enemies[1].deathP = .5; });
      cb('stun + mark', C => { C.enemies[0].stun = true; C.enemies[0].mark = 2; });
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
      snap();                                        // warm-up (bakes sprite caches)
      const A = snap().slice(), B = snap();
      const noise = pixDiff(A, B, 1e9).max, thr = Math.max(12, noise * 3 + 1);   // GPU filters shimmer by a few levels between identical frames
      for (const n of names) {
        const cur = g[n]; g[n] = g[n + '_B']; let C; try { C = snap(); } finally { g[n] = cur; } frames++;
        const r = pixDiff(A, C, thr);
        if (r.big > 0) fails.push(`${sc.name} :: ${n} (${r.big} px differ, max delta ${r.max})`);
      }
    }
    const report = { functions: names, scenarios, frames, nondeterministic: flaky, failures: fails };
    g.__compare = report;
    document.title = (fails.length ? 'COMPARE FAIL ' : 'COMPARE PASS ') + (frames - fails.length) + '/' + frames + (flaky.length ? ' (' + flaky.length + ' skipped)' : '');
    console.log('COMPARE ' + JSON.stringify(report));
    return report;
  }

  /** @type {any} */ (window).DEV = { runFixture, smoke, waitFor, autoPlay, pageErrors, compare, snap, reseed };
  window.addEventListener('load', () => {
    if (q.has('compare')) compare(q.get('compare') || 'all').catch(e => { document.title = 'COMPARE ERROR'; console.error(e); });
    else if (q.has('smoke')) smoke();
    else if (q.has('fixture')) runFixture(q.get('fixture') || '').catch(e => { document.title = 'FIXTURE FAIL'; console.error(e); });
  });
})();
