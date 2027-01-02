/* The Hollow Estate: locations, quests, saves & responsive control regressions (run inside smoke()).
   Verifies estate discovery/quests, save recovery, target cycling, Escape isolation, Supplies and portrait scaling. */
'use strict';
(function (DEV) {
  const { sleep, waitFor, pageErrors, toHub, toVillage, prisonState, toExplore, toCombat, toExterior } = DEV;

  /** What is wrong with the summary of a rescue on the screen, or ''. */
  function rescueSummaryBad() {
    const box = $('#summary .sum-full'), said = box.textContent, r = q => box.querySelector(q).getBoundingClientRect(), b = r('.sum-freed'), w = r('.fr-who');
    if (box.querySelectorAll('.sum-mate').length !== partyHeroes().length) return 'the summary lacks one of the party';
    if (box.querySelectorAll('.sum-pay>div').length < 3 || /First clear/.test(said.replace($('#summary .sum-details').textContent, ''))) return 'the pay is not in columns, once';
    if (box.scrollWidth > box.clientWidth + 1 || w.right > b.right + 1 || w.bottom > b.bottom + 1) return 'the words run out of the picture or the window';
    const d = $('#summary .sum-details'); if (!d.hidden) return 'the small print is not folded'; $('#summary .sum-more').click();
    return d.hidden || !/explored/.test(d.textContent) || !/Returned to the Supplies/.test(d.textContent) ? 'Details does not open' : '';
  }

  async function smokeLocationsAndQuests(step, embarkOffer) {
    await step('locations: new game: of all places only a rumour of the toll gaol shows, on the map and in embark', async () => {
      await toHub({}); if (G.locations.estate !== 'hidden') return 'estate not hidden: ' + JSON.stringify(G.locations);
      const seen = $$('.vloc'); if (seen.length !== 1 || !seen[0].matches('.rumour[data-a1="toll"]')) return 'the map shows ' + seen.map(e => e.dataset.a1);
      const gate = $('.vgate'); if (!gate) return 'no Road Gate'; gate.click(); await sleep(40);
      if (!$('#modal-root .vembark')) return 'Road Gate did not open embark';
      if (!/cannot pay the mountain toll/.test($('#modal-root').innerHTML) || !$('.dest-unknown')) return 'no rumour card in embark';
      if ($('[data-act="pickDest"][data-a1="estate"]')) return 'estate offered before discovery';
      const ids = embarkOffer();
      return (ids === 'exterior' && UI.mission === 'exterior') || 'embark lists ' + ids;
    });
    await step('locations: reaching the estate camp discovers the estate, its sign stays there, embark lists its missions', async () => {
      await toExterior({ camp: String(TUNE.exterior.estateCamp) }); await sleep(250); const s = scene();
      if (G.locations.estate !== 'discovered') return 'not discovered on arrival';
      if (JSON.parse(localStorage.getItem(SAVE_KEY)).locations.estate !== 'discovered') return 'not saved';
      if (!s.doors.some(x => String(x.id) === 'loc:estate')) return 'no sign at the estate camp: ' + s.doors.map(x => x.id);
      finishExpedition(true); await sleep(200); UI.screen = 'hub'; gotoEmbark(); await sleep(60);
      const ids = embarkOffer();
      return (ids === 'short,gather,exterior' && G.quests.revealed.join() === 'short,gather')
        || 'embark lists ' + ids + ' / ' + G.quests.revealed;
    });
    await step('quests: discovery posts exactly 2; the board shows them NEW once, then they count as read', async () => {
      await toHub({ estate: 1 }); UI.vBoardOpen = false; villageToggleBoard(); const h = () => ($('#vboard-panel') || {}).innerHTML || '';
      if (G.quests.revealed.join() !== 'short,gather') return 'revealed ' + G.quests.revealed;
      if ((h().match(/class="nb-new"/g) || []).length !== 2 || !/Next notice after 2 more/.test(h())) return 'board lacks NEW markers / countdown';
      if (unseenQuests().length || /new|!/.test(villageSub('board').t)) return 'opening the board did not mark notices read';
      if ((h().match(/data-act="embarkQuest"/g) || []).length !== 2) return 'no Embark button per notice';
      villageToggleBoard(); villageToggleBoard(); if (/class="nb-new"/.test(h())) return 'NEW still shown on reopening';
      embarkQuest('gather'); await sleep(40);
      return (!!$('#modal-root .vembark') && UI.mission === 'gather' && !UI.vBoardOpen) || 'Embark picked ' + UI.mission;
    });
    await step('quests: every 2 finished expeditions post one (medium, long); boss needs all + 3 estate missions', async () => {
      await toHub({ estate: 1 }); const rev = () => G.quests.revealed.join();
      questExpeditionDone(false); if (rev() !== 'short,gather') return 'revealed after 1: ' + rev();
      questExpeditionDone(false); if (rev() !== 'short,gather,medium') return 'after 2: ' + rev();
      gotoEmbark(); await sleep(40);
      const ids = embarkOffer(); if (ids !== 'short,gather,medium,exterior') return 'embark lists ' + ids;
      questExpeditionDone(false); questExpeditionDone(false); if (rev() !== 'short,gather,medium,long') return 'after 4: ' + rev();
      if (G.bossUnlocked || G.quests.estateDone !== 0) return 'boss open without estate missions';
      questExpeditionDone(true); questExpeditionDone(true); if (G.bossUnlocked) return 'boss open at 2 estate missions';
      const out = questExpeditionDone(true);
      if (!G.bossUnlocked || !out.includes('Dismiss the Steward')) return 'boss not opened at 3: ' + out;
      return questRevealed('boss') || 'boss not posted';
    });
    await step('quests: summary announces a newly posted quest; old saves load; unknown ids dropped', async () => {
      await toHub({ estate: 1 }); G.quests.sinceReveal = 1; gotoEmbark(); UI.mission = 'short'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      finishExpedition(true); await sleep(200);
      if (!/New quest posted: The Servants/.test($('#summary').innerHTML)) return 'no announcement';
      const old = JSON.parse(JSON.stringify(G)); old.quests = undefined; old.bossUnlocked = true;
      const g = normalizeSave(old);
      if (g.quests.revealed.join() !== 'short,gather' || g.bossUnlocked) return 'old save: ' + JSON.stringify(g.quests);
      return defaultQuests({ revealed: ['x', 'long'], sinceReveal: -3 }).revealed.join() === 'long' || 'unknown id kept';
    });
    await step('locations: the sign stands at the estate camp only, on every visit', async () => {
      const sign = () => scene().doors.some(x => String(x.id) === 'loc:estate');
      const at = TUNE.exterior.estateCamp; await toExterior({ start: String(at) }); await sleep(150);
      if (!sign() || G.locations.estate !== 'discovered') return 'none setting out from camp ' + at;
      for (const c of [at - 1, at + 1]) { await toExterior({ start: String(c), estate: 1 }); await sleep(150); if (sign()) return 'a sign at camp ' + c; }
      return true;
    });
    await step('endless scaling: one step per camp, larger groups deeper, lower camps easier', async () => {
      await toExterior({}); const hp = d => { EXP.foeDepth = d; return makeEnemyUnit('ghoul', 0, 1).maxHp; };
      // camp gaps are rolled per run (5-8), so compare camp levels, not fixed depths: level 0 (x1.0) vs Camp 10 (x2.4)
      const lo = [1, 2, 3, 4, 5].map(() => hp(1)).reduce((a, b) => a + b);
      const hi = [1, 2, 3, 4, 5].map(() => hp(campDepthOf(10))).reduce((a, b) => a + b);
      if (!(hi > lo * 2)) return 'hp does not scale: ' + lo + ' vs ' + hi;
      if (!(extScale(80).dmg > extScale(10).dmg && extScale(10).dmg > extScale(1).dmg)) return 'dmg not monotonic';
      const c3 = campDepthOf(3), c4 = campDepthOf(4);
      if (extScale(c3).hp !== extScale(c4 - 1).hp || !(extScale(c4).hp > extScale(c4 - 1).hp)) return 'strength must step once per camp';
      const sz = (d, th) => {
        EXP.foeDepth = d;
        return Math.max(...Array.from({ length: 30 }, () => enemyComposition({ type: 'battle', threat: th }).length));
      };
      if (sz(1, 1) > 2 || sz(1, 2) > 3 || sz(25, 2) < 4) return 'group sizes: ' + [sz(1, 1), sz(1, 2), sz(25, 2)];
      EXP.foeDepth = 25; const all = new Set();
      for (let i = 0; i < 80; i++) enemyComposition({ type: 'battle', threat: 3 }).forEach(k => all.add(k));
      return (all.has('widow') && !all.has('steward')) || 'deep pool lacks widows: ' + [...all];
    });

    await step('locations: foe and reward scale stay at the location\'s own camp; the Endless Path keeps its own scale', async () => {
      await toHub({ estate: 1 }); const M = id => MISSIONS.find(m => m.id === id), at = (b, id) => { G.path.best = b; return missionScale(M(id)); };
      const lo = at(0, 'short'), hi = at(20, 'short');
      if (lo.camp !== TUNE.exterior.estateCamp + 1 || hi.camp !== lo.camp) return 'effective camps ' + lo.camp + '/' + hi.camp;
      const e = TUNE.exterior.estateCamp; if (at(5, 'medium').camp !== e + 3 || at(5, 'long').camp !== e + 5 || at(5, 'boss').camp !== e + 4) return 'offsets are off';
      if (JSON.stringify(hi) !== JSON.stringify(lo)) return 'the scale follows the best camp';
      if (!(at(0, 'long').hp > lo.hp)) return 'a longer mission is not harder';
      G.path.best = 0; const r0 = missionReward(M('short')); G.path.best = 20;
      if (missionReward(M('short')) !== r0) return 'reward follows the best camp';
      if (missionScale(M('exterior'))) return 'the Endless Path got a location scale';
      gotoEmbark(); await sleep(40); UI.mission = 'short'; render(); await sleep(40);
      return FIT_LABELS.includes($('#modal-root .mission-card .mc-fit')?.textContent.trim()) || 'the mission card does not say how hard it is';
    });
    await step('locations: a scaled estate fight and the Steward, at a high best camp too', async () => {
      await toCombat({ enemies: 'ghoul,ghoul,ghoul', best: '20', mission: 'long' }); const hp = EXP.combat.enemies[0].maxHp;
      if (!(EXP.locScale && EXP.locScale.camp === TUNE.exterior.estateCamp + 5) || hp < ENEMIES.ghoul.hp * 2.2) return 'ghoul hp ' + hp + ' scale ' + JSON.stringify(EXP.locScale);
      const dmg = unitStats(EXP.combat.enemies[0]).dmg[0]; if (dmg < ENEMIES.ghoul.dmg[0] * 1.5) return 'ghoul dmg not scaled ' + dmg;
      await toCombat({ enemies: 'steward,servant,doll,widow', best: '20', mission: 'boss' });
      const st = EXP.combat.enemies[0], base = ENEMIES.steward.hp;
      return (st.maxHp > base * 1.4 && st.maxHp < base * 4 && room_ok()) || 'steward hp ' + st.maxHp + ' vs ' + base;
      function room_ok() { return EXP.locScale.camp === TUNE.exterior.estateCamp + 4; }
    });
    await step('locations: the first clear pays heirlooms once; repeats pay gold only; the boss adds its trinket', async () => {
      await toHub({ estate: 1 }); gotoEmbark(); UI.mission = 'short'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      if (!/First clear: <span class="crest">\+2 <span class="gem crest"/.test(questClearHTML(MISSIONS[0]))) return 'no first-clear line';
      const c0 = G.crests; finishExpedition(true); await sleep(150);
      if (G.crests !== c0 + 2 || !G.quests.cleared.includes('short') || !/First clear: \+2/.test($('#summary').textContent) || !$('#summary .sum-details .gem.crest')) return 'first clear missing';
      gotoEmbark(); UI.mission = 'short'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      const c1 = G.crests; finishExpedition(true); await sleep(150);
      if (G.crests !== c1 || /First clear|Repeat bonus/.test($('#summary').innerHTML)) return 'a repeat of the short mission paid heirlooms again';
      const b0 = G.busts, c2 = G.crests; await toHub({ estate: 1 }); G.bossUnlocked = true; questRevealed('boss') || G.quests.revealed.push('boss');
      gotoEmbark(); UI.mission = 'boss'; applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      const cb = G.crests, bb = G.busts, boss = async () => { // XP the first hero takes home from a won boss quest
        const h = heroById(EXP.party[0]), x0 = h.xp, cu = catchUpXp(mission(), h.level, true, 1); finishExpedition(true); await sleep(150); return h.xp - x0 - cu; };
      const T = TUNE.expedition, x1 = await boss(); if (x1 !== T.xpWin + T.xpBoss) return 'XP of the first boss win: ' + x1;
      const first1 = $('#summary').textContent.split(TRINKETS.find(t => t.id === 't11').n).length - 1;
      const cb1 = G.crests - cb, bb1 = G.busts - bb; UI.screen = 'hub'; gotoEmbark(); UI.mission = 'boss'; startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !EXP.over && !scene().busy, 10000); hideGuide();
      if (first1 !== 1) return 'the boss trinket is named ' + first1 + ' times';
      const x2 = await boss(); if (x2 !== T.xpWin) return 'XP of a rematch: ' + x2;
      return (cb1 === 3 && bb1 === 3 && G.trinkets.includes('t11') && b0 >= 0 && c2 >= 0) || 'boss first clear: ' + [cb1, bb1, G.trinkets];
    });
    await step('locations: repeating the medium and long missions pays one heirloom, the first clear pays its own', async () => {
      await toHub({ estate: 1 }); G.quests.revealed.push('medium', 'long'); const run = async id => {
        gotoEmbark(); UI.mission = id; applySuggestedProv(); startExpedition();
        await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide(); UI.screen = 'expedition';
        const c = G.crests, b = G.busts; finishExpedition(true); await sleep(150); UI.screen = 'hub'; return [G.crests - c, G.busts - b];
      };
      const a = await run('medium'), b = await run('medium'), c = await run('long'), d = await run('long');
      return (a[0] === 2 && b[0] === 1 && b[1] === 0 && c[1] === 2 && d[1] === 1 && d[0] === 0 && /Repeat bonus/.test($('#summary').innerHTML))
        || 'heirlooms ' + JSON.stringify([a, b, c, d]);
    });
    await step('locations: heroes below the advised level earn catch-up XP on a completed quest', async () => {
      await toHub({ estate: 1 }); gotoEmbark(); UI.mission = 'long'; G.quests.revealed.push('long'); applySuggestedProv(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      if (!/below the advised Level 3/.test((levelWarnText(mission(), UI.party.filter(Boolean)) || {}).long || '')) return 'no embark level warning';
      EXP.winXp = 2.4; const id = EXP.party[0], x0 = heroById(id).xp; finishExpedition(true); await sleep(150);
      const gain = heroById(id).xp - x0;
      return gain === expeditionXp(true) + TUNE.quests.catchUpXp || 'xp gain ' + gain + ', catchUp ' + catchUpXp(MISSIONS.find(m => m.id === 'long'), 0, true, gain);
    });
    await step('road: a hero 2+ levels below the best learns from the veterans (+1 XP once), nobody else does', async () => {
      await toHub({}); const road = MISSIONS.find(m => m.mode === 'exterior'), long = MISSIONS.find(m => m.id === 'long');
      G.roster.forEach((h, i) => { h.level = i ? 1 : 3; }); const pay = (m, l, won, xp) => catchUpXp(m, l, won, xp);
      if (pay(road, 1, true, 2) !== 1 || pay(road, 1, false, 2) !== 1) return 'a laggard learned nothing on the road';
      if (pay(road, 2, true, 2) || pay(road, 3, true, 2) || pay(road, 1, false, 0)) return 'paid to a hero one level down, to the best, or for an empty trip';
      if (pay(long, 1, true, 2) !== 1) return 'paid twice, or not at all, in a location';
      const late = G.roster[1], T = TUNE.expedition.xpLevels; late.xp = T[3]; heroDetail(late.id); // Level 4 earned, still raised to 2
      const told = /Learns from the veterans/.test($('#modal-root').textContent); late.xp = T[1];
      if (told || earnedLevel({ level: 1, xp: T[3] }) !== 3) return 'a level put off still learns from the veterans';
      heroDetail(G.roster[1].id); if (!/Learns from the veterans/.test($('#modal-root').textContent)) return 'the hero page does not say so';
      heroDetail(G.roster[0].id); return !/Learns from the veterans/.test($('#modal-root').textContent) || 'the best hero is told so too';
    });
    await step('locations: a boss takes the scale of his camp like every foe there, captors their share; Fit shows the real strength', async () => {
      await toHub({ estate: 1 }); const ids = G.roster.slice(0, 4).map(h => h.id), T = TUNE.locations;
      for (const [id, key] of [['boss', 'steward'], ['perkmistr', 'perkmistr'], ['krakonos', 'krakonos'], ['captive', 'widow'], ['coldkeep', 'widow']]) {
        const m = MISSIONS.find(x => x.id === id), s = missionScale(m), half = { hp: T.bossShare, dmg: T.bossShare };
        const b = m.objective === 'boss' ? { hp: 1, dmg: 1 } : T.captorsOwn[id] || half;
        EXP = /** @type {any} */ ({ mode: 'interior', missionId: id, tier: m.tier, locScale: s, party: ids });
        const f = foeScaleFor(ENEMIES[key]), mate = foeScaleFor(ENEMIES.servant), p = partyFit(m, ids); EXP = null;
        const want = foeSkilled({ hp: 1 + (s.hp - 1) * b.hp, dmg: 1 + (s.dmg - 1) * b.dmg }, s.camp);
        if (Math.abs(f.hp - want.hp) > 1e-9 || Math.abs(f.dmg - want.dmg) > 1e-9) return id + ' scale ' + JSON.stringify(f);
        if (mate.hp !== f.hp || mate.dmg !== f.dmg) return id + ': not the scale of those beside him';
        if (Math.abs(p.hp - f.hp) > 1e-9) return id + ': embark says ×' + p.hp + ', the fight has ×' + f.hp;
      }
      G.roster.slice(0, 4).forEach(h => Object.assign(h, { level: 5, xp: 9999, weapon: 7, armor: 7 })); // the best gear there is
      const word = id => partyFit(MISSIONS.find(x => x.id === id), ids).label, got = ['boss', 'perkmistr', 'krakonos'].map(word).join();
      return got === 'Comfortable,Fair,Hard' || 'the words for a fully equipped party: ' + got;
    });
    await step('dev menu: my village and heroes go to every level, and Undo brings the campaign back', async () => {
      const there = id => waitFor(() => UI.screen === 'expedition' && EXP && EXP.missionId === id && !scene().busy, 8000), camp = TUNE.exterior.summitCamp;
      await toHub({}); G.week = 4; G.gold = 777; G.roster[0].stress = 33; const names = G.roster.map(h => h.name).join(); save();
      for (const m of MISSIONS) {
        const l = missionLocation(m); devLevel('at', l ? l.id : 'road'); if (!devLevelsHTML().includes(`data-a1="${m.id}"`)) return 'no button for ' + m.id;
        devGo(m.id, l ? 0 : camp); if (!await there(m.id)) return m.id + ' never began';
        if (partyHeroes().map(h => h.name).join() !== names) return m.id + ': not my heroes, ' + partyHeroes().map(h => h.name);
        if (m.objective === 'captive' && !heroOf(m)) return m.id + ': nobody is held there';
        if (!l && EXP.startCamp !== camp) return 'the road starts at ' + EXP.startCamp;
        if (!EXP.prov.food || partyHeroes()[0].stress < 30) return m.id + ': no pack, or not my heroes as they are';
      }
      devUndo(); ACTIONS.confirmYes(); await sleep(100);
      if (UI.screen !== 'hub' || EXP || G.week !== 4 || G.gold !== 777 || G.locations.summit !== 'hidden' || G.path.best) return `not undone: ${UI.screen}, week ${G.week}, ${G.gold}g`;
      return !devKept() || 'the kept campaign was not cleared';
    });
    await step('dev menu: a rescue won before can be played again, "Strong enough" makes it fair, and a fight is no trap', async () => {
      await toHub({}); const m = MISSIONS.find(x => x.id === 'coldkeep'), q = G.quests; q.freed = [...HERO_QUEST_CLASSES]; q.cleared = ['coldkeep'];
      devLevel('team', 'fit'); try { devGo('coldkeep'); await waitFor(() => EXP && !scene().busy, 8000); } finally { devLevel('team', 'asis'); }
      if (!heroOf(m) || questCleared('coldkeep')) return 'nobody to free'; const f = partyFit(m, EXP.party); if (FIT_LABELS.indexOf(f.label) > 1) return 'still ' + f.label;
      devRoom('boss'); if (!await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000)) return 'no fight in the last cell';
      devOmen(); devGo('short'); if (!await waitFor(() => EXP && EXP.missionId === 'short' && !EXP.combat && !scene().busy, 8000)) return 'no way out of a fight';
      devObjective(); return EXP.objectiveDone || 'the objective is not done';
    });
    await step('dev menu: every button has its action, and the road serves people, finds and chosen foes', async () => {
      const dead = scr => { const d = document.createElement('div'); d.innerHTML = devTabs(scr).map(t => t[1]()).join('');
        return Array.from(d.querySelectorAll('[data-act="devDo"]'), b => /** @type {HTMLElement} */ (b).dataset.a1).filter(k => !DEV_ACTS[k])
          .concat(/undefined|\[object/.test(d.textContent) ? ['bad words'] : []).join(); };
      const road = async () => { devGo('exterior', 4); await waitFor(() => EXP && isExterior() && !scene().busy, 8000); };
      await toHub({}); let bad = dead('village') + dead('embark'); if (bad) return 'village: ' + bad;
      for (const k of Object.keys(VISITORS)) { devDo('visit_' + k); if (!visitNow()) return k + ' does not wait'; }
      devDo('findAll'); devDo('postAll'); if (LOCATIONS.some(l => !locationDiscovered(l.id) || !l.missions.every(questRevealed))) return 'not every quest is posted';
      ['book', 'best', 'site_lodge', 'job'].forEach(k => devDo(k)); if (!worksData().sites.lodge) return 'no lodge';
      for (const l of LOCATIONS) { devGo(l.missions[0]); await waitFor(() => EXP && !scene().busy, 8000); bad = dead('estate') + dead('combat'); if (bad) return l.id + ': ' + bad; }
      await road(); bad = dead('road'); if (bad) return 'road: ' + bad;
      for (const who of ['gambler', 'ferry']) { await devStop({ type: 'person', who }); const r = personHere(); if (!r || r.who !== who) return who + ' is not there'; speakPerson(); closeModal(); await road(); }
      await devStop({ type: 'curio', curio: EXT_CURIOS[2].key }); if (activeCurio() !== EXT_CURIOS[2]) return 'another find: ' + activeCurio().key; await road();
      devFoe(''); ['krakonos', 'wolf'].forEach(k => devFoe(k)); devFoesFight(); const on = await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000); devFoe('');
      return on && EXP.combat.enemies.map(e => e.key).sort().join() === 'krakonos,wolf' || 'not the chosen foes';
    });
    await step('locations: the seal window names the boss just beaten in any order, survives a turned phone, shows once', async () => {
      await toHub({ estate: 1 }); closeModal(); const turn = async () => { window.dispatchEvent(new Event('resize')); await sleep(120); };
      const title = () => { const e = $('#modal-root .vmodal[data-vh="seal"] h2'); return e ? e.textContent : ''; };
      const order = ['krakonos', 'boss', 'perkmistr'];
      for (const [i, id] of order.entries()) {
        G.quests.cleared.push('short', id); render(); const want = place(MISSIONS.find(m => m.id === id)).endTitle;
        if (title() !== want) return `after ${id}: "${title()}"`;
        if (!$('#modal-root .vmodal').textContent.includes(`Seal ${i + 1} of 3`)) return 'wrong seal count after ' + id;
        await turn(); if (title() !== want) return 'turning the phone closed the seal of ' + id;
        $('#modal-root .vmodal [data-act="closeModal"]').click(); await turn(); if (title()) return 'the seal came back after closing: ' + id;
      }
      G.campaignWon = true; render(); await turn(); const won = !!$('#modal-root .vmodal[data-vh="victory"]'); closeModal();
      return won || 'turning the phone closed the victory window';
    });
    await step('locations: the embark Fit line follows the party gear, not the best camp', async () => {
      await toHub({ estate: 1 }); const ids = G.roster.slice(0, 4).map(h => h.id), m = MISSIONS.find(x => x.id === 'long');
      G.roster.forEach(h => { h.weapon = 0; h.armor = 0; }); const a = partyFit(m, ids);
      G.roster.forEach(h => { h.weapon = 4; h.armor = 4; }); const b = partyFit(m, ids);
      G.path.best = 20; const c = partyFit(m, ids);
      return (a && b && c && b.ratio < a.ratio && c.ratio === b.ratio
        && partyFit(MISSIONS.find(x => x.id === 'exterior'), ids) === null) || 'fit ' + JSON.stringify([a, b, c]);
    });
    await step('locations: the word for a quest counts how long it is, the word of a boss only his fight', async () => {
      await toHub({ estate: 1 }); const ids = G.roster.slice(0, 4).map(h => h.id), of = id => MISSIONS.find(x => x.id === id);
      const m = of('short'), f = partyFit(m, ids), far = partyFit({ ...m, rooms: 13 }, ids), b = of('boss'), k = Math.sqrt(13 / m.rooms);
      if (Math.abs(far.ratio / f.ratio - k) > 1e-9) return 'a long quest reads like a short one: ' + [f.ratio, far.ratio];
      if (far.gear !== f.gear) return 'the length of a quest changed what its fights teach';
      return partyFit({ ...b, rooms: 13 }, ids).ratio === partyFit(b, ids).ratio || 'the way to a boss changed his word';
    });
    await step('road: every camp is harder and pays more, the same for every party; the embark ladder shows what the run pays', async () => {
      await toHub({ estate: 1 }); const hs = G.roster.slice(0, 4), ids = hs.map(h => h.id);
      const gear = g => hs.forEach(h => { h.weapon = h.armor = g; h.hp = maxHp(h); h.stress = 0; });
      for (const g of [0, 3, 6]) { gear(g);
        for (let c = 1; c <= 30; c++) if (!(roadFitAt(ids, c).ratio > roadFitAt(ids, c - 1).ratio)) return `gear ${g}: camp ${c} is not harder`; }
      gear(0); const weak = roadFitAt(ids, 10).ratio; gear(5); const strong = roadFitAt(ids, 10).ratio;
      hs.forEach(h => { h.hp = 1; }); const hurt = roadFitAt(ids, 10, true).ratio; gear(5);
      if (!(strong < weak && hurt > strong && roadFitAt([], 10) === null)) return 'fit ' + JSON.stringify({ weak, strong, hurt });
      G.path.best = 6; UI.party = ids.slice(); UI.startCamp = null; gotoEmbark(); UI.mission = 'exterior'; render(); await sleep(40);
      const pays = () => $$('#modal-root .ladder .ld-g').slice(1).map(e => e.textContent.trim()).join();
      const want = c => [1, 2, 3, 4, 5].map(k => gFmt(campPay(c + k))).join(); const rich = pays();
      if (rich !== want(6)) return 'the ladder from Camp 6 says ' + rich;
      gear(0); render(); await sleep(40); if (pays() !== rich) return 'the ladder pays by the party';
      $('#modal-root [data-act="stepStart"][data-a1="-1"]').click(); await sleep(40); const low = pays(), at = startCampChoice(); UI.startCamp = null;
      return (at === 5 && low === want(5)) || `one camp down: start ${at}, ${low}`;
    });
    await step('locations: fitNow (road signposts) gets harder as the party loses HP, gains stress or loses a hero', async () => {
      await toHub({ estate: 1 }); const ids = G.roster.slice(0, 4).map(h => h.id), s = extScaleAt(10);
      G.roster.forEach(h => { h.hp = maxHp(h); h.stress = 0; }); const a = fitNow(s, ids);
      G.roster.slice(0, 4).forEach(h => { h.hp = Math.round(maxHp(h) / 3); }); const b = fitNow(s, ids);
      G.roster.slice(0, 4).forEach(h => { h.stress = 90; }); const c = fitNow(s, ids), d = fitNow(s, ids.slice(0, 3));
      return (a && b && c && d && a.ratio === fitAgainst(s, G.roster.slice(0, 4)).ratio && b.ratio > a.ratio && c.ratio > b.ratio
        && d.ratio > c.ratio && FIT_LABELS.includes(d.label)) || 'fitNow ' + JSON.stringify([a, b, c, d].map(f => f && f.ratio));
    });
    await step('locations: Fit counts the line-up (front rank, ranks where skills work); XP counts gear and level only', async () => {
      await toHub({ estate: 1 }); const s = extScaleAt(5), four = cs => cs.map(c => newHero(c)), f = cs => fitAgainst(s, four(cs));
      const good = f(['knight', 'warden', 'hunter', 'cantor']), back = f(['cantor', 'hunter', 'warden', 'knight']), soft = f(['cantor', 'witch', 'witch', 'witch']);
      if (good.ratio !== good.gear || !good.front) return 'a party that stands well is marked down: ' + JSON.stringify(good);
      if (!(back.ratio > good.ratio && back.front)) return 'a party in the wrong order reads as easy: ' + JSON.stringify(back);
      if (!(soft.ratio > good.ratio * 1.25 && !soft.front)) return 'nobody for the front rank: ' + JSON.stringify(soft);
      if (![back, soft].every(x => x.gear === good.gear && fitLesson(x) === fitLesson(good))) return 'the line-up changes the XP';
      G.roster = four(['cantor', 'witch', 'witch', 'witch']); G.party = null; UI.party = G.roster.map(h => h.id); gotoEmbark();
      UI.party = G.roster.map(h => h.id); UI.mission = 'exterior'; render(); const t = $('#modal-root').textContent; closeModal();
      return t.includes('Nobody for the front rank') || 'the Road Gate does not say why';
    });
    await step('stagecoach: each upgrade lets more seasoned recruits arrive, never above the roster best - 1', async () => {
      await toHub({ estate: 1 }); G.roster.forEach(h => { h.level = 0; }); G.roster[0].level = 5; const lv = u => {
        G.upgrades.coach = u; const a = Array.from({ length: 60 }, () => arrivalLevel()); return [Math.min(...a), Math.max(...a)]; };
      const r = [0, 1, 2, 3].map(lv); G.roster[0].level = 2; const low = lv(3); G.upgrades.coach = 0;
      return (r[0][1] <= 1 && r[1][1] === 2 && r[2][1] === 3 && r[3][1] === 4 && r[3][0] === 3 && low[1] === 1)
        || 'arrivals ' + JSON.stringify({ r, low });
    });
    await step('XP: a won fight in a rescue teaches by the strength its foes really have', async () => {
      await toHub({ estate: 1 }); const hs = G.roster.slice(0, 4), ids = hs.map(h => h.id), T = TUNE.locations, bad = [];
      hs.forEach(h => { h.weapon = h.armor = 4; h.level = 3; h.hp = maxHp(h); });
      for (const id of captiveIds()) { const m = MISSIONS.find(x => x.id === id), s = missionScale(m), own = T.captorsOwn[id], sh = own || { hp: T.bossShare, dmg: T.bossShare };
        EXP = /** @type {any} */ ({ mode: 'interior', missionId: id, tier: m.tier, locScale: s, party: ids });
        const got = fightLesson(/** @type {any} */ ({ type: 'battle' })), foe = foeScaleFor(ENEMIES.servant), k = foeSkilled({ hp: 1, dmg: 1 }, s.camp); EXP = null;
        const hp = 1 + (s.hp - 1) * sh.hp, dmg = 1 + (s.dmg - 1) * sh.dmg, want = fitLesson(fitAgainst({ hp, dmg }, hs));
        if (Math.abs(got - want) > 1e-6 || Math.abs(foe.hp / k.hp - hp) > 1e-6 || Math.abs(foe.dmg / k.dmg - dmg) > 1e-6) bad.push(`${id}: XP x${got.toFixed(2)}, should be x${want.toFixed(2)}`); }
      return !bad.length || bad.join('; '); });
    await step('XP: an easy fight teaches the party less, a deeper one more; wounds do not count', async () => {
      await toHub({ estate: 1 }); const hs = G.roster.slice(0, 4), ids = hs.map(h => h.id), F = TUNE.locations.fit;
      const at = c => fitLesson(roadFitAt(ids, c));
      hs.forEach(h => { h.weapon = 0; h.armor = 0; h.level = 0; h.hp = maxHp(h); }); const weak = at(3);
      hs.forEach(h => { h.weapon = 6; h.armor = 6; h.level = 5; h.hp = maxHp(h); }); const strong = at(3), deep = at(20);
      G.path.best = 9; const tip = startTip(0, ids); hs.forEach(h => { h.hp = 1; }); const hurt = at(3);
      return (strong < weak && strong < deep && strong >= F.xpMin && hurt === strong && /few XP/.test(tip))
        || 'lesson ' + JSON.stringify({ weak, strong, deep, hurt, tip });
    });
    await step('locations: the Chained Guest frees a hero the stagecoach never brings before, once, and is off the board', async () => {
      await toHub({ estate: 1 }); const cls = 'harpooner';
      if (classAvailable(cls)) return 'class available before the quest';
      if (!HERO_QUEST_CLASSES.every(c => !classAvailable(c)) || Object.keys(CLASSES).filter(classAvailable).length !== 6) return 'not 6 starting classes';
      if (questRevealed('captive')) return 'captive posted too early';
      G.quests.revealed.push('captive'); assignCaptives(); if (!questRevealed('captive')) return 'nobody is held in a posted rescue';
      G.quests.captives.captive = cls; assignCaptives(); if (G.quests.captives.captive !== cls) return 'the prisoner was swapped';
      for (let i = 0; i < 40; i++) { G.coachWeek = -1; G.coach = []; refreshCoach(); if (G.coach.some(h => h.cls === cls)) return 'stagecoach brought the locked hero'; }
      const run = async () => {
        gotoEmbark(); UI.mission = 'captive'; applySuggestedProv(); startExpedition();
        await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      };
      await run();
      const mixes = new Set(); for (let i = 0; i < 30; i++) { const c = enemyComposition({ type: 'boss' });
        if (c.length !== 3 || new Set(c).size !== 3 || !c.every(k => ENEMIES[k])) return 'bad captors ' + c; mixes.add(c.join()); }
      if (mixes.size < 3) return 'captors are not random';
      if (!EXP.map.rooms.some(r => r.type === 'boss')) return 'no set-piece room';
      const n0 = G.roster.length; finishExpedition(true); await sleep(150);
      if (G.roster.length !== n0 + 1 || G.roster[n0].cls !== cls || !classAvailable(cls)) return 'the hero did not join';
      if (!/The prisoner is free/.test($('#summary').innerHTML) || !/Joins your heroes/.test($('#summary .sum-freed')?.innerHTML || '')) return 'summary lacks the rescue';
      if (questRevealed('captive') || !questCleared('captive')) return 'the rescue stayed open';
      for (let i = 0; i < 9; i++) questExpeditionDone('estate'); if (questRevealed('captive')) return 'The Chained Guest came back';
      await toCombat({ enemies: 'knight,revenant,widow', best: '20', mission: 'captive' });
      return (EXP.locScale.camp === TUNE.exterior.estateCamp + 2 && EXP.combat.enemies[0].maxHp > ENEMIES.knight.hp * 1.1) || 'captors not scaled: ' + JSON.stringify(EXP.locScale);
    });
    await step('prisons: six rescues hold six heroes, each place harder than the one before; an old save finds those it walked past', async () => {
      await toHub({ estate: 1 }); const ids = captiveIds(); if (ids.length !== HERO_QUEST_CLASSES.length) return ids.length + ' rescues';
      ids.forEach(prisonState); const held = Object.values(G.quests.captives); if (new Set(held).size !== 6 || held.length !== 6) return 'held: ' + held;
      const at = ids.map(id => locationCampFor(missionLocation(MISSIONS.find(m => m.id === id)), id)).sort((a, b) => a - b);
      if (new Set(at).size !== 6) return 'two rescues are equally hard: ' + at;
      const keys = Object.keys(PLACES.estate).filter(k => !(k in PLACES.prison)); if (keys.length) return 'the prison lacks words: ' + keys;
      const old = JSON.parse(JSON.stringify(G)); old.locations = { estate: 'discovered' }; old.quests = { revealed: ['short', 'captive'], freed: ['nun'], heroQuest: null }; old.path.best = 12;
      const g = normalizeSave(old), c = g.quests.captives;
      return (g.locations.toll === 'discovered' && g.locations.bridewell === 'discovered' && g.locations.keep === 'hidden' && c.tollgaol && c.bridewell && c.captive
        && !Object.values(c).includes('nun')) || 'old save: ' + JSON.stringify([g.locations, g.quests]);
    });
    await step('prisons: found at its camp, won once, then the sign, the map and the Road Gate all say it is empty', async () => {
      const at = TUNE.exterior.tollCamp; await toExterior({ camp: String(at) }); await sleep(250);
      if (!locationDiscovered('toll') || locationDiscovered('estate')) return 'the toll gaol was not discovered at camp ' + at;
      const camp = { type: 'milestone', camp: at }, cls = G.quests.captives.tollgaol; if (!cls || !locationBoardOf(camp)) return 'no sign to a prison with a prisoner';
      EXP = null; await toExplore({ mission: 'tollgaol' }); if (EXP.map.rooms.length !== 5 || !prisonOn()) return 'not a small prison';
      const n0 = G.roster.length, who = G.quests.captives.tollgaol; finishExpedition(true); await sleep(150);
      if (G.roster.length !== n0 + 1 || G.roster[n0].cls !== who || !/The prisoner is free/.test($('#summary').innerHTML)) return 'the hero did not join';
      if (!$('#summary .ending-art') || !$('#summary .fr-fig')) return 'the rescue shows no picture';
      returnToVillage(); await sleep(150); const l = locationById('toll');
      if (!prisonEmpty(l) || locationBoardOf(camp) || destinations().includes('toll')) return 'an empty prison is still offered';
      if (!/v-toll-empty[^]*cells empty/.test(villageLocHTML({ l, disc: true, x: 1, y: 1, bw: 2, bh: 2, art: 'v-toll' }, { cs: 40 }))) return 'the map does not say so';
      villageLoc('toll'); await sleep(60); return !$('.dest-tabs') || 'an empty prison opened the Road Gate';
    });
    await step('map village: every place has its own way: from its camp to its door, clear of camps and trees, the picture on the map', async () => {
      await DEV.toVillage({ best: '23', estate: '1' }); LOCATIONS.forEach(l => { G.locations[l.id] = 'discovered'; });
      for (const box of [[1280, 800], [390, 844]]) {
        UI.vBox = box; const geo = villageGeo(), up = geo.portrait, trees = vForestTrees(geo), tag = up ? 'portrait ' : 'desktop ', edge = geo.crop / geo.cs;
        for (const w of vLocWays(up)) {
          const o = geo.locs.find(q => q.l.id === w.id), c0 = o && geo.camps.find(c => c.k === locationCamp(o.l)), end = w.pts[w.pts.length - 1];
          if (!o || !c0 || o.x !== w.x || Math.hypot(c0.x - w.pts[0][0], c0.y - w.pts[0][1]) > .05) return tag + w.id + ': the way does not start at its camp';
          if (Math.abs(end[0] - o.x) > o.bw / 2 || Math.abs(end[1] - o.y) > o.bh / 2) return tag + w.id + ': the way ends beside the place';
          if (o.y - o.bh / 2 < 0 || o.y + o.bh / 2 > geo.HC - .3 || o.x - o.bw / 2 < edge || (up && o.x + o.bw / 2 > VSIDE - edge)) return tag + w.id + ': off the map';
          if (geo.camps.some(c => Math.abs(c.x - o.x) < o.bw / 2 + .6 && Math.abs(c.y - o.y) < o.bh / 2 + .5)) return tag + w.id + ': over a camp';
          if (w.pts.some((p, i) => i > w.pts.length * .3 && geo.camps.some(c => Math.hypot(c.x - p[0], c.y - p[1]) < .8))) return tag + w.id + ': the way runs through a camp';
          const t = trees.find(q => w.pts.some(p => Math.hypot(q.x - p[0], q.y - p[1]) < .4)); if (t) return tag + w.id + ': a tree stands on the way';
        }
        if (new Set(vLocWays(up).map(w => w.pts.length)).size < 3) return tag + 'the ways are all alike';
      }
      UI.vBox = null; return true;
    });
    await step('prisons: the freed hero walks out of the cell, is the one on the summary and in the roster; a tap ends it, closing the game loses nothing', async () => {
      for (const [mission, held, tap] of [['tollgaol', 'nun', false], ['captive', 'reaver', true]]) {
        await DEV.toRescue({ mission, held }); const s = scene(), n0 = G.roster.length;
        if (!await waitFor(() => s.freed && s.freed.gate > .2, 15000, 10)) return mission + ': the cell never opened';
        const F = s.freed, h = F.hero, saved = JSON.parse(localStorage.getItem(SAVE_KEY)).expedition; if (h.cls !== held) return 'freed a ' + h.cls;
        if (!saved.objectiveDone || !saved.freed || saved.freed.id !== h.id) return 'closing the game now would lose the rescue';
        if (!intRoomArt(EXP.room, intBackId(EXP.room)).guest) return 'the last room has no cell to open';
        if (tap) { const r = $('#game').getBoundingClientRect(); onCanvasTap(/** @type {any} */ ({ clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1 })); if (!s.skip) return 'a tap does not hurry it'; }
        const W = freedWay(); if (W.to.x < 40 || W.to.x > VW - 40 || (!PORTRAIT && W.to.x - partyPos(0).x < L.spacing * .7)) return 'he stops off the screen or in the party: ' + Math.round(W.to.x);
        if (!await waitFor(() => EXP.over, 15000)) return mission + ': no summary';
        if (F.gate < 1 || F.u < 1 || F.plate < 1 || s.skip) return 'cut short: ' + [F.gate, F.u, F.plate, s.skip];
        if (G.roster.length !== n0 + 1 || G.roster[n0].id !== h.id) return 'another hero joined the roster';
        const box = $('#summary .sum-freed'); if (!box || !box.textContent.includes(h.name) || !box.querySelector(`img[src*="h-${held}"]`)) return 'the summary does not show who was freed';
        const bad = rescueSummaryBad(); if (bad) return mission + ': ' + bad;
        const with4 = partyHeroes().length; returnToVillage(); await sleep(120); if (s.freed) return 'he is still on the stage';
        if (_vAtFire.size !== with4 + 1 || [..._vAtFire].pop() !== h.id || !$(`.vwk.vhero[data-a1="${h.id}"]`)) return 'he does not walk home with the party: ' + [..._vAtFire]; }
      await DEV.toRescue({ mission: 'coldkeep', held: 'nun' }); const s = scene(), n0 = G.roster.length; // left for the title in the middle of it
      if (!await waitFor(() => s.freed && s.freed.gate > .2, 15000, 10)) return 'the third cell never opened'; const id = s.freed.hero.id;
      exitToTitle(); await sleep(60); continueGame(); if (!await waitFor(() => !s.busy && !s.partyOff && $('#action-bar [data-act="finishExpedition"]'), 6000)) return 'stuck after Continue';
      finishExpedition(true); await sleep(60); if (G.roster.length !== n0 + 1 || G.roster[n0].id !== id) return 'Continue lost the freed hero';
      return !pageErrors.length || pageErrors[0];
    });
    await step('prisons: every room of all six is drawn as a prison, and its curios answer', async () => {
      for (const id of captiveIds()) { await toExplore({ mission: id }); const r = EXP.map.rooms[EXP.room], at = missionLocation(mission()).id;
        for (const [type, curio] of [['entrance'], ['battle'], ['treasure'], ['rest'], ['empty'], ['boss'], ...PRISON_CURIOS.map(c => ['curio', c.key])]) {
          r.type = type; r.curio = curio || null; r.cleared = true; const look = intLook(r);
          if (!look.startsWith(at + '-') || !INT_ROOMS[look] || !INT_PAL[look]) return id + ' ' + type + ': ' + look;
          if (curio && (findCurio(curio).key !== curio || FOOT_ROOM[roomPropKind(r)] == null)) return 'no prop for ' + curio;
          updateHUD(); await sleep(40); }
        if (pageErrors.length) return id + ': ' + pageErrors[0]; }
      return soundWhere().air === 'prison' || 'sounds like ' + soundWhere().air;
    });
    await step('locations: contracts do not need the Notice Board; old saves still load', async () => {
      await toHub({ estate: 1 }); villageDemolish('board'); gotoEmbark(); await sleep(40); UI.mission = 'short'; render(); await sleep(40);
      if (!$('[data-act="pickMission"][data-a1="short"]')) return 'a contract is not selectable without the Board';
      const old = JSON.parse(JSON.stringify(G)); delete old.quests.cleared; const g = normalizeSave(old);
      return (Array.isArray(g.quests.cleared) && !g.quests.cleared.length) || 'old save: ' + JSON.stringify(g.quests);
    });
  }

  async function smokeSaves(step) {
    await step('save round-trip', async () => {
      await toHub({}); G.gold = 777; save(); const g = load();
      return (g && g.gold === 777 && g.roster.length === G.roster.length) || 'mismatch';
    });
    await step('languages: renamed quirks, moods, trinkets and curios still work with an old save', async () => {
      await toHub({}); const h = G.roster[0]; // what a save from before stable keys holds: the English names
      h.quirks = ['Stout']; h.affliction = 'Paranoid'; h.trinkets = []; save();
      const was = JSON.stringify(heroStats(h)), named = [QUIRKS_POS, AFFLICTIONS, TRINKETS, CURIOS].flat(), old = named.map(x => x.n);
      try { named.forEach(x => { x.n = 'Ž' + x.n; }); const r = load().roster[0];
        if (JSON.stringify(heroStats(r)) !== was) return 'stats changed: ' + was;
        if (quirkName('Stout') !== 'ŽStout' || moodName('Paranoid') !== 'ŽParanoid' || lootName('Bone Dice') !== 'ŽBone Dice') return 'names';
        return findCurio('Confessional').n === 'ŽConfessional' || 'curio not found by key';
      } finally { named.forEach((x, i) => { x.n = old[i]; }); }
    });
    await step('languages: slots, plurals, gender and context of a text', async () => {
      const a = [Tx('nav::Back'), Txn(1, '{n} hero', '{n} heroes'), Txn(5, '{n} hero', '{n} heroes'), fillText('{h} {g:byl|byla} tu', { h: 'Eliška', g: 'f' })];
      return a.join() === 'Back,1 hero,5 heroes,Eliška byla tu' || a.join();
    });
    await step('corrupt save recovers from backup', async () => {
      save(); save(); localStorage.setItem(SAVE_KEY, '{not json'); const g = load();
      return (g && g.roster.length > 0 && saveCorrupt === true) || 'no recovery from backup';
    });
    await step('corrupt save + corrupt backup falls back to null', async () => {
      localStorage.setItem(SAVE_KEY, '{not json'); localStorage.setItem(SAVE_KEY + '-backup', '{also bad');
      const g = load(); localStorage.clear(); return g === null || 'returned a game';
    });
    await bugChecks(step);
  }

  /** The Dev menu's bug reports (js/dev-bugs.js): report by the button, lose the page, open the bug; the list and Hand over. */
  async function bugChecks(step) {
    const key = k => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    const tap = s => /** @type {HTMLElement} */ ($(s)).click(), box = () => /** @type {HTMLTextAreaElement} */ ($('#dev-bug textarea'));
    const write = text => { tap('#dev-bug-btn'); if (!box() || !stageHeld) return false; box().value = text; box().focus(); key('Enter');
      return !$('#dev-bug') && !stageHeld; };
    const on = () => { DEVM.on = true; devMenuMount(); };
    const reload = async () => { closeModal(); G.gold = 1; save(); exitToTitle(); G = null; await devBugShow(devBugs().pop()); };
    const done = () => { devBugClose(); DEVM.on = false; devMenuMount(); localStorage.removeItem(DEVB_KEY); };
    await step('dev bug: nothing of it without the Dev menu; in the village it is kept, and opens with the same window and values', async () => {
      localStorage.removeItem(DEVB_KEY); await toVillage({ freeze: '1' }); key('b'); if ($('#dev-bug-btn') || $('#dev-bug')) return 'there for a player';
      try { on(); G.gold = 1234; save(); villageModal('tavern'); const save0 = localStorage.getItem(SAVE_KEY);
        key('b'); if (!$('#dev-bug')) return 'B did not open it'; key('Escape'); if ($('#dev-bug') || !$('#modal-root .modal')) return 'Escape closed the wrong window';
        if (!write('the tavern looks odd')) return 'the window did not save';
        if (!$('#modal-root [data-vh="tavern"]') || localStorage.getItem(SAVE_KEY) !== save0) return 'the game changed';
        const b = devBugs()[0]; if (devBugs().length !== 1 || b.screen !== 'village' || !devBugText('x.json').includes('"the tavern looks odd"')) return 'kept: ' + JSON.stringify(b && b.where);
        await reload(); return UI.screen === 'hub' && G.gold === 1234 && !!$('#modal-root [data-vh="tavern"]') || `screen ${UI.screen}, gold ${G.gold}`;
      } finally { done(); closeModal(); }
    });
    await step('dev bug: one window: numbered list, rewording, Delete on the second tap, Hand over marks what it saved', async () => {
      const click = HTMLAnchorElement.prototype.click; let file = '';
      const open = () => tap('#dev-bug-btn'), words = () => devBugs().map(b => b.no + ':' + b.text).join();
      const row = (no, part) => `#dev-bug .bl-list li:nth-child(${devBugs().length + 1 - no}) ${part}`;
      const hand = () => $('#dev-bug [data-act="devBugHand"]').textContent;
      try { await toVillage({ freeze: '1' }); on(); if (!write('one') || !write('two')) return 'not saved';
        open(); box().value = 'half'; box().dispatchEvent(new Event('input', { bubbles: true }));
        if ($$('#dev-bug .bl-list li').length !== 2 || $('#dev-bug .bl-no').textContent !== '2') return 'newest not first';
        tap(row(1, '.bl-words')); if (box().value !== 'one') return 'the words did not come to the field'; box().value = 'One'; key('Enter');
        if (words() !== '1:One,2:two' || !$('#dev-bug') || box().value !== 'half') return 'reworded: ' + words() + ' / ' + (box() && box().value);
        tap(row(1, '.bl-words')); key('Escape'); if (!$('#dev-bug') || box().value !== 'half') return 'Esc did not only leave the rewording';
        HTMLAnchorElement.prototype.click = function () { file = this.download; };
        if (!hand().includes('2 new')) return hand(); tap('#dev-bug [data-act="devBugHand"]'); await sleep(100);
        if (!/^hollow-bugs-[\d-]+\.json$/.test(file) || !devBugs().every(b => b.sent) || !hand().includes('all 2')) return `file ${file}, ${hand()}`;
        tap(row(2, '.bl-del')); if (devBugs().length !== 2) return 'deleted at once';
        tap(row(2, '.bl-del')); if (words() !== '1:One') return 'wrong one went: ' + words();
        tap('#dev-bug [data-a1="sent"]'); tap('#dev-bug [data-a1="sent"]'); return !devBugs().length && !!box() || 'handed over ones stay';
      } finally { HTMLAnchorElement.prototype.click = click; done(); }
    });
    await step('dev bug: on the road and in a fight the same place, run and foes come back', async () => {
      const run = () => JSON.stringify([EXP.mode, EXP.room, EXP.depth, Math.round(EXP.torch), EXP.gold, EXP.prov, EXP.party]);
      const fight = () => JSON.stringify([EXP.combat.round, EXP.combat.enemies.map(u => [u.key, u.hp]), unitByUid(EXP.combat.activeUid).name]);
      try { await toExterior({ depth: '3' }); on(); EXP.torch = 61; save(); const was = run(); if (!write('road')) return 'no window on the road';
        await reload(); if (!EXP || run() !== was) return `road: ${EXP && run()} / ${was}`;
        await toCombat({}); on(); const foes = fight(); if (!write('fight')) return 'no window in the fight';
        if (!devBugs().pop().facts.some(l => l.startsWith('Fight: round'))) return 'the fight is not told';
        await reload(); return !!(EXP && EXP.combat) && fight() === foes || `fight: ${EXP && EXP.combat && fight()} / ${foes}`;
      } finally { done(); }
    });
  }

  /** DESIGN-ECONOMY.md: empty start, paid building, charters, Supplies/Stagecoach rules, Tavern, Graveyard, smithy locks, shop. */
  async function smokeEconomy(step) {
    await step('economy: empty start (no houses, 490g, no trinkets, no recruits)', async () => {
      await toHub({ empty: 1 });
      return (!Object.keys(villageHouses()).length && G.gold === 490 && !G.trinkets.length && !G.coach.length
        && G.shopStock.length === TUNE.shop.trinketSlots) || `houses=${Object.keys(villageHouses())} gold=${G.gold}`;
    });
    await step('economy: a paid house is paid at once and stands next week, one job at a time; stopping it pays everything back', async () => {
      await toHub({ empty: 1 }); G.gold = 2000; const gold = () => Number(G.gold);
      if (!villageRaise('graveyard', 0, 0) || gold() !== 1850) return 'graveyard cost wrong: ' + G.gold;
      if (villageHouses().graveyard || villageOwned('graveyard') || villageSiteId() !== 'graveyard') return 'it stands before the week is over';
      if (vFits(villageSites(), 1, 1, 'board')) return 'the building site takes no room';
      if (villageRaise('board', 4, 4) || gold() !== 1850) return 'the builders took a second job';
      if (!villageRaise('coach', 6, 6) || !villageHouses().coach) return 'a free house had to wait';
      if (!villagePlace('graveyard', 2, 2) || String(villageSites().graveyard) !== '2,2' || villageHouses().graveyard) return 'the site did not move';
      const kept = /** @type {any} */ (normalizeSave(JSON.parse(JSON.stringify(G)))).village.job;
      if (JSON.stringify(kept) !== '{"id":"graveyard","x":2,"y":2}') return 'the save lost the job: ' + JSON.stringify(kept);
      villageJobStop(); if (villageJob() || gold() !== 2000 || villageSites().graveyard) return 'not paid back: ' + G.gold;
      villageRaise('board', 4, 4); passWeek(); if (!villageHouses().board || !villageOwned('board') || villageJob()) return 'not standing after a week';
      G.village.job = { id: 'smith', x: 4, y: 4 }; if (villageJob()) return 'a job on an occupied spot was kept';
      render(); const t = $('#toast').textContent;
      return (!G.village.done && /finished: the Notice Board stands/.test(t)) || 'not announced: ' + t;
    });
    await step('economy: demolish + rebuild is free and at once; poor = locked', async () => {
      await toHub({ empty: 1 }); G.gold = 400;
      if (villageRaise('smith', 0, 0)) return 'raised the Blacksmith with 400g';
      villageRaise('graveyard', 0, 0); passWeek(); if (G.gold !== 250) return 'graveyard cost wrong: ' + G.gold;
      villageDemolish('graveyard'); if (!villageOwned('graveyard') || villageCost('graveyard') !== 0) return 'charter lost';
      if (!villageRaise('graveyard', 4, 4) || G.gold !== 250) return 'rebuild was not free';
      UI.vBuild = true; UI.vTray = true; render(); const sm = $('.vplan[disabled]:not([data-act])');
      UI.vBuild = false; UI.vTray = false; render(); return !!sm || 'no locked plan in the tray';
    });
    await step('economy: no Stagecoach = no recruits; raising it calls them at once, once a week', async () => {
      await toHub({ empty: 1 }); refreshCoach(); if (G.coach.length) return 'recruits without a Stagecoach';
      if (G.roster.length < 4) return 'fixture roster ' + G.roster.length;
      villageRaise('coach', 0, 0); if (G.coach.length !== 3 + G.upgrades.coach) return 'no arrivals after raising it';
      const names = G.coach.map(h => h.name).join(); villageDemolish('coach'); villageRaise('coach', 0, 0);
      return G.coach.map(h => h.name).join() === names || 'rebuilding the Stagecoach rerolled the arrivals';
    });
    await step('economy: an empty storehouse marches with an empty pack', async () => {
      await toHub({ empty: 1 }); G.last = { party: G.roster.map(h => h.id), prov: { food: 3 }, mission: 'exterior' };
      gotoEmbark(); await sleep(40);
      if (Object.values(UI.prov).some(v => v)) return 'pack not empty';
      if (!$('#prov-step + .panel [data-act="embarkToSupplies"]')) return 'no way to Supplies';
      startExpedition(); await sleep(60); return (UI.screen === 'expedition' && !!EXP) || 'could not march';
    });
    await step('economy: storehouse prices follow the furthest camp (capped); store and pack limits hold', async () => {
      await toHub({}); G.path.best = 5;
      if (provPrice('food') !== 40 || provPrice('flare') !== 200) return 'camp 5 prices ' + provPrice('food');
      G.path.best = 30; if (provPrice('food') !== 48) return 'cap ' + provPrice('food');
      G.path.best = 0; G.gold = 5000; G.store = normalizeStore({}); buyProv('bandage', 'fill'); buyProv('bandage', 1);
      if (G.store.bandage !== storeCap('bandage') || G.gold !== 5000 - 15 * storeCap('bandage')) return 'store ' + G.store.bandage;
      gotoEmbark(); UI.mission = 'exterior'; for (let i = 0; i < 30; i++) adjProv('bandage', 1);
      return (UI.prov.bandage === PROVISIONS.bandage.max && UI.prov.food === 0) || 'pack ' + UI.prov.bandage + '/' + UI.prov.food;
    });
    await step('Road Gate: a restock leaves nothing to complain about; a start too hard names the recommended one, one tap away', async () => {
      await toHub({ empty: 1 }); villageRaise('shop', 0, 0); G.store = normalizeStore({}); G.gold = 5000; restockProv();
      G.path.best = 12; G.roster.forEach(h => { h.level = 0; h.weapon = 0; h.armor = 0; h.stress = 0; }); UI.startCamp = null; gotoEmbark(); UI.mission = 'exterior'; render();
      const note = $('.store-note'), warn = () => $('.sp-warn'); if (note) return 'after a restock: ' + note.textContent;
      UI.mission = 'exterior'; const packs = MISSIONS.map(suggestedProv); if (packs.some(p => Object.keys(p).some(k => (G.store[k] || 0) < p[k]) || goodsCount(p) > packSpace())) return 'a quest suggests more than a restock buys or a pack holds';
      if (startCampChoice() !== 12 || !warn()) return 'best camp not preselected, or no warning';
      const at = advisedStart(partyIds(), 12), b = /** @type {HTMLElement} */ (warn().querySelector('[data-act="pickStart"]')); b.click();
      if (at >= 12 || startCampChoice() !== at || warn()) return `recommended start ${at}, chosen ${startCampChoice()}`;
      if (!/hard start/.test(boardAdvice())) return 'advice: ' + boardAdvice(); G.roster[0].stress = 90;
      if (!/90 stress/.test(boardAdvice())) return 'advice for a strained hero: ' + boardAdvice(); closeModal(); return true;
    });
    await step('Road Gate: the pack holds so many things in all, its suggestion follows the expedition, your own pack stays', async () => {
      await toHub({ estate: 1 }); for (const k in PROVISIONS) G.store[k] = storeCap(k); G.path.best = 12; gotoEmbark(); const max = packSpace(), P = TUNE.shop.packs, is = p => Object.keys(p).every(k => UI.prov[k] === p[k]);
      pickDest('road'); if (!is(P.road) || goodsCount(UI.prov) !== max) return 'road: ' + JSON.stringify(UI.prov);
      ACTIONS.pickMission('short'); if (!is(P.quest) || UI.prov.flare || goodsCount(UI.prov) !== max) return 'quest: ' + JSON.stringify(UI.prov);
      G.quests.revealed.push('long'); ACTIONS.pickMission('long'); if (!is(P.long)) return 'long quest: ' + JSON.stringify(UI.prov);
      adjProv('key', 1); if (UI.prov.key) return 'a 17th thing was packed'; if ($$('.pack-row [data-act="adjProv"][data-a2="1"]').some(b => !/** @type {HTMLButtonElement} */ (b).disabled)) return 'a full pack still offers +';
      adjProv('oil', -2); adjProv('key', 5); if (UI.prov.key !== 2 || goodsCount(UI.prov) !== max) return 'keys: ' + JSON.stringify(UI.prov);
      if (!$('.pack-space').textContent.includes(`${max} of ${max}`)) return 'the gate says ' + $('.pack-space').textContent; ACTIONS.pickMission('short'); if (UI.prov.key !== 2) return 'my own pack was thrown out';
      UI.prov = fitProv(Object.fromEntries(Object.keys(PROVISIONS).map(k => [k, 99]))); return goodsCount(UI.prov) === max || 'over the space: ' + goodsCount(UI.prov);
    });
    await step('Road Gate: your own pack comes back for the same kind of expedition; the suggestion and a poor store do not spoil it', async () => {
      await toHub({ estate: 1 }); const fill = () => { for (const k in PROVISIONS) G.store[k] = storeCap(k); }, now = () => JSON.stringify(UI.prov); fill(); G.packs = {};
      const btn = l => /** @type {HTMLButtonElement} */ ($(`.pack-pick [data-act="${l}"]`)), on = l => btn(l).getAttribute('aria-pressed') === 'true';
      const open = id => { gotoEmbark(); chooseMission(id); render(); }, last = 'applyLastProv', sug = 'applySuggestedProv';
      open('exterior'); if (!on(sug) || !btn(last).disabled) return 'a last pack before there was one';
      keepPack(); if (G.packs.road) return 'the suggested pack was kept as your own';
      adjProv('bandage', -2); adjProv('key', 2); const mine = now(); keepPack();
      open('short'); if (UI.prov.key || !on(sug)) return 'a quest opened with the pack of the road: ' + now();
      open('exterior'); if (now() !== mine || !on(last)) return 'the road did not open with my pack: ' + now();
      btn(sug).click(); if (UI.prov.key) return 'Suggested: ' + now(); btn(last).click(); if (now() !== mine) return 'Last: ' + now();
      G.store.oil = 1; open('exterior'); if (UI.prov.oil !== 1) return 'more oil than the store has'; keepPack(); fill(); open('exterior');
      if (now() !== mine) return 'a poor store made my pack smaller: ' + now();
      const g = normalizeSave(JSON.parse(JSON.stringify({ ...G, packs: { road: G.packs.road, old: {} } }))); if (!g.packs.road || g.packs.old) return 'save: ' + JSON.stringify(g.packs);
      applySuggestedProv(); keepPack(); return !G.packs.road || 'the suggestion did not take its place';
    });
    await step('Road Gate: beyond the recommended start a line says so, at it there is none', async () => {
      await toHub({}); G.path.best = 12; G.roster.forEach(h => { h.level = 3; h.weapon = h.armor = 3; h.stress = 0; }); gotoEmbark(); UI.mission = 'exterior'; const at = advisedStart(partyIds(), 12);
      if (at < 1 || at > 11) return 'the test party is wrong: ' + at; if (roadFitAt(partyIds(), at).ratio > TUNE.locations.fit.advised || roadFitAt(partyIds(), at + 1).ratio <= TUNE.locations.fit.advised) return 'not the furthest: ' + at;
      pickStart(12); const w = $('.sp-warn'), j = $(`.sp-jump [data-a1="${at}"]`); if (!w || !w.textContent.includes('Camp ' + at) || !j) return 'not told at camp 12'; j.click();
      return (startCampChoice() === at && !$('.sp-warn')) || 'still warned at the recommended camp';
    });
    await step('economy: a restock the purse cannot cover says so', async () => {
      await toHub({ empty: 1 }); villageRaise('shop', 0, 0); G.store = normalizeStore({}); G.gold = 20; render(); villageModal('shop');
      const b = $('#modal-root [data-act="restockProv"]').textContent; restockProv(); const t = $('#toast').textContent;
      if (!/Buy what you can/.test(b) || !/less than the usual/.test(t)) return b + ' / ' + t;
      G.gold = 390; G.store = normalizeStore({}); restockProv(); const f = $('#toast').textContent; closeModal();
      return /but for a Signal Flare/.test(f) || 'pack without the flare: ' + f;
    });
    await step('economy: two restocks once you pack for yourself: the usual pack, and what your own packs take', async () => {
      await toHub({ empty: 1 }); villageRaise('shop', 0, 0); const R = TUNE.shop.restock, none = Object.fromEntries(Object.keys(PROVISIONS).map(k => [k, 0]));
      const fresh = () => { G.gold = 5000; G.store = normalizeStore({}); villageModal('shop'); return $$('#modal-root [data-act="restockProv"]'); };
      G.packs = {}; if (fresh().length !== 1) return 'a restock for packs nobody has made';
      G.packs = { road: { ...none, oil: 8, key: 2 }, quest: { ...none, oil: 1, food: 3 }, long: null }; let b = fresh(); if (b.length !== 2) return 'buttons: ' + b.length;
      b[1].click(); const got = JSON.stringify(G.store), want = JSON.stringify(normalizeStore({ oil: 8, key: 2, food: 3 })); if (got !== want) return 'own: ' + got;
      if (!$$('#modal-root [data-act="restockProv"]')[1].disabled) return 'own packs in stock, and still for sale';
      b = fresh(); b[0].click(); closeModal(); return (G.store.oil === R.oil && G.store.food === R.food && !G.store.key) || 'usual: ' + JSON.stringify(G.store);
    });
    await step('economy: restock buys the usual pack; leftovers come home; a wipe loses the pack', async () => {
      await toHub({ empty: 1 }); villageRaise('shop', 0, 0); G.store = normalizeStore({}); restockProv();
      const R = TUNE.shop.restock;
      if (Object.keys(R).some(k => k !== 'flare' && G.store[k] !== R[k])) return 'restock ' + JSON.stringify(G.store);
      gotoEmbark(); UI.mission = 'exterior'; UI.prov = suggestedPack(); const packed = UI.prov.oil; startExpedition();
      if (G.store.oil !== R.oil - packed) return 'pack did not leave the store';
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      EXP.prov.oil = 2; finishExpedition(false, true); await sleep(120);
      if (G.store.oil !== R.oil - packed + 2) return 'leftovers not returned: ' + G.store.oil;
      if (!/Returned to the Supplies house/.test($('#summary').innerHTML)) return 'no summary line';
      const kept = G.store.oil; G.store.oil = storeCap('oil') - 2; EXP.prov.oil = 5; const told = packText(returnPack());
      if (Number(G.store.oil) !== storeCap('oil') || !/Supplies house: 2 Lantern Oil<br>No room left for: 3 Lantern Oil/.test(told)) return 'a full storehouse: ' + told;
      G.store.oil = kept;
      const before = G.store.oil; gotoEmbark(); UI.mission = 'exterior'; UI.prov = suggestedPack(); startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide();
      finishExpedition(false, false); await sleep(120);
      return (G.store.oil === before - 2 && /the pack/.test($('#summary').innerHTML)) || 'wipe kept the pack: ' + G.store.oil;
    });
    await step('economy: old saves get an empty storehouse and carried food becomes rations', async () => {
      await toHub({}); gotoEmbark(); UI.mission = 'exterior'; startExpedition();
      await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000); hideGuide(); save();
      const old = JSON.parse(localStorage.getItem(SAVE_KEY)); delete old.store; old.expedition.prov.food = 10;
      const g = normalizeSave(old);
      return (g && g.store.food === 0 && g.expedition && g.expedition.prov.food === 3) || 'migration ' + JSON.stringify(g && g.store);
    });
    await step('economy: Tavern keeps the hero ready, once a week; Abbey rests', async () => {
      await toHub({}); const h = G.roster[0]; h.stress = 80; relief(h.id, 'tavern'); relief(h.id, 'tavern');
      if (h.resting || h.stress !== 55 || G.reliefUsed.tavern !== 1) return `tavern: rest=${h.resting} stress=${h.stress}`;
      relief(h.id, 'abbey'); return (h.resting && Math.round(h.stress) === 0) || 'abbey: ' + h.stress;
    });
    await step('economy: Graveyard recruits come calm and unflawed', async () => {
      await toHub({});
      for (let i = 0; i < 20; i++) { const r = newHero('knight'); if (r.stress || r.quirks.some(n => QUIRKS_NEG.some(q => q.n === n))) return 'flawed'; }
      return true;
    });
    await step('economy: Blacksmith / Guild Hall lock hero upgrades', async () => {
      await toHub({}); villageDemolish('smith'); const h = G.roster[0], g = G.gold; upWeapon(h.id);
      if (h.weapon || G.gold !== g) return 'upgraded without a Blacksmith';
      villageModal('guild'); const locked = /^Build the Blacksmith/.test(heroUpWhy(h, 'weapon')) && !$('#modal-root [data-act="upSkill"]').disabled;
      closeModal(); upSkill(h.id); return (locked && h.skill === 1) || 'locks wrong';
    });
    await step('economy: resting cannot leave fewer than four ready heroes (volunteers fill free places)', async () => {
      await toHub({}); G.gold = 5000; G.coach = []; G.roster = G.roster.slice(0, 4); G.roster.forEach(h => { h.resting = false; h.stress = 80; });
      const spot = villageHouses().coach; delete villageHouses().coach; // no Stagecoach: nobody can fill a gap
      if (!restLeavesShort(G.roster[0]) || !reliefWhy('abbey', G.roster[0])) return 'a party of four was allowed to rest one';
      G.roster[0].affliction = 'Fearful'; if (sanPay(G.roster[0], 1) || G.roster[0].resting) return 'sanitarium bed sold to the last four';
      villageHouses().coach = spot; if (restLeavesShort(G.roster[0])) return 'a volunteer should fill the gap';
      while (G.roster.length < rosterCap()) { const h = newHero('knight', 0); h.resting = true; G.roster.push(h); }
      return restLeavesShort(G.roster[0]) || 'a full roster has no place for a volunteer';
    });
    await step('stagecoach: a free volunteer always waits while fewer than four heroes are ready: no dead end at 0 gold', async () => {
      for (const u of [0, 1, 2, 3]) for (const left of [0, 2, 3]) {
        await toHub({}); G.upgrades.coach = u; G.missionsDone = 20; G.gold = 0; G.week++;
        G.roster = [5, 4, 4].slice(0, left).map(l => newHero('knight', l)); refreshCoach();
        if (G.coach.length !== 3 + u || G.coach[2 + u].level !== 0) return 'the last seat is not a volunteer at upgrade ' + u;
        G.coach = G.coach.filter(h => h.level); render(); // the worst roll: every other arrival costs gold
        for (let i = 0; i < 4 && G.roster.length < 4; i++) recruit(G.coach.findIndex(h => !recruitCost(h)));
        if (G.roster.filter(heroReady).length !== 4) return `stuck with ${left} survivors at upgrade ${u}`;
        if (G.coach.some(h => !h.level)) return 'a volunteer came with four ready heroes';
      }
      gotoEmbark(); UI.mission = 'exterior'; startExpedition(); return !!(EXP && !EXP.over) || 'the new party cannot march';
    });
    await step('economy: shuffling arrivals and dismissing heroes cost gold (shuffle price rises within a week)', async () => {
      await toHub({}); G.gold = 1000; refreshCoach(); const was = G.coach.map(h => h.id).join();
      shuffleCoach(); const one = G.gold; shuffleCoach();
      if (one !== 900 || G.gold !== 700 || G.coach.map(h => h.id).join() === was) return 'shuffle price/roll: ' + one + ',' + G.gold;
      G.week++; refreshCoach(); if (shuffleCost() !== TUNE.shop.shuffleStep) return 'shuffle price did not reset with the week';
      const h = G.roster[0], g = G.gold; UI.heroAsk = h.id; dismissYes(h.id);
      if (heroById(h.id) || g - G.gold !== dismissCost(h)) return 'dismissal was free or wrongly priced';
      G.gold = 0; const b = G.roster[0]; UI.heroAsk = b.id; dismissYes(b.id);
      return !!heroById(b.id) || 'a penniless player dismissed a hero';
    });
    await step('economy: Blacksmith and Guild Hall upgrades go on past 3 (26, 43 crests) and end at the gear cap; other houses stop at 3', async () => {
      await toHub({}); G.crests = G.busts = 500; G.upgrades.smith = 3; G.upgrades.tavern = 3; const c0 = G.crests;
      for (let i = 0; i < 4; i++) { buyUpgrade('smith'); passWeek(); } buyUpgrade('tavern');
      return (G.upgrades.smith === 5 && c0 - G.crests === 26 + 43 && G.upgrades.tavern === 3
        && heroUpMax('weapon') === 7 && TUNE.shop.gearCap === 7)
        || `smith ${G.upgrades.smith}, spent ${c0 - G.crests}, tavern ${G.upgrades.tavern}`;
    });
    await step('economy: a house upgrade takes a week, the house works on at its old level, and nothing else can be started', async () => {
      await toHub({}); G.crests = G.busts = 100; const slots = reliefSlots('tavern').n, crests = () => Number(G.crests);
      if (upgradesReady().length !== UPGRADES.length) return 'not every upgrade offered: ' + upgradesReady().length;
      buyUpgrade('tavern'); if (G.upgrades.tavern || reliefSlots('tavern').n !== slots) return 'the level came at once';
      if (upgradesReady().length || crests() !== 97) return 'still offered, or paid ' + (100 - crests());
      buyUpgrade('smith'); if (crests() !== 97) return 'the builders took a second job';
      villageModal('tavern'); const stop = $('#modal-root [data-act="villageJobStop"]'); if (!stop) return 'no way to stop the work';
      stop.click(); if (villageJob() || crests() !== 100) return 'not paid back: ' + crests(); closeModal();
      buyUpgrade('tavern'); villageDemolish('tavern'); if (villageJob() || crests() !== 100) return 'a demolished house kept its job';
      const at = vFirstSpot('tavern'); villageRaise('tavern', at[0], at[1]); buyUpgrade('tavern'); passWeek();
      return (Number(G.upgrades.tavern) === 1 && reliefSlots('tavern').n === slots + 1 && upgradesReady().length > 0)
        || 'level after the week: ' + G.upgrades.tavern;
    });
    await step('economy: every trinket and quirk changes a stat the game reads (no dead modifier keys)', async () => {
      const keys = Object.keys(modsOf({ quirks: [], trinkets: [] })), bad = [...TRINKETS, ...QUIRKS_NEG, ...QUIRKS_POS]
        .filter(t => Object.keys(t.mod).some(k => !keys.includes(k)));
      return !bad.length || 'dead keys: ' + bad.map(t => t.n + ' ' + JSON.stringify(t.mod)).join('; ');
    });
    await step('economy: quirks, trinkets, afflictions and virtues say exactly the numbers they change', async () => {
      const W = { dmg: /% damage/, acc: / accuracy/, dodge: / dodge/, spd: / speed/, crit: /% crit/, prot: /% protection/, hpPct: /% max HP/,
        stressRes: /% stress taken/, healPct: /healing done/, bleedRes: /bleed/, blightRes: /blight/ }, bad = [];
      for (const t of [...QUIRKS_POS, ...QUIRKS_NEG, ...AFFLICTIONS, ...VIRTUES, ...TRINKETS]) for (const k in W) {
        const v = (t.mod || {})[k] * (k === 'stressRes' ? -1 : 1), part = t.d.split(/, |; /).find(x => W[k].test(x));
        if (v ? !part || !part.includes((v > 0 ? '+' : '−') + Math.abs(v)) : part && /[+−]\d/.test(part)) bad.push(`${t.n}: "${t.d}" but ${k} ${v || 0}`);
      }
      return !bad.length || bad.join('; ');
    });
    await step('economy: a house upgrade saves exactly the gold its page promises, also far up the road', async () => {
      await toHub({}); G.path.best = 12; const h = G.roster[0], bad = []; h.level = 4;
      for (const [id, price, off] of /** @type {[string, () => number, number][]} */ ([
        ['tavern', () => reliefCost('tavern', h), TUNE.relief.tavern.discount], ['abbey', () => reliefCost('abbey', h), TUNE.relief.abbey.discount],
        ['sanitarium', () => sanCost('aff', h), TUNE.relief.sanitarium.affDiscount], ['sanitarium', () => sanCost('quirk', h), TUNE.relief.sanitarium.quirkDiscount]])) {
        G.upgrades[id] = 0; const was = price(), says = UPGRADES.find(u => u.id === id).next(0); G.upgrades[id] = 1; const save = was - price();
        if (Math.abs(save - reliefCut(off)) > 1 || !says.includes(reliefCut(off) + 'g')) bad.push(`${id}: "${says}" but saves ${save}g`);
      }
      return !bad.length || bad.join('; ');
    });
    await step('economy: veteran arrivals cost gold per level; hero upgrades are cheaper for low-level heroes', async () => {
      await toHub({}); G.gold = 1000; G.coach = [newHero('knight', 0), newHero('cantor', 1)]; G.roster = G.roster.slice(0, 4);
      const n = () => G.roster.length; recruit(0); if (G.gold !== 1000 || n() !== 5) return 'a Level 1 recruit should be free';
      G.gold = 50; recruit(0); if (n() !== 5) return 'recruited a Level 2 hero without the gold';
      G.gold = 500; recruit(0); if (n() !== 6 || G.gold !== 500 - TUNE.shop.recruitPerLevel) return 'veteran price ' + G.gold;
      const a = newHero('knight', 0), b = newHero('knight', 1); a.weapon = b.weapon = 1;
      return (heroUpCost(a, 'weapon') < heroUpCost(b, 'weapon') && heroUpCost(b, 'weapon') < heroUpBase(1)) || 'gear prices ignore hero level';
    });
    await step('economy: Supplies sells trinkets and heirlooms; Sanitarium removes the chosen quirk', async () => {
      await toHub({}); G.gold = 2000; G.trinkets = []; G.shopStock = ['t1', 't3']; buyShopTrinket('t1'); buyHeirloom('crests');
      if (!G.trinkets.includes('t1') || G.gold !== 2000 - TUNE.shop.trinketPrice - TUNE.shop.heirloomPrice) return 'shop: ' + G.gold;
      const h = G.roster[0]; h.quirks = [QUIRKS_NEG[0].n, QUIRKS_NEG[1].n]; treatQuirk(h.id, QUIRKS_NEG[1].n);
      return (h.quirks.join() === QUIRKS_NEG[0].n && h.resting && G.reliefUsed.sanitarium === 1) || 'quirk: ' + h.quirks;
    });
  }

  async function controlChecks(step) {
    await step('combat: Enter confirms the previewed target', async () => {
      const C = await toCombat({ enemies: 'servant', hp: '.6,.3,1,1' });
      const cantor = C.heroes.find(u => u.hero.cls === 'cantor');
      if (!cantor) return 'no cantor';
      C.activeUid = cantor.uid; updateHUD();
      const i = skillsOf(cantor).findIndex(sk => sk.to === 'ally' && sk.fx && sk.fx.healP);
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
      u.cd = { [skillsOf(u)[2].key]: 2 }; // resting: ready in two rounds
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
    await step('combat: the belt offers only items that help now, once per turn', combatItemsCheck);
    await step('combat: a phone turned in the middle of a blow has the whole fight on the screen at once', turnedCheck);
    await step('combat, upright phone: what a skill will do is read whole, the signs stay in their own plate', phoneFightCheck);
    await step('expedition: menu at every screen size and portrait staging', expeditionLayoutCheck);
    await step('sound: every place and fight has its air and its music; the levels are kept', soundCheck);
    await step('sound: a clock that moves on by whole buffers is no hole, a lost stretch is one', () => {
      const ac = AC, keep = { ...GAPS }, T = [.9, .5, .7, .99, .8, .1, .3, .05, .6, .2]; let gone = 0, i = 0; // T: how far into its buffer a look falls
      const look = n => { while (n--) soundGaps(); };
      try { AC = /** @type {any} */ ({ baseLatency: .04, playbackStats: { underrunEvents: 0 }, get currentTime() { return performance.now() / 1000 - gone - .04 * T[i++ % 10]; } });
        Object.assign(GAPS, { lost: 0, bad: 0, low: null, win: [] }); look(300); if (GAPS.lost) return 'holes in a perfect sound: ' + GAPS.lost;
        gone = .15; look(10); if (GAPS.lost < .1 || GAPS.lost > .2) return 'a hole of .15 s is told as ' + GAPS.lost;
        const was = GAPS.lost; look(100); return GAPS.lost === was || 'told twice: ' + GAPS.lost;
      } finally { AC = ac; Object.assign(GAPS, keep, { low: null, win: [] }); } });
  }

  /** Turned during a foe's turn, half the screen stayed black and the party was gone until the turn was over. */
  async function turnedCheck() {
    const C = await toCombat({ enemies: 'servant,servant' }), all = [...C.heroes, ...C.enemies], s = scene();
    try {
      for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
        C.phase = 'anim'; const u = C.heroes[0]; s.floaters = []; floater(u.homeX, cy(u), '8'); setLayout(w, h);
        if (VW !== w) return `the stage kept its old size at ${w}x${h}`;
        const lost = all.find(x => x.x !== x.homeX || x.x < 0 || x.x > w || x.y > h);
        if (lost) return `${lost.name} is not in place at ${w}x${h}`;
        if (Math.abs(s.floaters[0].x - u.homeX) > L.spacing / 2) return 'a number stayed where the hero stood before';
      }
      C.phase = 'anim'; setLayout(1280, 660); // an address bar: waits for the next turn
      return VH === 720 || 'a change of height alone staged the fight anew in the middle of a blow';
    } finally { C.phase = 'player'; s.skip = false; setLayout(innerWidth, innerHeight); updateHUD(); }
  }

  async function phoneFightCheck() {
    if (innerHeight < innerWidth) return true; // checked by `smoke -- "upright phone" --phone` (npm run verify does)
    const C = await toCombat({ enemies: 'servant,servant,servant' }), st = settings(), old = st.text, cut = [];
    const ill = { stun: 1, mark: 2, block: 2, dots: { bleed: { dmg: 2, rounds: 3 }, blight: { dmg: 2, rounds: 3 } } }; hideGuide();
    try {
      for (const text of [1, 1.28]) { st.text = text; applySettings(); updateHUD(); await sleep(300);
        for (const u of C.heroes) { C.activeUid = u.uid; C.phase = 'player'; updateHUD();
          skillsOf(u).forEach((sk, i) => { if (!usableSkills(u).includes(sk)) return; selectSkill(i); const t = validTargets(u, sk)[0];
            t.hp = 1; scene().hoverUid = t.uid; renderPreview();
            for (const e of $$('#preview .pv-line, #preview .pv-rules')) if (e.scrollWidth > e.clientWidth + 1) cut.push(sk.key + ' at ' + text); }); }
        const u = C.heroes[1], w = clamp(L.spacing - 8, 56, 112), was = { ...u }; Object.assign(u, ill); const n = statusChips(u).length;
        const row = chipRow(document.createElement('canvas').getContext('2d'), statusChips(u), w - 8, plateMetrics()); Object.assign(u, was);
        if (n < 4 || row.total > w - 8 || !/^\+\d$/.test(row.labels[row.labels.length - 1])) return `${n} signs in a plate ${w | 0} wide take ${row.total | 0}`;
      }
      return !cut.length || 'cut: ' + cut.slice(0, 4).join(', ');
    } finally { st.text = old; applySettings(); updateHUD(); }
  }

  async function combatItemsCheck() {
    const C = await toCombat({ enemies: 'servant', hp: '.5,.5,.5,.5' }), u = activeUnit(), mode = EXP.mode, torch = EXP.torch;
    const shown = () => { updateHUD(); return $$('#action-bar .prov').map(b => b.dataset.a1).join(); };
    const set = (hp, dots, prov) => { u.hp = hp; u.dots = dots; C.provUsed = false; Object.assign(EXP.prov, prov); };
    const bleed = { dmg: 2, rounds: 3 }, all = { bandage: 2, antivenom: 2, food: 2, oil: 2 };
    try {
      EXP.mode = 'exterior'; EXP.torch = 50; set(u.maxHp, {}, all); if (shown() !== 'oil') return 'oil on the road: ' + shown();
      EXP.torch = 100;
      set(u.maxHp, {}, all); if (shown()) return 'a healthy hero is offered items on the road: ' + shown();
      set(u.maxHp, { blight: { ...bleed } }, all); if (shown() !== 'antivenom') return 'blight: ' + shown();
      set(5, {}, all); if (shown() !== 'bandage') return 'hurt: ' + shown();
      set(5, {}, { ...all, bandage: 0 }); if (shown() !== 'antivenom') return 'hurt without bandages: ' + shown();
      EXP.mode = 'interior'; EXP.torch = 50; set(u.maxHp, {}, all); if (shown() !== 'oil') return 'estate: ' + shown();
      EXP.torch = 100; if (shown()) return 'oil offered to a full lantern';
      EXP.torch = 50; set(5, { bleed: { ...bleed }, blight: { ...bleed } }, all);
      if (shown() !== 'bandage,antivenom,oil') return 'all three: ' + shown();
      combatProv('food'); if (EXP.prov.food !== 2 || C.provUsed) return 'combat ate a ration';
      const uid = C.activeUid, b = $('#action-bar [data-a1="bandage"]'); b.focus(); b.click();
      if (EXP.prov.bandage !== 1 || !C.provUsed || u.hp <= 5 || u.dots.bleed) return 'bandage did not apply once';
      if (C.phase !== 'player' || C.activeUid !== uid) return 'item consumed the combat turn';
      if (!document.activeElement.matches('.skill-card')) return 'using an item lost the keyboard focus';
      if (shown()) return 'a second item is offered in the same turn';
      combatProv('bandage'); if (EXP.prov.bandage !== 1) return 'second item consumed';
      C.provUsed = false; C.phase = 'anim'; combatProv('bandage');
      return EXP.prov.bandage === 1 || 'item used outside the player turn';
    } finally { C.phase = 'player'; EXP.mode = mode; EXP.torch = torch; updateHUD(); }
  }

  /** Tests are silent (no AudioContext), so this looks at what would be played, not at how it sounds (npm run sound). */
  async function soundCheck() {
    const at = want => { const w = soundWhere(), s = w.air + '/' + w.music;
      return AIR[w.air] && THEMES[w.music] && s === want ? '' : `${s}, want ${want}`; };
    await toHub({}); let bad = at('village/village'); if (bad) return bad;
    await toExterior({}); if ((bad = at('road/road'))) return bad;
    await toExterior({ camp: '2' }); if ((bad = at('camp/camp'))) return bad;
    const mission = MISSIONS[0].id;
    await toExplore({ mission }); if ((bad = at('estate/estate'))) return bad;
    await toExplore({ mission: 'tollgaol' }); if ((bad = at('prison/prison'))) return bad;
    // a place without its own theme once stopped the fight there
    const mute = Object.keys(AIR).filter(a => !THEMES[a]); if (mute.length) return 'no theme for ' + mute;
    await toCombat({ mission }); if ((bad = at('estate/battle'))) return bad;
    const u = EXP.combat.heroes[0], hp = u.hp; u.hp = 1; soundMood();
    const danger = MUS.mood.has('danger'); u.hp = hp; soundMood();
    if (!danger || MUS.mood.has('danger')) return 'danger is not heard';
    const was = [soundLevel('music'), soundLevel('sfx')], lit = '#modal-root [data-act="setSoundLevel"][aria-pressed="true"]';
    try { setSoundLevel('music', '0.5'); setSoundLevel('sfx', '0');
      const on = $$(lit).map(b => b.dataset.a1 + b.dataset.a2).join(), kept = JSON.parse(localStorage.getItem('hollow-estate-settings'));
      return (soundLevel('music') === .5 && soundLevel('sfx') === 0 && kept.music === .5 && kept.sfx === 0 && on === 'music0.5,sfx0') || 'levels: ' + on;
    } finally { setSoundLevel('music', was[0]); setSoundLevel('sfx', was[1]); closeModal(); }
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
    if (innerHeight < innerWidth) return true;
    const st = settings(), oldText = st.text;
    try {
      for (const text of [1, 1.28]) {
        st.text = text; applySettings(); updateHUD(); await sleep(400);
        const foreground = VH - L.dockRef - FLOOR;
        if (foreground > 60 || foreground < 20) return 'unused foreground=' + foreground + ', text=' + text;
        if (VH - L.dock < FLOOR) return "the dock covers the party's feet: text=" + text;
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
          if ($$('.skill-card').length !== heroSkills(u.hero).length) return 'not all skills are on the bar';
          for (const card of $$('.skill-card')) {
            const r = card.getBoundingClientRect();
            if (r.height < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight)
              return 'skill touch target clipped or under 44px at text size ' + text;
            for (const child of card.querySelectorAll('.sk-name,.sk-tags,.sk-ranks')) {
              const c = child.getBoundingClientRect();
              if (c.top < r.top || c.bottom > r.bottom) return 'clipped ' + child.textContent + ' at text size ' + text;
            }
          }
          const enemyBottom = Math.max(...C.enemies.map(e => combatBadgeY(e) + 14));
          if (C.heroes.some(h => !h._plate || h._plate.top - enemyBottom < 31.9))
            return `formation gap under 32px: text=${text}, top=${L.top}`;
          const tops = C.heroes.map(h => h._plate.top);
          if (Math.max(...tops) - Math.min(...tops) > 1) return 'hero nameplates are not aligned';
          if (C.enemies.some(e => !e._plate || e._plate.bot + (compactCombatRanks() ? 7 : 10) > e.homeY - UH(e)))
            return 'enemy nameplate covers its figure';
          if (C.heroes.some(h => combatBadgeY(h) + 14 > VH - L.dock + 2)) return 'hero rank badges overlap the dock';
          for (const id of ['btn-map', 'btn-retreat', 'loot-tray'])
            if ($('#' + id).getClientRects().length) return id + ' still occupies the combat header';
          const actions = $$('#action-bar button'), row = actions[0].getBoundingClientRect().top;
          for (const [dir, end] of /** @type {[string, boolean][]} */ ([['-1', rankOf(u) === 0], ['1', rankOf(u) === C.heroes.length - 1]])) {
            const b = $(`#action-bar [data-act="moveActive"][data-a1="${dir}"]`);
            if (b.classList.contains('off') !== end) return 'Back / Fwd dim at the wrong rank';
            if (!end) continue;
            b.click(); if (C.phase !== 'player' || !/Already at/.test($('#msg').textContent)) return 'a move past the end used the turn or gave no reason';
          }
          if (actions.length !== 4 + combatProvs(u, C).length) return 'combat needs movement, Pass, Flee and the usable items';
          if (!$('#btn-bag').getClientRects().length) return 'no way to check supplies in combat';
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

  Object.assign(DEV, {
    smokeLocationsAndQuests, smokeSaves, smokeEconomy,
    controlChecks, combatItemsCheck, expeditionLayoutCheck, portraitControlsCheck
  });
})(window.DEV);
