/* The Hollow Estate: dev URL fixtures (?fixture=hub|village|embark|explore|combat|exterior|summary|curio|stash).
   Jumps straight to a target game state in one navigation. Loaded after dev/dev-core.js. */
'use strict';
(function (DEV) {
  const { q, sleep, waitFor, nums } = DEV;

  /** Old-style rich start for fixtures: every house raised and owned (default layout), 1200g, a full storehouse, two trinkets, recruits waiting.
      Pass `empty=1` to a fixture to keep the real fresh start (empty village, 490g, no trinkets). */
  function buildAll(p) {
    if (p.empty) return;
    G.village = { houses: JSON.parse(JSON.stringify(VDEFAULT)), grid: VGRID, owned: VBUILD.map(b => b.id) };
    G.gold = Math.max(G.gold, 1200); if (!G.trinkets.length) G.trinkets = ['t2', 't6'];
    // a full storehouse, or &store=0..1 fills each shelf to that share of its limit
    const fill = p.store != null ? Math.max(0, Math.min(1, +p.store || 0)) : 1;
    G.store = normalizeStore(Object.fromEntries(Object.keys(PROVISIONS).map(k => [k, Math.floor(storeCap(k) * fill)])));
    G.tut = Object.assign(G.tut || {}, { village: true }); // the first steps belong to the empty start
    refreshCoach(); save();
  }
  async function toHub(p) {
    villageConstructStop(); localStorage.clear(); newGame(); await sleep(60); closeModal(); buildAll(p); render();
    if (p.best != null) G.path.best = Math.max(0, parseInt(p.best, 10) || 0);
    if (p.estate || p.done != null) { estateState(parseInt(p.done || '0', 10) || 0); render(); }
    if (p.mine) { mineState(parseInt(p.mine, 10) - 1 || 0); render(); }
    if (p.tab) hubTab(p.tab);
  }
  /** &job=smith: the builders are raising that house (its charter is taken back first); &job=up:tavern: they are on its next level;
      &job=mine: they are raising that worksite. */
  function jobFixture(j) {
    if (TUNE.works.sites[j]) { villageJobStart({ id: j, plot: worksFreePlots()[0] }); UI.vJobT = 0; return; }
    const up = /^up:/.test(j), id = j.replace(/^up:/, ''), at = villageHouses()[id]; if (!at) return;
    if (!up) { villageDemolish(id); const v = villageData(); v.owned = v.owned.filter(x => x !== id); }
    villageJobStart(up ? { id, up } : { id, x: at[0], y: at[1] }); UI.vJobT = 0;
  }
  /** &mood=won|boss|death|lost: the week after such an expedition, the party just walking home (nobody comes home from `lost`). */
  function moodFixture(k) {
    G.stats.expeditions = 1; G.week = 6; const fell = k === 'death' || k === 'lost';
    if (fell) { const h = newHero('hunter'); G.graveyard.push({ name: h.name, cls: h.cls, level: 1, week: 5, cause: 'Fell to the Hollow Steward.' }); }
    G.homecoming = { week: 6, won: k !== 'lost', boss: k === 'boss' }; _vAtFire.clear();
    UI.vReturn = k === 'lost' ? [] : G.roster.slice(0, fell ? 3 : 4).map(h => h.id);
  }
  /** &rest=abbey,sanitarium,sanitarium: the last heroes (newcomers where four must stay ready) rest there, one for each word;
      the first hero has a bad quirk, so a label has both of its lines. */
  function restFixture(list) {
    while (G.roster.length < 4 + list.length) G.roster.push(newHero(['witch', 'alchemist', 'nun', 'hunter'][G.roster.length % 4]));
    G.roster[0].quirks = [QUIRKS_NEG[0].n];
    list.forEach((at, i) => { restStart(G.roster[G.roster.length - 1 - i], at); if (G.reliefUsed[at] != null) G.reliefUsed[at]++; });
  }
  /** &visit=<VISITORS key>: that visitor waits, and the village has what the choice needs. */
  function visitFixture(k) {
    if (!VISITORS[k]) return; G.week = Math.max(G.week, 9);
    G.roster.forEach((h, i) => { h.stress = 24 + i * 9; h.xp += 2; }); G.crests = Math.max(G.crests, 12); G.busts = Math.max(G.busts, 5);
    if (G.roster.length < 5) G.roster.push(newHero('witch', 1));
    for (const g of ['food', 'oil', 'bandage']) G.store[g] = storeCap(g);
    G.trinkets = [...new Set([...G.trinkets, 't3', 't4'])];
    if (!visitFallen()) G.graveyard.push({ name: 'Matěj Kovář', cls: 'knight', level: 2, weapon: 3, week: G.week - 1, cause: 'a fixture' });
    devVisitCause(k); visitCome(k);
  }
  /** &book=N: the archivist has N weeks written down (every way a week can end) and has met a dozen foes; &read=1: half of it is paid for. */
  function bookFixture(n, read) {
    const b = bookData(), who = ['knight', 'nun', 'witch', 'hunter'].map(c => ({ n: newHero(c).name, c })), m = (id, at) => ({ m: id, ...(at ? { at } : {}), who });
    const road = 'exterior', trips = [
      { ...m(road), how: 'camp', from: 0, camp: 2, best: true, gold: 340, crests: 2, busts: 1, finds: [TRINKETS[1].key] }, null,
      { ...m('short', 'estate'), how: 'done', gold: 610, crests: 3, busts: 0, finds: [] }, { ...m(road), how: 'foot', from: 1, camp: 1, gold: 90, crests: 0, busts: 1, finds: [] },
      { ...m(road), how: 'lost', from: 2, camp: 3, best: true }, { ...m('boss', 'estate'), how: 'boss', seal: true, gold: 2300, crests: 6, busts: 4, finds: [TRINKETS[5].key, TRINKETS[2].key] },
      { ...m(road), how: 'flare', from: 2, camp: 3, gold: 420, crests: 1, busts: 0, finds: [] }];
    const ev = [[{ k: 'house', id: 'coach' }, { k: 'hire', n: 'Anna Havran', c: 'nun' }, { k: 'hire', n: 'Jan Sova', c: 'hunter' }], [{ k: 'home' }, { k: 'visit', who: 'widow', o: 'refuse' }],
      [{ k: 'level', id: 'smith', n: 2 }], [{ k: 'visit', who: 'merchant', o: 'ware1' }, { k: 'left', n: 'Jan Sova' }], [{ k: 'found', id: 'estate' }], [{ k: 'stage', n: 1 }, { k: 'site', id: 'mine' }],
      [{ k: 'top', n: 'Anna Havran', l: 6 }, { k: 'heir', n: 'Petr Vrba' }]];
    G.week = n + 1; for (let w = 1; w <= n; w++) {
      const t = trips[(w - 1) % 7]; b.weeks[w] = { ev: ev[(w - 1) % 7], ...(t ? { trip: t } : {}) };
      if (t && t.how === 'lost') who.forEach(h => G.graveyard.push({ name: h.n, cls: h.c, level: 1, weapon: 0, week: w, cause: 'Fell on the Mountain Road.' }));
    }
    const foes = ['wolf', 'ghoul', 'footman', 'hulk', 'servant', 'doll', 'alpha', 'steward', 'widow', 'miner', 'bride', 'cert'];
    foes.forEach((k, i) => { b.foes[k] = { w: 1 + i % n, n: i * 3 % 8 }; });
    if (read) { b.read = bookPages().filter(w => w % 2 || w === 6); b.known = foes.filter((k, i) => i % 2 === 0); }
  }
  /** ?fixture=village[&book=N&read=1&rest=abbey,sanitarium&visit=who&mood=won|boss|death|lost&week=N&weekly=snowman:2,crows&fell=1.4,3.6,estate&job=id|up:id&stage=0|1|2&best=N&estate=1&done=N&mine=1&up=N&levels=N&houses=N&demolish=a,b&build=1&tray=1&sel=id&place=id&scroll=home|gate|far|campN|U&modal=id&freeze=1] */
  async function toVillage(p) {
    villageConstructStop();
    window.__fixtureReady = false;
    localStorage.clear();
    const st = settings();
    if (!p.hint) st.vHint = true;
    try { localStorage.setItem('hollow-estate-settings', JSON.stringify(st)); } catch (e) {}
    newGame(); await sleep(40); closeModal(); buildAll(p); const toastEl = $('#toast'); if (toastEl && !p.hint) toastEl.className = 'toast';
    if (p.freeze || p.reduce) document.body.classList.add('reduce-motion');
    if (p.best != null) G.path.best = Math.max(0, parseInt(p.best, 10) || 0);
    if (p.estate || p.done != null) estateState(parseInt(p.done || '0', 10) || 0);
    if (p.mine) mineState(parseInt(p.mine, 10) - 1 || 0);
    if (p.works) worksFixture(String(p.works));
    if (p.up != null) {
      const lv = clamp(parseInt(p.up, 10) || 0, 0, 3);
      for (const k of Object.keys(G.upgrades)) G.upgrades[k] = lv;
    }
    if (p.houses != null) { // the first N houses, in the usual order of building, and no charter more
      const own = ['coach', 'shop', 'smith', 'tavern', 'guild', 'board', 'graveyard', 'abbey', 'sanitarium', 'archive'].slice(0, Math.max(2, +p.houses || 0));
      for (const id of Object.keys(villageHouses())) if (!own.includes(id)) delete villageHouses()[id]; G.village.owned = own; }
    if (p.levels != null) for (let i = 0, k = Object.keys(G.upgrades); i < Math.min(18, +p.levels || 0); i++) G.upgrades[k[i % k.length]]++; // one by one
    _vStageForce = p.stage != null ? clamp(parseInt(p.stage, 10) || 0, 0, 2) : null;
    _vWeekForce = p.weekly != null ? String(p.weekly).split(',').filter(Boolean) : null; if (p.week) G.week = Math.max(1, parseInt(p.week, 10) || 1);
    if (p.demolish) String(p.demolish).split(',').filter(Boolean).forEach(id => villageDemolish(id.trim()));
    if (p.job) jobFixture(String(p.job));
    if (p.book) bookFixture(Math.max(1, parseInt(p.book, 10) || 1), !!p.read);
    if (p.visit) visitFixture(String(p.visit));
    if (p.mood) moodFixture(String(p.mood));
    if (p.rest) restFixture(String(p.rest).split(','));
    if (p.fell) String(p.fell).split(',').forEach((at, i, all) => { const h = newHero('knight'); // crosses on the way: camps from the gate, or a place
      G.graveyard.push({ name: h.name, cls: h.cls, level: 1, week: G.week - (all.length - i), cause: 'The winter collects.', at: Number.isNaN(+at) ? at : +at }); });
    UI.vBuild = !!(p.build || p.tray || p.sel || p.place);
    UI.vTray = !!p.tray; UI.vSel = p.sel || null; UI.vPlace = p.place || null; UI.vScroll = [0, 0];
    await waitFor(() => !!vSnowReady(), 2000);
    render();
    if (p.place && vBuildOf(p.place)) { const s = vFirstSpot(p.place); if (s) vGhost(s[0], s[1], true, vHouseImg(p.place), vSize(p.place)); }
    const m = $('#vmap');
    if (m && p.scroll) {
      const geo = villageGeo(), cs = geo.cs, sc = String(p.scroll);
      let u = 0;
      if (sc === 'far' && geo.best > 0) u = vCampU(geo.best);
      else if (sc === 'gate') u = VE + 0.5;
      else if (/^camp\d+$/i.test(sc)) u = vCampU(parseInt(sc.slice(4), 10) || 1);
      else if (!Number.isNaN(parseFloat(sc))) u = parseFloat(sc);
      if (geo.portrait) m.scrollTop = sc === 'home' ? 0 : Math.max(0, u * cs - m.clientHeight * 0.45);
      else m.scrollLeft = sc === 'home' ? 0 : Math.max(0, u * cs - m.clientWidth * 0.45);
      m.dispatchEvent(new Event('scroll'));
    }
    if (p.gold != null) G.gold = Math.max(0, parseInt(p.gold, 10) || 0);
    if (p.stress) String(p.stress).split(",").forEach((v, i) => { if (G.roster[i]) G.roster[i].stress = +v || 0; });
    if (p.dead) for (let i = 0; i < (parseInt(p.dead, 10) || 0); i++) { const h = newHero(["knight", "hunter", "cantor"][i % 3]);
      G.graveyard.push({ name: h.name, cls: h.cls, level: i % 3, week: i + 1, cause: "Fell to the Hollow Steward." }); }
    if (p.modal) {
      if (p.modal === 'roster') villageRoster(true);
      else if (p.modal === 'hero') { heroDetail(G.roster[0].id, 'roster'); if (p.ask) dismissHero(G.roster[0].id); }
      else if (p.modal === 'board' || p.modal === 'journal') villageOpenBoard();
      else if (/^ws:/.test(p.modal)) worksModal(p.modal.slice(3));
      else if (vBuildOf(p.modal)) villageModal(p.modal);
      const mm = $("#modal-root .modal"); if (mm && p.mscroll) mm.scrollTop = parseInt(p.mscroll, 10) || 0;
    }
    await waitFor(() => $$('img').every(im => im.complete), 2500);
    await sleep(40);
  }
  /** ?works=stakes (nothing built) | 1 (lodge on plot 0 with a Level 2 worker, mine on plot 1 idle) | lodge | mine | veterans (that one only; the camp with a Level 1 trainee). */
  function worksFixture(w) {
    G.gold = Math.max(G.gold, 5000); if (w === 'stakes') return;
    while (G.roster.length < 6) G.roster.push(newHero('knight'));
    for (const id of ['lodge', 'mine', 'veterans']) if (w === '1' && id !== 'veterans' || w === id) worksRaise(id, id === 'lodge' ? 0 : 1);
    if (worksData().sites.lodge) { const h = G.roster[0]; h.level = 1; h.stress = 12; h.work = 'lodge'; }
    if (worksData().sites.veterans) { G.roster[0].xp = Math.max(G.roster[0].xp, 30); const h = G.roster[1]; h.level = 0; h.xp = 2; h.stress = 8; h.work = 'veterans'; }
  }
  /** Estate discovered with initial quests posted, then `done` counted estate expeditions. */
  function estateState(done) {
    G.locations.estate = 'discovered'; G.quests = defaultQuests(); revealInitialQuests();
    for (let i = 0; i < done; i++) questExpeditionDone(true);
  }
  /** The Drowned Mine discovered with every one of its quests posted; done = completed mine missions. */
  function mineState(done) {
    G.locations.mine = 'discovered'; revealInitialQuests(); const l = locationById('mine');
    l.missions.forEach(id => { if (!G.quests.revealed.includes(id)) G.quests.revealed.push(id); });
    G.quests.captives.lastshift = 'nun'; G.quests.done.mine = done || 0;
    G.path.best = Math.max(G.path.best, TUNE.exterior.mineCamp);
  }
  async function toEmbark(p) {
    await toHub(p || {});
    if (p && p.best != null) G.path.best = Math.max(0, parseInt(p.best, 10) || 0);
    if (p && p.bench) for (let i = 0; i < (parseInt(p.bench, 10) || 0); i++) {
      G.roster.push(newHero(['witch', 'alchemist', 'knight', 'hunter'][i % 4]));
    }
    if (p && p.rest) String(p.rest).split(',').forEach(i => { if (G.roster[+i]) G.roster[+i].resting = true; });
    if (p && p.stress) String(p.stress).split(',').forEach((v, i) => { if (G.roster[i]) G.roster[i].stress = +v || 0; });
    gotoEmbark();
    if (p && p.clear) clearParty();
    const mm = $('#modal-root .modal'); if (mm && p && p.mscroll) mm.scrollTop = parseInt(p.mscroll, 10) || 0;
    await sleep(60);
  }
  /** `party=alchemist,knight`: the first starting heroes become these classes (to see a hero in the scene). */
  function swapParty(p) {
    if (p && p.party) String(p.party).split(',').forEach((c, i) => {
      if (!CLASSES[c] || !G.roster[i]) return; const h = newHero(c); h.stress = 0; G.roster[i] = h;
    });
  }
  /** A rescue is posted: its place is found and somebody is held there. */
  function prisonState(id) { const l = missionLocation(MISSIONS.find(m => m.id === id)); G.locations[l.id] = 'discovered'; revealInitialQuests();
    if (!G.quests.revealed.includes(id)) G.quests.revealed.push(id); assignCaptives(); G.path.best = Math.max(G.path.best, locationCamp(l)); }
  /** The first room of a house: of `mission`, else of the short one. Never of whatever was played last: a place that is closed by now becomes
   *  the road, and "a dark walk indoors" was stopped by an ambush now and then. */
  async function toExplore(p) {
    await toHub({ estate: 1, best: p && p.best }); swapParty(p); gotoEmbark(); await sleep(60);
    UI.mission = 'short'; if (p && p.mission) { if (captiveIds().includes(p.mission)) prisonState(p.mission); else if (missionLocation(MISSIONS.find(m => m.id === p.mission) || MISSIONS[0]).id === 'mine') mineState(); UI.mission = p.mission; } // &mission=<id> &best=N: a scaled location mission (boss: &mission=boss)
    startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && !scene().busy, 10000);
    hideGuide();
    if (p && p.asleep) await toAsleep(p);
  }
  /** &mission=medium&asleep=1: in a room whose foes sleep, the choice open; &foes=a,b (who), &torch=N, &past=1 (the party has got past them). */
  async function toAsleep(p) {
    const s = scene(), r = EXP.map.rooms.find(x => asleepIn(x)), to = r.id; r.visited = true; r.owed = true; if (p.foes) r.asleep = p.foes.split(',').map(key => ({ key, hp: 9999 }));
    EXP.prevRoom = r.parent = EXP.map.adj[to][0]; EXP.room = to; if (p.torch) EXP.torch = +p.torch; stageAhead(); asleepAsk();
    if (p.past) { s.speed = 8; r.cleared = r.slept = true; r.owed = false; narrRelease(); updateHUD(); }
    await sleep(300); hideGuide();
  }
  /** Enter a fight with chosen enemies; hp/stress are per hero (fractions of max / absolute). */
  /** &enemies=a,b &hp=.5,1 &stress=0,80 &level=N (shown level of the party) &cls=knight,witch,.. (the party's classes, front to back)
      &pick=3|4|5 (their fourth skill) &third=3|4|5 (their third) &omen=F[,H] (foe F, from 0, has cast its shadow, meant for hero H) &open=F (foe F stands open) &sup=F (foe F is a superior). */
  async function toCombat(p) {
    await toExplore(p);
    partyHeroes().forEach((h, i) => { const c = (p.cls || '').split(',')[i];
      if (c) h.cls = c; if (p.level) h.level = +p.level - 1; if (p.pick) h.pick = +p.pick; if (p.third) h.third = +p.third; h.hp = maxHp(h); });
    const keys = (p.enemies || 'hound,servant,servant,doll').split(',');
    const room = EXP.map.rooms[EXP.room];
    room.type = 'battle'; room.cleared = false;
    room.fled = keys.map(key => ({ key, hp: 9999 })); // reuses the "fled room keeps its enemies" path
    scene().busy = false; enterRoomCombat();
    await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    const C = EXP.combat, hp = nums(p.hp), st = nums(p.stress);
    C.heroes.forEach((u, i) => {
      if (hp[i] != null) {
        u.hp = Math.max(1, Math.round(u.maxHp * hp[i]));
        u.dispHp = u.hp; u.trailHp = u.hp; u.hero.hp = u.hp;
      }
      if (st[i] != null) { u.hero.stress = st[i]; u.dispStress = st[i]; }
    });
    if (p.sup) { const u = C.enemies[nums(p.sup)[0] || 0]; if (SUPERIORS[u.key]) { supMake(u); C.sup = u.key; layoutCombat(); } }
    if (p.open) { hideGuide(); C.enemies[nums(p.open)[0] || 0].open = true; }
    if (p.omen) { const [f, h] = nums(p.omen), e = C.enemies[f || 0], kind = FOE_KIND[e.key];
      hideGuide(); C.omen = { by: e.uid, kind, to: kind === 'wind' ? null : C.heroes[h || 0].uid, dest: h > 1 ? 1 : 4, acts: 0, age: 0, fast: false }; msgLine(omenSay(C.omen)); }
    return C;
  }
  async function toSummary() { await toExplore(); finishExpedition(true); await sleep(200); }
  /** Exterior expedition fixture ("The Mountain Road"; a camp past the run's reach sets out from the last camp that reaches it):
      &start=N &depth=N &camp=N &road=curio|ambush &curio=<name> */
  async function toExterior(p) {
    await toEmbark();
    if (p.estate) G.locations.estate = 'discovered'; // the road then offers the next location's board
    const campN = parseInt(p.camp || (p.milestone === '1' ? '1' : '0'), 10) || 0;
    const startN = Math.max(0, parseInt(p.start || '0', 10) || 0, campN - TUNE.exterior.runCamps);
    if (G.path.best < startN) G.path.best = startN;
    UI.startCamp = startN; UI.mission = 'exterior'; applySuggestedProv(); startExpedition();
    await waitFor(() => UI.screen === 'expedition' && EXP && EXP.mode === 'exterior' && !scene().busy, 10000);
    hideGuide(); scene().enterT = 1;
    const targetDepth = campN > 0 ? campDepthOf(campN) : Math.max(0, parseInt(p.depth || '0', 10) || 0);
    for (let d = EXP.depth || 0; d < targetDepth; d++) {
      const nextId = (EXP.map.adj[EXP.room] || [])[0];
      if (nextId == null) break;
      const nxt = EXP.map.rooms[nextId];
      nxt.visited = true; nxt.cleared = true; nxt.parent = EXP.room;
      EXP.prevRoom = EXP.room; EXP.room = nextId; EXP.turns++; EXP.explored++;
      EXP.depth = nxt.depth || (d + 1); EXP.maxDepth = Math.max(EXP.maxDepth || 0, EXP.depth);
      EXP.foeDepth = EXP.depth; EXP.gold += 65;
      expandCrossroads(nextId);
    }
    { const r = EXP.map.rooms[EXP.room]; if (r.type === 'milestone') campRecordArrival(r); }
    if (p.person) meetPerson(p.person);
    if ((EXP.depth || 0) > 0 && !p.road) {
      showEvent('The Mountain Road', objectiveText());
    }
    if (p.road === 'curio') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'curio', curioName: (EXT_CURIOS.find(c => c.n === p.curio) || EXT_CURIOS[0]).n, resolved: false };
      startRoadCurio(EXP.roadLeg);
    } else if (p.road === 'ambush') {
      const nextId = (EXP.map.adj[EXP.room] || [])[0] || EXP.room;
      EXP.roadLeg = { from: EXP.room, to: nextId, branchIdx: 1, splitP: .52, eventKind: 'ambush', resolved: false };
      enterRoadAmbush(EXP.roadLeg);
      await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    }
    updateHUD(); await sleep(80);
    if (p.hero != null) { const h = partyHeroes()[parseInt(p.hero, 10) || 0]; if (h) expHeroOpen(h.id); await sleep(120); }
  }

  /** Stand before somebody: the first calm stop ahead becomes theirs (?fixture=exterior&start=5&person=smuggler). */
  function meetPerson(who) {
    const from = EXP.room, r = EXP.map.rooms[EXP.map.adj[from][0]];
    Object.assign(r, { type: 'person', who, cleared: false, visited: true, curio: null, parent: from }); EXP.room = r.id; EXP.depth = r.depth;
    if (who === 'gambler') wagerRoll(r, Math.max(1, stretchOf(r.depth)));
    EXP.gold = Math.max(EXP.gold, 900); personPic(who); updateHUD(); return r;
  }

  /** ?fixture=curio[&hero=N&curio=N]: an interior curio, approached (the choices are showing, hero N is out). */
  async function toCurio(p) {
    await toExplore(); const r = EXP.map.rooms[EXP.room];
    r.type = 'curio'; r.cleared = false; r.curio = CURIOS[parseInt(p.curio || '0', 10) % CURIOS.length].n;
    if (p.hero != null) DEV.errandHero = parseInt(p.hero, 10);
    scene().busy = false; await approachObject(); await sleep(150);
  }
  /** ?fixture=stash[&hero=N]: an interior stash, not yet approached (tap it: the hero loots in one click). */
  async function toStash(p) {
    await toExplore(); const r = EXP.map.rooms[EXP.room];
    r.type = 'treasure'; r.cleared = false; if (p.hero != null) DEV.errandHero = parseInt(p.hero, 10);
    scene().busy = false; updateHUD(); await sleep(150);
  }

  /** ?fixture=rescue[&mission=coldkeep&held=nun]: the last fight of a rescue, just won; the prisoner walks out (js/scene-freed.js). */
  async function toRescue(p) {
    const mission = p.mission || 'coldkeep'; await toExplore({ ...p, mission }); if (p.held) G.quests.captives[mission] = p.held;
    const M = EXP.map, r = M.rooms.find(q => q.type === 'boss'); EXP.prevRoom = M.adj[r.id][0]; EXP.room = r.id; r.visited = true; r.cleared = false;
    stageAhead(); await sleep(300); enterRoomCombat(); await waitFor(() => EXP.combat && EXP.combat.phase === 'player', 15000);
    await Promise.all(EXP.combat.enemies.map(killEnemy)); checkCombatEnd();
  }

  /** ?fixture=bug: the moment a bug of the Dev menu was reported (npm run shot -- --bug=<file>#<n> puts it in window.__devBug).
      Without one nothing is touched: every fixture replaces the campaign of the browser it runs in. */
  async function toBug() {
    const b = window.__devBug; if (!b) throw new Error('no bug: open one with npm run shot -- --bug=<file>#<n>');
    localStorage.clear(); await devBugShow(b); await waitFor(() => $$('img').every(im => im.complete), 2500); await sleep(600);
  }

  const FIXTURES = { bug: toBug, rescue: toRescue, curio: toCurio, stash: toStash, hub: toHub, village: toVillage, embark: toEmbark, explore: toExplore, combat: toCombat, summary: toSummary, exterior: toExterior };
  async function runFixture(name, p) {
    window.__fixtureReady = false;
    const f = FIXTURES[name];
    if (!f) throw new Error('unknown fixture ' + name + ' (have: ' + Object.keys(FIXTURES).join(', ') + ')');
    const r = await f(p || Object.fromEntries(q.entries()));
    window.__fixtureReady = true;
    return r;
  }

  Object.assign(DEV, { buildAll, mineState, prisonState, toHub, toVillage, toEmbark, toExplore, toCombat, toSummary, toRescue, toExterior, meetPerson, runFixture });
  window.__dev = { runFixture };
})(window.DEV);
