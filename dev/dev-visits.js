/* The Hollow Estate: checks of the village visits (run inside smoke(); suite tag "visit").
   Rules of js/village-visit.js driven directly (when somebody comes, what each choice gives and costs, what it leaves behind), then the
   figure, the window, and the Notice Board tile of js/village-visitor.js. */
'use strict';
(function (DEV) {
  const T = () => TUNE.visits.who;
  /** The purse as one line, so a step can compare it at once. */
  const purse = () => [G.gold, G.crests, G.busts].join('/');
  /** `who` waits in a fresh built village on day one of the road (prices ×1); the purse is 2000g, 12 crests, 5 busts. */
  async function meet(who, p = {}) {
    await DEV.toVillage({ best: '0', freeze: '1', visit: who, ...p }); G.gold = 2000; G.crests = 12; G.busts = 5; renderVillage(); return visitNow();
  }
  /** Stress of every hero, set to `n` first. */
  const calm = n => G.roster.forEach(h => { h.stress = n; });
  const stress = () => [...new Set(G.roster.map(h => h.stress))].join();
  const opt = id => visitOpts().find(o => o.id === id);

  async function smokeVisitWeeks(step) {
    await step('visits: from week 3, about every other week, never two in a row, nobody again before the others; unanswered = gone', async () => {
      await DEV.toVillage({ best: '0', freeze: '1' }); const came = [], gaps = []; let last = 0;
      for (let n = 0; n < 60; n++) {
        G.roster.forEach(h => { h.stress = 30; }); for (const k in G.store) G.store[k] = storeCap(k); G.crests = 9; delete visitData().heir; G.roster.length = Math.min(G.roster.length, 6);
        if (n % 3 === 0) G.graveyard.push({ name: 'A B', cls: 'knight', level: 1, weapon: 2, week: G.week });
        passWeek(); const v = visitNow(); if (!v) continue; if (G.week < TUNE.visits.from) return 'too early: week ' + G.week;
        if (last) gaps.push(G.week - last); last = G.week; came.push(v.k);
      }
      if (gaps.some(g => g < 2)) return 'two weeks in a row'; const avg = gaps.reduce((a, g) => a + g, 0) / gaps.length;
      if (avg < 2 || avg > 3) return 'one visit in ' + avg.toFixed(2) + ' weeks'; const all = Object.keys(VISITORS).filter(k => !VISITORS[k].sure && !VISITORS[k].cause).length;
      if (came.some((k, i) => came.slice(Math.max(0, i - 3), i).includes(k))) return 'the same one again after fewer than three others: ' + came;
      return new Set(came.slice(0, all)).size === all || 'somebody came twice in the first round: ' + came.slice(0, all);
    });
    await step('visits: nobody comes without a reason (calm heroes, empty shelves, no Tavern, no Blacksmith, nobody fallen, nothing to build)', async () => {
      await DEV.toVillage({ best: '0', freeze: '1', demolish: 'tavern,smith', up: '3' }); calm(0); G.store = { food: 1 }; G.graveyard = []; G.crests = G.busts = 0;
      while (G.roster.length < rosterCap()) G.roster.push(newHero('knight'));
      G.upgrades.smith = G.upgrades.guild = 9; worksRaise('lodge', 0); worksRaise('mine', 1);
      const can = Object.keys(VISITORS).filter(k => VISITORS[k].ok()); return !can.length || 'they still come: ' + can;
    });
    await step('visits: a save keeps the visitor and the favours; a broken one is cleaned', async () => {
      await meet('thief'); const goods = JSON.stringify(visitNow().goods); visitData().job = 'cheap'; visitData().heir = 12;
      const g = normalizeSave(JSON.parse(JSON.stringify(G))); if (JSON.stringify(g.visit.now.goods) !== goods || g.visit.job !== 'cheap' || g.visit.heir !== 12) return 'lost: ' + JSON.stringify(g.visit);
      G.visit = /** @type {any} */ ({ now: { k: 'nobody' }, seen: ['monk', 'x'], job: 'free', gift: -2, last: 'x' }); const b = normalizeSave(JSON.parse(JSON.stringify(G))).visit;
      if (JSON.stringify(b) !== '{"seen":["monk"],"last":0}') return 'not cleaned: ' + JSON.stringify(b);
      delete G.visit; return !visitNow() && !normalizeSave(JSON.parse(JSON.stringify(G))).visit.now || 'an old save has a visitor';
    });
  }

  async function smokeVisitBuilders(step) {
    await step('visits carpenter: the crew raises the next job at once and leaves the builders free; also the job under way', async () => {
      await meet('carpenter', { demolish: 'graveyard' }); G.village.owned = villageData().owned.filter(id => id !== 'graveyard'); const x = T().carpenter.gold;
      visitDo('crew'); if (visitNow() || Number(G.gold) !== 2000 - x) return 'crew: ' + G.gold;
      buyUpgrade('tavern'); if (G.upgrades.tavern !== 1 || villageJob()) return 'the level is not up at once'; if (villageData().done) return 'its news still waits';
      buyUpgrade('abbey'); if (G.upgrades.abbey !== 0 || !villageJob()) return 'the favour was not used up';
      visitCome('carpenter'); visitDo('crew'); return Number(G.upgrades.abbey) === 1 && !villageJob() && visitData().job === undefined || 'the job under way does not stand';
    });
    await step('visits carpenter: his advice takes a quarter off the next job; calling it off gives back what was paid and the advice', async () => {
      await meet('carpenter'); const full = vUpOf('smith').cost(0).crests, cut = Math.ceil(full * (1 - T().carpenter.cut)); visitDo('advice');
      if (upCost(vUpOf('smith')).crests !== cut || workCost('mine') !== TUNE.works.sites.mine.cost * .75) return 'prices: ' + upCost(vUpOf('smith')).crests + ' ' + workCost('mine');
      buyUpgrade('smith'); if (G.crests !== 12 - cut) return 'paid ' + (12 - G.crests); if (upCost(vUpOf('tavern')).crests !== 3) return 'the next one is cheap too';
      G.village = JSON.parse(JSON.stringify(G.village)); villageJobStop(); if (Number(G.crests) !== 12 || visitData().job !== 'cheap') return 'not given back: ' + G.crests;
      worksBuild('lodge', 0); if (Number(G.gold) !== 2000 - TUNE.works.sites.lodge.cost * .75) return 'lodge: ' + G.gold; passWeek(); return !!worksData().sites.lodge || 'the lodge does not stand';
    });
    await step('visits monk: −20 stress for all; for the village it is free but no paid work starts this week; for the heroes it costs busts', async () => {
      await meet('monk'); calm(30); visitDo('all'); if (stress() !== '10' || purse() !== '2000/12/5') return 'all: ' + stress() + ' ' + purse();
      if (!/mass/.test(villageBusyWhy()) || upgradesReady().length || worksReady().length) return 'the builders still work'; buyUpgrade('tavern'); if (villageJob()) return 'a job was given';
      passWeek(); if (villageBusyWhy()) return 'still at mass next week';
      await meet('monk'); calm(12); visitDo('heroes'); if (stress() !== '0' || G.busts !== 3 || villageBusyWhy()) return 'heroes: ' + stress() + ' ' + purse();
      await meet('monk'); buyUpgrade('tavern'); return visitDo('all') === null && !!visitNow() || 'the builders were taken from their job';
    });
  }

  async function smokeVisitPeople(step) {
    await step('visits thief: half of every shelf is gone; a hero brings it back with 2 crests and rests; let go = gone', async () => {
      await DEV.toVillage({ best: '0', freeze: '1' }); G.store = { food: 7, oil: 4 }; while (G.roster.length < 5) G.roster.push(newHero('knight')); const was = G.crests;
      visitCome('thief'); if (G.store.food !== 4 || G.store.oil !== 2) return 'taken: ' + JSON.stringify(G.store); const h = G.roster[4];
      if (visitDo('hunt') !== null || visitDo('hunt', 'nobody') !== null) return 'nobody was sent'; visitDo('hunt', h.id);
      if (Number(G.store.food) !== 7 || Number(G.store.oil) !== 4 || G.crests !== was + 2 || !h.resting) return 'back: ' + JSON.stringify(G.store) + purse();
      visitCome('thief'); visitDo('let'); if (Number(G.store.food) !== 4) return 'let go: ' + G.store.food;
      visitCome('thief'); G.roster.forEach(x => { x.resting = x !== h; }); G.village.houses.coach && villageDemolish('coach'); return !!opt('hunt').why || 'the last ready hero could go';
    });
    await step('visits family: 4 food; in 3 weeks the eldest joins free, a level below the best, with 2 good quirks; a full roster waits; or 150g', async () => {
      await meet('family'); G.roster[0].level = 3; G.store.food = 3; if (!/1 more ration/.test(opt('take').why)) return 'too little food: ' + opt('take').why;
      G.store.food = 6; visitDo('take'); const n = G.roster.length; if (G.store.food !== 2) return 'food ' + G.store.food; passWeek(); passWeek(); if (G.roster.length !== n) return 'too early';
      while (G.roster.length < rosterCap()) G.roster.push(newHero('knight')); passWeek(); if (G.roster.length > rosterCap()) return 'no room, still came';
      G.roster.length = n; passWeek(); const h = G.roster[n]; if (!h || h.level !== 2 || h.stress || new Set(h.quirks).size !== 2 || h.quirks.some(q => !byKey(QUIRKS_POS, q))) return 'eldest: ' + JSON.stringify(h);
      if (visitData().came !== h.id || visitData().heir) return 'no news of the arrival'; await meet('family'); visitDo('guide'); return G.gold === 2150 || 'paid ' + G.gold;
    });
    await step('visits merchant: crests and busts one for one, up to 6; a spare trinket for one of his, never a worn one', async () => {
      await meet('merchant'); if (opt('swap').rows().map(r => r.arg).join() !== 'c6,c4,c2,b4,b2') return 'rates: ' + opt('swap').rows().map(r => r.arg);
      visitDo('swap', 'c6'); if (purse() !== '2000/6/11') return 'swap: ' + purse(); if (visitNow()) return 'he stays';
      await meet('merchant'); G.roster[0].trinkets = ['t3']; const [a] = visitNow().wares, n = G.trinkets.length; if (G.trinkets.includes(a)) return 'sells what you own';
      if (visitDo('ware0', 't3') !== null) return 'took a worn trinket'; visitDo('ware0', 't4'); return G.trinkets.length === n && G.trinkets.includes(a) && !G.trinkets.includes('t4') || 'trade: ' + G.trinkets;
    });
    await step('visits dice, soldier: the bet pays 500 or nothing; the heroes’ game; 3 XP for 15 stress; 20% off at the Blacksmith for the week', async () => {
      const seen = new Set(); for (let i = 0; i < 24; i++) { if (!i) await meet('dice'); else visitCome('dice'); G.gold = 2000; visitDo('bet'); seen.add(G.gold); }
      if ([...seen].sort().join() !== '1800,2300') return 'bets end at ' + [...seen]; visitCome('dice'); calm(30); G.gold = 2000; visitDo('play'); if (Number(G.gold) !== 1880 || stress() !== '20') return 'game: ' + purse();
      await meet('soldier'); const h = G.roster[0], xp = h.xp; h.stress = 95; if (visitDo('train', h.id) !== null) return 'a strained hero was drilled'; h.stress = 20; visitDo('train', h.id);
      if (h.xp !== xp + 3 || h.stress !== 35) return 'drill: ' + h.xp + '/' + h.stress; const full = heroUpCost(h, 'weapon'), sk = heroUpCost(h, 'skill'); visitCome('soldier'); visitDo('smith');
      if (heroUpCost(h, 'weapon') !== Math.round(full * .8 / 5) * 5 || heroUpCost(h, 'skill') !== sk) return 'smith: ' + heroUpCost(h, 'weapon') + ' of ' + full; passWeek(); return heroUpCost(h, 'weapon') === full || 'still cheap next week';
    });
    await step('visits widow: names the fallen; 200g for calm and 2 busts, or +5 stress (never to the breaking point) and the weapon for the next recruit', async () => {
      await meet('widow'); if (!/Matěj Kovář/.test(VISITORS.widow.say(visitNow()))) return 'she names nobody'; calm(30); visitDo('pay'); if (purse() !== '1800/12/7' || stress() !== '20') return 'pay: ' + purse() + ' ' + stress();
      visitCome('widow'); calm(30); G.roster[0].stress = TUNE.stress.resolve - 2; visitDo('refuse'); if (G.roster[0].stress !== TUNE.stress.resolve - 1 || G.roster[1].stress !== 35) return 'refuse: ' + stress();
      const i = G.coach.findIndex(x => recruitCost(x) === 0); recruit(i); const h = G.roster[G.roster.length - 1]; if (h.weapon !== 3) return 'the recruit has weapon ' + h.weapon;
      G.coach.push(newHero('knight')); recruit(G.coach.length - 1); return G.roster[G.roster.length - 1].weapon === 0 || 'the gift was given twice';
    });
  }

  /** `n` heroes with +`gear` everywhere and level `lv` fell this week; then the week turns. */
  function disaster(n, gear, lv = 3) {
    for (let i = 0; i < n; i++) G.graveyard.push({ name: 'A B', cls: 'knight', level: lv, weapon: gear, armor: gear, skill: gear, week: G.week });
    passWeek(); return visitNow() && visitNow().k;
  }
  async function smokeVisitQuarter(step) {
    await step('visits quartermaster: for sure the week after three fall, even two weeks running; never for two, for bare recruits or by turn', async () => {
      await DEV.toVillage({ best: '0', freeze: '1' }); G.graveyard = []; const chance = TUNE.visits.chance; TUNE.visits.chance = 0;
      try {
        if (disaster(2, 4)) return 'came for two'; if (disaster(3, 0)) return 'came for bare recruits'; if (disaster(3, 4) !== 'quarter') return 'did not come for three';
        if (visitData().seen.includes('quarter')) return 'took a turn'; if (disaster(4, 4) !== 'quarter') return 'not two weeks running'; passWeek(); return !visitNow() || 'still here after his week';
      } finally { TUNE.visits.chance = chance; }
    });
    await step('visits quartermaster: dismissed heroes never call him, not even beside two who really fell', async () => {
      await DEV.toVillage({ best: '0', freeze: '1' }); G.graveyard = []; G.gold = 9000; const chance = TUNE.visits.chance; TUNE.visits.chance = 0;
      const send = n => { for (let i = 0; i < n; i++) { const h = newHero('knight', 4); Object.assign(h, { weapon: 5, armor: 5, skill: 5 }); G.roster.push(h); UI.heroAsk = h.id; dismissYes(h.id); if (heroById(h.id)) return 'not dismissed'; } return ''; };
      try { const bad = send(4); if (bad) return bad; passWeek(); if (visitNow()) return 'came for the dismissed'; send(3); return !disaster(2, 5) || 'counted the dismissed with the fallen'; }
      finally { TUNE.visits.chance = chance; }
    });
    await step('visits quartermaster: his stores cut gear up to the +level of the fallen, hiring, care and supplies, for the weeks promised; a save keeps it', async () => {
      await DEV.toVillage({ best: '12', freeze: '1' }); G.graveyard = []; if (disaster(3, 4) !== 'quarter') return 'not here';
      const h = G.roster[0], T0 = T().quarter; Object.assign(h, { weapon: 3, armor: 4, skill: 0, level: 3 }); const vet = newHero('knight', 3);
      const all = () => [heroUpCost(h, 'weapon'), heroUpCost(h, 'skill'), heroUpCost(h, 'armor'), recruitCost(vet), reliefCost('abbey', h), reliefCost('tavern', h), sanCost('aff', h), sanCost('quirk', h), provPrice('oil')], was = all();
      visitDo('stores'); const now = all(), off = now.map((x, i) => x / was[i]);
      if (now[2] !== was[2]) return 'gear past +4 is cheaper too'; if (off.some((x, i) => i !== 2 && Math.abs(x - (1 - T0.cut)) > .06)) return 'shares: ' + off.map(x => x.toFixed(2));
      visitData().smith = G.week; if (heroUpCost(h, 'weapon') !== now[0]) return 'the soldier adds up with him'; delete visitData().smith;
      const g = normalizeSave(JSON.parse(JSON.stringify(G))); if (JSON.stringify(g.visit.help) !== JSON.stringify(visitData().help)) return 'lost in a save: ' + JSON.stringify(g.visit);
      for (const p of ['smith', 'guild', 'coach', 'tavern', 'abbey', 'sanitarium', 'shop']) { villageHouse(p); if (!/quartermaster/.test($('#modal-root').textContent)) return 'no word of it at ' + p; closeModal(); }
      G.graveyard = []; let n = 0; while (heroUpCost(h, 'weapon') === now[0] && n < 30) { passWeek(); n++; }
      return n === T0.weeks && all().join() === was.join() && !visitData().help || `open for ${n} weeks, promised ${T0.weeks}`;
    });
    await step('visits quartermaster: or three of his men, in the classes of the best fallen, a level and a step of gear below; as many as fit; no discount then', async () => {
      await DEV.toVillage({ best: '0', freeze: '1' }); G.graveyard = []; G.roster.length = 4; for (const [c, l] of /** @type {[string, number][]} */([['hunter', 1], ['witch', 4], ['cantor', 0], ['knight', 3]])) G.graveyard.push({ name: 'A B', cls: c, level: l, weapon: 4, armor: 3, skill: 0, week: G.week });
      passWeek(); const n = G.roster.length; visitDo('men'); const got = G.roster.slice(n).map(h => [h.cls, h.level, h.weapon, h.armor, h.skill, h.hp === maxHp(h)].join());
      if (got.join('|') !== 'witch,3,3,2,0,true|knight,2,3,2,0,true|hunter,0,3,2,0,true') return 'who joined: ' + got.join('|'); if (visitCheap() !== 1) return 'and the stores too';
      while (G.roster.length < rosterCap() - 1) G.roster.push(newHero('knight')); visitCome('quarter'); if (opt('men').why || visitDo('men') === null || G.roster.length !== rosterCap()) return 'one place left: ' + G.roster.length;
      visitCome('quarter'); return !!opt('men').why && visitDo('men') === null || 'joined a full roster';
    });
  }

  /** The week behind us as the archivist wrote it; then the week turns. */
  const trip = t => { bookWeek().trip = /** @type {any} */ ({ m: 'exterior', how: 'camp', who: G.roster.map(h => ({ n: h.name, c: h.cls })), ...t }); passWeek(); return visitNow() && visitNow().k; };
  const road = (camp = 1, o = {}) => trip({ from: 0, camp, ...o });
  /** A hero of level `lv` (0-based) falls the way they fall in a fight; the week turns. */
  function fall(lv, o = {}) { const h = newHero('knight', lv); Object.assign(h, { weapon: 4, armor: 3, skill: 2, ...o }); G.roster.push(h); digGrave(h, 'a test'); passWeek(); return h; }
  /** A quiet village: nobody comes by turn. */
  async function quiet(run) { await DEV.toVillage({ best: '5', freeze: '1' }); G.graveyard = []; G.gold = 9000; G.crests = 12; G.busts = 5; const chance = TUNE.visits.chance; TUNE.visits.chance = 0; delete visitData().now; G.week = 9;
    try { return await run(); } finally { TUNE.visits.chance = chance; } }

  async function smokeVisitCause(step) {
    /** Death can ask only for this. */
    const only = (ask, run) => quiet(() => { G.gold = ask === 'gold' ? 9000 : 100; if (ask !== 'house') for (const id of ['tavern', 'smith', 'guild', 'abbey', 'sanitarium']) { villageDemolish(id); const v = villageData(); v.owned = v.owned.filter(x => x !== id); }
      G.roster.forEach(h => { h.level = ask === 'hero' ? 2 : 0; }); return run(); });
    await step('visits death: comes when a veteran really fell, gold or not; never for a recruit, a dismissed hero or three at once', () => quiet(() => {
      const k = () => visitNow() && visitNow().k; G.gold = 0; fall(1); if (k()) return 'came for a recruit';
      const d = newHero('knight', 4); G.roster.push(d); G.gold = 9000; UI.heroAsk = d.id; dismissYes(d.id); passWeek(); if (k()) return 'came for the dismissed'; if (disaster(3, 4) !== 'quarter') return 'three fell: ' + k();
      G.gold = 0; fall(4); if (k() !== 'death' || visitNow().ask === 'gold') return 'a poor village: ' + JSON.stringify(visitNow()); passWeek(); return !k() && !G.graveyard.some(x => x.hero) || 'the offer or its hero stays for good';
    }));
    await step('visits death, for gold: half of it, at least 5,000, named on arrival; the hero is back with level and gear, 60 stress, a new bad quirk, resting; once only; a save keeps it', () => only('gold', () => {
      const n = G.roster.length, h = fall(4, { quirks: [] }); if (visitNow().ask !== 'gold' || visitNow().price !== T().death.gold) return 'price ' + JSON.stringify(visitNow());
      G.gold = 4000; if (!opt('back').why || visitDo('back') !== null) return 'spending first makes it cheaper'; G.gold = 9000; const s = normalizeSave(JSON.parse(JSON.stringify(G))); if (s.visit.now.price !== 5000 || s.visit.now.ask !== 'gold' || !s.graveyard.some(d => d.hero)) return 'lost in a save';
      visitDo('back'); const b = G.roster[n]; if (!b || b.id !== h.id || Number(G.gold) !== 4000 || G.graveyard.length) return 'not back: ' + G.gold + ' ' + G.graveyard.length;
      if (b.level !== 4 || b.weapon !== 4 || b.stress !== T().death.stress || b.quirks.length !== 1 || !b.resting || b.hp !== maxHp(b) || b.trinkets.length) return 'comes back as ' + JSON.stringify(b);
      G.gold = 90000; digGrave(b, 'a test'); passWeek(); if (visitNow() && VISITORS[visitNow().k].sure) return 'gave the same hero back twice'; delete visitData().now; G.gold = 20000; fall(4); return visitNow().price === 10000 || 'half of 20,000 is ' + visitNow().price;
    }));
    await step('visits death, for a house: the most upgraded one but never the Stagecoach, with charter and upgrades; demolishing it first does not help; a save keeps it', () => only('house', () => {
      G.upgrades.coach = 3; G.upgrades.smith = 2; G.upgrades.guild = 1; const h = fall(4); if (visitNow().ask !== 'house' || visitNow().want !== 'smith') return 'asked for ' + JSON.stringify(visitNow());
      if (normalizeSave(JSON.parse(JSON.stringify(G))).visit.now.want !== 'smith') return 'lost in a save'; villageDemolish('smith'); if (opt('back').why) return 'demolished, and Death is cheated: ' + opt('back').why;
      visitDo('back'); renderVillage(); return !!heroById(h.id) && !villageHouses().smith && !villageOwned('smith') && G.upgrades.smith === 0 && villageCost('smith') > 0 && Number(G.gold) === 100 || JSON.stringify([villageData().owned, G.upgrades]);
    }));
    await step('visits death, for a hero: the least of those near the fallen in level, never a recruit; room or not; the one taken brings nobody next week', () => only('hero', () => {
      G.roster[0].level = 0; G.roster[1].level = 3; G.roster[2].weapon = 5; const want = G.roster[3]; G.roster.slice(4).forEach(x => { x.weapon = 5; }); while (G.roster.length < rosterCap()) G.roster.push(newHero('knight', 0));
      const h = fall(4); if (visitNow().ask !== 'hero' || visitNow().want !== want.id) return 'asked for ' + JSON.stringify([visitNow(), want.id]); if (opt('back').why) return 'a full roster: ' + opt('back').why;
      visitDo('back'); if (!heroById(h.id) || heroById(want.id) || G.roster.length !== rosterCap()) return 'not swapped'; passWeek(); return (!visitNow() || visitNow().k !== 'death') && G.graveyard.length === 1 || 'Death comes for the one they took';
    }));
    await step('visits death: two veterans fell = the player picks which one comes back, the other stays dead; refusing costs nothing and calms all', () => only('gold', () => {
      const a = newHero('witch', 3); G.roster.push(a); digGrave(a, 'a test'); const b = fall(4); if (opt('back').rows().map(r => r.arg).join() !== [b.id, a.id].join()) return 'to pick from: ' + JSON.stringify(opt('back').rows().length);
      if (visitDo('back') !== null) return 'nobody was picked'; visitDo('back', a.id); if (!heroById(a.id) || heroById(b.id) || G.graveyard.length !== 1) return 'the wrong one, or both'; fall(4); calm(30); visitDo('rest'); return stress() === '20' && Number(G.gold) === 4000 || purse() + ' ' + stress();
    }));
    await step('visits pilgrims: once after the first win over a boss; gifts or a feast', () => quiet(() => {
      if (trip({ m: 'boss', at: 'estate', how: 'boss' })) return 'came for a boss beaten before'; if (trip({ m: 'boss', at: 'estate', how: 'boss', seal: true }) !== 'pilgrims') return 'did not come';
      visitDo('gifts'); if (purse() !== '9000/14/7') return 'gifts: ' + purse(); passWeek(); passWeek(); if (visitNow()) return 'thank twice'; visitCome('pilgrims'); calm(30); visitDo('feast'); return stress() === '5' && G.gold < 9000 || 'feast: ' + purse() + ' ' + stress();
    }));
    await step('visits deserter: once for each quest given up, never for the road; the lesson is for those who were there', () => quiet(() => {
      G.roster.push(newHero('witch', 0)); const away = G.roster[G.roster.length - 1], who = G.roster.slice(0, -1).map(h => ({ n: h.name, c: h.cls }));
      if (trip({ from: 0, how: 'lost' })) return 'came for the road'; if (trip({ m: 'long', at: 'estate', how: 'back', who }) !== 'deserter') return 'did not come'; calm(20);
      const rows = opt('lesson').rows(); if (!rows.length || rows.some(r => r.arg === away.id)) return 'who learns: ' + rows.length; const h = rows[0].hero, xp = h.xp; visitDo('lesson', h.id); if (h.xp !== xp + 3 || h.stress !== 35 || G.gold >= 9000) return 'lesson: ' + h.xp + '/' + h.stress;
      passWeek(); if (trip({ m: 'long', at: 'estate', how: 'back' })) return 'came twice for one quest'; passWeek(); return trip({ m: 'medium', at: 'estate', how: 'back' }) === 'deserter' || 'does not come for another quest';
    }));
    await step('visits hunter: after three expeditions on the road without a new camp; the bet needs a new camp and nobody lost, in time; not again for weeks', () => quiet(() => {
      road(); road(5, { best: true }); road(); if (road()) return 'came too early'; if (road() !== 'hunter') return 'did not come'; const best = pathBest(), n = G.trinkets.length; visitDo('bet');
      if (G.gold >= 9000 || visitData().hunt.camp !== best + 1) return 'bet: ' + JSON.stringify(visitData().hunt); if (!visitNote('bet').includes(String(best + 1))) return 'no word on the board';
      road(best); if (!visitData().hunt) return 'an old camp ends it'; const c = G.crests; road(best + 1, { best: true }); if (visitData().hunt || !visitData().bet.won || G.trinkets.length !== n + 1 || G.crests <= c) return 'not paid: ' + JSON.stringify(visitData().bet);
      for (let i = 0; i < 3; i++) if (road() === 'hunter') return 'back at once'; G.week += 9; if (road() !== 'hunter') return 'never again'; visitDo('bet'); road(best + 9, { best: true }); return visitData().bet.won === true || 'second bet';
    }));
    await step('visits hunter: the bet is lost when somebody falls on the way or the time is up', () => quiet(() => {
      visitCome('hunter'); visitDo('bet'); const t = G.trinkets.length, b = visitData().hunt; G.gold = 100; const h = newHero('knight', 0); G.roster.push(h); digGrave(h, 'a test'); road(b.camp, { best: true }); if (!visitData().hunt) return 'over too soon or won with a grave';
      while (visitData().hunt && G.week < 30) road(1); return G.week === b.until + 1 && visitData().bet.won === false && G.trinkets.length === t || 'ended in week ' + G.week + ': ' + JSON.stringify(visitData().bet);
    }));
    await step('visits tax collector: only above 15,000g; a fifth named on arrival; paying buys peace, refusing or no answer upsets all', () => quiet(() => {
      G.gold = T().tax.from; passWeek(); if (visitNow()) return 'came too early'; G.gold = 20000; passWeek(); if (visitNow().k !== 'tax') return 'did not come'; visitDo('pay'); if (Number(G.gold) !== 16000) return 'paid ' + (20000 - G.gold);
      let n = 0; while (!visitNow() && n < 40) { passWeek(); n++; } if (n !== T().tax.wait) return 'back after ' + n; calm(20); visitDo('refuse'); if (stress() !== '35') return 'refuse: ' + stress();
      n = 0; while (!visitNow() && n < 40) { passWeek(); n++; } calm(20); passWeek(); return n === T().tax.soon && stress() === '35' || 'no answer: ' + stress() + ' after ' + n;
    }));
    await step('visits with a reason go before the turn, but never two weeks running; the turn-takers still come without one', () => quiet(() => {
      G.gold = 20000; calm(30); TUNE.visits.chance = 1; passWeek(); if (visitNow().k !== 'tax') return 'first: ' + visitNow().k; G.gold = 2000; passWeek(); if (visitNow()) return 'two weeks running'; passWeek(); const k = visitNow() && visitNow().k; return !!k && !VISITORS[k].cause && !VISITORS[k].sure || 'then: ' + k;
    }));
  }

  async function smokeVisitMap(step) {
    const near = (el, x, y, r) => { const a = el.getBoundingClientRect(), cs = +$('#vworld').dataset.cs; return Math.hypot(a.x + a.width / 2 - x, a.bottom - y) < r * cs; };
    const fig = () => /** @type {HTMLElement} */ ($('.vvisit'));
    await step('visits map: they wait by the Notice Board, by the gate fire while none stands; the news says so once; not in the way while building', async () => {
      await meet('monk'); const b = $('.vh[data-house="board"]').getBoundingClientRect(); if (!near(fig(), b.x + b.width / 2, b.bottom, 2.3)) return 'not by the board';
      if (!/monk waits at the Notice Board/.test($('#toast').textContent) || !visitNow().told) return 'news: ' + $('#toast').textContent;
      $('#toast').textContent = ''; renderVillage(); if ($('#toast').textContent) return 'said twice'; villageBuild(); if (!fig() || getComputedStyle($('.vvisit')).pointerEvents !== 'none') return 'gone or in the way in Build'; villageBuild();
      villageDemolish('board'); render(); const f = $('.vgfire').getBoundingClientRect(); return near(fig(), f.x + f.width / 2, f.y + f.height / 2, 2) || 'not by the fire';
    });
    /* what the player sees and hits in the middle of a plate; ten villages laid out at random */
    const hits = el => { const r = el.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && !!e.closest('.vvisit'); };
    const reach = async () => {
      await meet('dice'); const w = $('.vvisit .visit-p').getBoundingClientRect().width / +$('#vworld').dataset.cs; if (Math.abs(w - .4) > .02) return 'not as big as the villagers: ' + w;
      let s = 7; const rnd = n => (s = s * 16807 % 2147483647) % n;
      for (let n = 0; n < 10; n++) {
        const h = /** @type {Record<string, number[]>} */ ({}); for (const b of [...VBUILD].sort(() => rnd(3) - 1)) for (let t = 0; t < 300 && !h[b.id]; t++) { const x = rnd(VGRID), y = rnd(VGRID); if (vFits(h, x, y, b.id)) h[b.id] = [x, y]; }
        villageData().houses = h; render(); fig().scrollIntoView({ block: 'center', inline: 'center' }); const at = ` (village ${n}: ${JSON.stringify(h)})`;
        if (!hits(fig().querySelector('.vl'))) return 'the visitor cannot be tapped' + at;
        const bad = $$('#vworld .vl').find(l => !fig().contains(l) && hits(l)); if (bad) return `a tap on ${bad.textContent} opens the visit` + at;
      }
      return true;
    };
    await step('visits map: as big as the villagers; in any village they can be tapped and cover no plate of a house or the Road Gate', reach);
    await step('visits upright phone: the same on a phone held upright', async () => innerHeight < innerWidth || reach());
    await step('visits window: tap, choose, the purse and the map follow; rows for a hero; Back; it closes when they are gone', async () => {
      await meet('monk'); fig().click(); const m = () => $('#modal-root [data-vh="visit"]'); if (!m() || $$('#modal-root [data-act="visitTake"]').length !== 2) return 'no window with two choices';
      if (m().textContent.length > 700) return 'too long to read: ' + m().textContent.length; $('#modal-root [data-act="visitTake"][data-a1="heroes"]').click();
      if (m() || fig() || G.busts !== 3 || !/^−2 /.test($('#toast').textContent) || !$('#toast .gem.bust')) return 'after the answer: ' + $('#toast').textContent;
      await meet('soldier'); fig().click(); $('#modal-root [data-act="visitPick"]').click(); const rows = $$('#modal-root .pg-row').length; if (rows !== visitPupils().length || !rows) return 'heroes to train: ' + rows;
      $('#modal-root [data-act="visitPick"][data-a1=""]').click(); if ($$('#modal-root .pg-row').length) return 'Back does not go back';
      G.gold = 0; delete visitData().now; render(); return !m() || 'the window stays open without them';
    });
    await step('visits window: every choice says what it gives and what it costs, with what you have; who trains shows the way to the next level', async () => {
      for (const k in VISITORS) {
        await meet(k); G.gold = Math.max(G.gold, visitNow().price || 0); fig().click(); const cards = $$('#modal-root .btn-offer'); if (cards.length !== visitOpts().length || cards.length < 2) return k + ': choices ' + cards.length;
        for (const c of cards) {
          const t = c.textContent, gain = c.querySelector('.pos'), cost = c.querySelector('.neg') || /costs you nothing/.test(t);
          if (!gain || !cost && !/^Swap/.test(t)) return `${k}: no gain or no cost in ${t}`; if (/undefined|NaN|null/.test(t)) return k + ': ' + t;
          const pay = [...c.querySelectorAll('.neg')].find(x => /Cost: [\d,]+g/.test(x.textContent)); if (pay && !/you have [\d,]+g/.test(pay.textContent)) return k + ' does not say what you have: ' + t;
        }
        const sheet = $('#modal-root .modal').getBoundingClientRect(), pic = $('#modal-root .person-pic').getBoundingClientRect();
        if (pic.height < 30 || pic.top < sheet.top || pic.right > sheet.right || pic.left < sheet.left) return k + ': the picture of the visitor is not in the window';
        if (!/No answer/.test($('#modal-root .modal').textContent)) return k + ': nothing about no answer';
      }
      await meet('soldier'); G.roster[0].level = 0; G.roster[0].xp = xpForLevel(1) - 1; fig().click(); $('#modal-root [data-act="visitPick"]').click();
      return /Level 2/.test($('#modal-root .pg-mid').textContent) || 'no word on the next level: ' + $('#modal-root .pg-mid').textContent;
    });
    await step('visits discounts: a lower price stands beside the old one crossed out, on the button and in the Build tray; without one nothing is crossed out', async () => {
      const marks = sel => $$(sel).map(b => b.querySelector('s') ? `${b.querySelector('s').textContent}>${b.querySelector('ins').textContent}` : '-');
      const forge = () => { villageHouse('smith'); const m = marks('#modal-root [data-act="upWeapon"]'); closeModal(); return m; };
      await meet('carpenter'); G.roster[0].weapon = 0; G.roster[0].level = 0; if (forge().some(m => m !== '-')) return 'crossed out without a discount: ' + forge();
      const h = G.roster[0], full = heroUpCost(h, 'weapon'); visitData().smith = G.week; const want = `${gFmt(full)}>${gFmt(heroUpCost(h, 'weapon'))}`;
      if (heroUpCost(h, 'weapon', true) !== full || !forge().includes(want)) return `smith: ${forge()}, want ${want}`;
      visitData().job = 'cheap'; G.crests = G.busts = 50; villageHouse('smith'); const up = marks('#modal-root [data-act="buyUpgrade"]')[0], was = vUpOf('smith').cost(G.upgrades.smith).crests; closeModal();
      if (up !== `${was}>${upCost(vUpOf('smith')).crests}`) return 'upgrade: ' + up;
      villageBuildOn(true); const m = marks('#vpop .vplan[data-a1="mine"] .vplan-t')[0], T = TUNE.works.sites.mine.cost; villageBuildOff(); render();
      return m === `${gFmt(T)}>${gFmt(T * .75)}` || 'tray: ' + m;
    });
    await step('visits board and gate: first tile of the Notice Board, counted beside Notices, not repeated at the Road Gate; the favours are listed', async () => {
      await meet('widow'); const n = unseenQuests().length; if (!new RegExp(String(n + 1)).test($('#vdock [data-act="villageToggleBoard"] .dock-n').textContent)) return 'Notices count';
      villageToggleBoard(); const first = $('#vboard-panel .need:not(.vb-advice)'); if (first.dataset.act !== 'villageVisit') return 'first tile: ' + first.textContent; first.click(); if (!$('#modal-root [data-vh="visit"]')) return 'the tile opens nothing';
      closeModal(); gotoEmbark(); if ($('#modal-root .vembark [data-act="villageVisit"]')) return 'the Road Gate repeats the visitor'; villageVisit();
      $('#modal-root [data-act="visitTake"][data-a1="refuse"]').click(); villageToggleBoard(); boardTab('village'); // the Road Gate had put the board away
      if (!/widow’s gift/.test($('#vboard-panel').textContent)) return 'the gift is not on the board';
      villageHouse('coach'); if (!/widow’s gift/.test($('#modal-root').textContent)) return 'the gift is not at the Stagecoach'; closeModal(); visitData().smith = G.week; villageHouse('smith');
      if (!/20% off/.test($('#modal-root').textContent)) return 'the Blacksmith does not say why it is cheaper'; closeModal(); return true;
    });
    await step('visits leaving: after an answer they walk off; the crew’s house is built before your eyes, in Build mode too', async () => {
      await meet('family'); document.body.classList.remove('reduce-motion'); fig().click(); $('#modal-root [data-act="visitTake"][data-a1="guide"]').click();
      const walk = $$('#vworld .vwk').length; if (fig() || walk < 2) return 'nobody walks off'; visitCome('carpenter'); visitDo('crew');
      buyUpgrade('tavern'); const h = $('.vh[data-house="tavern"]'); if (!h.matches('.vc') || !/now Level 2/.test($('#toast').textContent)) return 'no build shown: ' + h.className + ' / ' + $('#toast').textContent;
      villageConstructStop(); document.body.classList.add('reduce-motion'); return true;
    });
  }

  async function smokeVisits(step) { await smokeVisitWeeks(step); await smokeVisitBuilders(step); await smokeVisitPeople(step); await smokeVisitQuarter(step); await smokeVisitCause(step); await smokeVisitMap(step); }
  Object.assign(DEV, { smokeVisits });
})(window.DEV);
