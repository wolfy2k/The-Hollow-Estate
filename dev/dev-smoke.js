/* The Hollow Estate: scripted smoke suite (?smoke=1).
   Runs campaign, hub, interior/exterior expedition, camps, locations, quests and save scenarios;
   sets document.title to "SMOKE PASS N/N" and window.__smoke. */
'use strict';
(function (DEV) {
  const { sleep, waitFor, pageErrors, toHub, toEmbark, toExplore, toCombat, toSummary, toExterior } = DEV;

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

  /** What a word said when it was pressed: its tooltip where there is a mouse, else the strip with its name in front. */
  const toldBy = e => (hasHover() ? e.getAttribute('aria-describedby') === 'tip' && $('#tip.show') || { textContent: 'no tooltip' } : $('#toast')).textContent;

  /** Where on the page a point of the stage is seen: toVirtual backwards. The camera counts: with a low dock the whole scene stands up
   *  to 54 px further down (stageShift in sceneCamera), eased in, so a click aimed without it hits at first and misses later. */
  function stageAt(X, Y) {
    const s = scene(), cv = $('#game'), r = cv.getBoundingClientRect(), z = s._camZoom || s.zoom, mid = (L.stageTop + L.stageBot) / 2;
    const cx = s._camX != null ? s._camX : s.focusX, cy = s._camY != null ? s._camY : (s.focusY != null ? s.focusY : mid);
    const k = stageK(cv) * (r.width / cv.clientWidth || 1);
    return /** @type {[number,number]} */ ([((X - cx) * z + VW / 2) * k + r.left, ((Y - cy) * z + mid) * k + r.top]);
  }

  /** Embark offer as one list: quests of each listed location, then 'exterior' for the road card. */
  function embarkOffer() {
    const dests = $$('[data-act="pickDest"]').map(b => b.dataset.a1), q = [];
    dests.filter(d => d !== 'road').forEach(d => {
      pickDest(d); q.push(...$$('[data-act="pickMission"]').map(b => b.dataset.a1));
    });
    return [...q, ...(dests.includes('road') ? ['exterior'] : [])].join();
  }

  async function smoke() {
    const raw = (DEV.q.get('smoke') || '1').trim().toLowerCase();
    const flt = raw === '1' || raw === 'all' || raw === 'true' ? '' : raw;
    /** @type {[string, boolean, string, number][]} */ const res = []; // name, passed, why not, ms
    let forceSuite = false; calmWays();
    const step = async (name, fn) => {
      if (flt && !forceSuite && !name.toLowerCase().includes(flt)) return;
      if (flt && !forceSuite && !G) await toHub({});
      const before = pageErrors.length, t0 = +new Date(), took = () => +new Date() - t0; // real time: `new Date` is not on the clock of dev-clock.js
      /** @type {any} */ (window).__smokeStep = (res.length + 1) + '. ' + name; // tools/smoke.mjs names it if it hangs
      try {
        const r = await fn();
        const bad = pageErrors.length > before ? ' | page error: ' + pageErrors[pageErrors.length - 1] : '';
        res.push([name, r === true && !bad, (r === true ? '' : String(r)) + bad, took()]);
      } catch (e) { res.push([name, false, 'threw: ' + ((e && e.message) || e), took()]); }
    };
    const suites = [
      [['campaign', 'hub'], () => smokeCampaign(step)],
      [['campaign', 'combat'], () => smokeFights(step)],
      [['campaign', 'replay'], () => DEV.replayChecks(step)],
      [['road', 'exterior'], async () => { await smokeRoad(step); await DEV.roadLooks(step); await DEV.roadSame(step); }],
      [['road', 'camp'], () => smokeCamps(step)],
      [['village', 'vtown'], () => smokeVillage(step)],
      [['village', 'vlife'], async () => { await smokeVillageLife(step); await DEV.villageLooks(step); await DEV.villageSame(step); }],
      [['location', 'quest', 'estate'], async () => { await DEV.smokeLocationsAndQuests(step, embarkOffer); await DEV.stageLooks(step); }],
      [['control', 'keyboard', 'escape'], () => DEV.controlChecks(step)],
      [['control', 'skills'], async () => { await DEV.skillChecks(step); await DEV.fightSame(step); }],
      [['control', 'foes'], () => DEV.foeChecks(step)],
      [['control', 'motion'], () => DEV.motionChecks(step)],
      [['control', 'legs'], () => DEV.legChecks(step)],
      [['road', 'ways'], () => DEV.roadChecks(step)],
      [['road', 'people'], () => DEV.peopleChecks(step)],
      [['road', 'wager'], () => DEV.wagerChecks(step)],
      [['errand'], () => DEV.smokeErrand(step)],
      [['mine'], () => DEV.smokeMine(step)],
      [['summit'], () => DEV.smokeSummit(step)],
      [['save'], async () => { await DEV.smokeSaves(step); await DEV.keepChecks(step); }],
      [['economy', 'build', 'shop', 'works'], async () => { await DEV.smokeEconomy(step); await DEV.smokeWorks(step); await DEV.smokeArchive(step); }],
      [['visit'], () => DEV.smokeVisits(step)],
      [['perf', 'ahead'], () => DEV.perfChecks(step)],
      [['perf', 'frames'], () => DEV.perfStage(step)],
      [['perf', 'finds'], () => DEV.perfFinds(step)]
    ];
    const exact = suites.some(([tags]) => /** @type {string[]} */ (tags).includes(flt)); // 'campaign' means that suite, not also 'camp'
    // a whole suite only by its name: 'road gate' means the steps called so
    const tagMatch = tags => exact ? tags.includes(flt) : tags.some(t => t.includes(flt) || flt === t + 's');
    const anySuiteHit = !!flt && suites.some(([tags]) => tagMatch(tags));
    for (const [tags, run] of /** @type {[string[], () => Promise<any>][]} */ (suites)) {
      if (!flt) { await run(); continue; }
      if (anySuiteHit) {
        if (tagMatch(tags)) { forceSuite = true; await run(); forceSuite = false; }
      } else {
        await run();
      }
    }

    const known = res.filter(r => /page error: |^threw/.test(r[2])).length; // an error between two steps belongs to none of them
    if (pageErrors.length && !known) res.push(['no page errors between the steps', false, pageErrors.join(' / ').slice(0, 300), 0]);
    if (!res.length) res.push([`filter "${flt}"`, false, 'matched 0 smoke steps', 0]);
    const passed = res.filter(r => r[1]).length;
    const report = {
      passed, total: res.length,
      failures: res.filter(r => !r[1]).map(r => r[0] + ': ' + r[2]),
      steps: res.map(r => (r[1] ? 'ok   ' : 'FAIL ') + (r[3] / 1000).toFixed(1).padStart(5) + 's  ' + r[0])
    };
    window.__smoke = report;
    document.title = (passed === res.length ? 'SMOKE PASS ' : 'SMOKE FAIL ') + passed + '/' + res.length;
    console.log('SMOKE ' + JSON.stringify(report));
    return report;
  }

  /** Nothing stops or befalls a walk by chance, or a step would hang on a heap of rubble: blockedCheck (dev-same.js) asks for one, and a step
      that wants something on the road names it in DEV.event. Also for the steps without a page (tools/quick.mjs). */
  function calmWays() { const W = /** @type {any} */ (window), place = placeEvent; DEV.roadEvent = roadEvent; W.roadEvent = () => DEV.event; DEV.placeEvent = place;
    W.placeEvent = known => { const k = DEV.event != null ? DEV.event : place(known); return k === 'blocked' && DEV.event !== k ? '' : k; }; }
  /** Walk to a crossroads of the road; kind: what befalls the party on the way (null: nothing, as in every step that does not ask). */
  async function roadWalk(id, kind = null) { DEV.event = kind; try { await moveExteriorTo(id); } finally { DEV.event = null; } }

  async function smokeCampaign(step) {
    await step('boot: title screen', () => UI.screen === 'title' || 'screen=' + UI.screen);
    await step('new campaign -> village', async () => {
      await toHub({}); return (UI.screen === 'hub' && G && G.roster.length >= 4) || 'screen=' + UI.screen;
    });
    await step('house subtitles: one honest count per house, urgent ones flagged', async () => {
      const sub = id => villageSub(id), was = { ...G.store }, gold = G.gold;
      if (sub('gate').t !== 'Embark') return 'gate with 4 ready: ' + sub('gate').t;
      G.store.food = 0; const low = sub('shop'); G.store = was; if (!(low.t === 'low stock' && low.warn)) return 'no low stock warning';
      G.gold = 0; const poor = sub('smith').t + sub('guild').t; G.gold = gold; if (poor) return 'forge counts with no gold: ' + poor;
      if (!/can (forge|train)/.test(sub('smith').t + sub('guild').t)) return 'no forge count with gold';
      const todo = () => { const n = villageNeeds(); return n.tiles.filter(t => t.k !== 'visit').length + n.ups.length + ' to do'; };
      if (sub('board').t !== todo()) return 'board before the first place: ' + sub('board').t;
      G.locations.estate = 'discovered'; G.quests.revealed = ['short']; G.quests.seen = [];
      const bNew = sub('board').t;
      if (bNew !== '1 new quest · ' + todo()) return 'a new quest: ' + bNew; markQuestsSeen(); if (sub('board').t !== '1 quest · ' + todo()) return 'once read: ' + sub('board').t;
      return !/ready/.test(sub('guild').t) || 'Guild Hall still counts building upgrades';
    });
    await step('a house is lit only while something waits in it, and its light goes out on the map', async () => {
      await toHub({}); settings().village = 'map'; const was = [G.gold, G.crests, G.busts], el = id => $('.vh[data-house="' + id + '"]');
      const wrong = () => Object.keys(villageHouses()).find(id => el(id).classList.contains('vdim') === villageLit(id));
      try {
        render(); if (el('smith').classList.contains('vdim') || !$('.vforge')) return 'the Blacksmith is dark with gold for the forge';
        if (!el('graveyard').classList.contains('vdim')) return 'an empty graveyard is lit'; if (wrong()) return 'light and rule differ: ' + wrong();
        const n = $$('.vhglow').length, ground = $('.vterrain');
        G.gold = G.crests = G.busts = 0; render();
        if (!el('smith').classList.contains('vdim') || $('.vforge')) return 'still lit with nothing to buy'; if (wrong()) return 'then light and rule differ: ' + wrong();
        if ($$('.vhglow').length >= n) return 'its light still lies on the snow'; if ($('.vterrain') !== ground) return 'the ground was painted again';
      } finally { [G.gold, G.crests, G.busts] = was; render(); }
      return true;
    });
    await step('which house is lit: a full roster, a cure without gold, an unpaid page, an old quest or an upgrade alone light nothing', async () => {
      const at = async () => { await toHub({}); G.gold = 9000; G.visit = null; }, is = (id, on, why) => villageLit(id) === on ? '' : id + (on ? ' dark: ' : ' lit: ') + why, bad = [];
      await at(); bad.push(is('coach', true, 'recruits and room')); while (G.roster.length < rosterCap()) G.roster.push(newHero('knight')); bad.push(is('coach', false, 'roster full'));
      await at(); G.roster.forEach(h => { h.affliction = null; h.quirks = []; h.stress = 0; }); bad.push(is('sanitarium', false, 'all well'), is('tavern', false, 'an upgrade alone'));
      if (!villageUpMark('tavern')) G.crests = G.busts = 99; if (villageUpMark('tavern')) bad.push(is('tavern', false, 'only its mark'));
      G.roster.push(newHero('knight')); G.roster[0].affliction = AFFLICTIONS[0].key; G.gold = 0; bad.push(is('sanitarium', false, 'no gold for the cure')); G.gold = 9000; bad.push(is('sanitarium', true, 'a cure'));
      await at(); G.store.food = G.store.oil = 99; G.shopStock = []; bad.push(is('shop', false, 'nothing to buy')); G.shopStock = [TRINKETS.find(t => !G.trinkets.includes(t.id)).id]; bad.push(is('shop', true, 'a trinket on sale'));
      G.gold = 0; bad.push(is('shop', false, 'no gold for it')); G.store.food = 0; bad.push(is('shop', true, 'food is low'));
      await at(); G.locations.estate = 'discovered'; G.quests.revealed = ['short']; G.quests.seen = []; bad.push(is('board', true, 'a new quest')); markQuestsSeen();
      G.roster.forEach(h => { h.stress = 0; }); G.store.food = G.store.oil = 99;
      if (villageSub('board').warn || !villageSub('board').t) return 'nothing tested: ' + villageSub('board').t; bad.push(is('board', false, 'an old quest'));
      await at(); G.week = 5; bookData().weeks[4] = { ev: [] }; bad.push(is('archive', true, 'a new page')); G.gold = 0; bad.push(is('archive', false, 'no gold for the page'));
      return bad.filter(Boolean).join('; ') || true;
    });
    await step('the weather of the week: every four weeks bring all four, none twice running; the air, the smoke and the sound follow it', async () => {
      await toHub({}); settings().village = 'map'; const week = G.week, all = Object.keys(VWEATHER), W = Array.from({ length: 41 }, (_, i) => villageWeather(i + 1));
      if (W[0] !== 'calm') return 'the first week: ' + W[0]; if (W.some((k, i) => i && k === W[i - 1])) return 'twice running: ' + W.join();
      for (let i = 1; i < 41; i += 4) if (new Set(W.slice(i, i + 4)).size !== 4) return 'not all four: ' + W.slice(i, i + 4);
      try { const seen = [];
        for (const k of all) { _vSkyForce = k; render(); const v = $('.village'), s = $('.vsnow'), first = s.firstChild; render(); if (s.firstChild !== first) return k + ': drawn again for nothing';
          seen.push([v.style.getPropertyValue('--wx'), s.querySelectorAll('i').length, JSON.stringify(villageBeds())].join('/')); if (!!$('.vmist.vnear') !== (k === 'fog')) return k + ': fog banks'; }
        if (new Set(seen).size !== 4) return 'two alike: ' + seen.join(' ');
        const land = []; for (const k of all) { _vSkyForce = k; render(); await waitFor(() => k === 'calm' || $$('.vh .vcap').length >= VBUILD.length, 4000);
          const T = _vTer, caps = $$('.vh .vcap').length, same = $$('.vcap').every(c => c.dataset.sky.startsWith(k)); // the ground and the houses are in it too
          if (T.sky.kind !== k || !same || (k === 'calm') !== !caps) return `${k}: ground ${T.sky.kind}, ${caps} houses`;
          land.push(T.all.map(d => [d.t, d.x, d.y, d.s, d.t === 'tree' ? d.k.split('-').slice(0, 3) : ''].join()).join(' ')); }
        if (new Set(land).size !== 1) return 'the weather moved a tree, a wall or a lamp';
        _vSkyForce = ''; G.week = W.indexOf('wind') + 1; render(); const x = +$('.village').style.getPropertyValue('--wx'), sx = parseFloat($('.vsnow i').style.getPropertyValue('--sx'));
        return Math.sign(x) === Math.sign(sx) && Math.sign(x) === villageWindWay() || `smoke ${x}, snow ${sx}`;
      } finally { _vSkyForce = ''; G.week = week; render(); }
    });
    await step('every village page renders (houses, roster, notice board)', async () => {
      const page = () => { const m = $('#modal-root .vmodal'); return m ? m.innerHTML.length : 0; };
      const out = act => !!$(`.foot [data-act="${act}"]`);
      if (Object.keys(villageHouses()).length !== VBUILD.length) return 'fixture should raise every house';
      for (const id of Object.keys(villageHouses())) {
        if (id === 'board') {
          UI.vBoardOpen = false; villageToggleBoard(); boardTab('village');
          const bp = $('#vboard-panel'); if (!bp || bp.hidden || !(bp.innerHTML.length > 200)) return 'empty notice board';
          if (G.coach.length && !/data-act="hubTab" data-a1="coach"/.test(bp.innerHTML)) return 'board does not offer the arrivals';
          UI.vBoardOpen = false; villageBoardRender(); continue;
        }
        villageModal(id); if (!(page() > 300)) return 'empty house page ' + id;
      }
      villageRoster(true); if (!(page() > 300)) return 'empty roster';
      heroDetail(G.roster[0].id); if (!out('rosterBack')) return 'no way back at the foot of a hero page';
      closeModal(); return true;
    });
    await step('real button clicks dispatch (registerFns + ACTIONS)', async () => {
      await toHub({ estate: 1 }); const tab = $('[data-act="villageRoster"]');
      if (!tab) return 'no roster button'; tab.click();
      const m = $('#modal-root .vmodal'); if (!m || m.dataset.vh !== 'roster') return 'registered function not dispatched (villageRoster)';
      closeModal(); gotoEmbark(); await sleep(60);
      const other = $$('[data-act="pickMission"]').find(b => b.dataset.a1 !== UI.mission);
      if (!other) return 'no second mission button'; const want = other.dataset.a1; other.click();
      if (UI.mission !== want) return 'ACTIONS entry not dispatched (pickMission)';
      $('[data-act="pickDest"][data-a1="road"]').click();
      if (UI.mission !== 'exterior' || !$('.start-picker')) return 'road destination not picked';
      $('[data-act="pickDest"][data-a1="estate"]').click();
      return (curDest() === 'estate' && UI.mission !== 'exterior') || 'estate destination not picked';
    });
    await step('stagecoach: the upgrade first, then the arrivals beside the whole page of one; nothing of theirs can be changed; Recruit at the foot', async () => {
      await toHub({}); G.gold = 1000; G.roster = G.roster.slice(0, 4); G.coach = [newHero('cantor', 0), newHero('witch', 2), newHero('knight', 0)]; villageHouse('coach');
      const box = q => $('#modal-root .coach ' + q), who = () => box('.ros-detail').dataset.is, l = G.coach.slice(), foot = () => box('.foot [data-act="recruit"]');
      if (!(box('.pg-up').compareDocumentPosition(box('.coach-split')) & 4)) return 'the upgrade does not come first';
      if ($$('#modal-root .coach .ros-row').length !== 3 || who() !== l[0].id || HFIG.id !== l[0].id) return 'not three arrivals and the first of them';
      box(`.ros-row[data-a1="${l[1].id}"]`).click(); if (who() !== l[1].id || !box('.ros-row.sel').textContent.includes(l[1].name)) return 'a pick does not open the page';
      if ($$('#modal-root .coach .hp-tile').length < 8 || !box('.hp-fig') || box('.hp-lvl') || box('.hp-gear') || box('[data-act="dismissHero"]')) return 'not the page of an arrival';
      box('[data-act="skillPlace"][data-a2="3"]').click(); const k = [l[1].third, l[1].pick].join();
      if ($$('#modal-root .coach .sk-row').length !== 4 || box('[data-act="pickSkill"]')) return 'the skills of an arrival can be changed';
      pickSkill(l[1].id, 4); if ([l[1].third, l[1].pick].join() !== k) return 'a skill was changed before hiring';
      if (!foot().textContent.includes(recruitCost(l[1]) + 'g')) return 'no price at the foot'; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); if (who() !== l[2].id) return 'the arrow keys do not step';
      const n = G.roster.length; foot().click(); if (G.roster.length !== n + 1 || !heroById(l[2].id) || who() !== l[1].id) return 'the wrong one was hired: ' + who();
      G.gold = 0; villageModal('coach'); if (!foot().disabled || !/Need/.test(box('.foot-info .warn').textContent)) return 'a veteran without the gold';
      G.roster = Array.from({ length: rosterCap() }, () => newHero('knight')); villageModal('coach'); if (!foot().disabled || !/full/.test(box('.foot-info .warn').textContent)) return 'a full roster can hire';
      G.coach = []; villageModal('coach'); const none = !!box('.foot') || !box('[data-act="shuffleCoach"]'); closeModal(); return !none || 'an empty coach'; });
    await step('stagecoach, upright phone: the arrows, the way back and Recruit stand in one row at the foot, as in the Roster', async () => {
      if (innerHeight < innerWidth) return true; // checked by `smoke -- "upright phone" --phone` (npm run verify does)
      await toHub({}); G.gold = 0; G.coach = [newHero('cantor', 0), newHero('witch', 2)]; villageHouse('coach'); const box = q => $('#modal-root .coach ' + q), seen = e => !!e && e.getClientRects().length > 0;
      if (seen(box('.foot')) || seen(box('.ros-detail'))) return 'it does not start with the list'; const l = G.coach; box(`.ros-row[data-a1="${l[0].id}"]`).click();
      if ($$('#modal-root .hp-head :is(.ros-nav,.ros-back)').some(seen)) return 'arrows above the hero too';
      const b = $$('#modal-root .coach .foot .btn').filter(seen), r = b.map(e => e.getBoundingClientRect()), f = box('.foot').getBoundingClientRect();
      if (b.map(e => e.dataset.act).join() !== 'coachStep,coachStep,coachBack,recruit') return 'the foot has ' + b.map(e => e.dataset.act);
      if (r.some((x, i) => x.left < f.left || x.right > f.right + 1 || i && x.left < r[i - 1].right - 1) || b.some(e => e.scrollWidth > e.clientWidth + 1)) return 'the buttons do not fit';
      b[1].click(); if (box('.ros-detail').dataset.is !== l[1].id || !/Need 200g/.test(box('.foot [data-act="recruit"]').innerText)) return 'the arrow does not step, or the reason is missing';
      box('.foot [data-act="coachBack"]').click(); const back = seen(box('.ros-list')) && !seen(box('.foot')); closeModal(); return back || 'no way back to the list'; });
    await step('stagecoach: the preview of a skill plays on the page of an arrival and leads back to it', async () => {
      await toHub({}); villageHouse('coach'); const h = G.coach[0], g = JSON.stringify(G), b = $('#modal-root .coach [data-act="skillShow"]'), i = +b.dataset.a2; b.click();
      if (!await waitFor(() => RP && RP.show && RP.show.i === i && EXP && EXP.combat && $('.coach .rp-show #game'), 8000)) return 'it does not play';
      const c = $('#game').getBoundingClientRect(), m = $('#modal-root .modal').getBoundingClientRect(); if (c.top < m.top || c.bottom > m.bottom) return 'the stage is out of view';
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(150); if (RP || UI.screen !== 'hub' || !$(`#modal-root .coach .ros-detail[data-is="${h.id}"] .hp-fig`)) return 'not back on the page';
      closeModal(); return JSON.stringify(G) === g || 'the campaign has changed'; });
    await step('roster: list beside the hero page; pick, step, keep scroll, dismiss in place', async () => {
      await toHub({}); villageRoster(); const one = () => $('#modal-root .ros');
      if (!one() || !$('#modal-root .ros-list') || !$('#modal-root .ros-detail')) return 'no list + page';
      const b = rosterSorted()[1]; $(`#modal-root .ros-row[data-a1="${b.id}"]`).click();
      if (one().dataset.hero !== b.id || !$('#modal-root .ros-row.sel[data-a1="' + b.id + '"]')) return 'pick did not select';
      if ($('#modal-root [data-act="upWeapon"], #modal-root [data-act="upArmor"], #modal-root [data-act="upSkill"]')) return 'hero page sells upgrades';
      if ($$('#modal-root .hp-tile').length < 8) return 'hero stats missing';
      for (const t of $$('#modal-root .hp-tile')) { t.click(); if (!t.dataset.say || !toldBy(t).includes(endStop(t.dataset.say))) return 'a tap on a stat says nothing: ' + t.textContent; }
      $('#modal-root .ros-detail').scrollTop = 200; const kept = $('#modal-root .ros-detail').scrollTop;
      b.level = 4; heroDetail(b.id, 'again'); const place = p => $(`#modal-root [data-act="skillPlace"][data-a2="${p}"]`).click();
      const can = i => $(`#modal-root [data-act="pickSkill"][data-a2="${i}"]`); place(3); can(4).click();
      if (b.pick !== 4 || heroSkills(b).length !== 4) return 'the fourth skill was not chosen';
      if ($('#modal-root .ros-detail').scrollTop !== kept) return 'redraw lost the page scroll';
      const list = () => $$('#modal-root .sk-row [data-act="skillShow"]').map(x => x.dataset.a2).join(), four = list(), sw = CLASSES[b.cls].swap;
      if (four !== [sw, 3, 4, 5].join()) return 'the open place does not offer the four skills: ' + four;
      place(2); if (list() !== four || !/in the other place/.test($('#modal-root .sk-row.other').textContent)) return 'the two places show different lists';
      can(4).click(); if (heroPlaces(b).slice(2).join() !== '4,' + sw) return 'the two carried skills did not change places: ' + heroPlaces(b);
      can(sw).click();
      can(5).click(); if (heroPlaces(b).slice(2).join() !== '5,4') return 'the third place did not change: ' + heroPlaces(b);
      place(0); if ($('#modal-root [data-act="pickSkill"]')) return 'the special can be changed';
      const cls = b.cls; Object.assign(b, { cls: 'pilgrim', pick: 3, third: 4 }); place(2); pickSkill(b.id, 5);
      if (b.third !== 4 || can(5) || !/no attack/.test($$('#modal-root .sk-row')[3].textContent)) return 'the Pilgrim can leave without an attack';
      Object.assign(b, { cls, third: undefined });
      b.level = 1; b.pick = 3; b.xp = xpForLevel(2); heroDetail(b.id, 'again'); if (!/Gear and training cost 20% more/.test($('#modal-root .hp-lvl').textContent)) return 'dearer gear is not told';
      const det = $('#modal-root .ros-detail'); levelUpHero(b.id); const row = $('#modal-root .sk-open').getBoundingClientRect(), box = $('#modal-root .ros-detail').getBoundingClientRect();
      if (!det || row.top < box.top - 2 || row.top > box.bottom || !/yours to choose/.test($('#toast').textContent)) return 'the new skill choice is not shown';
      b.quirks = [QUIRKS_NEG[0].key]; heroDetail(b.id, 'again'); $('#modal-root .tag.tell').click(); if (!toldBy($('#modal-root .tag.tell')).includes(QUIRKS_NEG[0].d)) return 'a tap on a flaw says nothing';
      b.quirks = []; heroDetail(b.id, 'again'); $('#modal-root .ros-detail').scrollTop = 0;
      heroStep(1); const c = rosterSorted()[2]; if (one().dataset.hero !== c.id) return 'next did not step';
      if ($('#modal-root .ros-detail').scrollTop !== 0) return 'a new hero did not open at the top';
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' })); if (one().dataset.hero !== b.id) return 'arrow key';
      if ($$('#modal-root .modal').length > 1) return 'dialog over dialog';
      dismissHero(b.id); if (!$('#modal-root [data-act="dismissYes"]')) return 'no in-place confirm';
      dismissNo(b.id); if ($('#modal-root [data-act="dismissYes"]')) return 'Keep did not cancel';
      dismissHero(b.id); $('#modal-root [data-act="dismissYes"]').click(); await sleep(40);
      return (!heroById(b.id) && !!one() && one().dataset.hero !== b.id) || 'dismiss did not return to the roster';
    });
    await step('tell: Stress, missing crests or busts and pack items explain themselves on a tap; the Sanitarium says what an affliction does', async () => {
      await toHub({ up: 1 }); const h = G.roster[0], a = AFFLICTIONS[0]; h.affliction = a.key; h.stress = 109; G.crests = G.busts = 0;
      const tap = (sel, want) => { const e = $('#modal-root ' + sel); if (!e) return 'nothing to tap: ' + sel; toast('-'); e.click();
        return toldBy(e).includes(want) ? '' : `${sel} says: ${toldBy(e)}`; };
      heroDetail(h.id); let bad = tap('.pg-stat .tell', String(TUNE.stress.resolve)); if (bad) return bad;
      villageModal('sanitarium'); bad = tap('.pg-up .need .tell', 'Supplies'); if (bad) return bad;
      const page = () => $('#modal-root .pg-list').textContent, cure = /Cure also lowers stress to 60/;
      if (!page().includes(a.d) || !cure.test(page())) return 'the affliction or its cure is not told';
      h.stress = 60; villageRefreshModal(); if (cure.test(page())) return 'the cure promises less stress to a hero at 60';
      h.affliction = null; await toEmbark({}); return tap('.pack-row .tell', PROVISIONS.food.d) || true;
    });
    await step('trinkets: a tile fills a free slot; with both full it is picked, the slots say what changes, one more tap swaps', async () => {
      const bare = TRINKETS.find(t => !TRINKET_ART[t.id]); if (bare) return 'no picture: ' + bare.id;
      await toHub({}); const [h, o] = G.roster, ids = () => h.trinkets.join();
      G.trinkets = TRINKETS.map(t => t.id); G.roster.forEach(x => { x.trinkets = []; }); o.trinkets = ['t12']; heroDetail(h.id);
      const tile = (act, id) => $(`#modal-root .btn-tile[data-act="${act}"][data-a2="${id}"]`);
      const top = id => tile('pickTrinket', id).getBoundingClientRect().top;
      tile('pickTrinket', 't1').click(); tile('pickTrinket', 't3').click(); if (ids() !== 't1,t3') return 'free slots: ' + ids();
      tile('pickTrinket', 't2').scrollIntoView({ block: 'center' }); const was = top('t2'); tile('pickTrinket', 't2').click();
      if (ids() !== 't1,t3') return 'a pick already swapped';
      if (Math.abs(top('t2') - was) > 1.5) return `the picked tile slid by ${top('t2') - was}`;
      const said = tile('swapTrinket', 't1'), says = said ? said.textContent : '';
      if (['−25% stress taken', '−18% damage', '+4 dodge'].some(x => !says.includes(x))) return 'the slot says: ' + says;
      tile('pickTrinket', 't2').click(); if (tile('swapTrinket', 't1')) return 'the second tap did not put it back';
      tile('pickTrinket', 't2').click(); tile('swapTrinket', 't1').click(); if (ids() !== 't2,t3' || UI.trkPick) return 'swap: ' + ids();
      tile('unequipTrinket', 't2').click(); if (ids() !== 't3') return 'take off: ' + ids();
      tile('pickTrinket', 't4').click(); tile('pickTrinket', 't5').click(); heroStep(1); if (UI.trkPick) return 'the pick followed to another hero';
      heroDetail(h.id); if (tile('pickTrinket', 't12')) return 'one another hero wears is offered';
      $('#modal-root [data-act="foldTrinkets"]').click(); const away = $$('#modal-root .trk-away').length; UI.trkAway = false; closeModal();
      return away === 1 || 'worn by others: ' + away;
    });
    await step('embark modal & rank drag-and-drop', async () => {
      await toEmbark(); if (!$('#modal-root .vembark') || partyIds().length !== 4) return 'no embark modal';
      clearParty(); if (partyIds().length !== 0) return 'clearParty left ' + partyIds().length;
      const m = $('#modal-root .modal'), row = $('#modal-root .emb-roster .emb-row[data-hero]'), s4 = $('#modal-root .slot[data-rank="3"]');
      if (!m || !row || !s4) return 'missing bench row or rank 4 slot';
      s4.scrollIntoView({ block: 'center' });
      const hid = row.dataset.hero, rr = row.getBoundingClientRect(), sr = s4.getBoundingClientRect();
      const sx = (rr.left + rr.right) / 2, sy = (rr.top + rr.bottom) / 2, tx = (sr.left + sr.right) / 2, ty = (sr.top + sr.bottom) / 2;
      row.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0, clientX: sx, clientY: sy }));
      document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: sx + 20, clientY: sy }));
      if (!$('#modal-root .vembark.emb-dragging') || !$('#modal-root .slot[data-drop-fit]')) { embDragStop(); return 'no live drag-fit preview'; }
      document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: tx, clientY: ty }));
      document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'mouse', button: 0, clientX: tx, clientY: ty }));
      if (UI.party[3] !== hid || UI.party[0] || UI.party[1] || UI.party[2]) return 'drop on rank 4 landed at ' + JSON.stringify(UI.party);
      toggleParty(G.roster.find(h => h.id !== hid).id);
      if (!UI.party[0] || UI.party[3] !== hid) return '+ Add shifted rank 4: ' + JSON.stringify(UI.party);
      toggleParty(UI.party[0]);
      return (!UI.party[0] && UI.party[3] === hid) || 'removing rank 1 shifted rank 4: ' + JSON.stringify(UI.party);
    });
    await step('road gate: a tap on a hero fills the best empty place, two taps swap, a full party makes a hero wait for a place', async () => {
      await toEmbark({ bench: 2 }); clearParty(); const tap = sel => { const el = $('#modal-root ' + sel); if (!el) throw Error('missing ' + sel); el.click(); };
      const order = $$('#modal-root .slot').map(x => x.dataset.rank).join(''); if (order !== '3210') return 'line-up order ' + order;
      tap('.slot[data-rank="2"]'); if ($('#modal-root .slot.picked').dataset.rank !== '2') return 'the place was not chosen';
      const a = $('#modal-root .emb-row[data-hero]').dataset.hero; tap('.emb-row[data-hero]');
      if (UI.party[2] !== a) return 'the hero is not in the chosen place: ' + JSON.stringify(UI.party);
      if (embSlot() !== -1) return 'a place stayed chosen';
      const h = heroById($('#modal-root .emb-row[data-hero]').dataset.hero), want = Math.max(...[0, 1, 3].map(i => rankFit(h, i + 1).usable));
      putHero(h.id); if (rankFit(h, UI.party.indexOf(h.id) + 1).usable !== want) return 'not the best empty place: ' + JSON.stringify(UI.party);
      for (let n = 0; n < 2; n++) tap('.emb-row[data-hero]'); if (partyIds().length !== 4) return 'taps did not fill the party';
      if ($('#modal-root .emb-row[data-hero="' + a + '"]')) return 'a party hero is still listed below';
      const was = [...UI.party], n = $('#modal-root .emb-row[data-hero]').dataset.hero; tap('.emb-row[data-hero]');
      if (UI.party.join() !== was.join() || !embHero()) return 'a tap with a full party changed it';
      tap('.slot[data-rank="0"]'); if (UI.party[0] !== n || UI.party.includes(was[0]) || embHero()) return 'the waiting hero did not step in: ' + JSON.stringify(UI.party);
      const [f, , , r] = UI.party; tap('.slot[data-rank="0"]'); tap('.slot[data-rank="3"]'); if (UI.party[3] !== f || UI.party[0] !== r || embSlot() !== -1) return 'no swap';
      tap('.slot[data-rank="3"]'); tap('.slot[data-rank="3"]'); if (embSlot() !== -1) return 'a second tap did not let go';
      tap('.slot[data-rank="3"]'); tap('.slot-info [data-act="toggleParty"]'); return (!UI.party[3] && embSlot() === 3) || 'remove: ' + JSON.stringify(UI.party);
    });
    await step('road gate: ready-made parties: last, strongest with a healer, rested, none; all always there, one lit', async () => {
      await toEmbark({ bench: 5 }); const pick = '#modal-root .party-pick ', ids = () => $$(pick + '[data-act="partyPreset"]').map(e => e.dataset.a1 + (e.disabled ? '-' : '')).join();
      const lit = () => $$(pick + '[aria-pressed="true"]').map(e => e.dataset.a1 || 'none').join(), tap = id => $(pick + '[data-a1="' + id + '"]').click();
      const cls = ['knight', 'reaver', 'witch', 'hunter', 'cantor', 'witch', 'alchemist', 'knight', 'hunter'], R = G.roster; G.last = null;
      R.forEach((h, i) => { h.cls = cls[i]; h.level = i < 4 ? 4 : i === 4 ? 3 : 1; h.stress = 0; h.affliction = null; });
      render(); if (ids() !== 'last-,strong,rested') return 'before the first trip: ' + ids();
      tap('rested'); if (lit() !== 'rested') return 'rested is the same four, lit ' + lit();
      tap('strong'); if (partyIds().length !== 4 || !partyIds().includes(R[4].id) || lit() !== 'strong') return 'strongest: ' + partyIds() + ' lit ' + lit();
      if (!ranksBest(normParty())) return 'the strongest do not stand in their best ranks';
      R.slice(0, 5).forEach(h => { h.stress = 80; }); render();
      tap('rested'); if (partyIds().some(id => heroById(id).stress) || lit() !== 'rested') return 'rested: ' + partyIds() + ' lit ' + lit();
      const last = [R[5].id, R[0].id, R[6].id, R[1].id]; G.last = { party: last, prov: {}, mission: 'exterior' }; render(); tap('last');
      if (UI.party.join() !== last.join() || lit() !== 'last') return 'last: ' + UI.party + ' lit ' + lit();
      const best = $('#modal-root .slot-info [data-act="bestRanks"]'); if (!best) return 'nobody says that they could stand better';
      best.click(); if (lit() === 'last' || !ranksBest(normParty())) return 'best ranks';
      R[0].resting = true; render(); if (ids() !== 'last-,strong,rested') return 'the last party is offered while one of them rests: ' + ids(); R[0].resting = false;
      $(pick + '[data-act="clearParty"]').click(); return (!partyIds().length && lit() === 'none') || 'none: ' + lit();
    });
    await step('road gate: ready-made parties have somebody for the front, also when that hero is a little more tired', async () => {
      await toEmbark({ bench: 1 }); const cls = ['cantor', 'witch', 'witch', 'hunter', 'knight'], set = (st, lv) => G.roster.forEach((h, i) => {
        h.cls = cls[i]; h.level = i === 4 ? 0 : lv; h.stress = i === 4 ? st : 5; h.affliction = null; h.weapon = h.armor = h.skill = 0; });
      G.last = null; const k = G.roster[4].id, out = [];
      set(26, 1); if (restedParty()[0] !== k) out.push('rested without the knight'); if (strongestParty()[0] !== k) out.push('strongest without the knight');
      set(26, 5); if (strongestParty()[0] !== k) out.push('a strong party without a front');
      set(120, 1); if (restedParty().includes(k)) out.push('a worn out knight among the rested');
      set(26, 1); UI.party = G.roster.slice(0, 4).map(h => h.id); bestRanks(); if (!/Rank \d is weak/.test($('#modal-root .slot-info').textContent)) out.push('nobody says that a rank is weak');
      while (G.roster.length < 16) G.roster.push(newHero('reaver')); const W = /** @type {any} */ (window), real = W.rankFit; let asked = 0; // counted, not timed
      W.rankFit = (...a) => { asked++; return real(...a); }; try { restedParty(); } finally { W.rankFit = real; }
      if (!asked || asked > 400) out.push(`choosing one party looked at a hero in a rank ${asked} times`); return !out.length || out.join('; ');
    });
    await step('road gate: equally strong heroes: the calmer ones march, but a level counts more', async () => {
      await toEmbark({ bench: 5 }); const kinds = ['knight', 'warden', 'hunter', 'cantor'], calm = G.roster.slice(4, 8).map(h => h.id);
      if (calm.length < 4) return 'fixture needs eight heroes';
      G.roster.forEach((h, i) => { h.cls = kinds[i % 4]; h.level = 1; h.stress = i < 4 ? 9 : i < 8 ? 3 : 12; h.weapon = h.armor = h.skill = 0; h.affliction = null; });
      const four = strongestParty(); if (calm.some(id => !four.includes(id))) return 'the tenser ones were chosen';
      const k = G.roster[0]; k.level = 2; k.stress = 200; return strongestParty().includes(k.id) || 'stress outweighed a level';
    });
    await step('road gate: the chosen party stays: closed and opened, reloaded, with one hero away; a lost party gives a new one', async () => {
      await toEmbark({ bench: 5 }); const R = G.roster, last = R.slice(0, 4).map(h => h.id), mine = [R[6].id, R[1].id, R[5].id, R[2].id], see = () => UI.party.join();
      G.last = { party: last, prov: {}, mission: 'exterior' }; clearParty(); mine.forEach((id, i) => { pickSlot(i); putHero(id); });
      if (see() !== mine.join()) return 'could not choose: ' + see();
      closeModal(); gotoEmbark(); if (see() !== mine.join()) return 'reset when opened again: ' + see();
      const kept = normalizeSave(JSON.parse(JSON.stringify(G))); if (!kept || kept.party.join() !== mine.join()) return 'not in the save';
      R[1].resting = true; gotoEmbark(); if (see() !== [mine[0], null, mine[2], mine[3]].join()) return 'one away: ' + see();
      R[1].resting = false; gotoEmbark(); if (see() !== mine.join()) return 'back again: ' + see();
      partyPreset('last'); closeModal(); gotoEmbark(); if (see() !== last.join()) return 'Last did not stay: ' + see();
      clearParty(); gotoEmbark(); if (partyIds().length) return 'None did not stay';
      G.party = [...mine]; G.last = null; G.roster = R.filter(h => !mine.includes(h.id)); gotoEmbark(); return partyIds().length === 4 || 'no new party: ' + see();
    });
    await step('road gate: the page stays where it is under a tap; no visitor or builder rows', async () => {
      await toEmbark(); if ($('#modal-root .vembark :is([data-act="villageVisit"],[data-act="hubBuild"])')) return 'a reminder row';
      for (const sel of ['.slot[data-rank="2"]', '.slot-info .btn', '.pack-row [data-act="adjProv"]:not([disabled])', '[data-act="clearProv"]']) {
        const e = $('#modal-root ' + sel); if (!e) return 'missing ' + sel; e.scrollIntoView({ block: 'start' });
        const top = $('#modal-root .modal').scrollTop; if (top < 60) return 'the page is too short to tell: ' + sel; e.click();
        const m = $('#modal-root .modal'), want = Math.min(top, m.scrollHeight - m.clientHeight); if (Math.abs(m.scrollTop - want) > 3) return `${sel}: ${top} -> ${m.scrollTop}`;
      }
      closeModal(); return true;
    });
    await step('windows, upright phone: a tall one starts at the top bar, no strip of the map above it', async () => {
      if (innerHeight < innerWidth) return true; // checked by `smoke -- "upright phone" --phone` (npm run verify does)
      await toHub({}); const bar = () => $('.topbar').getBoundingClientRect().bottom, bad = [];
      const see = (name, el) => { const gap = el.getBoundingClientRect().top - bar(); if (gap > 1.5 && gap < innerHeight * .15) bad.push(name + ' ' + Math.round(gap)); return gap; };
      gotoEmbark(); if (see('Road Gate', $('#modal-root .modal')) > 1.5) bad.push('Road Gate is not full');
      rosterDialog(); if (see('Roster', $('#modal-root .modal')) > 1.5) bad.push('Roster is not full');
      showSettings(); see('Settings', $('#modal-root .modal'));
      for (const id of Object.keys(villageHouses())) if (id !== 'board') { villageModal(id); see(id, $('#modal-root .modal')); }
      closeModal(); villageToggleBoard(); see('Notice Board', $('#vboard-panel')); villageToggleBoard(); return !bad.length || bad.join(', ');
    });
    await step('retreat while exploring ends the run', async () => {
      await toExplore(); if (UI.screen !== 'expedition' || !EXP || EXP.combat) return 'not in the first room: ' + UI.screen;
      retreatClick(); await sleep(150); confirmRetreat(); await waitFor(() => EXP && EXP.over, 6000);
      const ok = EXP && EXP.over; return ok || 'EXP.over=' + (EXP && EXP.over);
    });
    await step('estate doors: the way you came is behind the party, the ways on are ahead; walking on and back', async () => {
      await toExplore({ mission: 'short' });
      const R = EXP.map.rooms, home = EXP.room, far = () => partyPos(partyHeroes().length - 1).x;
      R.forEach((r, i) => { if (i !== home) r.type = 'empty'; });
      const look = () => { // what the canvas really offers as taps
        const back = intBackId(EXP.room), ds = scene().doors, want = EXP.map.adj[EXP.room];
        if (ds.length !== want.length || want.some(id => !ds.some(d => d.id === id))) return `doors ${ds.map(d => d.id)} for exits ${want}`;
        for (const d of ds) {
          const c = d.x + d.w / 2;
          if (d.x < -1 || d.x + d.w > VW + 1 || d.w < 44) return `door ${d.id} is off-screen or too small: ${d.x},${d.w}`;
          if (d.id === back && (PORTRAIT ? c > VW * .25 || d.y + d.h > FLOOR - L.sprite : c > far())) return 'the way back is not behind the party';
          if (d.id !== back && c < (PORTRAIT ? VW * .25 : partyPos(0).x)) return 'a way on is not ahead';
        }
        return ''; };
      const drawn = () => { scene().doors = []; return waitFor(() => scene().doors.length > 0, 4000); }; // a frame of this room has been drawn
      const adj = EXP.map.adj, next = adj[home].find(id => adj[id].some(x => x !== home && !adj[home].includes(x))), end = adj[next].find(x => x !== home && !adj[home].includes(x));
      const goBack = async to => { // out on the left, in on the right by the door they once left by, never from the left
        const from = EXP.room, s = scene(), at = /** @type {any[]} */([]); walkDirection(-1); const tr = s.transit; if (!tr) return 'left does not go back';
        let px = 0; Object.defineProperty(tr, 'partyX', { get: () => px, set: v => { px = v; // every step of the walk, however few frames a busy machine draws
          if (tr.arrived && s.facing < 0) at.push(v + tr.pan - (tr.dist - tr.travelled)); } }); // right of their place by the ground still to go
        if (!await waitFor(() => EXP.room === to && !s.busy, 12000)) return 'never came back';
        if (!at.length || at.some(d => Math.abs(d) > 1)) return 'did not come in from the right: ' + (at.length ? at.map(Math.round) : 'looking ahead');
        const came = tr.came;
        return came.id === from && came.kind !== 'back' ? '' : `came in by the door ${came.id} ${came.kind} (wanted ${from})`; };
      await drawn(); let bad = look(); if (bad) return 'start: ' + bad;
      await moveToRoom(next); await drawn(); bad = look();
      if (bad || EXP.room !== next || intBackId(next) !== home) return `after walking on: ${bad} room ${EXP.room} (wanted ${next}), back ${intBackId(next)} (wanted ${home}), prev ${EXP.prevRoom}`;
      await moveToRoom(end);
      for (const [to, behind] of [[next, home], [home, null]]) { bad = await goBack(to) || (await drawn(), look());
        if (bad || intBackId(to) !== behind || scene().facing !== 1 || scene().transit) return `back in ${to}: ${bad} its way back ${intBackId(to)} (wanted ${behind})`; }
      return true;
    });
    await step('location maps: no room has more ways on than fit a phone, every room can be reached', async () => {
      const most = TUNE.expedition.maxDoors;
      for (const m of MISSIONS.filter(q => q.rooms > 0)) for (let i = 0; i < 25; i++) { const M = genMap(m);
        const wide = M.adj.findIndex((a, id) => a.length > most + (id ? 1 : 0)); if (wide >= 0) return `${m.id}: room ${wide} has ${M.adj[wide].length} doors`;
        const tight = M.rooms.findIndex((r, id) => (intHasObj(r) || r.type === 'boss') && !r.peak && M.adj[id].length > most); // a thing takes a door's place
        if (tight >= 0) return `${m.id}: ${M.rooms[tight].type} ${tight} has ${M.adj[tight].length} doors`;
        if (M.depth.some(d => d < 0)) return m.id + ': a room is cut off'; }
      return true;
    });
    await step('estate doors: the picture of the leaves is there, a late one has them painted again; they turn on their hinges', async () => {
      await toExplore(); if (!await waitFor(() => intLeavesPic())) return 'no picture';
      const p = intDoorParts(120, 300, 1), late = () => INT_DOOR.size + INT_SIDE.size + [...STILLS.values()].filter(s => s.ok).length;
      if (intDoorRest(p, .3) !== intDoorRest(p, .3)) return 'a door that stands ajar is painted more than once';
      intLeavesCame(); if (late()) return late() + ' things painted without the picture were kept';
      for (const side of [-1, 1]) for (let i = 1, was = 0; i <= 20; i++) { const a = intLeafTurn(i / 20, side);
        if (a < was || a > Math.PI / 2) return `leaf ${side} at ${i / 20} turned to ${a} after ${was}`; was = a; }
      return (intLeafTurn(0, 1) === 0 && intLeafTurn(0, -1) === 0) || 'a shut door is not shut';
    });
    await step('estate rooms: every room type draws in its own look, boss room by mission', async () => {
      await toExplore({ mission: 'short' });
      const r = EXP.map.rooms[EXP.room], was = r.type, id = EXP.missionId, seen = [];
      try {
        for (const [type, mis] of [['entrance', id], ['battle', id], ['curio', id], ['treasure', id], ['rest', id], ['empty', id],
          ['boss', 'boss'], ['boss', 'captive']]) {
          r.type = type; EXP.missionId = mis; _intSlots.clear();
          const look = intLook(r); if (seen.includes(look)) return 'two room types share ' + look; seen.push(look);
          for (const back of [null, EXP.map.adj[EXP.room][0]]) {
            const a = intRoomArt(EXP.room, back);
            if (!a.wall.width || !a.near.c.width || INT_ROOMS[look].lit && !a.flames.length) return look + ': nothing drawn';
          }
        }
      } finally { r.type = was; EXP.missionId = id; _intSlots.clear(); }
      return seen.length === 8 || seen.join();
    });
  }

  /** Fights: fled, won, a breaking point. Every step sets out by itself. */
  async function smokeFights(step) {
    await step('retreat is refused in combat', async () => {
      const C = await toCombat({ enemies: 'hound,servant,doll' }); if (C.enemies.map(u => u.key).join() !== 'hound,servant,doll') return 'not the foes asked for';
      retreatClick(); await sleep(150); return (!!EXP.combat && !EXP.over) || 'retreat ended the fight';
    });
    await step('flee: gold floor and cap, a boss cannot be fled', async () => {
      const T = TUNE.exterior, f = fleeGoldLoss;
      if (f(0) !== 0 || f(10) !== 10 || f(100) !== T.fleeGoldMin || f(1000) !== Math.round(1000 * T.fleeGoldDrop)) return 'fleeGoldLoss wrong';
      const room = EXP.map.rooms[EXP.combat.roomId], was = room.type, ph = EXP.combat.phase;
      room.type = 'boss';
      try {
        if (!isBossFight()) return 'boss not detected';
        for (let i = 0; i < 6; i++) { fleeCombat(); askFlee(); }
        await sleep(200);
        if (!EXP.combat || EXP.combat.phase !== ph) return 'fled from a boss';
      } finally { room.type = was; }
      askFlee(); const ask = $('#modal-root .modal'), says = ask ? ask.textContent : ''; closeModal();
      return (!!EXP.combat && says.includes(`+${stressRoad(TUNE.combat.fleeStressOk)} stress`)) || 'Flee does not say its price first: ' + says;
    });
    await step('flee keeps the same enemies', async () => {
      const room = EXP.map.rooms[EXP.room], keys = EXP.combat.enemies.map(u => u.key).join();
      for (let i = 0; i < 12 && EXP.combat; i++) {
        if (EXP.combat.phase === 'player') fleeCombat();
        await waitFor(() => !EXP.combat || EXP.combat.phase === 'player', 8000);
      }
      if (EXP.combat) return 'could not flee in 12 tries';
      return (room.fled && room.fled.map(f => f.key).join() === keys) || 'fled=' + JSON.stringify(room.fled);
    });
    await step('flight: they turn and run; one that fails moves nobody', async () => {
      const chance = TUNE.combat.fleeChance, s = scene(), speed = s.speed;
      const flight = async ok => { // watch every hero from the first step to the end of it
        const C = await toCombat({ enemies: 'hound,servant' }), us = C.heroes, seen = us.map(() => ({ away: false, off: 0, sunk: false }));
        TUNE.combat.fleeChance = ok; s.speed = 2; let dark = 0, ended = false; const end = W.endTurn; W.endTurn = () => { ended = true; };
        try { fleeCombat();
          const over = await waitFor(() => { dark = Math.max(dark, s.dark); us.forEach((u, i) => { const w = seen[i];
            if (u.flee && u.flee.flip) w.away = true;
            w.off = Math.max(w.off, Math.abs(u.homeX - u.x)); if (Math.abs(u.y - u.homeY) > 2) w.sunk = true; });
            return ok ? !EXP.combat && !s.busy : ended; }, 15000, 10);
          return { seen, dark, over }; } finally { W.endTurn = end; } };
      const W = /** @type {any} */ (window);
      try {
        const no = await flight(0); if (!no.over || !EXP.combat) return 'failed: the turn did not end';
        if (no.dark || no.seen.some(w => w.away || w.sunk || w.off > 2)) return 'failed: somebody moved';
        const got = await flight(1); if (!got.over) return 'away: no end';
        if (got.seen.some(w => !w.away || w.sunk)) return 'away: somebody did not turn and run, or left the ground';
        if (got.dark < .9 || got.seen.some(w => w.off < L.sprite)) return 'away: the fight was cut before they were gone';
        return (!s.flight && !s.winded && !s.dark && !s.partyOff && !s.celebrate && s.facing === 1) || 'something of the flight is left over';
      } finally { TUNE.combat.fleeChance = chance; s.speed = speed; }
    });
    await step('off the road a flight falls back a room: the foes hold theirs, and it counts as explored once they are beaten', async () => {
      const chance = TUNE.combat.fleeChance;
      const calm = () => waitFor(() => !EXP.combat && !scene().busy, 15000), fight = () => waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
      try {
        for (const mission of ['short', 'adit', 'steps']) {
          await toExplore({ mission }); TUNE.combat.fleeChance = 1; DEV.event = '';
          const M = EXP.map, R = M.rooms, home = EXP.room, mid = M.adj[home].find(id => M.adj[id].some(x => x !== home)), end = M.adj[mid].find(x => x !== home);
          for (const id of [mid, end]) Object.assign(R[id], { type: id === end ? 'battle' : 'empty', cleared: false, curio: null, peak: false });
          await moveToRoom(mid); await calm(); const seen = EXP.explored, at = mission + ': ';
          moveToRoom(end); if (!await fight()) return at + 'no fight';
          if (EXP.explored !== seen) return at + 'counted as explored before the fight';
          const keys = EXP.combat.enemies.map(u => u.key).join(); EXP.gold = 1000; const light = EXP.torch;
          askFlee(); const says = $('#modal-root .modal').textContent; closeModal();
          if (!says.includes(mission === 'steps' ? 'clearing you came from' : 'room you came from') || !says.includes('gold')) return at + 'the price is not said: ' + says;
          fleeCombat(); if (!await calm()) return at + 'no end of the flight';
          if (EXP.room !== mid || intBackId(mid) !== home) return `${at}fell back to ${EXP.room} (wanted ${mid}), its way back ${intBackId(mid)} (wanted ${home})`;
          if (EXP.gold !== 1000 - fleeGoldLoss(1000) || Math.abs(light - EXP.torch - TUNE.exterior.fleeTorch) > .01) return `${at}lost ${1000 - EXP.gold} gold, ${light - EXP.torch} light`;
          if (EXP.explored !== seen || R[end].cleared || R[end].fled.map(f => f.key).join() !== keys) return at + 'the foes did not hold their room';
          moveToRoom(end); if (!await fight()) return at + 'the foes let the party through';
          if (EXP.combat.enemies.map(u => u.key).join() !== keys) return at + 'other foes';
          EXP.combat.enemies.forEach(u => { u.hp = 0; u.dead = true; }); combatVictory(); await calm();
          if (EXP.room !== end || EXP.explored !== seen + 1 || R[end].owed) return `${at}won, explored ${EXP.explored} (wanted ${seen + 1})`;
        }
        return true;
      } finally { TUNE.combat.fleeChance = chance; DEV.event = null; }
    });
    await step('fight to victory (auto-play)', async () => {
      await toCombat({ enemies: 'servant,doll' });
      const ended = await autoPlay(60000);
      return (ended && EXP && !EXP.over) || (ended && EXP && EXP.over && 'party wiped') || 'fight did not end';
    });
    await step('a hero strikes with what he holds: the blow lands with the damage, and he stands at rest again after it', async () => {
      const speed = scene().speed, W = /** @type {any} */ (window), real = { d: W.damageUnit, e: W.endTurn, on: W.pressOn };
      try { W.pressOn = () => true; // the pose is asked for even where nothing can draw it
        for (const kind of ['melee', 'projectile']) {
          const C = await toCombat({ enemies: 'servant,servant' }), t = C.enemies[0]; t.hp = t.maxHp = 999; scene().speed = 2; // slow enough to see him wind up
          let u, k; for (const h of C.heroes) for (const x of CLASSES[h.hero.cls].skills)
            if (!k && x.mult > 0 && x.acc && skillKind(h, x) === kind && Array.isArray(x.to) && x.to.includes(1)) { u = h; k = x; }
          if (!k) return 'no hero with a skill of the kind ' + kind;
          let at = -1, wound = false, over = false; W.endTurn = () => { over = true; };
          W.damageUnit = (x, ...r) => { if (x === t && at < 0) at = u.act ? u.act.at : 0; return real.d(x, ...r); };
          for (let i = 0; i < 8 && at < 0; i++) { over = false; u.cd = {}; u.used = {}; executeSkill(u, k, [t]); // until one hits
            if (!await waitFor(() => { const p = heroPose({}, u.hero.cls, 0, { act: u.act }); if (p && p.strike > 0 && p.strike < .5) wound = true;
              return over; }, 15000, 10)) return kind + ': the turn did not end'; }
          // body and arm run on two timers (runUp): the arm may be a frame short of 2 when the body has arrived
          if (!wound || !(at > 1.75 && at < 2.5)) return `${kind}: wound up ${wound}, the damage came at ${at}`;
          // the turn may end a frame before his arm is down
          if (!await waitFor(() => !u.act && !u.lunging && Math.hypot(u.x - u.homeX, u.y - u.homeY) <= 2, 500)) return kind + ': he did not come back to rest';
        } return true;
      } finally { scene().speed = speed; Object.assign(W, { damageUnit: real.d, endTurn: real.e, pressOn: real.on }); }
    });
    await step('a won fight: the hale salute, the hurt catch their breath, all walk on from where they fought', async () => {
      const C = await toCombat({ enemies: 'servant' }), W = /** @type {any} */ (window), real = W.leaveFight, seen = new Set(); let off = NaN;
      C.heroes.forEach(u => { u.hero.affliction = null; }); C.heroes[1].hp = 1; C.phase = 'anim'; const us = [...C.heroes];
      W.leaveFight = () => { const xs = EXP.combat.heroes.map(u => u.homeX); real(); // read before the walk begins
        off = Math.max(...xs.map((x, i) => Math.abs(partyPos(i).x - x))); };
      try {
        killEnemy(C.enemies[0]).then(checkCombatEnd);
        const look = () => { us.forEach((u, i) => { const p = scene().celebrate && heroPose({}, u.hero.cls, 0, { rank: i, spent: heroSpent(u.hero, u.hp) });
          if (p) seen.add(i + Object.keys(p)[0]); }); return !EXP.combat && !scene().busy; };
        if (!await waitFor(look, 15000)) return 'the party did not walk on';
      } finally { W.leaveFight = real; }
      if (!seen.has('0win') || !seen.has('1spent') || seen.has('1win')) return 'poses: ' + [...seen].join();
      if (!(off < 1)) return `the party jumped ${off} px as the fight ended`;
      const s = scene(); return (!s.celebrate && !s.partyOff && !s.rankGap && !s.sizing) || 'something of the fight is left over';
    });
    await step('breaking point: a dark walk indoors breaks a hero in the next room; a bleed that ends the fight does not swallow it', async () => {
      const calm = h => Object.assign(h, { quirks: [], trinkets: [], level: 0, stress: 0, affliction: null, virtue: null });
      await toExplore(); const h = heroById(EXP.party[0]), id = EXP.map.adj[EXP.room][0], to = EXP.map.rooms[id];
      partyHeroes().forEach(calm); h.stress = 95; EXP.torch = 0; to.type = 'empty'; to.cleared = true;
      if (isExterior() || summitOn()) return 'not indoors: ' + UI.mission;
      await moveToRoom(id);
      if (EXP.room !== id || !h.resolved || !(h.affliction || h.virtue)) return `no break in room ${id}: room ${EXP.room}, stress ${h.stress}`;
      const C = await toCombat({ enemies: 'servant' }), u = C.heroes[0], foe = C.enemies[0];
      C.heroes.forEach(x => calm(x.hero)); u.hero.stress = 95; applyStress(u, 20);
      if (u.hero.resolved) return 'resolved before the bleed'; foe.hp = 1; foe.dots.bleed = { dmg: 9, rounds: 2 };
      C.phase = 'anim'; C.queue = [foe.uid, ...C.queue]; advanceQueue();
      if (!await waitFor(() => !EXP.combat && !scene().busy, 15000)) return 'the bleed did not end the fight';
      return (u.hero.resolved && !!(u.hero.affliction || u.hero.virtue)) || 'the last breaking point was dropped';
    });
    await step('a game closed in a fight keeps who is about to break and how much life a hero can have', async () => {
      const C = await toCombat({ enemies: 'servant,servant' }), u = C.heroes[1], id = u.hero.id;
      Object.assign(u.hero, { quirks: [], trinkets: [], stress: 95, affliction: null, virtue: null, resolved: false }); applyStress(u, 20);
      u.maxHp += 7; const max = u.maxHp; snapshotCombat([C.heroes[0].uid, ...C.queue]); const saved = JSON.parse(JSON.stringify(serializeExp()));
      EXP.combat = null; EXP = deserializeExp(saved); if (!resumeCombat()) return 'the fight did not go on';
      const v = EXP.combat.heroes.find(x => x.hero.id === id); if (v.maxHp !== max) return `HP up to ${v.maxHp}, before it was ${max}`;
      if (!resolveQueue.includes(v)) return 'the breaking point is forgotten';
      await flushResolves(); return v.hero.resolved || 'nothing came of it';
    });
  }

  async function smokeRoad(step) {
    await step('foes in the way: no tap in the breath before the fight leads past them (a room, a boss, a crossroads)', async () => {
      const W = /** @type {any} */ (window), real = W.gsleep;
      for (const kind of ['battle', 'boss', 'road']) {
        await (kind === 'road' ? toExterior({}) : toExplore({ mission: kind === 'boss' ? 'boss' : 'short' }));
        const from = EXP.room, id = EXP.map.adj[from][0], r = EXP.map.rooms[id];
        r.type = kind === 'boss' ? 'boss' : 'battle'; r.cleared = false; let tries = 0;
        // the first wait after the arrival is that breath: press every door while it lasts
        W.gsleep = ms => { if (EXP.room === id && !EXP.combat && !tries) { tries++; if (!scene().busy) tries = 99;
          for (const n of EXP.map.adj[id]) { goWay(n); moveToRoom(n); } retreat(); } return real(ms); };
        try { if (kind === 'road') await roadWalk(id); else await moveToRoom(id); } finally { W.gsleep = real; }
        if (tries !== 1) return `${kind}: ${tries ? 'the way was free to a tap' : 'no breath before the fight'}`;
        if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000)) return `${kind}: no fight, the party stands in room ${EXP.room} of ${id}`;
        if (EXP.room !== id || EXP.combat.roomId !== id) return kind + ': the fight is in another room';
      } return true;
    });
    await step('exterior: embark + signal flare cap', async () => {
      await toEmbark(); UI.mission = 'short'; applySuggestedProv();
      if ((UI.prov.flare || 0) !== 0) return 'interior suggested flare=' + UI.prov.flare;
      UI.mission = 'exterior'; applySuggestedProv();
      if (UI.prov.flare !== 1) return 'exterior suggested flare=' + UI.prov.flare;
      adjProv('flare', 5);
      return Number(UI.prov.flare) === PROVISIONS.flare.max || 'flare cap failed: ' + UI.prov.flare;
    });
    await step('exterior: the picture of trees and clouds is there, and a late one has the woods painted again', async () => {
      await toExterior({}); if (!await waitFor(() => landPic())) return 'no picture';
      const pic = landPic(), out = Object.keys(LAND).filter(n => LAND[n][0] + LAND[n][2] > pic.width || LAND[n][1] + LAND[n][3] > pic.height);
      const lost = [...LAND_FIRS, ...LAND_BIRCHES, ...LAND_SNOWY, ...LAND_CLOUDS.map(c => c[0])].filter(n => !LAND[n]);
      if (out.length || lost.length) return `off the picture: ${out}; not on it: ${lost}`;
      if (!await waitFor(() => [...STILLS.values()].some(s => s.ok))) return 'nothing was painted';
      const g = document.createElement('canvas').getContext('2d'), part = (more, open) => stillMake(g, 'test', 'k', 0, 0, 9, 9, () => {}, more, open);
      part(false, true); landCame(); const half = part(true, false), kept = [...STILLS.values()].filter(s => s.ok).length; STILLS.delete('test');
      return half ? 'a half painted still was kept' : kept ? kept + ' stills painted without it were kept' : true;
    });
    await step('exterior: forward-only move + 1-step map', async () => {
      await toExterior({});
      const startAdj = EXP.map.adj[0];
      if (!startAdj || startAdj.length < (EXP.map.layout === 'late' ? 1 : 2)) return 'no branches'; // a late fork begins with one road
      const tgt = EXP.map.rooms[startAdj[0]]; tgt.type = 'rest'; tgt.cleared = true;
      await moveToRoom(tgt.id);
      if (EXP.depth !== 1 || EXP.room !== tgt.id) return 'depth/room=' + EXP.depth + '/' + EXP.room;
      if (EXP.map.adj[EXP.room].includes(0)) return 'backtracking edge exists';
      toggleMap(); const backBtn = document.querySelector('#minimap button[data-a1="0"]'); toggleMap();
      return !backBtn || 'back button clickable on minimap';
    });
    await step('dev menu: lineup swaps ranks or replaces a hero with any class', async () => {
      await toExterior({});
      const before = partyHeroes().map(h => h.cls), n = G.roster.length;
      if (!/devSetClass/.test(devPartyTab())) return 'no lineup section on the road';
      const fresh = Object.keys(CLASSES).find(c => !before.includes(c));
      devSlot(1); devSetClass(fresh);
      if (partyHeroes()[1].cls !== fresh || G.roster.length !== n) return 'replace failed: ' + partyHeroes().map(h => h.cls);
      devSetClass(before[0]); const now = partyHeroes().map(h => h.cls);
      return (now[0] === fresh && now[1] === before[0]) || 'swap failed: ' + now;
    });
    await step('roster: with nobody left the page stands, also drawn again (a turned phone)', async () => {
      await toHub({}); G.roster = []; rosterDialog(); rosterDialog(); const p = $('#modal-root .ros-none');
      if (!p || !p.querySelector('[data-a1="coach"]')) return 'no way to the Stagecoach';
      return p.querySelector('p').getBoundingClientRect().left - $('#modal-root .ros').getBoundingClientRect().left > 10 || 'the words stick to the edge';
    });
    await step('dev menu: every hero discovered, and a class the roster lacks hired', async () => {
      await toHub({ estate: 1 }); const c = devMissing().find(x => !classAvailable(x)), n = G.roster.length;
      if (!c || !devHeroesTab().includes('hire_' + c)) return 'no button for ' + c;
      devDo('hire_' + c); if (G.roster.length !== n + 1 || !classAvailable(c) || devMissing().includes(c)) return 'not hired: ' + c;
      devDo('heroes'); if (!Object.keys(CLASSES).every(classAvailable) || captiveIds().some(questRevealed)) return 'somebody is still hidden';
      devDo('hireAll'); return !devMissing().length && G.roster.length > 11 || 'missing: ' + devMissing();
    });
    await step('exterior: a leg split by a find or an ambush: long halves, one landmark at a time', async () => {
      const T = TUNE.exterior;
      const watch = async (walk) => { // the walk's transit, and the fade of what is left behind at its start and end
        const done = walk(); await waitFor(() => scene().transit, 4000); const tr = scene().transit, first = extPartFade({ ...tr, travelled: 0 });
        const seen = { from: tr.from, part: tr.part, dist: tr.dist, first, last: extPartFade({ ...tr, travelled: tr.dist }) }; await done; return seen; };
      const bad = (w, min) => !w.part || w.dist < min - 1 || w.first < 1 || w.last > 0;
      await toExterior({}); const min = VW * T.partMin[PORTRAIT ? 'port' : 'land'];
      const id = EXP.map.adj[EXP.room][0];
      EXP.map.rooms[id].type = 'rest'; EXP.map.rooms[id].cleared = true; const home = EXP.room;
      const a = await watch(() => roadWalk(id, 'curio'));
      if (bad(a, min) || a.from !== home) return 'crossroads to find: ' + JSON.stringify(a);
      const b = await watch(() => resumeExteriorLeg()); if (bad(b, min) || b.from == null) return 'find to crossroads: ' + JSON.stringify(b);
      const nx = EXP.map.adj[EXP.room][0]; EXP.map.rooms[nx].type = 'rest'; EXP.map.rooms[nx].cleared = true;
      EXP.roadLeg = { from: EXP.room, to: nx, branchIdx: 1, splitP: .52, eventKind: 'ambush', resolved: false };
      const c = await watch(() => resumeExteriorLeg());
      return (!bad(c, min) && c.from === null && EXP.room === nx) || 'after an ambush the old crossroads came back: ' + JSON.stringify(c);
    });
    await step('hurry: a skip tap never fast-forwards a walk; a tap on the walk back runs the whole way', async () => {
      await toExterior({}); const s = scene(), sp = s.speed, px = gaitSpeed() * .6; s.speed = 1; s.busy = true;
      const time = async () => { const t = performance.now(); await gaitTween(px, () => {}); return (performance.now() - t) / gaitDur(px); };
      s.skip = true; const skipped = await time(); s.skip = false; s.walking = 1; startRun(s); const ran = await time(); s.walking = 0;
      const kept = !!s.run; s.busy = false; await waitFor(() => !s.run, 2000); startRun(s); const still = !!s.run; s.speed = sp;
      if (skipped < .9) return 'a skip tap sped the walk up: ' + skipped.toFixed(2) + ' of its time';
      if (ran > .8 || !kept) return 'hurried walk: ' + ran.toFixed(2) + ' of its time, run kept for the next part: ' + kept;
      return !still || 'a tap while the party stands started a run';
    });
    await step('hurry: non-held events and notes never swallow a hurry tap; msgHold events still take it', async () => {
      await toExterior({}); const s = scene(), cv = $('#game'), r = cv.getBoundingClientRect();
      const tap = () => onCanvasTap(/** @type {any} */ ({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1 }));
      s.busy = true; s.walking = 1; s.skip = false; s.run = false; msgReset();
      try {
        showEvent('Notice', 'Non-held event'); tap();
        if (!s.skip || !s.run) return 'non-held showEvent blocked hurry tap';
        s.skip = false; s.run = false; msgNote('Quick note'); tap();
        if (!s.skip || !s.run) return 'msgNote blocked hurry tap';
        s.skip = false; s.run = false; showEvent('Hold', 'Waiting', { icon: 'skull' }); const h = msgHold(); tap();
        if (s.skip || s.run) return 'msgHold tap skipped instead of dismissing';
        await h; return true;
      } finally { msgReset(); s.busy = false; s.walking = 0; s.skip = false; s.run = false; }
    });
    await step('nameplate: clicking a hero plate opens read-only hero view in exploration and combat', async () => {
      await toExterior({}); const s = scene();
      if (!await waitFor(() => (s.heroPlates || []).length > 1, 2000)) return 'no exploration hero plates';
      const clickAt = (vx, vy) => { const [x, y] = stageAt(vx, vy), e = /** @type {any} */ ({ clientX: x, clientY: y, pointerId: 1 });
        onCanvasTap(e); onCanvasRelease(e); };
      const p0 = s.heroPlates[0]; clickAt(p0.x + p0.w / 2, p0.y + p0.h / 2);
      const badActs = '[data-act="pickSkill"],[data-act="skillShow"],[data-act="levelUpHero"],[data-act="dismissHero"],[data-act="hubTab"],[data-act="unequipTrinket"],[data-act="pickTrinket"]';
      if (!$('#modal-root .exp-hero') || $('#modal-root .exp-hero').dataset.hero !== p0.id) return 'exploration plate did not open hero view';
      if ($(`#modal-root .exp-hero ${badActs}`)) return 'read-only hero view exposed edit controls';
      $('#modal-root .exp-hero [data-act="skillPlace"]').click();
      if (!$('#modal-root .exp-hero') || $('#modal-root .ros')) return 'skillPlace left read-only hero view';
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      if ($('#modal-root .exp-hero').dataset.hero === p0.id) return 'ArrowRight did not step to next party hero';
      closeModal();
      await toCombat({}); EXP.combat.selSkill = null; const u = EXP.combat.heroes[0];
      if (!await waitFor(() => !!u._plate, 2000)) return 'no combat hero plate';
      clickAt(u._plate.x, (u._plate.top + u._plate.bot) / 2);
      const ok = $('#modal-root .exp-hero') && $('#modal-root .exp-hero').dataset.hero === u.hero.id;
      closeModal(); return ok || 'combat plate did not open hero view';
    });
    await step('exterior & floaters: no stale signpost mid-roadLeg and expired floaters never flash back', async () => {
      await toExterior({}); const s = scene(), g = document.createElement('canvas').getContext('2d');
      const oldLeg = EXP.roadLeg, oldTr = s.transit, oldObj = s.extRoadObj, oldFl = s.floaters, oldInk = window.inkText;
      let draws = 0;
      try {
        EXP.roadLeg = { from: EXP.room, to: EXP.map.adj[EXP.room][0], branchIdx: 0, splitP: .5, eventKind: 'ambush', resolved: false };
        s.transit = null; s.extRoadObj = null; s.doors = [{ id: 99 }]; s.signBox = { x: 0, r: 1, y: 0 };
        exploreExteriorProps(g, 0, .016, s);
        if (s.doors.length || s.signBox !== null) return 'stale signpost drawn during roadLeg';
        s.floaters = [{ x: VW / 2, y: FLOOR - 80, text: '2 BLEED', col: '#ff6a5c', size: 28, t: 1.34, life: 1.35 }];
        window.inkText = () => { draws++; };
        fxFloaters(g, .03, s);
        return (!s.floaters.length && !draws) || `expired floater drew ${draws} times, kept ${s.floaters.length}`;
      } finally {
        EXP.roadLeg = oldLeg; s.transit = oldTr; s.extRoadObj = oldObj; s.floaters = oldFl; window.inkText = oldInk;
      }
    });
    await step('exterior: fleeing a Foes crossroads falls back to the last signpost', async () => {
      await toExterior({});
      const tgt = EXP.map.rooms[EXP.map.adj[0][0]]; tgt.type = 'battle'; tgt.cleared = false;
      const oldFlee = TUNE.combat.fleeChance; TUNE.combat.fleeChance = 1;
      try {
        await moveToRoom(tgt.id);
        if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000)) return 'no fight at the Foes crossroads';
        fleeCombat();
        if (!await waitFor(() => !EXP.combat && !scene().busy, 10000)) return 'flight did not finish';
      } finally { TUNE.combat.fleeChance = oldFlee; }
      if (EXP.room !== 0 || EXP.depth !== 0) return 'stayed past the foes: room/depth=' + EXP.room + '/' + EXP.depth;
      return (tgt.fled && tgt.fled.length > 0 && !tgt.cleared && EXP.map.adj[0].includes(tgt.id)) || 'foes did not keep the crossroads';
    });
    await step('exterior: clicking roadside carriage investigates & resumes road', async () => {
      await toExterior({ depth: '1', road: 'curio' });
      const destId = EXP.roadLeg.to, dest = EXP.map.rooms[destId]; dest.type = 'rest'; dest.cleared = true;
      await waitFor(() => !!scene().objectRect, 3000);
      if (scene().curioChoice) return 'started in curioChoice before clicking carriage';
      const cv = $('#game'), r = cv.getBoundingClientRect(), o = scene().objectRect;
      const cx = r.left + (o.x + o.w / 2) * (r.width / VW), cy = r.top + (o.y + o.h / 2) * (r.height / VH);
      cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointerup', { clientX: cx, clientY: cy, bubbles: true }));
      if (!await waitFor(() => scene().curioChoice && !scene().busy, 5000)) return 'clicking carriage did not open curio choices';
      $('#action-bar .curio-btn').click();
      const arrived = await waitFor(() => !EXP.roadLeg && EXP.room === destId && !scene().busy, 8000);
      return arrived || `did not finish road leg (room=${EXP.room}, dest=${destId}, leg=${!!EXP.roadLeg})`;
    });
    await step('exterior: stress past 100 on the road breaks a hero on arrival, resting first does not undo it, once per trip', async () => {
      const setup = async () => { await toExterior({ depth: '1' }); const h = heroById(EXP.party[0]);
        Object.assign(h, { quirks: [], trinkets: [], level: 0, stress: 95, affliction: null, virtue: null });
        EXP.party.slice(1).forEach(id => { heroById(id).stress = 0; }); EXP.torch = 0; return h; };
      const h = await setup(), to = EXP.map.rooms[EXP.map.adj[EXP.room][0]]; EXP.map.adj[EXP.room] = [to.id];
      to.type = 'empty'; to.cleared = true;
      extStepTorch(); if (h.stress < 100 || h.resolved || !h.breaking) return 'no breaking point marked at ' + h.stress;
      h.stress = 90; const back = normalizeSave(JSON.parse(JSON.stringify({ ...G, expedition: serializeExp() })));
      if (!back.roster.find(x => x.id === h.id).breaking) return 'the mark is lost in the save';
      scene().busy = true; await arriveExterior(to.id);
      if (!h.resolved || h.breaking || !(h.affliction || h.virtue)) return 'rested to 90 and got away with it';
      const was = [h.affliction, h.virtue].join(); h.stress = 120; addStress(h, 5, 'test'); await settleBreaks();
      if (h.breaking || [h.affliction, h.virtue].join() !== was) return 'broke twice in one expedition';
      const b = await setup(); addStress(b, 10, 'test'); b.stress = 60; UI.party = EXP.party.slice(); UI.mission = 'exterior';
      EXP = null; startExpedition(); return !b.breaking || 'relief in the village did not settle it';
    });
    await step('exterior: a signal flare brings home everything carried', async () => {
      await toExterior({ depth: '0' });
      const f0 = EXP.prov.flare; await useFlare();
      if (EXP.over || EXP.prov.flare !== f0) return 'flare allowed at depth 0';
      await toExterior({ depth: '4' });
      const curR = EXP.map.rooms[EXP.room]; curR.type = 'rest'; curR.cleared = true;
      const goldBefore = G.gold, found = EXP.gold, flaresBefore = EXP.prov.flare;
      await useFlare();
      return (EXP.over && EXP.extractedBy === 'flare' && EXP.prov.flare === flaresBefore - 1 && found > 0 && G.gold === goldBefore + found)
        || `over=${EXP.over} by=${EXP.extractedBy} gold=${G.gold - goldBefore} carried=${found}`;
    });
    await step('exterior: a flare after one step with nothing gained turns back: no week, no trip counted; a second step counts', async () => {
      const trip = async (steps, gold) => { await toExterior({ depth: String(steps) }); EXP.fought = false; EXP.gold = gold; EXP.crests = EXP.busts = 0; EXP.loot = [];
        const r = EXP.map.rooms[EXP.room]; r.type = 'rest'; r.cleared = true; EXP.prov.flare = 1; EXP.keptMap = EXP.keptMap || EXP.map; EXP.departed = true;
        const was = [G.week, G.missionsDone, G.stats ? G.stats.expeditions : 0], said = provState(r).flare.tip, flares = G.store.flare || 0; await useFlare();
        return { back: /Turned back/.test($('#summary').innerHTML), same: String([G.week, G.missionsDone, G.stats ? G.stats.expeditions : 0]) === String(was),
          said: /no week passes/.test(said), spent: (G.store.flare || 0) === flares }; };
      const a = await trip(1, 0), b = await trip(1, 50), c = await trip(2, 0);
      if (!a.back || !a.same || !a.said || !a.spent) return 'one empty step: ' + JSON.stringify(a);
      if (b.back || b.same || b.said) return 'one step with gold: ' + JSON.stringify(b);
      return (!c.back && !c.same && !c.said) || 'two steps: ' + JSON.stringify(c);
    });
    await step('texts: oil says the light it gave; "Scouted!" only when something was scouted', async () => {
      await toExterior({ depth: '2' }); await waitFor(() => !scene().busy, 4000);
      for (const [from, gain] of [[90, 10], [40, 25]]) { EXP.torch = from; EXP.prov.oil = 2; useOil();
        const f = scene().floaters.at(-1); if (!f || f.text !== `+${gain} light`) return `from ${from}: ` + JSON.stringify(f && f.text); }
      await toExplore(); const id = EXP.map.rooms.findIndex((r, i) => EXP.map.adj[i].some(n => !EXP.map.rooms[n].visited));
      const heard = async torch => { EXP.torch = torch; EXP.map.rooms.forEach(r => { r.scouted = false; }); msgReset(); await corridorEvent(id, false, 'scout');
        return !!MSG.line && /Scouted!/.test(MSG.line.html); };
      if (await heard(5)) return 'Scouted! in Pitch Black'; return await heard(100) || 'no Scouted! in full light';
    });
    await step('a wipe loses everything carried, on the road and in the estate', async () => {
      for (const go of [() => toExterior({ depth: '2' }), () => toExplore()]) {
        await go(); EXP.gold = 300; EXP.crests = 2; EXP.loot = ['Bone Charm'];
        const g0 = G.gold, c0 = G.crests; finishExpedition(false); await sleep(60);
        if (G.gold !== g0 || G.crests !== c0) return `${EXP.mode}: kept ${G.gold - g0}g ${G.crests - c0} crests`;
        if (!/lost with the party: 300g, 2 crests, 1 trinket/.test($('#summary').innerHTML)) return EXP.mode + ': summary lacks the loss';
      }
      return true;
    });
    await step('exterior: retreat drops 40% gold', async () => {
      await toExterior({ depth: '2' });
      const goldBefore = G.gold, crestsBefore = G.crests;
      EXP.gold = 200; EXP.crests = 2; retreat();
      return (EXP.over && EXP.extractedBy === 'retreat' && G.gold === goldBefore + 120 && G.crests === crestsBefore + 2)
        || `goldDelta=${G.gold - goldBefore} crestsDelta=${G.crests - crestsBefore}`;
    });
  }

  async function smokeCamps(step) {
    if (!G) await toHub({});
    await step('camps: apart by campGap, rolled anew per run; an old save keeps its spacing', async () => {
      const G2 = TUNE.exterior.campGap, gaps = new Set();
      for (let i = 0; i < 300; i++) {
        const m = /** @type {any} */ ({ campSeed: 1 + i * 7919 }), st = i % 7, base = campDepthOf(st, m), end = campDepthOf(st + 1, m);
        gaps.add(end - base);
        if (end - base < G2[0] || end - base > G2[1]) return 'gap ' + (end - base);
        if (campAtDepth(end, m) !== st + 1 || stretchOf(end - 1, m) !== st) return 'camp maths at ' + end;
      }
      if (gaps.size !== G2[1] - G2[0] + 1) return 'camp gaps do not vary: ' + [...gaps];
      const old = /** @type {any} */ ({}); // a run saved before campGap keeps a camp every campInterval
      return (campAtDepth(5, old) === 1 && campAtDepth(10, old) === 2 && campAtDepth(4, old) === 0) || 'camp depth maths';
    });
    await step('camps: they come to the fire one by one and set off again on their own feet (nobody goes past his place, no jump)', async () => {
      await toExterior({}); const s = scene(), sp = s.speed, id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id];
      Object.assign(r, { type: 'milestone', camp: 1, cleared: true }); let bad = ''; const came = [], n = partyHeroes().length;
      const now4 = () => s.gather ? s.gather.way + ' ' + s.gather.men.map(m => [m.u, m.stage, m.rest].map(v => v.toFixed(1)).join('/')).join(' ') + ' lamp ' + s.gather.lamp : 'no gathering';
      /** Watch every frame until done(): each hero's place on the ground (his place on the screen, the land that passed him added). */
      const watch = async (done, look) => { let was = null, t = performance.now(); const end = t + 9000;
        while (performance.now() < end) { await new Promise(f => requestAnimationFrame(f)); const g = s.gather, now = performance.now(); if (!g) { was = null; continue; }
          const at = g.men.map(m => ({ w: m.u + g.trav, turned: m.turned })), most = gaitSpeed() * s.speed * 1.4 * Math.max(.05, (now - t) / 1000) + 2; t = now;
          if (was && was.way === g.way) at.forEach((a, i) => { const d = a.w - was.at[i].w;
            if (Math.abs(d) > most || d < -.5) bad = bad || `${g.way}: hero ${i + 1} went ${d.toFixed(1)} px in a frame (at most ${most.toFixed(1)})`;
          });
          was = { way: g.way, at }; look(g); if (done(g)) return true; }
        return false; };
      s.speed = 2; try {
        roadWalk(id);
        const all = await watch(g => g.way === 'in' && g.lamp >= 1 && g.men.every(m => m.rest >= 1), g => g.men.forEach((m, i) => { if (m.stage === 1 && came[i] == null) came[i] = performance.now(); }));
        if (bad || !all) return bad || 'they never all stood round the fire: ' + now4();
        if (new Set(came).size < n - 1) return 'they arrive together: ' + came.map(Math.round);
        for (let i = 0; i < n; i++) { const p = campHeroPos(i, n), c = campPlace(i, n); if (Math.abs(p.x - partyPos(i).x - c.dx) > .5 || p.flip !== c.turned) return 'hero ' + (i + 1) + ' is not at his place'; }
        await waitFor(() => !s.busy, 4000); const next = EXP.map.adj[EXP.room][0]; Object.assign(EXP.map.rooms[next], { type: 'rest', cleared: true });
        roadWalk(next); const off = await watch(g => g.way === 'out' && g.men.every(m => m.u === 0), () => {});
        return bad || (off && !s.gather.lamp && s.gather.men.every(m => !m.turned)) || 'they never fell into line: ' + now4();
      } finally { s.speed = sp; await waitFor(() => !s.busy, 8000); }
    });
    await step('camps: reach camp 1, best persists, summary + return', async () => {
      G.path.best = 0; save(); await toExterior({ camp: '1' });
      const r = EXP.map.rooms[EXP.room];
      if (r.type !== 'milestone' || r.camp !== 1 || EXP.depth !== campDepthOf(1)) return 'not at camp 1: ' + r.type + '/' + r.camp + '/' + EXP.depth;
      if (G.path.best !== 1 || !EXP.newBest) return 'best=' + G.path.best + ' newBest=' + EXP.newBest;
      if (!r.cleared) return 'camp room holds a fight';
      await extractAtMilestone(); await waitFor(() => EXP.over, 6000);
      if (!/Camp 1 reached/.test($('#summary').innerHTML)) return 'summary lacks "Camp 1 reached"';
      const s = scene(), oldOff = s.partyOff, fx0 = extCampFireX(s);
      s.partyOff = 120; const fx1 = extCampFireX(s); s.partyOff = oldOff;
      if (Math.abs(fx1 - fx0) > .01) return `camp fire moved with partyOff: ${fx0} -> ${fx1}`;
      returnToVillage(); await sleep(150);
      const g = load();
      const shown = !!$('.vcamp[data-a1="1"]:not(.dim)') && !!$('.vcamp[data-a1="2"].dim');
      return (g && g.path && g.path.best === 1 && UI.screen === 'hub' && shown) || 'best not persisted/shown: ' + JSON.stringify(g && g.path);
    });
    await step('camps: Ride Home asks (Stay is the main button); a board at a camp or crossroads just walks', async () => {
      await toExterior({ camp: '1' }); const room0 = EXP.room, id = EXP.map.adj[room0][0];
      EXP.gold = 120; askRideHome(); const html = $('#modal-root').innerHTML; closeModal();
      if (!/Ride home\?/.test(html) || !/primary[^>]*>Stay at camp/.test(html)) return 'ride-home panel missing or Stay not primary';
      await roadWalk(id);
      if ($('#modal-root .modal')) return 'a board at a camp asked';
      await waitFor(() => EXP.room === id, 8000);
      if (EXP.room !== id) return 'board at a camp did not walk';
      await toExterior({ depth: '1' });
      const id2 = EXP.map.adj[EXP.room].find(i => EXP.map.rooms[i].type !== 'battle');
      await roadWalk(id2);
      return (!$('#modal-root .modal') && EXP.room === id2) || 'a normal crossroads asked or did not walk';
    });
    await step('camps: a fresh start from a camp has nothing at stake (boards walk, Ride Home says so)', async () => {
      await toExterior({ start: '1' }); const r0 = EXP.room, id = EXP.map.adj[r0][0];
      if (EXP.gold || extStepsWalked()) return 'not a fresh start';
      askRideHome(); const html = $('#modal-root').innerHTML; closeModal();
      if (!/carry nothing/.test(html) || /\+0g/.test(html)) return 'ride home panel not adapted';
      await roadWalk(id);
      if ($('#modal-root .modal')) return 'board asked with nothing at stake';
      await waitFor(() => EXP.room === id, 8000);
      return EXP.room === id || 'board did not walk';
    });
    await step('camps: turning back at the start camp is idle (no week, same signpost) until the party marches out', async () => {
      await toExterior({ start: '1' }); const boards = () => EXP.map.adj[0].map(i => EXP.map.rooms[i]).map(r => r.type + '/' + r.roadName + '/' + (r.threat || 0)).join();
      const first = boards(), week = G.week, h = heroById(EXP.party[0]); h.resting = true;
      await extractAtMilestone(); await waitFor(() => EXP.over, 6000);
      if (!/Turned back/.test($('#summary').innerHTML)) return 'idle trip did not end as Turned Back';
      if (G.week !== week || !h.resting) return 'idle trip passed a week (' + week + ' -> ' + G.week + ', resting ' + h.resting + ')';
      returnToVillage(); await sleep(100); h.resting = false;
      gotoEmbark(); await sleep(60); UI.startCamp = 1; UI.mission = 'exterior'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !EXP.over && !scene().busy, 10000); hideGuide(); scene().enterT = 1;
      if (boards() !== first) return 'signpost rerolled: ' + first + ' vs ' + boards();
      const id = EXP.map.adj[EXP.room][0]; await roadWalk(id); await waitFor(() => EXP.room === id, 8000);
      return (!(G.path.depart || {})[1] && EXP.departed) || 'marching out did not spend the kept signpost';
    });
    await step('camps: a one-step march and retreat with no fight or spoils passes no week and keeps the signpost', async () => {
      await toExterior({ start: '1' });
      const week = G.week, key = JSON.stringify(EXP.map.rooms.map(r => r.type + r.roadName));
      const id = EXP.map.adj[EXP.room].find(i => EXP.map.rooms[i].type !== 'battle');
      await roadWalk(id); await waitFor(() => EXP.room === id, 8000);
      retreat(); await waitFor(() => EXP.over, 6000);
      if (!/Turned back/.test($('#summary').innerHTML) || G.week !== week) return 'one-step retreat passed a week ' + week + ' -> ' + G.week;
      const back = (G.path.depart || {})[1];
      return (back && JSON.stringify(back.rooms.map(r => r.type + r.roadName)) === key) || 'the spent signpost was not handed back';
    });
    await step('camps: lower camp keeps best; steps count from the start camp', async () => {
      await toExterior({ camp: '1' }); G.path.best = 3; EXP.newBest = false;
      if (campRecordArrival(EXP.map.rooms[EXP.room]) || G.path.best !== 3 || EXP.newBest) return 'best changed to ' + G.path.best;
      const bonus = extStepsWalked(); EXP.startCamp = 1;
      const walked = extStepsWalked(); EXP.startCamp = 0;
      return (bonus === campDepthOf(1) && walked === 0) || `steps walked ${bonus}/${walked}`;
    });
    await step('dark: signposts and intents read less as the light falls; a will-o\'-wisp leads astray', async () => {
      await toExterior({ depth: '2' }); const adj = EXP.map.adj[EXP.room], rs = adj.map(i => EXP.map.rooms[i]);
      const foe = { type: 'battle', threat: 2, depth: EXP.depth + 1, visited: false }, read = t => { EXP.torch = t; return extSignInfo(foe); };
      if (!/g$/.test(read(60).lbl)) return 'Bright foes board shows no gold: ' + read(60).lbl;
      if (/g$/.test(read(30).lbl) || read(30).ic !== '⚔⚔') return 'Dim board: ' + read(30).ic + ' ' + read(30).lbl;
      if (read(10).lbl !== 'Foes' || read(0).ic !== '?') return 'Flickering/Pitch board: ' + read(10).lbl + ' / ' + read(0).ic;
      const it = { kind: 'attack', label: '⚔ Attack', short: 'x', col: '#fff', tgt: '1-2' };
      if (intentVeil(it, 2) !== it || intentVeil(it, 1).tgt !== '1-2' || intentVeil(it, 0).tgt) return 'intents not veiled by light';
      const ch = TUNE.torch.strayChance; TUNE.torch.strayChance = 1; EXP.torch = 0;
      const free = adj.filter(i => !EXP.map.rooms[i].visited && EXP.map.rooms[i].type !== 'milestone');
      let led; try { led = strayTarget(free[0]); } finally { TUNE.torch.strayChance = ch; }
      EXP.torch = 60; const strayOk = free.length < 2 ? led === free[0] : led !== free[0];
      return (strayOk && rs.length > 0) || 'wisp did not lead astray: ' + led + ' of ' + free.join(',');
    });
    await step('dark: boards, planks, the road map and spoken names tell the same in every light', async () => {
      await toExterior({ depth: '2' }); const id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id], was = { ...r }, key = '⚔✦◆✧·?';
      if (!await waitFor(() => signInk(), 5000).then(() => 1, () => 0)) return 'the painted signpost did not come';
      const piece = window.signPiece; let laid = '', bad = ''; // a picture from a file may not be read back: its pieces are noted instead
      const plank = o => { laid = ''; Object.assign(r, was, { type: 'empty', curio: null, threat: 0, visited: false, turning: false, known: 0 }, o);
        const c = document.createElement('canvas'); c.width = 320; c.height = 80;
        window.signPiece = (g, ...at) => { laid += at.join() + ';'; }; STILL.inside++;
        try { drawSignBoard(c.getContext('2d'), r, 40, 40, 0, 44, 220, false, 0, false, scene()); } // painted, not kept
        finally { STILL.inside--; window.signPiece = piece; }
        if (!laid) bad = 'the painted board was not laid'; return c.toDataURL() + laid; };
      const kinds = [{ type: 'battle', threat: 1 }, { type: 'battle', threat: 3 }, { type: 'curio', curio: CURIOS[0].n }, { type: 'treasure' }, {}];
      for (const [band, t] of [0, 10, 30, 60, 90].entries()) { EXP.torch = t; if (torchBand() !== band) bad = 'band ' + band;
        const p = kinds.map(plank);
        if (band === 0 && new Set(p).size !== 1) bad = 'Pitch Black planks differ';
        if (band === 1 && (p[0] !== p[1] || p[2] !== p[3] || p[2] === p[4])) bad = 'Flickering planks tell more than their kind';
        if (band >= 2 && new Set(p).size !== 5) bad = 'planks alike in light ' + band;
        for (const k of kinds) { plank(k); roadLook(); const sign = extSignInfo(r);
          scene().mapOpen = true; renderMinimap(); const b = $(`#minimap [data-a1="${id}"]`);
          if (band === 0) { if (b) bad = 'the map names a way in Pitch Black'; continue; }
          if (b.dataset.ic !== sign.ic || !b.querySelector('.bi-' + wayIcon(sign.ic)) || !key.includes(sign.ic[0])) bad = `light ${band}: board ${sign.ic}, map ${b.dataset.ic}`;
          if (!b.getAttribute('aria-label').includes(sign.lbl) || !doorName(id).includes(sign.lbl)) bad = 'spoken name differs in light ' + band; } }
      const lamp = t => { EXP.torch = t; return signpostLight(EXP.map.rooms[EXP.room]); }, lit = [0, 1, 12, 25, 40, 50, 75, 100].map(lamp);
      if (lit[0] !== 0 || lit[7] !== 1 || lit.some((v, i) => i > 0 && i < 7 && v <= lit[i - 1])) bad = 'the signpost lantern ignores the light: ' + lit;
      EXP.torch = 0; if (signpostLight({ type: 'milestone' }) !== 1) bad = 'a camp signpost went dark';
      Object.assign(r, was); EXP.torch = 60; scene().mapOpen = false; renderMinimap(); return !bad || bad;
    });
    await step('camps: oil on the road (oilOnRoad), food/rest only at camps; new best gives a crest', async () => {
      await toExterior({ depth: '2' });
      EXP.torch = 40; const oil0 = EXP.prov.oil; EXP.prov.oil = Math.max(1, oil0); const o1 = EXP.prov.oil; useOil();
      const poured = EXP.prov.oil === o1 - 1 && EXP.torch === 40 + TUNE.torch.oilGain, kept = EXP.prov.oil === o1 && EXP.torch === 40;
      if (TUNE.torch.oilOnRoad ? !poured : !kept) return 'oil on the road: ' + EXP.prov.oil + '/' + o1 + ', light ' + EXP.torch;
      const f1 = EXP.prov.food = Math.max(1, EXP.prov.food); eatFood(); if (EXP.prov.food !== f1) return 'food eaten on the road';
      await toExterior({ camp: '1' });
      if (EXP.crests < TUNE.exterior.newBestCrests) return 'no new-best crest: ' + EXP.crests;
      EXP.torch = 40; EXP.prov.oil = Math.max(1, EXP.prov.oil); const o2 = EXP.prov.oil; useOil();
      if (EXP.prov.oil !== o2 - 1) return 'oil refused at camp';
      const h = partyHeroes()[0]; h.hp = 1; await restAtCamp();
      if (h.hp <= 1) return 'camp rest did not heal';
      const hp = h.hp; await restAtCamp();
      return h.hp === hp || 'camp rest repeatable';
    });
    await step('supply belt: only what works here; a dim pouch says why; the pack list is always at hand', async () => {
      const pouch = k => $(`#action-bar .pouch[data-a1="${k}"]`), idle = () => waitFor(() => !scene().busy, 4000);
      const packOk = () => { toggleLoot(); const n = $$('#minimap .lt-sup').length; toggleLoot(); return n === Object.keys(PROVISIONS).length; };
      await toExterior({ depth: '2' }); await idle(); EXP.torch = 100; EXP.prov.oil = 3; EXP.prov.flare = 0; updateHUD();
      if ($('#action-bar .pouch:not(.way)')) return 'a supply with no use between camps';
      EXP.torch = 40; updateHUD(); if (!pouch('oil') || pouch('food')) return 'a crossroads should offer oil, not food';
      pouch('oil').click(); if (Number(EXP.prov.oil) !== 2 || EXP.torch !== 40 + TUNE.torch.oilGain) return 'the oil pouch did not pour on the road';
      if (!packOk()) return 'supplies not listed on the road';
      EXP.torch = 100; EXP.prov.flare = 1; updateHUD(); if (!pouch('flare') || pouch('oil')) return 'a full lantern should offer the flare alone';
      pouch('flare').click(); const asked = !!$('#modal-root .modal'); closeModal();
      if (!asked || EXP.prov.flare !== 1 || EXP.over) return 'flare did not ask first';
      await toExterior({ camp: '1' }); await idle(); EXP.torch = 100; EXP.prov.oil = 3; EXP.prov.food = 2;
      partyHeroes().forEach(h => { h.hp = maxHp(h); h.stress = 0; }); updateHUD();
      if (!pouch('oil') || !pouch('food') || $$('#action-bar .pouch:not(.way)').length !== 2) return 'wrong belt at a camp';
      pouch('oil').click(); if (EXP.prov.oil !== 3 || !/full/.test($('#msg').textContent)) return 'dim oil pouch spent oil or gave no reason';
      pouch('food').click(); if (EXP.prov.food !== 2) return 'a wasted meal was eaten';
      EXP.torch = 40; updateHUD(); pouch('oil').click(); if (Number(EXP.prov.oil) !== 2 || EXP.torch <= 40) return 'lit oil pouch did nothing';
      showGain('Victory', [{ k: 'gold', n: 7, t: '+7 gold' }]); msgTap(); // tapped away, the Pack still tells it
      $('#btn-bag').click(); const open = !!$('#minimap .lt-pack') && !$('#minimap').hidden;
      if (!/\+7 gold/.test($('#minimap .lt-last')?.textContent || '')) return 'the Pack does not show the last gain'; toggleLoot();
      return open || 'the Pack did not open the supply list';
    });
    await step('ways on: the dock offers every board, door and trail the scene shows, and walks there', async () => {
      const ways = () => $$('#action-bar .way'), ids = () => ways().map(b => b.dataset.a1).sort().join();
      const idle = async () => { scene().doors = []; return waitFor(() => !scene().busy && ways().length && scene().doors.length, 6000); }; // a fresh frame
      const same = () => { const d = scene().doors.map(x => String(x.id)).filter(x => x !== 'end').sort().join(); return ids() === d ? '' : `dock ${ids()} scene ${d}`; };
      await toExterior({ start: String(TUNE.exterior.estateCamp), estate: 1 }); if (!await idle()) return 'no ways at a camp'; let bad = same(); if (bad) return 'camp: ' + bad;
      if (!ids().includes('loc:estate') || !$('#action-bar [data-act="restAtCamp"]') || !$('#action-bar .belt')) return 'camp dock incomplete';
      await toExplore({}); if (!await idle()) return 'no ways in a room'; bad = same(); if (bad) return 'room: ' + bad;
      const room = EXP.map.rooms[EXP.room]; Object.assign(room, { type: 'battle', cleared: false }); updateHUD();
      if (ways().length) return 'ways offered before a fight that is about to start';
      await toExterior({ depth: '2' }); if (!await idle()) return 'no ways at a crossroads'; bad = same(); if (bad) return 'crossroads: ' + bad;
      EXP.map.rooms.forEach(r => { r.known = 0; }); EXP.torch = 0; updateHUD(); const dark = waysOn(EXP.map.rooms[EXP.room]).every((r, i) => { const s = extSignInfo(r); return ways()[i].textContent === (s.short || s.lbl.split(' · ')[0]); });
      if (!dark || !/Unseen/.test($('#action-bar').textContent)) return 'the dark does not veil the ways';
      EXP.torch = 100; updateHUD(); await sleep(300); const b = ways()[0], id = b.dataset.a1, r = b.getBoundingClientRect();
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + 9, clientY: r.top + 9 }));
      if (String(scene().hoverDoor) !== id) return 'pressing a way does not light its board';
      $('#action-bar').dispatchEvent(new PointerEvent('pointermove', { clientX: 2, clientY: 2 })); if (scene().hoverDoor != null) return 'sliding off keeps it lit';
      b.click(); if (!scene().busy || ways().length) return 'a way does not march, or stays while walking';
      return (await waitFor(() => !scene().busy || EXP.combat, 20000)) || 'the march never ended';
    });
    await step('top bar: wealth is text (crests and busts only once there are some), the Pack carries no number', async () => {
      await toExterior({ depth: '2' }); const chip = k => $('#loot-tray .' + k);
      EXP.crests = 0; EXP.busts = 0; updateHUD(); if (!chip('crest').hidden || !chip('bust').hidden) return 'a zero is shown';
      EXP.crests = 2; updateHUD(); if (chip('crest').hidden || !chip('bust').hidden) return 'crests not shown alone';
      if (!(await waitFor(() => chip('crest').querySelector('.lc-n').textContent === '2', 4000))) return 'crest count wrong';
      return (!$('#loot-tray button') && !/\d/.test($('#btn-bag').textContent)) || 'wealth is a button or the Pack shows a number';
    });
    await step('touch: a sign or a foe lights while the finger is on it and goes out when it lifts; a mouse keeps its light', async () => {
      const cv = () => $('#game'), ev = (t, x, y, type) => cv().dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, bubbles: true, pointerType: type }));
      await toExterior({}); await waitFor(() => scene().doors.length && !scene().busy, 4000); const s = scene(), d = s.doors[0], p = stageAt(d.x + d.w / 2, d.y + d.h / 2);
      ev('pointermove', p[0], p[1], 'touch'); if (s.hoverDoor == null) return 'the sign does not light under a finger';
      ev('pointerup', p[0], p[1], 'touch'); if (s.hoverDoor != null) return 'the sign stays lit after the finger lifts';
      ev('pointermove', p[0], p[1], 'mouse'); ev('pointerup', p[0], p[1], 'mouse'); if (s.hoverDoor == null) return 'a resting mouse lost its light';
      const C = await toCombat({ enemies: 'servant,doll' }); await waitFor(() => C.phase === 'player', 15000); const u = C.enemies[0], q = stageAt(u.x, u.y - 80), c = scene();
      ev('pointermove', q[0], q[1], 'touch'); if (!c.hoverUid) return 'the foe does not light under a finger';
      ev('pointercancel', q[0], q[1], 'touch'); return !c.hoverUid || 'the foe stays lit after the finger is gone';
    });
    await step('pinch: two fingers enlarge the stage and press nothing, a drag moves it, a tap still hits; walking on shows it whole', async () => {
      await toExterior({}); await waitFor(() => scene().doors.length && !scene().busy, 4000); const cv = $('#game'), r = cv.getBoundingClientRect(), s = scene(), d = s.doors[0];
      const p = toVirtual(cv, r.left + 100, r.top + 100), q = toVirtual(cv, r.left + 200, r.top + 200), k = 100 / (q.x - p.x), x = r.left + 100 + (d.x + d.w / 2 - p.x) * k, y = r.top + 100 + (d.y + d.h / 2 - p.y) * k;
      const ev = (t, X, Y) => cv.dispatchEvent(new PointerEvent(t, { clientX: X, clientY: Y, bubbles: true, pointerType: 'touch' }));
      DEV.pinch(cv, x, y, 60, 120); const on = toVirtual(cv, x, y); if (LOOK.z !== 2 || s.busy) return `zoom ${LOOK.z}, walking: ${s.busy}`;
      if (hitDoor(on) !== d.id) return 'the sign slid away from between the fingers';
      const was = LOOK.x; ev('pointerdown', x, y); ev('pointermove', x + 20, y); ev('pointerup', x + 20, y); if (s.busy || Math.abs(LOOK.x - was - 20) > .5) return `a drag moved the stage by ${LOOK.x - was}, walking: ${s.busy}`;
      ev('pointerdown', x + 20, y); ev('pointerup', x + 20, y); if (!s.busy) return 'a tap on the enlarged sign does not march';
      if (cv.style.transform) return 'the party walks out of an enlarged stage';
      lookTo(2, -80, -80); dispatchEvent(new Event('resize')); if (LOOK.z !== 2) return 'an address bar ends the zoom';
      _lookW = innerWidth + 1; dispatchEvent(new Event('resize')); return LOOK.z < 1.01 || 'a turned phone looks at bare ground';
    });
    await step('quiet bar: a tap beside a button does nothing, a tap above the bar reaches the scene, a tap on a pouch reaches the pouch', async () => {
      await toExterior({ camp: '1' }); const pouch = () => $('#action-bar .pouch');
      const open = () => !scene().busy && !$('#dock.hold') && pouch() && pouch().getBoundingClientRect().bottom <= innerHeight; // the strip grows in
      if (!(await waitFor(open, 4000))) return 'no belt on screen';
      const b = pouch().getBoundingClientRect(), at = x => document.elementFromPoint(x, b.top + b.height / 2);
      const beside = at(1), hit = at(b.left + b.width / 2), above = document.elementFromPoint(3, $('#dock').getBoundingClientRect().top - 3);
      if (!beside || !beside.closest('#dock')) return 'a tap on the empty bar goes through to the scene';
      if (above !== $('#game')) return 'the scene is covered by ' + (above ? above.outerHTML.slice(0, 120) : 'nothing');
      return (!!hit && hit.closest('.pouch') === pouch()) || 'pouch not tappable';
    });
    await step('messages: a find is shown over a tip, the tip comes back, and a tip about a place goes with it', async () => {
      await toExterior({ depth: '2' }); await waitFor(() => !scene().busy, 4000); msgReset(); const kind = () => MSG.cur && MSG.cur.kind; guide('general'); guide('about here', true);
      if (kind() !== 'tip') return 'no tip'; showGain('Curio', [{ k: 'crest', n: 1, t: '+1 crest' }]);
      if (kind() !== 'gain') return 'the tip hides the find'; MSG.gain.until = 0; msgSync(); if (kind() !== 'tip') return 'the tip did not come back';
      narrRelease(); return (MSG.tips.length === 1 && /general/.test(MSG.tips[0].html)) || 'tips left: ' + MSG.tips.length;
    });
    await step('messages: in a fight an attack shows over a tip, a tip goes once the player moves on, the targeting tip comes at once', async () => {
      await toCombat({}); await waitFor(() => EXP.combat && EXP.combat.phase === 'player' && activeUnit(), 8000); msgReset();
      const says = t => !!MSG.cur && MSG.cur.html.includes(t); guide('first tip'); guide('second tip'); if (!says('first tip')) return 'no tip';
      msgLine('a foe attacks'); if (!says('a foe attacks')) return 'the tip hides the attack';
      MSG.line = null; msgSync(); if (!says('first tip')) return 'the tip did not come back';
      tipDone(); if (!says('first tip')) return 'a tip nobody had time to read is gone';
      MSG.cur.at = -1e9; G.tut = {}; G.tutDone = false; const u = activeUnit(); EXP.combat.selSkill = null;
      selectSkill(skillsOf(u).findIndex(k => !skillDisabledReason(u, k))); if (!G.tut.preview || !says('foretells')) return 'the targeting tip waits: ' + MSG.cur.html;
      if (MSG.tips.some(m => m.html.includes('first tip'))) return 'the read tip stayed'; tipDone(true);
      if (!says('second tip')) return 'after the blow: ' + (MSG.cur && MSG.cur.html);
      MSG.cur.at = -1e9; msgLine('a foe attacks'); tipDone(); return !MSG.tips.length || 'a read tip came back from under a line';
    });
    await step('village: with fewer than four ready heroes the Stagecoach shows its arrivals, builders or not', async () => {
      await DEV.toVillage({}); G.roster = []; G.coach = []; seatVolunteer(); G.village.job = { id: 'coach', up: true };
      const t = () => villageJobSub('coach', villageSub('coach')).t; if (!/recruit/.test(t())) return 'hidden behind: ' + t();
      while (G.roster.length < 4) G.roster.push(newArrival(0)); return /next week/.test(t()) || 'with four ready: ' + t();
    });
    await step('summary: new quirks, the fallen and the long walk are named, HP fits the new flaw, no XP says why', async () => {
      await toExterior({ depth: '9' }); const T = TUNE.expedition, was = [T.returnQuirkChance, T.returnPosQuirkChance]; hideGuide();
      EXP.crests = 1; EXP.winXp = 0; EXP.fought = true; EXP.extractedBy = 'flare'; const x = partyHeroes()[3];
      partyHeroes().forEach(h => { h.quirks = QUIRKS_NEG.filter(q => q.key !== 'Frail').slice(0, T.quirkCap - 1).map(q => q.key); });
      G.graveyard.push({ name: x.name, cls: x.cls, level: 0, weapon: 0, week: G.week, cause: 'Test.' }); G.roster = G.roster.filter(h => h !== x);
      const neg = QUIRKS_NEG.splice(0, QUIRKS_NEG.length, quirkObj('Frail'));
      try { T.returnQuirkChance = 1; T.returnPosQuirkChance = 0; finishExpedition(true); }
      finally { [T.returnQuirkChance, T.returnPosQuirkChance] = was; QUIRKS_NEG.splice(0, 1, ...neg); }
      const t = $('#summary').textContent, bad = partyHeroes().find(h => h.hp !== maxHp(h));
      if (bad) return `HP ${bad.hp}/${maxHp(bad)}`;
      for (const w of ['New flaw: ' + quirkName('Frail'), quirkObj('Frail').d, x.name, 'Found on the long walk', 'No XP: heroes learn']) if (!t.includes(w)) return 'missing: ' + w;
      const box = $('#summary .sum-full'), n = q => box.querySelectorAll(q).length; // the picture shows who came home
      if (n('.sp-fig') !== 3 || n('.sum-mate') !== 3 || n('.sum-fell') !== 1) return 'who came home: ' + [n('.sp-fig'), n('.sum-mate'), n('.sum-fell')];
      if (!/camp/i.test(box.querySelector('.sum-cap').textContent) || box.scrollWidth > box.clientWidth + 1) return 'no headline, or it runs out of the window';
      const d = /** @type {HTMLElement} */ (box.querySelector('.sum-details')); if (!d.hidden || !d.textContent.includes('Found on the long walk')) return 'the small print is not folded';
      $('#summary .sum-more').click(); return !d.hidden || 'Details does not open';
    });
    await step('message panel, upright phone: standing on the dock, pushed up when buttons come', async () => {
      await toExterior({ depth: '2' });
      if (innerHeight < innerWidth) return true; // checked by `smoke -- "upright phone" --phone` (npm run verify does)
      await waitFor(() => !scene().busy, 4000);
      const el = $('#msg'), dock = $('#dock'), gap = () => dock.getBoundingClientRect().top - el.getBoundingClientRect().bottom;
      const settle = ok => waitFor(() => Math.abs(gap()) < 1.5 && ok(), 1500); MSG.events = []; MSG.tips = [];
      showGain('Victory', [{ k: 'gold', n: 7, t: '+7 gold' }]);
      if (!await settle(() => true)) return 'gap to the dock ' + gap(); const y = el.getBoundingClientRect().top, was = dock.style.paddingTop;
      dock.style.paddingTop = '40px'; const up = await settle(() => el.getBoundingClientRect().top < y - 20); dock.style.paddingTop = was;
      if (!up) return 'not pushed up by the dock: gap ' + gap();
      MSG.events = []; moveToRoom(EXP.map.adj[EXP.room][0]); // on the march there are no buttons: the panel reaches the edge of the screen
      const low = () => !$('#dock .on') && el.matches('.show.low'), edge = () => innerHeight - el.getBoundingClientRect().bottom;
      const ok = await waitFor(() => low() && Math.abs(edge()) < 1.5, 4000) || 'on the march: ' + edge() + ' px under the panel';
      await waitFor(() => !scene().busy, 15000); return ok;
    });
    await step('a fight begins, upright phone: the ground, the upper row and the room stay where they are', async () => {
      if (innerHeight < innerWidth) return true; // checked by `smoke -- "upright phone" --phone` (npm run verify does)
      const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const lines = () => [L.stageTop, FLOOR, EFLOOR, isExterior() ? extHorY() : intGeo().key].join(' ');
      for (const [where, go] of /** @type {[string, () => any][]} */ ([['road', () => toExterior({ depth: '2' })], ['estate', () => toExplore({})]])) {
        await go(); await waitFor(() => !scene().busy, 4000); await frame();
        const walking = lines(), tall = L.sprite; enterRoomCombat(isExterior() ? { roadAmbush: true } : undefined); await frame();
        if (!EXP.combat || !$('.game-shell.in-combat')) return where + ': no fight';
        if (lines() !== walking) return `${where}: ${walking} -> ${lines()}`;
        if (L.sprite < tall * .8) return `${where}: figures shrink from ${tall | 0} to ${L.sprite | 0} px`;
        await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 12000);
      }
      return true;
    });
    await step('camps: the Ride Home card shows the same total as its panel', async () => {
      await toExterior({ camp: '1' }); const card = () => $('#action-bar [data-act="askRideHome"]');
      EXP.gold = 1090; EXP.crests = 0; EXP.busts = 0; EXP.loot = []; updateHUD();
      if (!(await waitFor(() => !scene().busy && card(), 4000))) return 'no Ride Home card';
      updateHUD(); const want = gFmt(1090), shown = card().textContent;
      card().click(); const total = $('#modal-root .cc-safe .cc-total').textContent; closeModal();
      return (total === want && shown.includes('+' + want)) || `card "${shown}", panel "${total}", want ${want}`;
    });
    await step('camps: a camp pays once, on arrival; the top bar, the ladder and Ride home? name the same next pay', async () => {
      await toExterior({ depth: '1' }); const g0 = EXP.gold;
      if (campPay(2) <= campPay(1)) return 'the next camp does not pay more';
      campRecordArrival({ camp: 1, depth: campDepthOf(1) }); if (EXP.gold !== g0 + campPay(1)) return 'camp 1 paid ' + (EXP.gold - g0);
      campRecordArrival({ camp: 1, depth: campDepthOf(1) }); if (EXP.gold !== g0 + campPay(1)) return 'camp 1 paid twice';
      await toExterior({ camp: '2' }); updateHUD(); const want = gFmt(campPay(3));
      askRideHome(); const rung = $('#modal-root .ld-c.nx .ld-g').textContent.trim(), on = $('#modal-root .cc-total').textContent; closeModal();
      const bar = $('#hud-obj .cg').textContent;
      return (rung === want && on === '+' + want && bar === want) || `bar ${bar}, ladder ${rung}, panel ${on}, want ${want}`;
    });
    await step('camps: a run ends at its last camp: no road on, the closed board and the carriage lead home, next time it starts there', async () => {
      const n = TUNE.exterior.runCamps; await toExterior({ camp: String(n - 1) }); if (atLastCamp()) return 'ended a camp early';
      G.path.best = 0; await toExterior({ camp: String(n) }); updateHUD();
      if (!atLastCamp() || EXP.camp !== runLastCamp()) return 'camp ' + EXP.camp + ' is not the last';
      if (!(await waitFor(() => scene().doors.some(d => String(d.id) === 'end'), 4000))) return 'no closed board';
      moveToRoom('end'); const html = $('#modal-root').innerHTML; closeModal();
      if (/Press on/.test(html) || !/primary[^>]*>Ride home/.test(html)) return 'the last camp still offers the road on';
      if (!/Last camp/.test($('#hud-obj').textContent)) return 'top bar: ' + $('#hud-obj').textContent;
      await extractAtMilestone(); await waitFor(() => EXP.over, 6000); returnToVillage(); UI.startCamp = null; gotoEmbark(); UI.mission = 'exterior'; render();
      const rungs = $$('#modal-root .ld-c').length, go = startCampChoice(); closeModal();
      return (go === n && rungs === n + 1) || `next start ${go}, ${rungs} rungs`;
    });
    await step('start-from picker: continue from best, lower camp keeps best, scratch', async () => {
      await toHub({}); G.path.best = 3; gotoEmbark(); UI.mission = 'exterior'; render();
      if (Number(UI.startCamp) !== 3 || !/Start at Camp 3/.test($('#modal-root').innerHTML)) return 'default not best: ' + UI.startCamp;
      pickStart(1); if (Number(UI.startCamp) !== 1) return 'lower camp: ' + UI.startCamp;
      pickStart(99); if (Number(UI.startCamp) !== 3) return 'not clamped to best: ' + UI.startCamp;
      pickStart(2); startExpedition(); await sleep(60);
      const r = EXP.map.rooms[EXP.room], step5 = TUNE.exterior.campInterval;
      if (Number(EXP.startCamp) !== 2 || EXP.depth !== campDepthOf(2) || r.type !== 'milestone' || r.camp !== 2)
        return 'bad start room ' + JSON.stringify([EXP.startCamp, EXP.depth, r.type, r.camp]);
      if (Number(G.path.best) !== 3 || EXP.newBest || extStepsWalked() !== 0) return 'best/newBest/steps off: ' + G.path.best + EXP.newBest;
      if (campRecordArrival({ camp: 3, depth: 3 * step5 }) || Number(G.path.best) !== 3 || EXP.newBest) return 'camp 3 (= best) counted as new';
      if (!campRecordArrival({ camp: 4, depth: 4 * step5 }) || G.path.best !== 4) return 'camp beyond best not recorded';
      await toExterior({ start: '0' });
      return (Number(EXP.startCamp) === 0 && EXP.depth === 0 && EXP.map.rooms[EXP.room].type === 'entrance') || 'scratch start wrong';
    });
  }

  async function smokeVillage(step) {
    await step('map village: world renders, house page, build/move/demolish/plan, deterministic decor, camp embark', async () => {
      await toHub({}); G.path.best = 3; settings().village = 'map'; render();
      if (!$('#vworld') || $$('.vh').length !== VBUILD.length || !$('.vgate') || $$('.vcamp').length < 3) return 'map did not render';
      const svg = villageWalkerSVG('traveller', '#2a4d5c', 0), raw = svg.slice(0, svg.indexOf('</svg>') + 6);
      const sw = Math.round(VF_CELL[0] * 2.5), sh = Math.round(VF_CELL[1] * 2.5);
      const sheet = decodeURIComponent(villageStrideSVG(raw, sw, sh));
      if (!sheet.includes(`width="${sw * VF_POSES}" height="${sh}" viewBox="0 0 ${VF_CELL[0] * VF_POSES} ${VF_CELL[1]}"`))
        return 'villageStrideSVG missing scaled viewBox';
      villageStride(raw, 60);
      const badK = [..._vfWalks.keys()].find(k => Number(k.split('|')[0]) < 2.5);
      if (badK) return 'villageStride scale too low: ' + badK.split('|')[0];
      const key = t => [t.t, t.x.toFixed(3), t.y.toFixed(3), t.k].join();
      const g3 = villageGeo(), f3 = [...vForestTrees(g3), ...vRoadSideItems(g3)].map(key); G.path.best = 6;
      const g6 = villageGeo(), f6 = new Set([...vForestTrees(g6), ...vRoadSideItems(g6)].map(key)); G.path.best = 3;
      if (f3.some(k => !f6.has(k))) return 'forest / roadside items changed as the road grew';
      $('.vh[data-house="smith"]').click(); if (!$('#modal-root .vmodal')) return 'house page did not open'; closeModal();
      villageBuild(); if (!UI.vBuild || !$('.vgrid')) return 'build mode off';
      $('.vh[data-house="smith"]').click(); if ($('#modal-root .vmodal')) return 'house page opened in build mode';
      if (!$('[data-act="villageDemolishAsk"]').disabled) return 'demolish enabled with no selection';
      const bare = () => $$('#vpop .vplan').filter(e => { const c = e.querySelector('canvas'); return !c || _vThumbs.get(c.dataset.img) !== c; }).length;
      if (!await waitFor(() => villageTrayPlans().every(p => _vThumbs.get(p.img)), 5000)) return 'the pictures of the plans are not painted ahead';
      villagePlanList(); const names = () => $$('.vtray .vplan b').map(e => e.textContent), sites = Object.keys(TUNE.works.sites).length;
      if (names().length !== VBUILD.length + sites || $$('.vplan.built[disabled]').length !== VBUILD.length) return 'plan tray: ' + names().join();
      if (bare()) return bare() + ' plans open without their picture'; renderVillage(); if (bare()) return 'a render loses the pictures of the tray';
      const had = G.village, purse = G.gold; G.village = { houses: { coach: [0, 0] }, grid: VGRID, owned: ['coach'] }; G.gold = 0; renderVillage();
      const all = villageTrayPlans(), pr = all.filter(p => !p.built), st0 = $('.vstatus').textContent; G.gold = 500; renderVillage();
      const lit = $$('.vplan:not([disabled])').length, open = pr.filter(p => p.c <= 500).length;
      if (names().length !== all.length || names().pop() !== VBUILD[0].n || pr.some((p, i) => i && p.c < pr[i - 1].c)) return 'plan tray order: ' + names().join();
      if (lit !== open || !/Not enough gold yet/.test(st0) === !!pr[0].c) return `plan tray: ${lit}/${open} lit, "${st0}"`;
      G.village = had; G.gold = purse; renderVillage();
      villagePlanList(); if ($('.vtray')) return 'plan tray did not close';
      const keep = G.village; G.village = { houses: { abbey: [0, 0] }, grid: 8 }; const mig = villageHouses().abbey; G.village = keep;
      if (mig[0] !== (VGRID - 8) >> 1 || mig[1] !== (VGRID - 8) >> 1) return 'old-grid save was not re-centred';
      const sm0 = villageHouses().smith, ab = villageHouses().abbey; let spot = null;
      for (let y = 0; y <= VGRID - 2 && !spot; y++) for (let x = 0; x <= VGRID - 2 && !spot; x++) if (vFits(villageHouses(), x, y, 'smith') && (x !== sm0[0] || y !== sm0[1])) spot = [x, y];
      if (!spot || villagePlace('smith', ab[0], ab[1]) || !villagePlace('smith', spot[0], spot[1])) return 'move rules wrong';
      const h = villageHouses(), P = villagePaths(h, false), a = JSON.stringify(villageDecor(h, false, 6, 'k'));
      if (a !== JSON.stringify(villageDecor(h, false, 6, 'k'))) return 'decor not deterministic';
      const cell = d => Math.floor(d.x) + ',' + Math.floor(d.y);
      if (villageDecor(h, false, 6, 'k').items.some(d => P.occ.has(cell(d)) || P.cells.has(cell(d)))) return 'decor on a house or path';
      if (!villageDemolish('smith') || villagePlans().length !== VBUILD.length - Object.keys(villageHouses()).length) return 'demolish/plan';
      if (!villagePlace('smith', sm0[0], sm0[1])) return 'plan could not be placed again';
      const up0 = G.upgrades.smith, g0 = G.gold; G.upgrades.smith = 3; UI.vSel = 'smith'; villageDemolishAsk(); // upgrades survive demolishing
      if (!/returns at Level 4/.test($('#modal-root').textContent)) return 'demolish text does not name the kept level';
      $('[data-act="confirmYes"]').click(); if (villageHouses().smith) return 'smith not demolished';
      if (!villageRaise('smith', sm0[0], sm0[1]) || G.upgrades.smith !== 3 || G.gold !== g0) return 'rebuilt smith lost its level or cost gold';
      G.upgrades.smith = up0; renderVillage();
      villageBuild(); $('.vcamp[data-a1="2"]').click();
      if (!$('#modal-root .vembark') || Number(UI.startCamp) !== 2) return 'camp embark: ' + Number(UI.startCamp);
      closeModal(); return !!$('#vworld') || 'village not restored';
    });
    await step('village ground: painted again after the browser dropped its pixels in a background tab', async () => {
      await toHub({}); const old = $('.vterrain'), back = () => document.dispatchEvent(new Event('visibilitychange'));
      back(); if ($('.vterrain') !== old) return 'a healthy ground was repainted';
      const hero = IMG[CLASSES.knight.img], px = pkPix(hero); $('#snow').dispatchEvent(new Event('contextrestored'));
      if (pkPix(hero) === px) return 'a drawn hero was not drawn again after a lost context';
      const fresh = $('.vterrain'); if (fresh === old || $$('.vterrain').length !== 1) return 'ground not repainted after a lost context';
      _vHidAt = Date.now() - VTER_AWAY - 1; back();
      return $('.vterrain') !== fresh || 'ground not repainted after a long absence';
    });
    await step('map village: the forest is a mix of kinds (young ones at the rim, dead ones inside), the same however the village grows', async () => {
      await DEV.toVillage({ best: '12', estate: '1' }); const all = new Set();
      for (const portrait of [false, true]) {
        const geo = { ...villageGeo(), portrait }, land = vClearing(geo, true), tag = portrait ? 'portrait: ' : 'desktop: ', n = /** @type {Record<string, number>} */ ({});
        const kindOf = t => t.k.split('-')[0], trees = vForestTrees(geo); for (const t of trees) { n[kindOf(t)] = (n[kindOf(t)] || 0) + 1; all.add(t.k); }
        const few = [...Object.keys(VSPRUCE), 'twin', 'snag', 'dwarf', 'birch'].filter(k => !n[k]); if (few.length) return tag + 'no ' + few.join(', ');
        const most = Math.max(...Object.values(n)); if (most > trees.length * .4) return `${tag}one kind is ${most} of ${trees.length} trees`;
        if (trees.some(t => kindOf(t) === 'snag' && land(t.x, t.y) > -.6)) return tag + 'a dead tree at the rim';
        const rim = trees.filter(t => land(t.x, t.y) > .10), small = rim.filter(t => /young|sapling|dwarf/.test(t.k)); if (small.length < rim.length * .3) return tag + 'no young growth at the rim';
        const id = t => [t.x, t.y, t.s, t.k].join(), was = new Set(trees.map(id)), plots = G.works.cleared; G.works.cleared = [0, 1]; const left = vForestTrees(geo); G.works.cleared = plots;
        if (left.length >= trees.length || left.some(t => !was.has(id(t)))) return tag + 'clearing a plot changed other trees';
      }
      const set = _vTrees; _vTer = null; render(); if (_vTrees !== set) return 'the trees are baked again with every ground';
      const px = [...all].reduce((a, k) => a + vTreePic(k).cv.width * vTreePic(k).cv.height, 0) * 4 / 1e6;
      return px < 8 || `the baked trees take ${px.toFixed(1)} MB`;
    });
    await step('village wall: a ruin with gaps in the Hamlet, whole in the Village, high with two towers in the Town; the road stays free, the forest the same', async () => {
      await DEV.toVillage({}); const was = _vStageForce, woods = new Set();
      try {
        for (const portrait of [false, true]) { const high = [];
          for (const st of [0, 1, 2]) { _vStageForce = st; const geo = { ...villageGeo(), portrait }, items = vWallItems(geo), ds = Array.from({ length: 52 }, (_, i) => i / 10);
            const h = [0, 1].flatMap(s => ds.map(d => vWallHigh(st, s, d))); high.push(Math.max(...h));
            if ((Math.min(...h) < .05) !== (st === 0)) return `stage ${st}: gaps are ${st ? 'left' : 'missing'}`;
            if (items.filter(o => o.tower).length !== (st === 2 ? 2 : 0)) return `stage ${st}: towers`;
            if ([0, 1].some(s => ds.some(d => { const [x, y] = vWallAt(portrait, s, d); return Math.abs((portrait ? x : y) - VMID) < VSTYLE.roadHW; }))) return 'the wall stands on the road';
            woods.add(portrait + JSON.stringify(vForestTrees(geo))); }
          if (high[2] <= high[1] || high[1] < high[0]) return 'the wall does not grow: ' + high; }
      } finally { _vStageForce = was; }
      return woods.size === 2 || 'the forest changed with the stage';
    });
    await step('village wall: nobody walks through it (every kind of walk, both ways round), people pass over the cobbles and under the arch of the gate', async () => {
      const w = /** @type {any} */ (window), real = w.villageWalkFrames, ways = /** @type {number[][][]} */ ([]); let raw = 0;
      const over = (geo, p) => p.some((b, i) => i && vWallHit(geo, p[i - 1], b));
      try {
        w.villageWalkFrames = (geo, pts, ...rest) => { ways.push(pts); return real(geo, pts, ...rest); };
        for (const box of [[1280, 800], [390, 844]]) { UI.vBox = box; const tag = box[0] > box[1] ? 'wide ' : 'upright ';
          for (const mood of ['won', 'boss', 'death']) { ways.length = 0; await DEV.toVillage({ mood, up: '1' }); const geo = villageGeo(), P = _vTer.paths, W = $('#vworld'), gen = _vWalkGen;
            if (geo.portrait !== box[0] < box[1]) return tag + 'is not the way round it should be';
            const seat = villageFireSeat(geo, 1), all = [...vDoFireWays(geo, P, seat.to), [seat.from, seat.mid, seat.to], worksRoute(geo, 0), worksRoute(geo, 1), villageRoadIn(geo, 1, villageRoadEdge(geo)).pts,
              ...Array.from({ length: 30 }, () => villageLaneRoute(P)).filter(Boolean)];
            if (all.some(p => over(geo, p))) return tag + 'a way was laid through the wall';
            for (const k of ['fire', 'well', 'board', 'lamp', 'grave']) { _vDoAt.clear(); vDoSolo(k, geo, gen, false); }
            for (const board of [0, 1]) { UI.visitGo = { k: Object.keys(VISIT_LOOK).find(k => k !== 'thief'), at: visitSpot(geo), board: !!board }; visitLeaves(geo, gen); }
            // the guard itself: straight from every house over the wall, and back
            for (const id in villageHouses()) for (const v of [-4, -1.5, 1.5, 4]) { const [x, y] = villageHouses()[id], a = [x + 2, y + 2], b = vPt(geo, V_U0 + 1.5, VMID + v);
              for (const p of [[a, b], [b, a]]) { if (over(geo, p)) raw++; villageWalkOne(W, geo, p, { kind: 'wife', sz: 1, sp: 1 }, 0, gen); } }
            const bad = ways.find(p => over(geo, p)); if (bad) return tag + 'through the wall: ' + JSON.stringify(bad.map(p => p.map(n => +n.toFixed(1))));
            const z = sel => +getComputedStyle($(sel)).zIndex, at = vPt(geo, VE + .9, VMID), rows = villageWalkFrames(geo, [at, [at[0] + .1, at[1]]], 1, [0, 0]).rows[0][1];
            if (!(z('.vgate-art:not(.vgate-front)') < rows && rows < z('.vgate-front') && (geo.portrait ? z('.vgate .vl') <= rows : z('.vgate-front') < z('.vgate .vl')))) return tag + 'the layers of the gate: ' + rows;
            for (let x = 1; x < VGRID; x++) for (let y = 1; y < VGRID; y++) if (over(geo, vWeekTracks([x, y], geo.portrait).map(p => [p[0] + VMARGIN, p[1] + VMARGIN]))) return tag + 'tracks through the wall'; } }
      } finally { w.villageWalkFrames = real; UI.vBox = null; UI.visitGo = null; _vPage = null; }
      return raw > 50 || 'the guard was not put to the test: ' + raw;
    });
    await step('village lanes and well: every lane ends under its house, and the well stays while the usual village is built, or moves only when built over', async () => {
      await DEV.toVillage({}); const own = G.village.owned, order = ['coach', 'shop', 'smith', 'tavern', 'guild', 'board', 'graveyard', 'abbey', 'sanitarium', 'archive'];
      const wellOf = D => { const w = D.items.find(o => o.t === 'prop' && o.k === 4); return w ? Math.floor(w.x) + ',' + Math.floor(w.y) : ''; };
      try { for (const portrait of [false, true]) for (const ids of [order, ['coach', 'shop', ...order.slice(2).reverse()]]) {
        const so = /** @type {Record<string, number[]>} */ ({}); let was = '';
        for (const id of ids) { so[id] = VDEFAULT[id]; G.village.owned = Object.keys(so); if (G.village.owned.length < 2) continue;
          const D = villageDecor(so, portrait, 3, portrait ? 'up' : 'wide'), P = D.paths, well = wellOf(D);
          if (!well) return `no well with ${G.village.owned.length} houses`;
          if (was && well !== was && (ids === order || !(P.occ.has(was) || P.cells.has(was)))) return `the well moved when the ${id} came: ${was} to ${well}`;
          was = well;
          for (let i = 0; i < P.owners.length; i++) { const h = P.owners[i], [x, y] = P.chains[i][0].split(',').map(q => +q + .5), [hx, hy] = so[h], [sw, sh] = vSize(h);
            if (x <= hx || x >= hx + sw || y <= hy || y >= hy + sh) return `the lane to the ${h} ends beside it (${x - hx}, ${y - hy})`; } } }
      } finally { G.village.owned = own; render(); }
      return true;
    });
    await step('village growth in between: the ruin is left alone at first, then staked with every house, then every house and upgrade moves wall, lanes and lamps on a little, never back', async () => {
      await DEV.toVillage({}); const force = _vStageForce, own = G.village.owned, ups = { ...G.upgrades }, ids = VBUILD.map(b => b.id), keys = Object.keys(G.upgrades);
      const houses = villageHouses(), at = (n, lv) => { G.village.owned = ids.slice(0, n); keys.forEach((k, i) => G.upgrades[k] = (lv / 6 | 0) + (i < lv % 6 ? 1 : 0)); };
      const has = /** @type {Record<string, number[]>} */ ({}); for (const id of ids) if (houses[id]) has[id] = houses[id];
      try { _vStageForce = null; // houses that stand count as paid: take them down for this
        for (const portrait of [false, true]) { const geo = { ...villageGeo(), portrait }; let was = null;
          for (const [n, lv] of [[2, 0], [3, 3], [4, 1], [5, 1], [7, 1], [9, 1], [6, 2], [9, 3], [6, 4], [8, 7], [9, 11], [10, 16], [10, 18]]) {
            for (const id of ids) delete houses[id]; at(n, lv); G.village.houses = {};
            const w = vWallItems(geo), new1 = w.filter(o => o.d != null && o.stage > villageStage()).length, sites = w.filter(o => o.works).length;
            const all = villageDecor(has, portrait, n + lv, 'x').items, lamps = all.filter(o => o.t === 'lamp').map(o => o.x + ',' + o.y), g = villageGrowth();
            const well = all.filter(o => o.t === 'prop' && o.k === 4).map(o => o.x + ',' + o.y).join(); if (was && well !== was.well) return `${n} houses, ${lv} upgrades: the well moved`;
            if ((n < 6 || lv < 2) && (new1 || sites || w.some(o => o.stage))) return `${n} houses, ${lv} upgrades: the masons are at the ruin already`;
            if (n === 6 && lv === 2 && (!new1 || sites !== 2)) return `the work on the wall does not start: ${new1} pieces, ${sites} scaffolds`;
            const fire = villageFireStep(); // sticks, stones, kettle, hearth, great fire
            if (fire !== (villageStage() ? villageStage() + 2 : n > 6 ? 2 : n > 3 ? 1 : 0)) return `${n} houses, ${lv} upgrades: fire ${fire}`;
            if (!villageFireHTML(villageGeo()).includes(`data-step="${fire}"`)) return `fire ${fire} is not drawn`;
            const stakes = w.filter(o => o.stakes).length, heap = w.filter(o => o.heap).length; // the third house: the stones; then a gap with each
            if (lv < 2 && stakes !== clamp(n - 3, 0, VGAPS.length)) return `${n} houses: ${stakes} gaps are staked`;
            if (heap !== (n > 2 && !villageStage() ? 1 : 0) || (villageStage() && stakes)) return `${n} houses, ${lv} upgrades: ${heap} heaps, ${stakes} stakes`;
            if ((villageStage() === 2 || lv === 4) && sites) return 'a scaffold at a finished wall';
            if (w.some(o => o.d && o.stage > w.find(q => q.s === o.s && q.d != null && Math.abs(q.d - o.d + VWALL.chunk) < .01).stage)) return 'the wall does not grow from the gate';
            if (was && n >= was.n && lv >= was.lv && (g < was.g || was.lamps.some(l => !lamps.includes(l)))) return `${n} houses, ${lv} upgrades: the village went back`;
            was = { n, lv, g, lamps, well }; }
          if (was.g !== 2) return 'the last upgrade does not make a Town'; }
      } finally { _vStageForce = force; G.village.houses = has; G.village.owned = own; Object.assign(G.upgrades, ups); render(); }
      return true;
    });
    await step('village growth: stage from charters and levels, never back, one toast per stage, none on load', async () => {
      await toHub({}); _vStageForce = null; G.village = { houses: {}, grid: VGRID, owned: [] }; G.upgrades = { smith: 0, guild: 0, tavern: 0, abbey: 0, coach: 0, sanitarium: 0 };
      G.stageSeen = 0; if (villageStage() !== 0) return 'a fresh campaign is not stage 0';
      const ids = VBUILD.map(b => b.id), set = n => { G.village.owned = ids.slice(0, n); };
      set(6); if (villageStage() !== 0) return 'six charters alone make a village';
      G.upgrades.tavern = 3; G.upgrades.abbey = 1; if (villageStage() !== 1) return 'six charters + 4 levels is not a village: ' + villageStage();
      const tt = () => ($('#toast') || {}).textContent || ''; $('#toast') && ($('#toast').textContent = '');
      villageGrowthCheck(); villageGrowthCheck(); let t = tt();
      if (!/grown into a village/.test(t) || G.stageSeen !== 1) return 'no village toast: ' + t;
      $('#toast').textContent = ''; villageGrowthCheck(); if (tt()) return 'toast repeated';
      G.village.owned = []; if (villageStage() !== 0) return 'stage should follow the charters';
      G.village.owned = ids.slice(0, 9); G.upgrades.smith = 99; if (villageStage() !== 1) return 'smith levels above 3 counted: ' + villageStage();
      G.upgrades.guild = G.upgrades.coach = G.upgrades.abbey = 3; G.upgrades.sanitarium = 2; if (villageStage() !== 1) return 'a town before every house is finished';
      G.upgrades.sanitarium = 3; if (villageStage() !== 2) return 'town not reached: ' + villageStage();
      delete G.stageSeen; villageGrowthCheck(); if (G.stageSeen !== 2) return 'an old save did not take its stage'; return true;
    });
    await step('village on arrival: the lantern until every picture is there, then the whole map at once', async () => {
      await toHub({}); const need = villagePictures(villageMeasure()), files = $$('#vworld img').map(i => i.getAttribute('src'));
      const lost = files.filter(src => !IMG[src] || !need.includes(src)); if (lost.length) return 'on the map but not waited for: ' + lost.join();
      let left = 1, told = 0; $('#app').innerHTML = ''; villageWait(villageMeasure(), 2, () => left);
      whenVillage(() => { told = $('#vworld') ? 1 : -1; });
      await sleep(150); if (!$('#boot') || $('#vworld') || told) return 'the map did not wait for its pictures';
      left = 0; for (let i = 0; i < 100 && $('#boot'); i++) await sleep(50);
      if ($('#boot') || $('#app').inert || VREADY.on) return 'the lantern stayed';
      if (told !== 1) return 'what waited for the village came at the wrong time: ' + told;
      return $$('#vworld .vh').length === VBUILD.length || 'the map is not whole';
    });
    await step('figures: the outlines come by themselves when missing, and a lost file gives way to the painting', async () => {
      const src = 'assets/h-knight.webp', P = PAINTERS[src], F = P.F, parts = F.parts, fake = 'assets/h-knight.webp?nobody';
      if (Object.values(PAINTERS).some(p => !figHere(p.F))) return 'a dev session starts without its figures';
      try {
        delete F.parts; delete F._in; if (lookHere(src)) return 'missing outlines count as here';
        if (pressAtlas('knight', F, 300, 5) !== null) return 'the press worked without outlines';
        await figFetch(F); if (!figHere(F) || PAINTERS[src].F !== F || pkFig('knight') !== F) return 'the outlines did not come into the same figure';
        if (Object.keys(F.parts).length !== Object.keys(parts).length) return 'other parts than before';
      } finally { F.parts = parts; }
      PAINTERS[fake] = { ...P, F: { ...F, name: 'nobody' } }; figGone(PAINTERS[fake].F); const im = IMG[fake]; delete IMG[fake];
      return !PAINTERS[fake] && im instanceof HTMLImageElement && !!PAINTERS[src] || 'a lost figure is not shown as its painting';
    });
    await step('village house levels: a missing level picture falls back to the highest delivered one below it', async () => {
      await toHub({}); settings().village = 'map'; render(); const up0 = G.upgrades.tavern, art0 = VLEVEL_ART.tavern;
      try {
        delete VLEVEL_ART.tavern; G.upgrades.tavern = 3; if (vHouseImg('tavern') !== 'v-tavern' || vPicKey('tavern') !== 'tavern') return 'empty VLEVEL_ART changes the picture';
        VLEVEL_ART.tavern = [1]; G.upgrades.tavern = 0; if (vPicKey('tavern') !== 'tavern') return 'level 0 shows a level picture';
        G.upgrades.tavern = 2; if (vPicKey('tavern') !== 'tavern-1' || vHouseImg('tavern') !== 'v-tavern-1') return 'level 2 did not fall back to 1: ' + vPicKey('tavern');
        VLEVEL_ART.tavern = [1, 3]; G.upgrades.tavern = 5; if (vPicKey('tavern') !== 'tavern-3') return 'level 3 picture not used';
        if (villageWindowsHTML('tavern-9') !== '') return 'a level picture without VWIN should have no glows';
        G.upgrades.tavern = 3; if (!villageGrowMark('tavern', 'v-tavern') || !UI.vGrow || UI.vGrow.from !== 'v-tavern') return 'no construction started';
        render(); if (!$('.vh.vc .vc-old') || !$('.vh.vc .vc-new') || !$('.vh.vc .vscaf')) return 'construction markup missing';
        if (villageGrowMark('tavern', vHouseImg('tavern'))) return 'same picture should not build';
      } finally { villageConstructStop(); if (art0) VLEVEL_ART.tavern = art0; else delete VLEVEL_ART.tavern; G.upgrades.tavern = up0; UI.vGrow = null; }
      return true;
    });
    await step('map village: the builders at work show (scaffold, page, tray, Road Gate) and the week ends with the finish', async () => {
      await DEV.toVillage({ job: 'smith', best: '3' }); G.gold = 2000; render(); const root = $('#modal-root');
      const v = () => /** @type {HTMLElement} */ ($('.vh[data-house="smith"]'));
      if (!v().matches('.vjob.vsite') || !v().querySelector('.vscaf') || v().querySelector('.vsmoke')) return 'no building site: ' + v().className;
      if (!/ready next week/.test(v().textContent) || $$('.vh').length !== VBUILD.length) return 'label: ' + v().textContent;
      v().click(); if (!$('#modal-root [data-vh="site"] [data-act="villageJobStop"]')) return 'the site has no page'; closeModal();
      villageDemolish('abbey'); G.village.owned = G.village.owned.filter(x => x !== 'abbey'); UI.vBuild = UI.vTray = true; render();
      const plan = n => $$('.vplan').find(e => e.querySelector('b').textContent === n).textContent;
      if (!/Ready next week/.test(plan('Blacksmith')) || !/builders busy/.test(plan('Abbey'))) return 'tray: ' + plan('Abbey');
      UI.vBuild = UI.vTray = false;
      closeModal(); passWeek(); render(); if (!v().matches('.vc') || !v().querySelector('.vc-new')) return 'no finish played: ' + v().className;
      villageConstructStop(); render(); if (v().matches('.vc,.vjob') || !$('#vdock .vlvl')) return 'no mark at Build';
      gotoEmbark(); return !$('#modal-root [data-act="hubBuild"]') || 'the gate repeats what the mark at Build says';
    });
    await step('map village: a drag only moves the plan and pays nothing, a tap builds it (mouse and touch)', async () => {
      await toHub({}); settings().village = 'map'; render();
      const sm0 = villageHouses().smith; if (!sm0) return 'no smith to rebuild';
      for (const pt of ['mouse', 'touch']) {
        villageBuild(); villageDemolish('smith'); renderVillage(); villagePick('smith'); if (UI.vPlace !== 'smith') return 'plan not picked';
        const w = $('#vworld'), r = w.getBoundingClientRect(), cs = +w.dataset.cs, h = villageHouses();
        let spot = null;
        for (let y = 0; y <= VGRID - 2 && !spot; y++) for (let x = 0; x <= VGRID - 2 && !spot; x++) if (vFits(h, x, y, 'smith')) spot = [x, y];
        if (!spot) return 'no free spot';
        const px = (gx, gy) => ({ clientX: r.left + (VMARGIN + gx + 1) * cs, clientY: r.top + (VMARGIN + gy + 1) * cs });
        const ev = (t, o) => w.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: pt, button: 0, ...o }));
        const from = px(sm0[0] === 0 ? 4 : 0, 0);
        ev('pointerdown', from); ev('pointermove', { clientX: from.clientX + 30, clientY: from.clientY });
        ev('pointermove', px(spot[0], spot[1])); ev('pointerup', px(spot[0], spot[1]));
        const there = () => !!_vAt && _vAt[0] === spot[0] && _vAt[1] === spot[1] && !$('#vghost').hidden;
        if (villageHouses().smith || UI.vPlace !== 'smith') return pt + ': the drag built the house';
        if (!there()) return `${pt}: the plan did not stay where it was dropped (${_vAt})`;
        const out = { clientX: r.left + 2, clientY: r.top + 2 }, at = px(spot[0], spot[1]); // the forest corner
        ev('pointerdown', at); ev('pointermove', out); ev('pointerup', out);
        if (villageHouses().smith || !there()) return `${pt}: dropped off the grid it did not go back (${_vAt})`;
        ev('pointerdown', at); ev('pointermove', { clientX: at.clientX + 60, clientY: at.clientY }); ev('pointermove', at); ev('pointerup', at);
        if (villageHouses().smith) return pt + ': a swipe there and back built the house';
        ev('pointerdown', at); ev('pointerup', at); const got = villageHouses().smith;
        if (!got || got[0] !== spot[0] || got[1] !== spot[1] || UI.vPlace) return `${pt}: the tap did not build (${got})`;
        villageDemolish('smith'); villageBuild(); villageRaise('smith', sm0[0], sm0[1]);
      }
      villageConstructStop(); _vSwallow = false; UI.vBuild = false; UI.vPlace = null; render(); return true;
    });
    await step('map village: the plan just picked is as big as the house it becomes (1x1 Notice Board, 2x2 smith)', async () => {
      await toHub({}); settings().village = 'map'; render();
      const h = villageHouses(), wide = (/** @type {string} */ s) => { const e = $(s); return e ? Math.round(e.getBoundingClientRect().width) : 0; };
      for (const id of ['board', 'smith']) {
        const at = h[id]; if (!at) return 'no ' + id;
        const box = wide(`.vh[data-house="${id}"]`), pic = wide(`.vh[data-house="${id}"] .vha img`);
        villageBuild(); villageDemolish(id); renderVillage(); villagePick(id);
        const g = wide('#vghost'), gp = wide('#vghost img');
        villageCancelPlace(); villageBuild(); villageRaise(id, at[0], at[1]); villageConstructStop(); render();
        if (!box || !pic || Math.abs(g - box) > 1 || Math.abs(gp - pic) > 1) return `${id}: plan ${g}/${gp}px, house ${box}/${pic}px`;
      }
      return true;
    });
    await step('map village: your campaign shows (waiting heroes, graves, recruits, hero page on tap)', async () => {
      await DEV.toVillage({ freeze: '1' });
      G.roster[0].resting = true; G.roster[1].affliction = 'Paranoid';
      G.graveyard.push({ name: 'Test Grave', cls: 'knight', level: 1, week: G.week, cause: '' }); render();
      if ($$('.vidle').length !== 2) return 'waiting heroes: ' + $$('.vidle').length;
      if ($$('.vgrave').length !== 1 || !$('.vgrave.fresh')) return 'graveyard crosses wrong';
      if (G.coach.length && !$('.vrecruit')) return 'no recruits at the stagecoach';
      if (Object.keys(CLASSES).some(c => !VHERO_ART[c])) return 'a class has no village figure';
      /** @type {HTMLElement} */ ($('.vidle')).click(); const ok = !!$('#modal-root .modal'); closeModal();
      return ok || 'tapping a hero figure did not open the hero page';
    });
    await step('house pages: no spending button has the focus, purse and level bars are right, calm heroes are one line', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); G.gold = 2000; G.roster.forEach(h => { h.stress = 0; }); G.roster[0].stress = 80; render();
      for (const id of ['coach', 'tavern', 'shop', 'smith']) {
        villageModal(id); const a = document.activeElement; closeModal();
        if (!a || !a.matches('.modal')) return id + ' opened with the focus on ' + (a && a.textContent);
      }
      villageModal('tavern'); const rows = () => $$('#modal-root .pg-row').length;
      if (rows() !== 1 || !$('#modal-root .pg-idle')) return 'calm heroes not folded: ' + rows() + ' rows';
      $('[data-act="pgIdleToggle"]').click(); if (rows() !== G.roster.length) return 'Show did not list them: ' + rows();
      relief(G.roster[0].id, 'tavern'); if (!$('.topbar .res').textContent.includes(numT(G.gold))) return 'purse not redrawn';
      G.upgrades.smith = 3; villageModal('smith'); const bars = $('#modal-root .pg-up .lvl-bars'), n = bars.querySelectorAll('.on').length + '/' + bars.children.length; closeModal();
      return n === '4/6' || 'Blacksmith level 4 shows ' + n;
    });
    await step('house pages: a double tap acts once, questions and Settings start on a safe button', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); G.gold = 5000; G.roster.forEach(h => { h.stress = 80; h.trinkets = []; }); render();
      let spot = [0, 0]; const click = b => b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: spot[0], clientY: spot[1] }));
      const tap = () => { const b = $$('#modal-root [data-act="relief"]:not(:disabled)').pop(); b.scrollIntoView({ block: 'center' }); // the lowest one: the rows above slide down to it
        const r = b.getBoundingClientRect(), id = b.dataset.a1; spot = [r.left + 9, r.top + 9]; click(b); return id; }; // read first: the redraw reuses the button
      const under = () => /** @type {HTMLElement|null} */ (document.elementFromPoint(spot[0], spot[1])?.closest('[data-act="relief"]:not(:disabled)'));
      villageModal('tavern'); const calm = () => G.roster.filter(h => h.stress < 80).length;
      const id = tap(), next = under(); if (!next || next.dataset.a1 === id) return 'no other hero slid under the finger: nothing is tested';
      click(next); if (calm() !== 1) return 'double tap treated ' + calm() + ' heroes';
      await DEV.sleep(560); tap(); if (calm() !== 2) return 'a later tap did nothing';
      closeModal(); confirmModal('?', () => {}, 'Demolish'); if (document.activeElement !== $('[data-focus]')) return 'the question starts on Yes'; closeModal();
      showSettings(); if (document.activeElement !== $('#modal-root .modal')) return 'Settings starts on a setting'; closeModal();
      return true;
    });
    await step('settings: Update asks for every script; with no server it says so and the game goes on', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); const real = window.fetch, asked = [];
      const files = gameFiles(), miss = $$('script[src]').find(s => !files.includes(s.src)); if (miss) return 'not renewed: ' + miss.src;
      window.fetch = /** @type {any} */ (u => { asked.push(u); return Promise.reject(new Error('offline')); });
      try { showSettings(); await updateGame(); } finally { window.fetch = real; }
      if (asked.length !== 1 || updating || !$('#modal-root .set-list')) return 'asked ' + asked.length + ', still updating: ' + updating;
      const said = $('#toast').textContent; closeModal(); return /server/.test(said) || 'said: ' + said;
    });
    await step('settings: Quick fights speeds up a fight and its messages, not the way or a replay', async () => {
      await toCombat({ enemies: 'servant,servant' }); const s = scene(), base = s.speed, was = settings().quick;
      const read = () => { msgReset(); showEvent('x'); const e = MSG.events[0].ms; msgLine('y'); const l = MSG.line.ms; msgReset(); showEvent('z', '', { ms: TUNE.ms.refuseHold }); return [e, l, MSG.events[0].ms].map(x => Math.round(x * s.speed)).join(); };
      try {
        setSetting('quick', false); const slow = read(); if (pace(s) !== base) return 'off, yet ' + pace(s);
        $('#modal-root [data-a1="quick"][data-a2="true"]').click(); if (pace(s) !== base * TUNE.ms.quick) return 'on: ' + pace(s) + ' of ' + base;
        if ($('#modal-root [data-a1="quick"][data-a2="true"]').getAttribute('aria-pressed') !== 'true') return 'the choice is not shown';
        const T = TUNE.ms, want = [T.eventHold / T.quick, T.lineRead / T.quick, T.quickRead].join();
        if (slow !== [T.eventHold, T.lineRead, T.refuseHold].join() || read() !== want) return 'messages: ' + slow + ' -> ' + read() + ', not ' + want;
        if (JSON.parse(localStorage.getItem('hollow-estate-settings')).quick !== true) return 'not kept';
        RP = /** @type {any} */ ({ paused: false }); const replay = pace(s); RP = null; if (replay !== base) return 'a replay plays at ' + replay;
        const C = EXP.combat; EXP.combat = null; const way = pace(s), ms = fightRead(3000); EXP.combat = C; return (way === base && ms === 3000) || 'the way goes at ' + way + ', its messages ' + ms;
      } finally { RP = null; setSetting('quick', !!was); closeModal(); msgReset(); }
    });
    await step('settings: with Always run the party runs to the next crossroads without a tap, and stands still there', async () => {
      const was = settings().run, go = async on => { await toExterior({}); hideGuide(); setSetting('run', on); closeModal();
        const s = scene(), id = EXP.map.adj[EXP.room][0], r = EXP.map.rooms[id]; r.type = 'rest'; r.cleared = true;
        let ran = false; const look = setInterval(() => { if (s.run) ran = true; }, 5); moveToRoom(id);
        await waitFor(() => !s.busy && EXP.room === id, 20000); clearInterval(look); await waitFor(() => !s.run, 2000); return [ran, EXP.room === id, !!s.run].join(); };
      try { const off = await go(false), on = await go(true); return (off === 'false,true,false' && on === 'true,true,false') || 'ran, arrived, still running: off ' + off + ', on ' + on;
      } finally { setSetting('run', !!was); closeModal(); }
    });
    await step('settings: the version row offers Update only when the server has a newer one', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); const w = /** @type {any} */ (window), real = [w.fetch, w.updateAvailable];
      const meta = /** @type {HTMLMetaElement} */ ($('meta[name="game-version"]')), was = meta.content, out = [];
      const serve = v => () => v ? Promise.resolve(new Response(`<meta name="game-version" content="${v}">`)) : Promise.reject(new Error('offline'));
      try { w.updateAvailable = () => true; meta.content = '1.99';
        for (const v of ['1.130', '1.99', '1.98', '']) { w.fetch = serve(v); showSettings(); await DEV.sleep(60);
          const b = $('.set-upd [data-act="updateGame"]'); out.push((b ? 'button ' : '') + $('.set-upd').textContent.trim()); closeModal(); }
      } finally { [w.fetch, w.updateAvailable] = real; meta.content = was; newestVersion = ''; closeModal(); }
      return out.join() === 'button Update to 1.130,Up to date,Up to date,' || out.join();
    });
    await step('road gate: the suggested party is calm and in its best ranks; too few heroes lead to the Stagecoach', async () => {
      await DEV.toVillage({ best: '4', freeze: '1' }); while (G.roster.length < 6) G.roster.push(newHero('knight'));
      G.last = null; G.roster.forEach((h, i) => { h.stress = i === 1 ? 120 : 0; h.resting = false; h.work = null; h.affliction = null; }); gotoEmbark();
      if (UI.party.filter(Boolean).length !== 4 || UI.party.includes(G.roster[1].id)) return 'party: ' + UI.party.join();
      if (bestPartyOrder(UI.party).join() !== UI.party.join()) return 'not in the best ranks';
      G.roster.length = 2; gotoEmbark(); const b = $('.emb-roster [data-act="hubTab"][data-a1="coach"]'); if (!b) return 'no way to the Stagecoach';
      b.click(); const at = $('#modal-root .vmodal').dataset.vh; closeModal(); return at === 'coach' || 'opened ' + at;
    });
    await step('notice board: a curable affliction leads to the Sanitarium, never to the Abbey', async () => {
      await DEV.toVillage({ best: '4', freeze: '1' }); G.gold = 5000; const h = G.roster[1]; h.stress = 110; h.affliction = 'Paranoid'; render();
      const mine = () => villageNeeds().tiles.find(t => t.k === 'h' + h.id), t = mine();
      if (!t || t.a1 !== 'sanitarium' || t.lines.length !== 1) return 'tile: ' + JSON.stringify(t && [t.a1, t.lines]);
      G.reliefUsed.sanitarium = 9; const u = mine(); // no bed left: stress can still be eased
      return (u && u.a1 === 'abbey' && !/near breaking/.test(u.lines.join())) || 'no bed: ' + JSON.stringify(u && [u.a1, u.lines]);
    });
    await step('house pages: what can be bought says its price, the upgrade is above the heroes, a message hides no facts', async () => {
      await DEV.toVillage({ best: '4', freeze: '1', store: '0' }); G.gold = 5000; G.crests = 50; render(); villageModal('shop');
      const fill = $('#modal-root [data-act="buyProv"][data-a1="oil"][data-a2="fill"]'), had = G.gold, says = +(fill.textContent.match(/(\d+)g/) || [])[1];
      fill.click(); if (had - G.gold !== says) return `Fill said ${says}g and took ${had - G.gold}g`;
      const win = $('#modal-root .modal').getBoundingClientRect(), dock = $('#vdock').getBoundingClientRect(), t = $('#toast').getBoundingClientRect();
      if (Math.abs(win.bottom - dock.top) > 1) return `the window ends ${Math.round(dock.top - win.bottom)} px above the bar`;
      if (Math.abs(t.bottom - dock.top) > 1) return 'the message does not stand on the bar';
      while (G.roster.length < 5) G.roster.push(newHero('knight', 0)); UI.sort = 'stress'; villageModal('smith');
      const up = $('#modal-root [data-act="buyUpgrade"]'), rows = () => $$('#modal-root .pg-forge .pg-who b').map(b => b.textContent).join();
      if (!up || !(up.compareDocumentPosition($('#modal-root .pg-forge')) & 4)) return 'the upgrade is not above the heroes';
      $('#modal-root [data-act="setSort"][data-a1="name"]').click(); const byName = G.roster.map(h => h.name).sort((a, b) => a.localeCompare(b)).join();
      const got = rows(); UI.sort = 'stress'; closeModal(); return got === byName || 'by name: ' + got;
    });
    await step('notice board: advice and the visitor above three tabs; urgent heroes lead theirs; Heroes + Village = "to do" on the map', async () => {
      await DEV.toVillage({ best: '5', estate: '1', visit: 'monk', week: '12', freeze: '1' }); G.gold = 5000; G.roster.forEach(h => { h.stress = 0; h.affliction = null; });
      G.roster[0].stress = 120; render(); villageOpenBoard(); const map = villageSub('board'), up = () => $$('#vboard-panel .vb-now .need').map(e => e.dataset.act === 'villageVisit' ? 'v' : e.matches('.vb-advice') ? 'a' : '?').join('');
      const tab = t => { const b = /** @type {HTMLElement} */ ($(`#vboard-panel [data-act="boardTab"][data-a1="${t}"]`)); b.click(); const n = $(`#vboard-panel [data-a1="${t}"] .vb-n`);
        return { n: n ? +n.textContent : 0, hot: !!n && n.matches('.hot'), rows: $$('#vboard-panel .vb-list>.need:not(.need-ups)'), chips: $$('#vboard-panel .need-chip').length }; };
      const q = tab('quests'); if (q.n !== $$('#vboard-panel .nb-card').length || up() !== 'av') return `Quests ${q.n}, above: ${up()}`;
      if (document.activeElement.getAttribute('data-a1') !== 'quests') return 'the tab lost the focus';
      const h = tab('heroes'), order = h.rows.map(e => e.matches('.hot') ? 'h' : 'r').join(''); if (h.n !== h.rows.length || !/^h+r+$/.test(order) || !h.hot) return `Heroes ${h.n}: ${order}, red ${h.hot}`;
      const v = tab('village'); if (v.n !== v.rows.length + v.chips || up() !== 'av') return `Village ${v.n}: ${v.rows.length} + ${v.chips}`;
      if (!new RegExp(`^${q.n} quests? · ${h.n + v.n} to do$`).test(map.t) || !map.warn) return `tabs ${q.n}, ${h.n}, ${v.n}, the map: ${map.t}`;
      if ($('#vboard-panel [data-act="gotoEmbark"]')) return 'a second Embark on the board';
      const p = $('#vboard-panel'), root = document.documentElement, ts = root.style.getPropertyValue('--ts'); p.style.cssText = 'width:360px;right:auto'; root.style.setProperty('--ts', '1.28');
      $$('#vboard-panel .vb-n').forEach(n => { n.textContent = '12'; }); const g = $('#vboard-panel .vb-tabs'), b = $$('#vboard-panel .vb-tabs>.btn');
      const wide = g.scrollWidth > g.clientWidth || b.some(x => x.scrollWidth > x.clientWidth) || new Set(b.map(x => x.offsetHeight)).size > 1 || b[0].offsetHeight > 60, size = `${g.scrollWidth}/${g.clientWidth}, ${b.map(x => x.offsetWidth + 'x' + x.offsetHeight)}`;
      p.style.cssText = ''; root.style.setProperty('--ts', ts); villageBoardRender(); if (wide) return 'the tabs do not fit a narrow phone with the largest text: ' + size;
      /** @type {HTMLElement} */ ($('#vboard-panel .vb-advice')).click(); const led = !!$('#modal-root .modal'); closeModal(); villageShutBoard(); UI.vBoardTab = 'quests'; return led || 'the advice leads nowhere';
    });
    await step('notice board: Brutal quests fold away, never the first two or a new one; unfolding shows them all', async () => {
      await DEV.toVillage({ best: '14', estate: '1', mine: '1', freeze: '1' }); G.roster.forEach(h => { h.level = h.weapon = h.armor = h.skill = 0; });
      const l = questLocations().find(x => x.id === 'mine'), ids = strongestParty(), count = f => (questPlaceHTML(l, ids, f).match(/data-act="embarkQuest"/g) || []).length;
      UI.vBoardAll = []; const all = boardQuests(l).map(m => m.id), some = count([]); if (some >= all.length || some < 2) return `folded: ${some} of ${all.length}`;
      if (count(all) !== all.length) return 'a new quest is folded away'; UI.vBoardTab = 'quests'; UI.vBoardNew = []; UI.vBoardOpen = true; villageBoardRender();
      /** @type {HTMLElement} */ ($('#vboard-panel [data-act="boardFold"][data-a1="mine"]')).click(); const open = count([]); UI.vBoardAll = []; villageShutBoard();
      return open === all.length || `unfolded: ${open} of ${all.length}`;
    });
    await step('map names take the tap: the Road Gate, the camps and the houses open from their label', async () => {
      await DEV.toVillage({ best: '3', freeze: '1' });
      const dead = $$('.vgate, .vcamp:not(.dim), .vh').filter(b => {
        const r = b.querySelector('.vl')?.getBoundingClientRect(); if (!r) return false;
        const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); // null: off screen
        return !!e && e.closest('[data-act]') !== b; });
      return !dead.length || 'dead names: ' + dead.map(b => b.querySelector('.vl').textContent).join(', ');
    });
    await step('Road Gate: with nobody to add it does not ask to tap a hero', async () => {
      await DEV.toVillage({ freeze: '1' });
      G.roster = []; gotoEmbark();
      const t = $('#modal-root').textContent;
      return !/Tap a hero|Tap the hero/.test(t) || 'asks to tap a hero';
    });
    await step('a job lined up by a job behind the screen sees the same game (the village painted behind the title)', async () => {
      const game = /** @type {any} */({}); let seen = null;
      aheadBehind('test:', [game, EXP, UI.screen], () => true, () => aheadJob('a', () => { aheadJob('b', () => { seen = G; return true; }); return true; }));
      await waitFor(() => seen !== null, 8000);
      return seen === game || (seen === null ? 'never ran' : 'saw another game');
    });
    await step('gate fire: upright no hero stands over the plate of the Road Gate', async () => {
      for (const box of [[390, 844], [360, 640]]) {
        await DEV.toVillage({ empty: '1', freeze: '1' }); UI.vBox = box; _vPage = null; render(); const p = $('.vgate .vl').getBoundingClientRect();
        const hit = b => b.left < p.right && b.right > p.left && b.top < p.bottom && b.bottom > p.top;
        const all = $$('.vfire-hero'), over = all.filter(e => hit(e.getBoundingClientRect())).length; UI.vBox = null; _vPage = null; render();
        if (all.length !== 4 || over) return `${box}: ${over} of ${all.length} over the plate`;
      }
      return true;
    });
    await step('village bar: Roster, Build, Notices, Embark and the jumps; Build mode brings its own tools', async () => {
      await toHub({}); G.path.best = 3; UI.vBoardOpen = false; render();
      const acts = () => $$('#vdock .pouch').filter(e => getComputedStyle(e).visibility !== 'hidden').map(e => e.dataset.act + (e.dataset.a1 ? ':' + e.dataset.a1 : '')).join();
      const cell = a => /** @type {HTMLElement} */ ($(`#vdock [data-act="${a}"]`)), board = () => cell('villageToggleBoard');
      if (acts() !== 'villageRoster,villageBuild,villageToggleBoard,gotoEmbark,villageJump:home,villageJump:far') return 'bar: ' + acts();
      board().click(); if ($('#vboard-panel').hidden || board().getAttribute('aria-pressed') !== 'true') return 'Notices did not open the board';
      board().click(); if (!$('#vboard-panel').hidden || board().getAttribute('aria-pressed') !== 'false') return 'Notices did not close the board';
      cell('gotoEmbark').click(); if (!$('#modal-root .vembark')) return 'Embark did not open the embark page';
      // every window of the bar stands on it: its button is lit and closes it, another button swaps it, the cross stays in the header
      closeModal(); const on = a => cell(a).getAttribute('aria-pressed') === 'true', shown = () => $('#modal-root .vmodal')?.dataset.vh || (!$('#vboard-panel').hidden && 'board') || '';
      for (const [a, vh] of [['villageRoster', 'roster'], ['villageToggleBoard', 'board'], ['gotoEmbark', 'embark'], ['villageRoster', 'roster']]) {
        cell(a).click(); if (shown() !== vh || !on(a) || $$('#vdock [aria-pressed="true"]').length !== 1) return `${a}: ${shown() || 'no window'}, lit ${$$('#vdock [aria-pressed="true"]').length}`;
        const x = $(vh === 'board' ? '#vboard-panel .x-btn' : '#modal-root .x-btn'), win = x && x.closest('.modal,.vboard-panel').getBoundingClientRect();
        if (!x || !x.offsetWidth) return 'no cross in the header of ' + vh;
        if (win.bottom > $('#vdock').getBoundingClientRect().top + 1) return vh + ' covers the bar';
      }
      cell('villageRoster').click(); if (shown() || on('villageRoster')) return 'Roster did not close its window';
      await toHub({}); cell('villageBuild').click();
      UI.vPlace = 'smith'; villageBarRefresh(); if (/villageBuild\b/.test(acts())) return 'Done stands beside a plan in hand'; UI.vPlace = null; villageBarRefresh();
      if (!/^villageBuild,villagePlanList,villageDemolishAsk/.test(acts()) || !$('.vstatus').textContent) return 'Build tools: ' + acts();
      cell('villageBuild').click(); G.village.houses = { coach: [0, 0] }; G.path.best = 0; render();
      return acts() === 'villageRoster,villageBuild,gotoEmbark,villageJump:home' || 'no board, no camp: ' + acts();
    });
    await step('the map stays still: a house in sight moves nothing when its building starts, one out of sight is brought in', async () => {
      await DEV.toVillage({ up: '1', best: '12', freeze: '1' }); const m = $('#vmap'), motion = settings().motion; settings().motion = true;
      try {
        m.style.overflow = 'auto'; const at = () => [m.scrollLeft, m.scrollTop].map(Math.round).join(); m.scrollLeft = 0; m.scrollTop = 0; const was = at();
        for (const id of ['smith', 'coach', 'tavern']) { const q = villageHouseEl(id).getBoundingClientRect(), a = m.getBoundingClientRect();
          if (q.left < a.left || q.right > a.right || q.top < a.top || q.bottom > a.bottom) continue;
          villageHouseView(id); await DEV.sleep(90); if (at() !== was) return `${id} in sight moved the map: ${was} > ${at()}`; }
        const far = $$('.vcamp').pop(); villageShow(far); const q = far.getBoundingClientRect(), a = m.getBoundingClientRect();
        if (q.right > a.right + 1 || q.bottom > a.bottom + 1) return 'the furthest camp was not brought into view';
        return !(villageGeo().portrait && m.scrollLeft) || 'an upright phone moved sideways';
      } finally { settings().motion = motion; m.style.overflow = ''; }
    });
    await step('pinch: two fingers enlarge the map alone, round the point between them; a plan in hand stays, the bars keep their size', async () => {
      try {
        for (const box of [[1280, 800], [390, 844]]) { UI.vBox = box; UI.vZoom = 1; await DEV.toVillage({ up: '1', best: '5', freeze: '1' }); const m = $('#vmap'), tag = box.join('x') + ': ';
          const r = m.getBoundingClientRect(), x = r.left + r.width * .6, y = r.top + r.height * .5, cell = () => vCell({ clientX: x, clientY: y }), bar = $('#vdock').offsetHeight, was = cell();
          DEV.pinch(m, x, y, 60, 120); const now = cell(), off = Math.hypot(now[0] - was[0], now[1] - was[1]);
          if (Math.abs(UI.vZoom - 2) > .01 || off > .1) return `${tag}zoom ${UI.vZoom}, the point moved by ${off.toFixed(2)} cells`;
          if (zoomHeld() || m.matches('.zooming,.pinched') || $('#vdock').offsetHeight !== bar) return tag + 'the pinch did not end, or the bar grew';
          const at = [m.scrollLeft, m.scrollTop].join(); _vPage = null; renderVillage(); const n = $('#vmap');
          if ([n.scrollLeft, n.scrollTop].join() !== at || Math.abs(cell()[0] - now[0]) > .05) return tag + 'a page built anew lost the place';
          DEV.pinch(n, x, y, 200, 40); if (UI.vZoom !== 1 || n.closest('.vzoom') || (box[0] > box[1] ? n.scrollTop : n.scrollLeft)) return tag + 'the whole map did not come back';
          const ev = new WheelEvent('wheel', { bubbles: true, cancelable: true, ctrlKey: true, deltaY: -10, clientX: x, clientY: y }); $('#vdock').dispatchEvent(ev);
          if (!ev.defaultPrevented || UI.vZoom !== 1) return tag + 'a trackpad pinch on the bar zooms the page or the map'; }
        const houses = G.village.houses; delete houses.shop; UI.vBuild = true; UI.vPlace = 'shop'; renderVillage(); const m = $('#vmap'), r = m.getBoundingClientRect(); vPlaceGhost([3, 3]);
        const plan = String(_vAt), n = Object.keys(houses).length; DEV.pinch(m, r.left + 150, r.top + 150, 60, 90);
        return String(_vAt) === plan && Object.keys(houses).length === n || `the pinch moved or built the plan: ${plan} > ${_vAt}`;
      } finally { UI.vBox = null; UI.vZoom = 1; UI.vBuild = false; UI.vPlace = null; _vPage = null; }
    });
    await step('one frame: right after loading (Continue) nothing is open and Close is not offered, with and without a Notice Board', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); const wide = boardBeside, houses = JSON.stringify(G.village.houses);
      try {
        for (const side of [false, true]) for (const board of [true, false]) for (const open of [undefined, false]) {
          window.boardBeside = () => side; G.village.houses = JSON.parse(houses); if (!board) delete G.village.houses.board; save();
          UI.screen = 'title'; render(); document.body.classList.remove('board-beside'); UI.vBoardOpen = open; continueGame();
          for (const go of [villageRoster, gotoEmbark, showSettings, () => villageModal('shop')]) { // whole on the screen before anything is drawn again
            go(); const m = $('#modal-root .modal'), q = m.getBoundingClientRect(), hit = document.elementFromPoint(innerWidth / 2, q.top + 25);
            if (q.width < Math.min(innerWidth, 980) - 2 || !m.contains(hit)) return `${side ? 'computer' : 'phone'}: a window opened first is ${q.width | 0} px wide`;
            closeModal();
          }
          for (let i = 1; i < 4; i++) { // the first drawing and the ones after it
            const at = `${side ? 'computer' : 'phone'}, ${board ? 'board' : 'no board'}, drawing ${i}: `;
            if (getComputedStyle($('.vclose')).visibility !== 'hidden') return at + 'Close with nothing open';
            if (getComputedStyle($('.vjumps')).visibility === 'hidden') return at + 'no arrows';
            if (document.body.classList.contains('board-beside')) return at + 'room kept for a closed board'; render();
          }
        }
        return true;
      } finally { window.boardBeside = wide; G.village.houses = JSON.parse(houses); UI.vBoardOpen = false; save(); render(); }
    });
    await step('tooltip and notice: with a mouse a word explains itself beside it, on touch in the strip, which is as wide as its window', async () => {
      await toHub({}); villageHouse('coach'); const e = $('#modal-root .pg-chip .tell');
      const over = el => el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
      toastHide(); over(e); const t = $('#tip'), r = t.getBoundingClientRect(), a = e.getBoundingClientRect();
      if (!t.matches('.show') || !/four ready heroes/.test(t.textContent)) return 'no tooltip';
      if (r.left < 0 || r.right > innerWidth || Math.min(Math.abs(r.bottom - a.top), Math.abs(r.top - a.bottom)) > 14) return 'the tooltip is not at its word';
      if (e.title || $('.toast.show')) return 'it is said twice';
      over($('#modal-root h2')); if (t.matches('.show')) return 'the tooltip stays';
      const has = window.matchMedia;
      try { window.matchMedia = /** @type {any} */ (() => ({ matches: false })); e.click(); } finally { window.matchMedia = has; }
      const s = $('#toast'), b = s.getBoundingClientRect(), w = $('#modal-root .modal').getBoundingClientRect(), f = $('#modal-root .coach .foot').getBoundingClientRect();
      if (!s.matches('.show') || !/four ready heroes/.test(s.textContent)) return 'a tap says nothing';
      if (b.left < w.left - 1 || b.right > w.right + 1) return 'the strip is wider than its window';
      const gap = f.height ? Math.abs(b.bottom - f.top) : 0; closeModal(); return gap < 2 || 'the strip does not stand on the foot';
    });
    await step('notice: it never hides the head of a full window, a tap takes it away, fast taps on one button go on through it', async () => {
      await toHub({}); modal(`${uiHead('Long')}<div style="height:3000px"></div>${uiFoot([{ label: 'Close', act: 'closeModal' }])}`, '', true);
      const m = $('#modal-root .modal'); m.style.height = m.style.maxHeight = '100vh'; toast('A word about something'); await sleep(260);
      const s = $('#toast'), b = s.getBoundingClientRect(), f = m.querySelector('.foot').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      if (Math.abs(b.bottom - f.top) > 2) return `the strip ends ${Math.round(f.top - b.bottom)} px above the foot`;
      if (document.elementFromPoint(x, y) !== s) return 'the strip does not take the tap';
      s.click(); if (s.matches('.show') || !$('#modal-root .modal')) return 'a tap did not take away the strip alone';
      closeModal(); G.gold = 5000; G.store = normalizeStore({}); villageModal('shop');
      const buy = $('#modal-root [data-act="buyProv"][data-a1="oil"]:not([data-a2="fill"])'), r = buy.getBoundingClientRect();
      const at = { bubbles: true, detail: 1, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
      buy.dispatchEvent(new MouseEvent('click', at)); const one = G.store.oil; s.dispatchEvent(new MouseEvent('click', at));
      if (one < 1 || G.store.oil !== 2 * one) return 'the second fast tap did not buy';
      await sleep(560); s.dispatchEvent(new MouseEvent('click', at)); const all = G.store.oil; closeModal();
      return (all === 2 * one && !s.matches('.show')) || 'a later tap on the strip bought again';
    });
    await step('focus frame: a house is framed for the keyboard only, not when its window was closed after a click', async () => {
      await toHub({}); const tap = () => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
      const house = () => /** @type {HTMLElement} */ ($('.vh[data-house="coach"]')), lit = () => { const c = getComputedStyle(house());
        return c.outlineStyle !== 'none' || getComputedStyle(house().querySelector('.vl')).boxShadow !== 'none'; };
      const round = () => { house().focus(); house().click(); closeWindow(); return document.activeElement === house(); };
      try { tap(); if (!round()) return 'the focus does not go back to the house'; if (lit()) return 'the house stays lit after a click';
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); round(); if (!movesByKey()) return 'Tab is not noticed';
        return !house().matches(':focus-visible') || lit() || 'no frame for the keyboard'; } // a headless page has no focus to frame
        finally { tap(); }
    });
    await step('one frame: every village window fills the room between the two bars, both stay in use, Close in the bar shuts it', async () => {
      await DEV.toVillage({ up: '1', best: '4', freeze: '1' }); const x = act => /** @type {HTMLElement} */ ($(`:is(#vdock,.topbar) [data-act="${act}"]`));
      const shown = () => $('#modal-root .modal') || $('#vboard-panel:not([hidden])'), seen = e => getComputedStyle(e).visibility !== 'hidden';
      const free = act => { const r = x(act).getBoundingClientRect(); return x(act).contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };
      const go = { board: villageOpenBoard, roster: villageRoster, embark: gotoEmbark, settings: showSettings, help: showHelp, visitor: () => { visitCome('merchant'); villageVisit(); } };
      for (const id of Object.keys(villageHouses())) if (id !== 'board') go[id] = () => villageModal(id);
      const beside = boardBeside; window.boardBeside = () => false; closeModal(); try {
      const slot = () => Math.round(x('gotoEmbark').getBoundingClientRect().left), at = slot(); if (seen(x('villageClose'))) return 'Close with nothing open';
      for (const k in go) {
        go[k](); const el = shown(); if (!el) return k + ' did not open'; const w = el.getBoundingClientRect();
        const top = $('.topbar').getBoundingClientRect().bottom, bot = $('#vdock').getBoundingClientRect().top;
        if (Math.abs(w.top - top) > 2 || Math.abs(w.bottom - Math.min(bot, top + 900)) > 2) return `${k}: ${w.top | 0}..${w.bottom | 0}, room ${top | 0}..${bot | 0}`;
        for (const b of ['villageClose', 'villageRoster', 'showSettings']) if (!free(b)) return `${k} covers ${b}`;
        const cross = el.querySelector('.win-head .x-btn'); if (!cross || !cross.getClientRects().length) return 'no cross in ' + k;
        if (slot() !== at) return 'the bar moved under ' + k; x('villageClose').click(); if (shown()) return 'Close did not shut ' + k;
      }
      x('showSettings').click(); const lit = x('showSettings').getAttribute('aria-pressed'); x('showSettings').click();
      if (lit !== 'true' || shown()) return 'Settings: lit ' + lit + ', the same button left it open';
      window.boardBeside = () => true; villageOpenBoard(); if (seen(x('villageClose'))) return 'computer: Close offered for the pinned board';
      villageModal('smith'); const name = x('villageClose').textContent; if (!/Blacksmith/.test(name)) return 'computer: Close does not say what: ' + name;
      x('villageClose').click(); if ($('#modal-root .modal') || !UI.vBoardOpen) return 'computer: Close shut the wrong one'; villageShutBoard();
      confirmModal('?', () => {}, 'Yes'); const under = free('villageRoster'); closeModal(); return !under || 'a question leaves the bar in use';
      } finally { window.boardBeside = beside; closeModal(); }
    });
    await step('one thing at a time: from the board, Build and its list every button leaves one thing open; Back closes it; a computer keeps the board beside', async () => {
      const wide = boardBeside, reset = () => { closeModal(); UI.vBoardOpen = UI.vBuild = UI.vTray = false; UI.vPlace = UI.vSel = null; render(); };
      const open = () => [$('#modal-root .modal') && 'window', !$('#vboard-panel').hidden && 'board', UI.vBuild && 'build'].filter(Boolean).join('+');
      const list = () => $$('.village [data-act]').filter(e => !e.disabled && e.getClientRects().length && !/^(fs|toggleF|exit)/.test(e.dataset.act));
      const key = e => [e.dataset.act, e.dataset.a1, e.dataset.a2].join(':'), from = { board: () => villageOpenBoard(), build: () => villageBuild(), tray: () => hubBuild() };
      await toHub({ estate: 1 }); G.path.best = 3; G.gold = 5000; const saved = JSON.stringify(G);
      try {
        window.boardBeside = () => false;
        for (const [n, go] of Object.entries(from)) {
          reset(); go(); const keys = [...new Set(list().map(key))]; if (keys.length < 15) return n + ': only ' + keys.length + ' buttons';
          for (const k of keys) {
            G = JSON.parse(saved); reset(); go(); const e = list().find(x => key(x) === k); if (!e) continue;
            e.click(); if (UI.screen === 'hub' && open().includes('+')) return `${n} > ${k}: ${open()}`;
          }
          G = JSON.parse(saved); reset(); go(); for (let i = 0; i < 3 && open(); i++) onBackButton();
          if (open()) return 'Back leaves ' + open() + ' open from ' + n;
        }
        window.boardBeside = () => true; reset(); villageOpenBoard(); villageHouse('smith'); if (open() !== 'window+board') return 'computer, a house: ' + open();
        closeModal(); if (open() !== 'board') return 'computer, the house closed: ' + open();
        villageBuild(); if (open() !== 'board+build') return 'computer, Build: ' + open();
        villageRoster(); return open() === 'window+board' || 'computer, Roster over Build: ' + open();
      } finally { window.boardBeside = wide; G = JSON.parse(saved); reset(); }
    });
    await step('road: map, lantern, pack, the menu and Retreat never stand on each other', async () => {
      await toExterior({ road: 'curio' }); await waitFor(() => !scene().busy, 4000); const s = scene();
      const open = () => [s.mapOpen && 'map', s.lightOpen && 'lantern', s.lootOpen && 'pack', s.retreatConfirm && 'retreat', $('#modal-root .modal') && 'menu'].filter(Boolean).join('+');
      const go = { map: toggleMap, lantern: toggleLight, pack: toggleLoot, retreat: retreatClick, menu: showExpeditionMenu };
      for (const a in go) for (const b in go) {
        if (a === b || a === 'menu') continue; roadPanelsOff(); closeModal(); go[a](); go[b]();
        if (open() !== b) return `${a} > ${b}: ${open() || 'nothing'}`;
      }
      closeModal(); roadPanelsOff(); updateHUD(); return true;
    });
    await step('the open map leaves the signposts and door signs readable', async () => {
      const go = { road: () => toExterior({}), estate: () => toExplore(), summit: () => toExplore({ mission: 'steps' }) };
      for (const k in go) {
        await go[k](); const s = scene(); if (!await waitFor(() => !s.busy && s.doors.length > 0, 4000)) return k + ': no way on';
        toggleMap(); await sleep(500); const rec = s.doorRec || 0, open = s.mapOpen; roadPanelsOff(); updateHUD();
        if (!open) return k + ': the map did not open'; if (rec > .05) return `${k}: signs faded by ${rec.toFixed(2)}`;
      }
      return true;
    });
    await step('road: a fight puts away the open map, pack and lantern', async () => {
      for (const k of ['mapOpen', 'lootOpen', 'lightOpen']) {
        await toExterior({}); await waitFor(() => !scene().busy, 4000); const s = scene();
        roadPanel(/** @type {any} */ (k)); if ($('#minimap').hidden) return k + ' did not open';
        enterRoomCombat({ roadAmbush: true }); if (!EXP.combat) return 'no fight';
        if (s[k] || !$('#minimap').hidden) return k + ' stays open over the fight';
        if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000)) return 'the fight did not start';
      }
      return true;
    });
  }

  /** The second half of the village steps: life on the map. Runs beside smokeVillage (`suites`), so it sets out by itself. */
  async function smokeVillageLife(step) {
    await step('map village: first steps lead from the empty snow to the Road Gate, one pulse at a time', async () => {
      await DEV.toVillage({ empty: '1' });
      const at = () => $$($('#modal-root .modal') ? ':is(#modal-root,#vdock) .vg-hi' : '.vg-hi');
      const hi = () => at().map(e => e.dataset.act + (e.dataset.a1 ? ':' + e.dataset.a1 : '')).join();
      const press = () => /** @type {HTMLElement} */ (at()[0]).click(), want = (w, at) => hi() === w ? '' : `${at}: pulse on "${hi()}", want "${w}"`;
      let bad = want('villageBuild', 'start') || ($('.vguide') ? '' : 'no card'); if (bad) return bad; press();
      for (const id of ['coach', 'shop']) {
        bad = want('villagePlanList', id); if (bad) return bad; press();
        bad = want('villagePick:' + id, id + ' tray'); if (bad) return bad; press();
        if (hi() || UI.vPlace !== id) return id + ': not being placed';
        const s = vFirstSpot(id); villageRaise(id, s[0], s[1]); UI.vPlace = null; render();
      }
      bad = want('villageBuild', 'both raised'); if (bad) return bad; press();
      bad = want('villageHouse:shop', 'stock'); if (bad) return bad; press();
      bad = want('restockProv', 'shop page'); if (bad) return bad; press();
      bad = want('villageClose', 'stocked'); if (bad) return bad; press();
      bad = want('gotoEmbark', 'gate'); if (bad) return bad;
      G.missionsDone = 1; render(); if (hi() || $('.vguide')) return 'still shown after the first expedition';
      G.missionsDone = 0; render(); villageGuideSkip(); render(); return !hi() && !$('.vguide') || 'Skip did not end it';
    });
    await step('map village: the pulse of the first steps outlives the finish of the house it is on', async () => {
      await DEV.toVillage({ empty: '1' });
      for (const id of ['coach', 'shop']) { const s = vFirstSpot(id); villageRaise(id, s[0], s[1]); }
      villageGrowMark('shop', ''); render(); const on = () => !!$('.vh[data-house="shop"].vg-hi'), was = $('.vh[data-house="shop"]');
      if (!on()) return 'no pulse on Supplies while it is being finished';
      clearTimeout(_vcEnd); villageConstructDone();
      return was.isConnected ? 'the house was not drawn anew' : on() || 'the pulse went out with the scaffold';
    });
    /** A pointer at a grid cell (its centre), `far` px further along when it goes up. */
    const press = (x, y, type = 'touch') => { const w = $('#vworld'), r = w.getBoundingClientRect(), cs = +w.dataset.cs;
      for (const t of ['pointerdown', 'pointerup']) $('#vworld').dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: type, button: 0,
        clientX: r.left + (VMARGIN + x) * cs, clientY: r.top + (VMARGIN + y) * cs })); };
    const key = k => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    await step('map village: on touch a tap on the plan builds, a tap beside it only moves it; a redraw keeps it standing', async () => {
      await DEV.toVillage({ empty: '1', freeze: '1' }); G.gold = 5000; press(1, 1); villageBuildOn(); villagePick('tavern'); const [x, y] = _vAt || [];
      if ($('#vghost').hidden || !/✓/.test($('.vstatus').textContent)) return 'the plan or its line is missing: ' + $('.vstatus').textContent;
      press(x + 4, y + 1); if (UI.vPlace !== 'tavern' || villageJob() || G.gold !== 5000) return 'a tap beside the plan built';
      if (_vAt[0] !== x + 3 || _vAt[1] !== y) return 'the plan did not move: ' + _vAt;
      renderVillage(); if ($('#vghost').hidden) return 'a redraw lost the plan';
      press(x + 4.4, y + 1.4); const j = villageJob();
      return (j && j.x === x + 3 && j.y === y && G.gold < 5000) || 'a tap on the plan did not build: ' + JSON.stringify(j);
    });
    await step('map village: Build mode from the keyboard: take a house, move it, set it down; place a plan; Esc puts back', async () => {
      await DEV.toVillage({ demolish: 'abbey', freeze: '1' }); key('Shift'); villageBuildOn(); const at = id => villageHouses()[id].join();
      const was = at('coach'), foc = () => /** @type {HTMLElement} */ (document.activeElement).dataset;
      /** @type {HTMLElement} */ ($('.vh[data-house="coach"]')).focus(); key('Enter'); if (UI.vSel !== 'coach') return 'Enter did not take the house';
      for (let i = 0; i < 9; i++) key('ArrowRight'); if (_vAt[2]) return 'the plan says there is room on top of a neighbour or past the edge';
      key('Escape'); if (UI.vSel || _vAt || at('coach') !== was) return 'Esc did not put it back';
      villagePick('abbey'); if (document.activeElement !== $('#vmap')) return 'the keys do not hold the plan';
      const [x, y] = _vAt; key('ArrowLeft'); key('ArrowRight'); if (_vAt[0] !== x || _vAt[1] !== y) return 'the arrows drift: ' + _vAt;
      key('Enter'); if (at('abbey') !== x + ',' + y) return 'Enter did not build';
      if (foc().act !== 'villagePlanList') return 'the focus is lost after building: ' + foc().act;
      const free = vFirstSpot('tavern'), T = villageHouses().tavern; if (!free) return 'no free spot';
      /** @type {HTMLElement} */ ($('.vh[data-house="tavern"]')).focus(); key('Enter');
      for (let i = Math.abs(free[0] - T[0]), d = free[0] < T[0] ? 'ArrowLeft' : 'ArrowRight'; i--;) key(d);
      for (let i = Math.abs(free[1] - T[1]), d = free[1] < T[1] ? 'ArrowUp' : 'ArrowDown'; i--;) key(d);
      key('Enter'); return (at('tavern') === free.join() && foc().house === 'tavern') || `not moved: ${at('tavern')}, focus ${foc().house}`;
    });
    await step('Notice Board on a phone: closing a window opened there leads back to the same place; the bar and building do not', async () => {
      const wide = boardBeside; try {
        // @ts-ignore: the test window is as wide as a computer
        window.boardBeside = () => false; await DEV.toVillage({ freeze: '1' }); const p = () => $('#vboard-panel'), open = () => !!UI.vBoardOpen;
        const go = () => { const t = /** @type {HTMLElement} */ ($('#vboard-panel [data-act="hubTab"][data-a1="smith"]')); t.click(); return !!$('#modal-root .modal') && !open(); };
        villageOpenBoard(); boardTab('heroes'); p().scrollTop = 40; const top = p().scrollTop; if (!go()) return 'the tile did not open its window';
        /** @type {HTMLElement} */ ($('#modal-root .modal-x')).click(); if (!open() || p().scrollTop !== top) return 'the cross did not lead back';
        if (!go()) return 'second time'; onBackButton(); if (!open()) return 'the phone\'s Back did not lead back';
        if (!go()) return 'third time'; closeModal(); if (open()) return 'closed by the code, yet the board came back';
        villageOpenBoard(); go(); /** @type {HTMLElement} */ ($('#vdock [data-act="villageRoster"]')).click(); closeWindow(); return !open() || 'the bar did not forget the board';
      } finally { window.boardBeside = wide; villageShutBoard(); closeModal(); }
    });
    await step('dev menu: three quick taps on the title turn it on, three more off; two, or taps elsewhere between, do nothing', async () => {
      await DEV.toVillage({ freeze: '1' }); const was = localStorage.getItem(DEVM_KEY), on = () => !!$('#dev-fab') && localStorage.getItem(DEVM_KEY) === '1';
      const tap = (n, s = '.topbar .brand') => { while (n--) /** @type {HTMLElement} */ ($(s)).click(); };
      try { if (DEVM.on) devHide(); DEVM.taps = [];
        tap(2); tap(1, '.tb-info'); tap(2); if (on()) return 'it came on without three taps in a row';
        tap(1); if (!on()) return 'three taps did not turn it on'; tap(3); return !$('#dev-fab') && !localStorage.getItem(DEVM_KEY) || 'three taps did not turn it off';
      } finally { if (DEVM.on) devHide(); if (was) localStorage.setItem(DEVM_KEY, was); }
    });
    await step('map village: a tap off the grid keeps Build mode and the house in hand; with none it leaves', async () => {
      const tap = () => { const w = $('#vworld'), r = w.getBoundingClientRect(), cs = +w.dataset.cs;
        for (const t of ['pointerdown', 'pointerup']) w.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'mouse', button: 0,
          clientX: r.left + 7 * cs, clientY: r.top + (VMARGIN - .6) * cs })); };
      await DEV.toVillage({ demolish: 'abbey', place: 'abbey', freeze: '1' }); tap();
      if (!UI.vBuild || UI.vPlace !== 'abbey') return 'the plan was dropped';
      UI.vPlace = null; UI.vSel = 'tavern'; render(); tap(); if (!UI.vBuild || UI.vSel !== 'tavern') return 'the selected house was dropped';
      UI.vSel = null; render(); tap(); return !UI.vBuild || 'Build mode did not close with nothing in hand';
    });
    await step('Road Gate: the last quest stays chosen when one of the last party is gone (never the open boss)', async () => {
      await DEV.toVillage({ best: '5', estate: '1', done: '12' }); G.roster.push(newHero('knight'));
      G.last = { party: G.roster.slice(0, 4).map(h => h.id), mission: 'gather' }; G.roster.splice(1, 1); if (!openBoss()) return 'no boss is open';
      gotoEmbark(); const m = UI.mission; closeModal(); return m === 'gather' || 'chosen: ' + m;
    });
    await step('Notice Board: a won quest leaves the board and stays at the Road Gate; no heading without a quest', async () => {
      await DEV.toVillage({ best: '10', estate: '1', done: '3', mine: '1', freeze: '1' }); G.sealsSeen = 9;
      const shown = () => $$('#vboard-panel [data-act="embarkQuest"]').map(b => b.dataset.a1), heads = () => $$('#vboard-panel .nb-list').length;
      const look = ids => { G.quests.cleared = ids; UI.vBoardOpen = false; UI.vBoardTab = 'quests'; UI.vBoardAll = LOCATIONS.map(l => l.id); villageOpenBoard(); };
      look([]); const all = shown(); if (!all.includes('short') || heads() !== 2) return 'before: ' + all;
      look(['short']); if (shown().join() !== all.filter(x => x !== 'short').join()) return 'one won: ' + shown();
      if (!destMissions('estate').some(m => m.id === 'short')) return 'the Road Gate lost it';
      look(all.filter(id => destMissions('estate').some(m => m.id === id))); if (heads() !== 1) return 'a heading with nothing under it';
      look(all); const t = $('#vboard-panel').textContent; villageShutBoard();
      return (!shown().length && /Every posted quest is won/.test(t)) || 'all won: ' + t.slice(0, 200);
    });
    await step('prices: one crest is a crest', async () => {
      const t = costStr({ crests: 1, busts: 2 }); return (/◆ crest /.test(t) && /♟ busts$/.test(t)) || t;
    });
    await step('map village: heroes come home up the road to the gate campfire (stay when empty, then doors; no forest replay)', async () => {
      await DEV.toVillage({ empty: '1' }); const ids = G.roster.slice(0, 2).map(h => h.id);
      if (!$('.vgfire')) return 'no campfire by the Road Gate';
      for (const pts of [[[8, 5], [3, 5]], [[3, 5], [8, 5]], [[6, 2], [3, 4], [7, 6], [2, 8]], [[5, 2], [5.03, 6], [3, 7]]]) {
        const F = villageWalkFrames(villageGeo(), pts, .5, [0, 0]), last = F.flips.length ? F.flips[F.flips.length - 1][1] : F.face0;
        const kf = [[0, F.face0], ...F.flips, [1, last]]; // as villageWalkOne animates .vwk-flip
        if (kf.some((k, i) => i && k[1] !== kf[i - 1][1] && k[0] !== kf[i - 1][0])) return 'walker turns over like paper: ' + JSON.stringify(kf);
      }
      const walking = () => $$('.vwk.vhero:not(.vidle)').length, idle = () => $$('.vwk.vhero.vidle').length;
      G.stats.expeditions = 1; _vAtFire.clear(); UI.vReturn = ids; render();
      if (UI.vReturn || walking() !== 2 || idle()) return `empty village return: ${walking()} walking, ${idle()} at the gate`;
      const kf = /** @type {any} */ ($('.vwk.vhero').getAnimations()[0].effect).getKeyframes()[0].transform;
      const x0 = +kf.match(/translate\(([-\d.]+)px/)[1] / villageGeo().cs;
      if (!villageGeo().portrait && !(x0 > V_U0)) return 'returning heroes did not start on the road: ' + x0.toFixed(2);
      const them = $$('.vwk.vhero'); render(); // a tap somewhere meanwhile: they walk on, nobody starts again
      if (walking() !== 2 || !them.every(e => e.isConnected)) return `re-render mid-walk replayed the walk: ${walking()} walking, ${idle()} idle`;
      _vAtFire.clear(); _vPage = null; render(); // reload with no houses after an expedition: they simply stand at the fire
      if (walking() || idle() !== Math.min(4, G.roster.length)) return 'after reload heroes did not wait at the fire';
      await DEV.toVillage({}); G.roster[0].resting = true; render(); UI.vReturn = [G.roster[0].id, G.roster[1].id]; render();
      const hid = /** @type {HTMLElement|null} */ ($(`.vidle[data-a1="${G.roster[0].id}"]`));
      if (walking() !== 2 || !$('.vgfire')) return 'built village return: ' + walking() + ' walking to the fire';
      const end = /** @type {any} */ ($('.vwk.vhero:not(.vidle)').getAnimations()[0].effect).getKeyframes().pop().transform;
      const fx = vPt(villageGeo(), V_FIRE[0], V_FIRE[1])[0], ex = +end.match(/translate\(([-\d.]+)px/)[1] / villageGeo().cs;
      if (Math.abs(ex - fx) > .8) return 'returning hero does not stop at the fire: ' + ex.toFixed(2) + ' vs ' + fx.toFixed(2);
      return (!!hid && hid.style.opacity === '0') || 'resting hero shown at the house before walking there';
    });
    await step('map village: people stop to do things (every spot can be reached and left; two who talk face each other; nobody is left over)', async () => {
      await DEV.toVillage({ dead: '2' }); G.stats.expeditions = 1; _vAtFire.clear();
      for (const box of [[1280, 800], [390, 844]]) {
        UI.vBox = box; _vPage = null; render(); villageWalksEnd(); vLifeOff(); _vDoAt.clear(); _vWalkN = 0; _vHeroOut.clear();
        const geo = villageGeo(), P = _vTer.paths, gen = _vWalkGen, tag = geo.portrait ? 'portrait ' : 'desktop ', els = () => $$('#vworld > .vdoes');
        for (const k of Object.keys(VDO_SPOTS)) {
          const spots = VDO_SPOTS[k](P, geo); if (!spots.length) { if (VDOES[k].toil) continue; return tag + k + ': no spot'; } // work: the next step
          for (const o of spots) { const ways = o.fire ? vDoFireWays(geo, P, o.at) : o.wall ? vtWallWays(geo, P, o.at) : vDoWays(P, o.at, o.cell, o.via);
            if (!ways.length || ways.some(w => w.flat().some(n => !Number.isFinite(n)) || Math.hypot(w[0][0] - o.at[0], w[0][1] - o.at[1]) > .01)) return tag + k + ': no way there or on'; }
          _vDoAt.clear(); if (!vDoSolo(k, geo, gen, true) || els().length !== 1 || _vWalkN !== 1) return tag + k + ': nobody stands there';
          els()[0].remove(); _vWalkN = 0; _vHeroOut.clear();
        }
        _vDoAt.clear(); let met = false; for (let i = 0; i < 20 && !met; i++) met = vDoChat(geo, gen, true); if (!met || els().length !== 2) return tag + 'nobody talks: ' + els().length;
        const [a, b] = els().map(e => ({ x: e.getBoundingClientRect().left, f: /scaleX\(1\)/.test(e.querySelector('.vwk-flip').getAttribute('style')) })).sort((p, q) => p.x - q.x);
        if (!a.f || b.f) return tag + 'they talk back to back';
        for (let i = 0; i < 40; i++) villageDoing(geo, gen, true); if (_vWalkN > villageWalkMax()) return `${tag}too many people: ${_vWalkN}`;
        const same = els(); UI.vBuild = true; render(); if (!same.length || same.some(e => !e.isConnected || getComputedStyle(e).display === 'none')) return tag + 'people gone in Build mode';
        UI.vBuild = false; render(); if (same.some(e => !e.isConnected)) return tag + 'people gone after Build mode'; }
      UI.vBox = null; document.body.classList.add('reduce-motion'); _vPage = null; render(); const n = $$('#vworld > .vdoes').length; document.body.classList.remove('reduce-motion');
      return !n || 'doings with Reduced motion on';
    });
    await step('map village: nobody walks on while the page is not seen, and all go on from where they were', async () => {
      await DEV.toVillage({ best: 3 }); const geo = villageGeo(); villageSpawnWalker(geo, _vWalkGen, true);
      const walk = [..._vWalks].find(a => a.playState === 'running'); if (!walk) return 'nobody walks';
      const el = /** @type {KeyframeEffect} */ (walk.effect).target, where = () => [walk.currentTime, getComputedStyle(el).transform].join(); let rang = 0;
      await sleep(200); const a = where(); await sleep(200); if (where() === a) return 'the walk stands still';
      vWalkLater(() => { rang++; }, 250);
      try { villageHold(true); await sleep(60); const b = where(), t = +walk.currentTime; await sleep(600);
        if (where() !== b) return 'they walk on unseen'; if (rang) return 'a wait ran out unseen';
        villageHold(false); await sleep(100); if (where() === b) return 'they do not go on';
        if (+walk.currentTime - t > 500) return 'they jump: ' + Math.round(+walk.currentTime - t) + ' ms';
        return await waitFor(() => rang === 1, 1500) || 'a wait is lost';
      } finally { villageHold(false); } });
    await step('map village: people at work (each kind where its thing stands, with an arm that moves, no way through a house, up to the planks and down again; nobody in a week of grief at the wall)', async () => {
      const cases = [['mason', { houses: '8', levels: '3' }, 4], ['stake', { houses: '5', levels: '0' }, 1], ['chop', { houses: '10', levels: '4' }, 1], ['stir', { houses: '8', levels: '1' }, 1],
        ['sweep', { houses: '6', levels: '1' }, 1], ['play', { houses: '6', levels: '1', weekly: 'snowman:1' }, 2], ['chop', { houses: '6', levels: '1', weekly: 'fallen:1' }, 1], ['mason', { houses: '6', levels: '1', weekly: 'cart:1' }, 1]];
      const fresh = () => { villageWalksEnd(); vLifeOff(); _vDoAt.forEach((_, key) => vToolRests(key, true)); _vDoAt.clear(); _vWalkN = 0; _vHeroOut.clear(); };
      const through = (ways, id) => { const [x, y] = villageHouses()[id].map(n => n + VMARGIN), [sw, sh] = vSize(id);
        return ways.some(w => { const [ex, ey] = w[w.length - 1]; if (Math.hypot(ex - x - sw / 2, ey - y - sh / 2) < 2) return false; // it ends at this door
          return w.some(([a, b]) => a > x + .3 && a < x + sw - .3 && b > y + .3 && b < y + sh - .3); }); };
      try {
        for (const [k, q, least] of /** @type {[string, any, number][]} */ (cases)) for (const box of [[1280, 800], [390, 844]]) {
          await DEV.toVillage(q); G.stats.expeditions = 1; _vAtFire.clear(); UI.vBox = box; _vPage = null; render(); fresh();
          const geo = villageGeo(), P = _vTer.paths, gen = _vWalkGen, tag = `${k} ${JSON.stringify(q)} ${geo.portrait ? 'upright' : 'wide'}: `, spots = VTOIL_SPOTS[k](P, geo);
          if (spots.length < least) return `${tag}${spots.length} places of ${least}`;
          for (const o of spots) { const ways = o.fire ? vDoFireWays(geo, P, o.at) : o.wall ? vtWallWays(geo, P, o.at) : vDoWays(P, o.at, o.cell, o.via);
            if (!ways.length) return `${tag}${o.key} cannot be reached`;
            const bad = Object.keys(villageHouses()).find(id => through(ways, id)); if (bad) return `${tag}${o.key}: a way through the ${bad}`; }
          const rest = $$('#vworld .vtool').filter(e => spots.some(o => o.rests && o.key === e.getAttribute('data-tool'))), away = () => rest.filter(e => getComputedStyle(e).visibility === 'hidden').length;
          if (rest.length !== spots.filter(o => o.rests).length || away()) return `${tag}${rest.length} tools rest there, ${away()} of them gone`;
          if (!vDoSolo(k, geo, gen, true)) return tag + 'nobody works'; if (away() !== (rest.length ? 1 : 0)) return `${tag}${away()} tools taken`;
          villageWalkers(geo); if (away() > $$('#vworld > .vdoes').length) return tag + 'a tool is gone for good'; fresh(); $$('#vworld > .vdoes').forEach(e => e.remove()); vDoSolo(k, geo, _vWalkGen, true);
          const el = $('#vworld > .vdoes'), arm = el && el.querySelector('.vtoil-arm');
          if (!arm || !arm.getAnimations().length || !el.classList.contains('vdo-' + k)) return tag + 'the arm does not move';
        }
        await DEV.toVillage({ houses: '8', levels: '3' }); G.stats.expeditions = 1; _vAtFire.clear(); _vPage = null; render(); fresh();
        const geo = villageGeo(), P = _vTer.paths, o = VTOIL_SPOTS.mason(P, geo)[0], before = $$('#vworld > .vwk').length;
        vDoStay(geo, _vWalkGen, vToilWho('mason', vDoWho(['mason'])), { k: 'mason', key: 'x', at: o.at, up: o.up, face: 1, ms: 3400, out: vtWallWays(geo, P, o.at)[0] });
        const m = $$('#vworld > .vwk')[before]; if (!m.classList.contains('vclimb')) return 'he does not climb';
        if (!await waitFor(() => !m.classList.contains('vclimb'), 2500)) return 'he never gets up';
        if (!await waitFor(() => !m.isConnected && $$('#vworld > .vwk').length > before, 4000)) return 'he does not walk on';
        await DEV.toVillage({ houses: '8', levels: '3' }); UI.vBox = null; G.stats.expeditions = 1; _vAtFire.clear(); UI.vReturn = G.roster.slice(0, 2).map(h => h.id);
        _vPage = null; render(); // the heroes have just come: the lanes are theirs
        if (!$('.vfire-hero,.vwk.vhero')) return 'no heroes at the fire'; if (!$('#vworld > .vdoes .vtoil-arm') || $('.vdo-sweep')) return 'nobody at work while the heroes come in, or in their way';
        if (_vWalkN > villageWalkMax()) return 'too many people while the heroes come in: ' + _vWalkN;
        await DEV.toVillage({ houses: '8', levels: '3', mood: 'death' });
        for (let i = 0; i < 40; i++) { _vWalkN = 0; villageDoing(villageGeo(), _vWalkGen, true, true); }
        return !$('.vdo-mason,.vdo-play') || 'work at the wall or play in a week of grief';
      } finally { UI.vBox = null; }
    });
    await step('map village: people stay while building (the same page, no one in the way of a tap, the plan, the bar and the marked house as they should be; heroes at the fire wait for its end)', async () => {
      await DEV.toVillage({}); G.stats.expeditions = 1; render(); const people = () => $$('#vworld > .vwk'), page = $('.village'), was = people();
      if (!was.length) return 'an empty village'; villageBuild(); if ($('.village') !== page || !page.classList.contains('vbuild') || !$('.vgrid')) return 'a new page, or no Build mode';
      if (was.some(e => !e.isConnected)) return 'people replaced'; if (people().some(e => getComputedStyle(e).pointerEvents !== 'none')) return 'people catch the taps';
      const as = h => { const t = document.createElement('div'); t.innerHTML = h; return t.innerHTML; };
      const pics = h => h.replace(/<canvas[^>]*data-img="([^"]+)"[^>]*>/g, '<canvas $1>'); // a painted one names its size too
      const bar = () => $('#vdock').innerHTML === as(villageBarHTML()) && !!$('#vpop') && pics($('#vpop').innerHTML) === pics(as(villagePopHTML())), marked = () => $$('.vh.sel').map(e => e.dataset.house).join();
      villagePlanList(); if (!UI.vTray || !bar()) return 'the list'; villagePlanList(); if (UI.vTray || !bar()) return 'the list put away'; render(); if (!bar()) return 'the bar after a render';
      UI.vSel = 'smith'; villageBarRefresh(); if (marked() !== 'smith') return 'not marked'; UI.vSel = null; renderVillage(); if (marked()) return 'still marked: ' + marked();
      const spot = vFirstSpot('tavern'); if (!spot || !villagePlace('tavern', spot[0], spot[1])) return 'no room to move a house'; _vAtFire.add(G.roster[0].id);
      const old = $('.vterrain'); renderVillage(); if (!await DEV.waitWork(() => $('.vterrain') !== old)) return 'no new ground after a house moved';
      if (!people().length || !people().every(e => e.classList.contains('vcame'))) return 'nobody after a house moved'; if (!$('.vfire-hero') || !_vFireHeld) return 'the hero at the fire did not wait';
      vGhost(1, 1, true, vHouseImg('smith'), [2, 2]); villageBuild(); if (!$('#vghost').hidden || $('.vgrid') || page.classList.contains('vbuild') || !page.isConnected) return 'Build mode left something behind';
      return !_vFireHeld || 'the hero at the fire still waits'; });
    await step('map village: the mood after an expedition (greeting once, feast, mourners, gone a week later)', async () => {
      const here = () => ({ greet: [..._vDoAt.keys()].filter(k => /^greet/.test(k)).length, feast: $$('.vfeast').length, big: !!$('.vgfire.feast'), mourn: $$('.vmourn').length });
      const want = { won: [3, 0, false, 0], boss: [5, 6, true, 0], death: [2, 0, false, 2], lost: [0, 0, false, 2] };
      for (const k of Object.keys(want)) {
        await DEV.toVillage({ mood: k }); const h = here(), got = [h.greet, h.feast, h.big, h.mourn].join(); if (got !== want[k].join()) return `${k}: ${got}, not ${want[k]}`;
        _vPage = null; render(); if (here().greet) return k + ': greeted twice'; if (here().feast !== want[k][1]) return k + ': the feast is gone after a reload';
        G.week++; render(); const l = here(); if (l.feast || l.big || l.mourn) return k + ': still the same mood a week later'; }
      await DEV.toVillage({ mood: 'boss' }); G.village.houses = {}; _vPage = null; render(); if ($$('.vfeast').length) return 'a feast where nobody lives';
      await DEV.toSummary({}); return (G.homecoming && G.homecoming.week === G.week) || 'the end of an expedition is not remembered: ' + JSON.stringify(G.homecoming);
    });
    await step('map village: the land by the road (each region its own, only where the party has been, clear of camps and places) and the camps', async () => {
      const key = d => [d.n, d.x.toFixed(2), d.y.toFixed(2)].join(), forest = () => vForestTrees(villageGeo()).map(t => t.x.toFixed(2) + t.y.toFixed(2));
      for (const box of [[1280, 800], [390, 844]]) {
        await DEV.toVillage({ best: '3' }); UI.vBox = box; _vPage = null; render(); const tag = box[0] > 1000 ? 'desktop: ' : 'portrait: ';
        if (vLandItems(villageGeo()).length) return tag + 'the woods show before they are walked';
        const woods = forest(); let seen = /** @type {string[]} */([]);
        for (const best of [4, 7, 13, 24]) {
          G.path.best = best; const geo = villageGeo(), items = vLandItems(geo), now = new Set(items.map(key));
          if (items.some(d => vUV(geo, d.x, d.y)[0] > vCampU(best))) return `${tag}best ${best}: land past the furthest camp`;
          if (seen.some(k => !now.has(k))) return `${tag}best ${best}: the land behind the party changed`;
          const off = d => { const [u, v] = vUV(geo, d.x, d.y); return Math.abs(v - VMID - vRoadWave(u)); };
          const near = items.find(d => off(d) < .42 || geo.camps.some(c => Math.hypot(c.x - d.x, c.y - d.y) < .7));
          if (near) return `${tag}best ${best}: ${near.n} on the road or in a camp`;
          const inside = items.find(d => vLocSpots(geo.portrait).some(p => Math.abs(p[0] - d.x) < 1.2 && Math.abs(p[1] - d.y) < 1.4));
          if (inside) return `${tag}best ${best}: ${inside.n} on a location`;
          seen = [...now];
        }
        const names = seen.map(k => k.split(',')[0]), lost = ['hut', 'pool', 'crag', 'chapel', 'cliff', 'column'].find(n => !names.includes(n));
        if (lost) return tag + 'a region without its landmark: ' + lost;
        const twice = names.find((n, i) => !['pool', 'dead', 'grave'].includes(n) && names.indexOf(n) !== i);
        if (twice || names.length > 16) return `${tag}too busy: ${names.length} things, twice: ${twice}`;
        const g = villageGeo(), minor = vRoadSideItems(g), per = minor.length / (g.uEnd / V_CAMPGAP);
        if (per < .8 || per > 2.2) return `${tag}too calm or too busy: ${per.toFixed(1)} minor things a stretch`;
        const lie = minor.find(d => { const x = d.x + (d.t === 'fence' ? .5 : 0), y = d.y + (d.t === 'fence' ? .5 : 0), [u, v] = vUV(g, x, y);
          return Math.abs(v - VMID - vRoadWave(u)) < .9 || g.camps.some(c => Math.hypot(c.x - x, c.y - y) < 1.2); });
        if (lie) return `${tag}a ${lie.t} on the road or in a camp`;
        const trees = new Set(forest()); if (woods.some(t => !trees.has(t))) return tag + 'the forest changed as the land was walked';
        G.path.best = 6; render(); const src = $$('.vcamp .vcamp-art').map(e => e.getAttribute('src').replace('-cold', ''));
        if (src.some((s, i) => i && s === src[i - 1])) return tag + 'two camps alike side by side';
        const last = $$('.vcamp-in.last, .vcamp-watch, .vcamp-flag').map(e => e.closest('.vcamp').dataset.a1).join();
        if (last !== '6,6,6') return `${tag}the liveliest camp: ${last}`;
        if ($$('.vcamp-in.low').length !== 4 || $$('.vcamp.dim .vcamp-fire').length) return tag + 'the fires do not follow the party';
      }
      UI.vBox = null; return true;
    });
    await step('map village: what is static and what changes with the week (never the same two weeks running, on free ground, the scarecrow nearer each week)', async () => {
      await DEV.toVillage({}); const H = villageHouses(), P = villagePaths(H, false), deco = () => villageDecor(H, false, villageRichness(), 'wide'), was = JSON.stringify(deco().items);
      const plans = Array.from({ length: 60 }, (_, i) => villageWeekPlan(i + 2)), seen = new Set(plans.flat().map(n => n.split(':')[0]));
      const none = [...VWEEK_TALES.map(t => String(t[0])), ...VWEEK_ONCE].find(n => !seen.has(n)); if (none) return none + ' never comes';
      const same = plans.findIndex((p, i) => !p.length || p.length > 2 || (i && p.some(n => plans[i - 1].includes(n)))); if (same >= 0) return `week ${same + 2}: ${plans[same - 1]} > ${plans[same]}`;
      G.week = 30; if (JSON.stringify(deco().items) !== was) return 'the static things change with the week';
      const dist = d => Math.min(...Object.keys(H).map(id => Math.hypot(H[id][0] + vSize(id)[0] / 2 - d.x, H[id][1] + vSize(id)[1] / 2 - d.y))), D = deco(), crow = /** @type {number[]} */([]);
      const all = VWEEK_TALES.flatMap(([n, l]) => Array.from({ length: +l }, (_, i) => n + ':' + (i + 1))).concat(VWEEK_ONCE, 'earth', 'stakes', 'ash');
      try {
        for (const n of all) { _vWeekForce = [n]; for (const up of [false, true]) { const it = villageWeekItems(H, D, up); if (!it.length) return n + ' is not there';
          const bad = it.find(d => !d.flat && !['stakes', 'crows'].includes(d.n) && [P.occ, P.cells].some(s => s.has(Math.floor(d.x) + ',' + Math.floor(d.y)))); if (bad) return n + ' on a house or a lane';
          if (!up && n.startsWith('scarecrow')) crow.push(dist(it[0])); } }
        if (crow.some((d, i) => i && d >= crow[i - 1])) return 'the scarecrow does not come nearer: ' + crow.map(d => d.toFixed(1));
        const key = villageTerrainKey(villageGeo()); _vWeekForce = ['crows']; if (villageTerrainKey(villageGeo()) === key) return 'a new week does not repaint the ground';
      } finally { _vWeekForce = null; }
      for (const [mood, gate, what] of [['death', 1, 'earth'], ['boss', 1, ''], ['won', 0, ''], ['lost', 1, 'stakes']]) { await DEV.toVillage({ mood });
        if ($$('.vgate-dress').length !== gate) return mood + ': the gate'; if (what && !villageWeekPlan().includes(String(what))) return `${mood}: no ${what}`; }
      await DEV.toVillage({ mood: 'boss' }); G.week++; return villageWeekPlan().includes('ash') || 'no ash after the great fire';
    });
    await step('map village: the danger past the gate (cold camps, eyes only in the gaps past Camp 1, small wolves where nobody has been, crosses painted into the ground)', async () => {
      for (const box of [[1280, 800], [390, 844]]) {
        await DEV.toVillage({ best: '5', estate: '1', fell: '3.4,3.4,estate,summit' }); UI.vBox = box; _vPage = null; render();
        const geo = villageGeo(), m = $('#vmap'), dark = vGaps(geo), tag = geo.portrait ? 'portrait: ' : 'desktop: ';
        const cold = $$('.vcamp').filter(e => /-cold/.test(e.querySelector('img').getAttribute('src'))).map(e => e.dataset.a1).join();
        if (cold !== '6,7') return tag + 'cold camps ' + cold;
        const f = $$('.vfell').map(e => e.getBoundingClientRect()); // the summit is not on the map yet
        if (f.length !== 3 || f.some((a, i) => f.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 6))) return `${tag}${f.length} crosses, or one on another`;
        const plates = $$('#vworld .vl').map(e => e.getBoundingClientRect());
        if (f.some(a => plates.some(b => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top))) return tag + 'a cross behind a plate';
        const near = Array.from({ length: 800 }, () => vEyesSpot(geo, dark)).filter(Boolean);
        if (near.some(p => vUV(geo, p[0], p[1])[0] < vCampU(1))) return tag + 'eyes by the gate';
        m.scrollLeft = m.scrollTop = 1e5; const far = Array.from({ length: 800 }, () => vEyesSpot(geo, dark)).filter(Boolean);
        if (far.length < 60 || far.length <= near.length * 1.5) return `${tag}eyes do not grow with the road: ${near.length}, ${far.length}`;
        if (far.some(p => dark(p[0], p[1]) !== 'gap')) return tag + 'eyes on a tree or on open snow';
        for (let i = 0; i < 12; i++) vEyesOpen(geo, far[i]);
        const n = $$('.veyes').length; if (!n || n > VWILD.most) return tag + n + ' pairs of eyes';
        const e = $('.veyes'); e.getAnimations().forEach(a => a.finish()); await sleep(80); if (e.isConnected) return tag + 'closed eyes stay on the page';
        if (!/3\.4/.test(villageTerrainKey(geo))) return tag + 'a new cross does not repaint the ground';
        if (!villageWolves(geo, _vWalkGen, 3)) return tag + 'no wolves past the furthest camp';
        const wolf = $('.vwolf').getBoundingClientRect(), man = geo.cs * .4 * 56 / 38; if (wolf.height > man * .75 || wolf.width > geo.cs * .62) return `${tag}a wolf of ${wolf.width | 0}x${wolf.height | 0}`;
      }
      UI.vBox = null; await toExterior({}); EXP.depth = 0; if (Math.floor(+fellAt()) !== 0) return 'fell at the village edge: ' + fellAt();
      EXP.depth = campDepthOf(2) + 1; const at = +fellAt(); if (!(at > 2 && at < 3)) return 'fell past Camp 2: ' + at;
      await toCombat({ mission: 'short' }); await killHero(EXP.combat.heroes[0], 'a test');
      const last = G.graveyard[G.graveyard.length - 1]; return last.at === 'estate' || 'fell in the Estate: ' + last.at;
    });
    await step('a hero treated or at prayer: map label, page, roster, Embark and figure all say where, until next week', async () => {
      await DEV.toVillage({ freeze: '1' }); G.gold = 9000; G.reliefUsed = { tavern: 0, abbey: 0, sanitarium: 0 };
      while (G.roster.length < 7) G.roster.push(newHero('witch', 0));
      G.roster.forEach(h => { h.stress = 0; h.quirks = []; h.affliction = null; }); const [a, b, c] = G.roster;
      a.stress = 90; relief(a.id, 'abbey'); b.quirks = [QUIRKS_NEG[0].n]; treatQuirk(b.id, QUIRKS_NEG[0].n); c.stress = 30; relief(c.id, 'tavern'); render();
      const label = id => ($(`.vh[data-house="${id}"] .vl .rest`) || { textContent: '' }).textContent;
      if (!/1 resting/.test(label('abbey')) || !/1 resting/.test(label('sanitarium')) || label('tavern')) return `labels: ${['abbey', 'sanitarium', 'tavern'].map(label)}`;
      const at = villageWaiting(villageHouses()); if (at.abbey[0] !== a || at.sanitarium[0] !== b || at.tavern.length) return 'a figure stands by the wrong house';
      for (const id of ['abbey', 'sanitarium']) {
        UI.pgIdle = null; villageModal(id); const m = $('#modal-root .vmodal'), top = m.querySelector('.pg-list > .pg-here:first-child');
        if (!top || !top.textContent.includes((id === 'abbey' ? a : b).name) || $$('#modal-root .pg-here').length !== 1) return id + ': the page does not show who rests there';
        if (!/Nobody else/.test(m.textContent)) return id + ': ' + m.textContent.slice(0, 200);
      }
      villageModal('tavern'); const drank = $$('#modal-root .pg-here.had'); // 5 stress left: calm, yet not filed under the calm ones
      if (drank.length !== 1 || !drank[0].textContent.includes(c.name) || !/Had a drink\s*Ready to march/.test(drank[0].textContent)) return 'the Tavern hides who had a drink';
      c.restAt = 'abbey'; c.resting = true; villageModal('tavern'); const then = $('#modal-root .pg-here').textContent; c.resting = false; c.restAt = null;
      if (!/At the Abbey/.test(then) || /Ready to march/.test(then)) return 'a hero gone to the Abbey after the drink reads as ready: ' + then;
      villageRoster(true); const list = $('.ros-list').textContent; if (!/At the Abbey/.test(list) || !/At the Sanitarium/.test(list)) return 'the roster does not say where';
      G.roster = G.roster.slice(0, 5); G.coach = []; gotoEmbark(); const em = $('#modal-root .vembark').textContent; closeModal();
      if (!/2 heroes are resting and back next week/.test(em)) return 'Embark does not say who comes back';
      const old = b.restAt; b.restAt = undefined; if (restWord(b) !== 'Resting') return 'an old save has no word'; b.restAt = old;
      passWeek(); render(); return (!a.resting && !a.restAt && !b.restAt && !label('abbey') && !label('sanitarium')) || 'still resting after the week';
    });
    await step('map village: sprites decode & pieces/labels/HUD stay non-overlapping across viewports', async () => {
      await DEV.toVillage({ best: '5', estate: '1', up: '2', freeze: '1', rest: 'abbey,abbey,sanitarium,sanitarium' }); // labels at their tallest
      if (!$('.vh[data-house="sanitarium"] .vl small + .rest')) return 'no label with both lines';
      const badImg = $$('#vworld img').find(im => !im.complete || im.naturalWidth <= 0);
      if (badImg) return 'broken village sprite: ' + badImg.getAttribute('src');
      const hit = (a, b, pad = 0) => a.left + pad < b.right - pad && a.right - pad > b.left + pad && a.top + pad < b.bottom - pad && a.bottom - pad > b.top + pad;
      const checkBoxes = (tag) => {
        const w = $('#vworld').getBoundingClientRect(), pieces = $$('#vworld .vh, #vworld .vgate, #vworld .vcamp, #vworld .vloc');
        for (const el of pieces) {
          const r = el.getBoundingClientRect();
          if (r.width < 16 || r.height < 16) return `${tag}: tiny piece ${el.className}`;
          if (r.left < w.left - 2 || r.top < w.top - 2 || r.right > w.right + 2 || r.bottom > w.bottom + 2)
            return `${tag}: piece outside #vworld (${el.className})`;
        }
        const labels = pieces.map(el => el.querySelector('.vl')).filter(Boolean);
        for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
          if (hit(labels[i].getBoundingClientRect(), labels[j].getBoundingClientRect(), 1))
            return `${tag}: overlapping labels "${labels[i].textContent}" & "${labels[j].textContent}"`;
        }
        if (tag === 'portrait') for (const el of $$('#vworld .vh')) { // the plate hangs on the foot of the picture; people in the lane pass in front of it
          const a = el.querySelector('img').getBoundingClientRect(), lb = el.querySelector('.vl'), l = lb.getBoundingClientRect(), id = el.dataset.house;
          if (a.bottom - l.top > a.height * .3) return `${tag}: plate covers the picture of ${id}`;
          const at = [villageHouses()[id][0] + 1 + VMARGIN, villageHouses()[id][1] + vSize(id)[1] + .5 + VMARGIN], z = +getComputedStyle(lb).zIndex;
          const low = el.matches('.vlow'), walk = villageWalkFrames(villageGeo(), [at, [at[0] + .1, at[1]]], 1, [0, 0]).rows[0][1];
          if (low ? z !== 40 : z > walk) return `${tag}: the plate of ${id} on layer ${z}, people on ${walk}${low ? ', a house right below' : ''}`;
        }
        const st = $('#vstage').getBoundingClientRect();
        const dock = $('#vdock').getBoundingClientRect(), cells = $$('#vdock .pouch').filter(el => el.offsetWidth > 0 && getComputedStyle(el).visibility !== 'hidden').map(el => el.getBoundingClientRect());
        if (dock.top < st.bottom - 1 || cells.some((c, i) => c.width < 40 || c.left < dock.left - 1 || c.right > dock.right + 1 || (i && c.left < cells[i - 1].right - 1)))
          return `${tag}: bottom bar over the map or its cells collide`;
        const hud = $$('.vhud > *').filter(el => getComputedStyle(el).display !== 'none' && el.offsetWidth > 0);
        for (const el of hud) {
          const r = el.getBoundingClientRect();
          if (r.left < st.left - 2 || r.top < st.top - 2 || r.right > st.right + 2 || r.bottom > st.bottom + 4)
            return `${tag}: HUD clipped (${el.className})`;
        }
        for (let i = 0; i < hud.length; i++) for (let j = i + 1; j < hud.length; j++) {
          if (hit(hud[i].getBoundingClientRect(), hud[j].getBoundingClientRect(), 1))
            return `${tag}: HUD overlap (${hud[i].className} vs ${hud[j].className})`;
        }
        return '';
      };
      for (const [tag, w, h, build] of [['desktop', 1280, 800, false], ['desktop-build', 1280, 800, true], ['portrait', 390, 844, false], ['portrait-build', 390, 844, true], ['short-wide', 800, 370, false]]) {
        UI.vBuild = /** @type {boolean} */ (build); UI.vTray = false;
        UI.vBox = /** @type {number[]} */ ([w, h]); renderVillage();
        const err = checkBoxes(String(tag));
        if (err) { UI.vBox = null; UI.vBuild = false; return err; }
      }
      // early in a campaign the world still fills the stage to its far edge; a stage lower than the village drags down to its last row
      const b0 = G.path.best; let bad = ''; G.path.best = 0;
      for (const [w, h] of [[668, 273], [844, 300], [844, 390], [1920, 900], [390, 1100]]) {
        UI.vBox = [w, h]; UI.vScroll = null; renderVillage();
        const box = $('#vstage').getBoundingClientRect(), m = $('#vmap'), wr = $('#vworld').getBoundingClientRect();
        const gap = Math.max(box.right - wr.right, box.bottom - wr.bottom);
        if ($('.village').classList.contains('vlow')) m.scrollTop = 9999;
        const last = Math.max(...$$('#vworld .vh .vl').map(e => e.getBoundingClientRect().bottom));
        if (gap > 1) bad = `${w}x${h}: blank band of ${Math.round(gap)}px`;
        else if (w > h && last > box.bottom + 2) bad = `${w}x${h}: last row of houses out of reach`;
        if (bad) break;
      }
      // a Notice Board standing right beside Supplies, sideways: the plates slide apart instead of covering each other
      const v0 = G.village.houses, own0 = G.village.owned;
      G.village.houses = { coach: [0, 7], shop: [4, 7], board: [7, 8] }; G.village.owned = ['coach', 'shop', 'board'];
      UI.vBox = [810, 330]; renderVillage(); const pl = $$('#vworld .vl').map(e => e.getBoundingClientRect());
      if (!bad && pl.some((a, i) => pl.some((b, j) => j > i && hit(a, b, 1)))) bad = 'the plates of neighbouring houses overlap';
      if (!bad && pl.some(a => a.left < $('#vmap').getBoundingClientRect().left)) bad = 'a plate is cut by the edge of the map';
      G.village.houses = v0; G.village.owned = own0;
      G.path.best = b0; UI.vScroll = [0, 0]; UI.vBox = null; if (bad) return bad;
      // the plan tray on a short screen scrolls inside the map instead of running off its top
      UI.vBuild = true; UI.vTray = true; UI.vBox = [800, 345]; renderVillage();
      const st = $('#vstage').getBoundingClientRect(), tray = $('.vtray'), tr = tray.getBoundingClientRect();
      const cut = tr.top < st.top || tr.height < 80, stuck = tray.scrollHeight > tray.clientHeight + 2 && getComputedStyle(tray).overflowY !== 'auto';
      UI.vBox = null; UI.vBuild = false; UI.vTray = false; render();
      if (cut || stuck) return `short-wide: plan tray ${cut ? 'cut off' : 'does not scroll'} (${Math.round(tr.top - st.top)}, ${Math.round(tr.height)})`;
      return true;
    });
  }

  Object.assign(DEV, { autoPlay, calmWays, smoke });
})(window.DEV);
