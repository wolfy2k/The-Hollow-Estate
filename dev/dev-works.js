/* The Hollow Estate: worksite regression checks (run inside smoke(); suite tag "economy" / "works").
   Rules of docs/PLAN-WORKSITES.md driven directly: building, who may work, what a week delivers, the stress lines, the full
   storehouse, "Turned back", the ledger, old saves. The map and the pages have their steps in dev-smoke.js (smokeVillage). */
'use strict';
(function (DEV) {
  /** Build price of a worksite (TUNE.works), so no test hard-codes it. */
  const C = id => TUNE.works.sites[id].cost;
  /** A fresh empty village with `n` ready heroes (the first four are the start party), best camp `best`, `gold` gold. */
  async function setup(best, gold, n = 6) {
    await DEV.toHub({ empty: 1 }); G.path.best = best; G.gold = gold;
    while (G.roster.length < n) G.roster.push(newHero('knight'));
    G.roster.forEach(h => { h.stress = 0; h.resting = false; h.affliction = null; h.work = null; h.quirks = []; });
    G.store = { food: 0 }; return G.roster;
  }
  /** The same village again and again, without building it anew each time (for steps that try dozens of plans): call the result. */
  async function setups(best, gold) { await setup(best, gold); const kept = JSON.stringify(G); return () => { G = JSON.parse(kept); return G.roster; }; }
  /** Build a site and put `h` (level `lv`) to work on `plan` for `weeks` weeks with stop line `stop`. */
  function put(id, h, lv, plan, weeks = 0, stop = 'careful') {
    h.level = lv; if (!worksData().sites[id]) worksRaise(id, worksFreePlots()[0]);
    workSet(id, 'plan', plan); workSet(id, 'weeks', weeks); workSet(id, 'stop', stop); workAssign(h.id, id); return h.work === id;
  }

  /** A week passes: the calendar moves, then every site delivers (as finishExpedition does). */
  function week() { G.week++; worksWeek(); }

  async function smokeWorksRules(step) {
    await step('works: building needs only gold and a free plot (no camp); it pays once and clears the plot', async () => {
      await setup(2, 5000);
      if (Object.keys(TUNE.works.sites).some(worksBuildWhy)) return 'the road still gates them: ' + worksBuildWhy('lodge') + '/' + worksBuildWhy('mine');
      G.gold = 100; if (worksBuildWhy('lodge') !== `Need ${C('lodge') - 100}g more`) return 'poor: ' + worksBuildWhy('lodge');
      G.gold = 5000; if (worksBuild('lodge', 2)) return 'built on a plot that does not exist';
      if (!worksBuild('lodge', 0) || Number(G.gold) !== 5000 - C('lodge')) return 'lodge price: ' + G.gold;
      if (worksData().sites.lodge) return 'it stands before the week is over';
      if (worksBuildWhy('lodge') !== 'Ready next week' || worksBuild('lodge', 1)) return 'built the same site twice';
      if (worksFreePlots().join() !== '1' || !worksCleared().includes(0) || worksData().cleared.length) return 'the building site does not hold its plot';
      if (worksBuildWhy('mine') !== villageBusyWhy() || worksBuild('mine', 1) || villageRaise('smith', 4, 4)) return 'the builders took a second job';
      passWeek(); const s = worksData().sites.lodge;
      if (!s || s.plot !== 0 || s.last || villageJob() || !worksData().cleared.includes(0) || worksBuildWhy('lodge') !== 'Built') return 'after a week: ' + JSON.stringify(s);
      if (worksBuild('mine', 0)) return 'built on an occupied plot';
      if (!worksBuild('mine', 1) || Number(G.gold) !== 5000 - C('lodge') - C('mine')) return 'mine price: ' + G.gold;
      // two plots for three sites: the third waits until one is pulled down
      if (worksBuildWhy('veterans') !== 'No free plot') return 'a third site beside a building site: ' + worksBuildWhy('veterans');
      passWeek(); if (worksBuildWhy('veterans') !== 'No free plot' || worksBuild('veterans', 1)) return 'a third site was built';
      worksDemolish('lodge'); return worksBuild('veterans', 0) || 'the camp cannot take the place of the lodge: ' + worksBuildWhy('veterans');
    });
    await step('works: a site being built can move to the other plot, stop for its full price, and survives a save', async () => {
      await setup(2, 5000); worksBuild('mine', 0); if (worksCanMove('mine', 0) || !worksMove('mine', 1)) return 'did not move';
      if (worksFreePlots().join() !== '0' || worksData().cleared.length) return 'plots after the move: ' + worksFreePlots();
      const kept = JSON.stringify(/** @type {any} */ (normalizeSave(JSON.parse(JSON.stringify(G)))).village.job);
      if (kept !== '{"id":"mine","plot":1}') return 'the save lost the job: ' + kept;
      villageJobStop(); if (villageJob() || Number(G.gold) !== 5000 || worksFreePlots().length !== 2) return 'not paid back: ' + G.gold;
      worksRaise('lodge', 0); for (const j of [{ id: 'mine', plot: 0 }, { id: 'mine', plot: 7 }, { id: 'lodge', plot: 1 }]) {
        G.village.job = j; if (villageJob()) return 'a broken job was kept: ' + JSON.stringify(j);
      }
      return true;
    });
    await step('works: the page tells the truth: weeks until home, and why, match what happens', async () => {
      const again = await setups(5, 9999);
      for (const [id, plan] of [['mine', 'seam'], ['mine', 'deep'], ['veterans', 'drill']]) for (const weeks of [0, 1, 2]) for (const stop of ['careful', 'hard']) for (const lv of [0, 1, 3]) {
        const [top, h] = again(); G.roster.forEach(x => { x.xp = 0; }); top.xp = 10; h.stress = 7; // the camp stops at 8 XP
        if (!put(id, h, lv, plan, weeks, stop)) continue; const p = workStay(h, id, worksData().sites[id].left);
        let n = 0; while (h.work && n < 60) { week(); n++; } const why = worksData().sites[id].last.home.why;
        if (n - (why === 'stop' ? 1 : 0) !== p.n || why !== p.why) return `${id}/${plan}/${weeks}/${stop}/L${lv + 1}: said ${p.n} ${p.why}, was ${n} ${why}`;
      }
      return true;
    });
    await step('works: who may work: each refusal, and a Level 1 hero may', async () => {
      const [a, b, c, d, e] = await setup(5, 5000); worksRaise('lodge', 0); worksRaise('mine', 1);
      b.resting = true; c.affliction = 'Fearful'; if (workWhy(a, 'lodge') || workWhy(b, 'lodge') !== 'Resting') return 'resting: ' + workWhy(b, 'lodge');
      if (workWhy(c, 'lodge') !== 'Afflicted: treat them first') return 'afflicted: ' + workWhy(c, 'lodge');
      d.stress = 35; if (workWhy(d, 'lodge') !== 'Stress would pass the limit of 40') return 'stress: ' + workWhy(d, 'lodge');
      workAssign(a.id, 'lodge'); if (a.work !== 'lodge') return 'Level 1 could not work: ' + workWhy(a, 'lodge');
      if (workWhy(a, 'mine') !== "Already at the Hunter’s lodge") return 'already: ' + workWhy(a, 'mine');
      G.roster.splice(G.roster.indexOf(e), 1); G.roster.splice(4, 99); // four heroes left, one at work
      return (workWhy(d, 'mine') === 'Needs four ready heroes to march' || workWhy(b, 'mine') === 'Resting') || 'short: ' + workWhy(d, 'mine');
    });
    await step('works: a week delivers 8 supplies at +8 (Level 2), 4 at +16 (Level 1), always to the emptiest shelf; gold needs no storehouse room', async () => {
      const [a, b] = await setup(5, 5000); put('lodge', a, 1, 'game'); const w0 = G.week;
      week(); const s = worksData().sites.lodge;
      const stock = () => ['food', 'bandage', 'antivenom', 'oil'].map(k => G.store[k] || 0).join();
      if (stock() !== '2,2,2,2' || a.stress !== 8 || goodsCount(s.last.goods) !== 8 || s.total.goods !== 8 || s.worked !== 1) return 'L2: ' + stock() + '/' + a.stress;
      if (G.week !== w0 + 1) return 'calendar';
      workRecall(a.id); G.store = { food: 8, bandage: 0, antivenom: 8, oil: 16 }; a.stress = 0; put('lodge', b, 0, 'game'); week();
      if (stock() !== '8,4,8,16' || b.stress !== 16) return 'L1: ' + stock() + '/' + b.stress;
      workRecall(b.id); put('mine', a, 3, 'deep'); const g = G.gold; a.stress = 0; week();
      return (G.gold === g + 540 && a.stress === 8) || 'L4 deep: +' + (G.gold - g) + 'g, stress ' + a.stress;
    });
    await step('works: worn trinkets and quirks with "stress taken" count at work, both ways, and the page says the same', async () => {
      const [a] = await setup(5, 5000); put('mine', a, 1, 'seam'); const seam = workPlan('mine');
      const cost = (lv, ...ids) => { a.level = lv; a.trinkets = ids; return weekStress(a, seam); };
      const got = [cost(1), cost(1, 't2'), cost(0, 't2'), cost(3, 't2'), cost(1, 't2', 't11'), cost(1, 't8')].join(); // plain, Locket x3, two, Signet
      if (got !== '8,6,12,3,4,9') return 'stress a week: ' + got;
      const quirk = (n, ...ids) => { a.quirks = [[...QUIRKS_POS, ...QUIRKS_NEG].find(q => q.n === n).key]; return cost(1, ...ids); };
      const q = [quirk('Unshakeable'), quirk('Nervous'), quirk('Unshakeable', 't2')].join(); a.quirks = [];
      if (q !== '6,9,4') return 'quirks, stress a week: ' + q;
      a.level = 1; a.trinkets = ['t2']; a.stress = 0; const n = workStay(a, 'mine', null).n; week();
      return (a.stress === 6 && n === 6) || `a week cost ${a.stress}, said ${n} weeks`;
    });
    await step('works: Ongoing, 1 week and 2 weeks end by themselves; the ledger and XP stay honest', async () => {
      const [a] = await setup(5, 5000); const xp = a.xp; put('mine', a, 1, 'seam', 1); const g0 = G.gold; week(); const s = worksData().sites.mine;
      if (a.work || s.last.home.why !== 'weeks' || s.last.home.id !== a.id) return 'one week: ' + JSON.stringify(s.last);
      put('mine', a, 1, 'seam', 2); week(); if (!a.work || s.left !== 1) return 'two weeks, first: left ' + s.left;
      week(); if (a.work || s.last.home.why !== 'weeks') return 'two weeks, second';
      week(); if (!s.last.idle) return 'no idle note';
      return (s.total.gold === 720 && G.gold === g0 + 720 && s.worked === 3 && a.xp === xp && a.stress === 24) || `ledger ${s.total.gold}/${s.worked}`;
    });
    await step('works: a stress line ends the plan BEFORE it is passed; no worker ever exceeds it, whatever the level', async () => {
      const again = await setups(5, 9999);
      for (const [stop, line] of /** @type {[string, number][]} */ ([['careful', 40], ['steady', 60], ['hard', 90]])) for (const lv of [0, 1, 2, 3]) for (const plan of ['seam', 'deep']) {
        const [h] = again(); put('mine', h, lv, plan, 0, stop); if (h.work !== 'mine') continue; // too stressed to start
        for (let i = 0; i < 40 && h.work; i++) { week(); if (h.stress > line) return `${stop}/L${lv + 1}/${plan}: stress ${h.stress}`; }
        if (h.work || worksData().sites.mine.last.home.why !== 'stop') return `${stop}/L${lv + 1}/${plan}: did not stop`;
      }
      const [h] = await setup(5, 9999); put('mine', h, 1, 'seam'); for (let i = 0; i < 9; i++) week();
      return (worksData().sites.mine.worked === 5 && h.stress === 40) || 'Careful, Level 2: ' + worksData().sites.mine.worked + ' weeks';
    });
    await step('works: a full storehouse takes what fits; pelts pay for the rest and the plan goes on', async () => {
      const [a, b] = await setup(5, 5000); put('lodge', a, 2, 'game'); const fill = () => { for (const k in PROVISIONS) G.store[k] = storeCap(k); };
      fill(); G.store.food -= 2; G.store.flare = 0; let g = G.gold; week();
      const s = worksData().sites.lodge; // 10 supplies: 2 fit, 8 are sold at 20g; flares are not the lodge's business
      if (G.store.food !== storeCap('food') || goodsCount(s.last.goods) !== 2 || a.stress !== 6 || a.work !== 'lodge' || G.gold !== g + 160 || G.store.flare) return 'partial: ' + JSON.stringify(s.last);
      workRecall(a.id); put('lodge', b, 1, 'game'); g = G.gold; week(); const st = b.stress;
      return (b.work === 'lodge' && st === 8 && G.gold === g + 160 && !goodsCount(s.last.goods)) || 'full: ' + JSON.stringify(s.last) + ' stress ' + st;
    });
    await step('works: pelts pay gold with no storehouse room needed; a changed plan takes effect next week', async () => {
      const [a] = await setup(5, 5000); put('lodge', a, 1, 'game'); G.store.food = storeCap('food') - 1; workSet('lodge', 'plan', 'pelts');
      const g = G.gold; week(); return (G.gold === g + 160 && a.work === 'lodge' && G.store.food === storeCap('food') - 1) || 'pelts: ' + (G.gold - g);
    });
  }

  async function smokeWorksCamp(step) {
    await step('works: the camp teaches +2 / +3 XP, never past 80% of the best hero, and sends home whoever has nothing left to learn', async () => {
      const [top, a, b] = await setup(5, 5000); G.roster.forEach(h => { h.xp = 0; }); top.xp = 20; top.level = 2; // the camp stops at 16
      worksRaise('veterans', 0);
      if (!/Too close to your best/.test(workWhy(top, 'veterans'))) return 'the best hero may train: ' + workWhy(top, 'veterans');
      if (!put('veterans', a, 1, 'drill')) return 'refused: ' + workWhy(a, 'veterans');
      week(); const s = worksData().sites.veterans;
      if (a.xp !== 2 || a.stress !== 8 || s.last.xp !== 2 || s.total.xp !== 2 || s.last.gold) return 'drill: ' + a.xp + '/' + a.stress;
      workSet('veterans', 'plan', 'hard'); week(); if (Number(a.xp) !== 5 || Number(a.stress) !== 24) return 'hard drill: ' + a.xp + '/' + a.stress;
      a.xp = 15; a.stress = 0; week(); if (a.xp !== 16 || a.work || s.last.home.why !== 'taught') return 'limit: ' + a.xp + ' ' + JSON.stringify(s.last);
      b.xp = 16; return /Too close/.test(workWhy(b, 'veterans')) || 'a hero at the limit may train';
    });
    await step('works: the camp has a second level: a builders’ week, then more XP on both plans; Stop pays back; a save keeps it; the others have none', async () => {
      const [a, , b] = await setup(2, 9000), U = TUNE.works.sites.veterans.up; b.level = 5; b.xp = 200; if (worksUpWhy('veterans') === '') return 'before it stands';
      put('veterans', a, 0, 'drill', 0, 'steady'); worksRaise('lodge', 1); if (!worksUpWhy('lodge')) return 'the lodge has one too'; const gold = G.gold;
      if (!worksUpBuy('veterans') || Number(G.gold) !== gold - U.cost) return 'price: ' + (gold - G.gold); if (!worksUpWhy('veterans')) return 'bought twice';
      if (weekYield(a, workPlan('veterans')).xp !== 2) return 'better before the week is over'; villageJobStop(); if (Number(G.gold) !== gold) return 'not paid back: ' + G.gold;
      worksUpBuy('veterans'); G = normalizeSave(JSON.parse(JSON.stringify(G))); if (!villageJob() || !villageJob().up) return 'the job is lost in a save'; const xp = () => G.roster.find(h => h.id === a.id).xp, was = xp(); passWeek();
      if (!worksData().sites.veterans.up || villageJob()) return 'not up after a week'; const w1 = xp() - was; worksWeek(); const w2 = xp() - was - w1; if (w2 !== 2 + U.xp) return `a week teaches ${w2}`;
      const h = G.roster.find(x => x.id === a.id); if (weekYield(h, TUNE.works.sites.veterans.plans.hard).xp !== 3 + U.xp || weekYield(h, TUNE.works.sites.lodge.plans[Object.keys(TUNE.works.sites.lodge.plans)[0]]).xp) return 'the hard plan or the lodge';
      G = normalizeSave(JSON.parse(JSON.stringify(G))); if (!worksData().sites.veterans.up) return 'lost in a save'; worksDemolish('veterans'); worksRaise('veterans', 0); return !worksData().sites.veterans.up || 'kept after demolition';
    });
    await step('works: 6 bandages and 6 antivenom fit the pack while a hunter works, 4 again once they come home', async () => {
      const [a] = await setup(5, 5000); for (const k in PROVISIONS) G.store[k] = storeCap(k);
      const pack = () => { const p = fullPack(); return [p.food, p.oil, p.bandage, p.antivenom].join(); };
      if (pack() !== '4,8,4,4') return 'without a lodge: ' + pack(); put('lodge', a, 1, 'game'); if (pack() !== '4,8,6,6') return 'with a hunter: ' + pack();
      const p = fullPack(); workRecall(a.id); const q = fitProv(p); return (q.bandage === 4 && q.antivenom === 4) || 'a pack over the limit marched';
    });
  }

  async function smokeWorksLinks(step) {
    await step('works: a worker is not ready: not in the embark party, not at the Abbey, Sanitarium or dismissal; Call home frees them', async () => {
      const [a] = await setup(5, 5000); put('mine', a, 1, 'seam'); const n = G.roster.length;
      a.stress = 30; if (heroReady(a) || !reliefWhy('abbey', a).includes('call them home') || sanPay(a, 1) || reliefWhy('tavern', a)) return 'refusals wrong';
      UI.heroAsk = a.id; dismissYes(a.id); if (G.roster.length !== n) return 'dismissed a worker';
      gotoEmbark(); await DEV.sleep(40); if (UI.party.includes(a.id)) return 'worker in the embark party';
      workRecall(a.id);
      return (heroReady(a) && !a.work && worksData().sites.mine.left === null) || `still away: ready ${heroReady(a)} work ${a.work} left ${worksData().sites.mine && worksData().sites.mine.left}`;
    });
    await step('works: "Turned back" (no week passes) changes nothing; demolishing sends the worker home, the plot stays cleared', async () => {
      await DEV.toExterior({ start: '0' }); await DEV.sleep(150); const a = G.roster[5] || (G.roster.push(newHero('knight')), G.roster[4]);
      G.path.best = 5; G.gold = 5000; G.roster.forEach(h => { h.stress = 0; h.resting = false; }); put('mine', a, 1, 'seam');
      const s = worksData().sites.mine, snap = JSON.stringify([s, a.stress, G.gold, G.week]); finishIdleTrip(true);
      if (JSON.stringify([s, a.stress, G.gold, G.week]) !== snap) return 'idle trip moved a week';
      await DEV.toHub({ empty: 1 }); G.path.best = 5; G.gold = 5000; worksRaise('mine', 1); G.roster.forEach(h => { h.work = null; });
      G.roster[0].work = 'mine'; worksDemolish('mine');
      return (!G.roster[0].work && !worksData().sites.mine && worksData().cleared.includes(1) && worksBuild('mine', 1) && Number(G.gold) === 5000 - C('mine'))
        || 'demolish or rebuild price: ' + G.gold;
    });
    await step('works: a worksite can move to any other empty plot (clearing it) and keeps its worker and ledger', async () => {
      const [a] = await setup(5, 9999); put('lodge', a, 1, 'game'); week(); const s = worksData().sites.lodge;
      if (worksCanMove('lodge', 0) || worksCanMove('lodge', 2)) return 'moved onto itself or off the plots';
      if (worksData().cleared.includes(1)) return 'plot 1 cleared too early';
      if (!worksMove('lodge', 1) || s.plot !== 1 || a.work !== 'lodge' || s.total.goods !== 8) return 'move lost something';
      return (worksOnPlot(0) === '' && worksOnPlot(1) === 'lodge' && worksData().cleared.includes(1)) || 'plots wrong';
    });
    await step('works: a week at home needs a worksite, delivers it, frees the relief houses, and never comes twice in a row', async () => {
      const [a, b] = await setup(5, 5000); if (!homeWhy() || homeWeek() || homeStripHTML()) return 'offered without a worksite';
      put('mine', a, 1, 'seam'); b.resting = true; b.tavernUsed = true; G.reliefUsed.tavern = 2; const w = G.week, g = G.gold;
      gotoEmbark(); await DEV.sleep(40); if (!tap('#modal-root [data-act="stayHome"]') || !tap('[data-act="confirmYes"]')) return 'no Stay home button on the embark page';
      if (G.week !== w + 1 || G.gold !== g + 240 || a.stress !== 8 || b.resting || b.tavernUsed || G.reliefUsed.tavern) return `week ${G.week - w}, gold +${G.gold - g}`;
      if (homeWeek() || !homeWhy()) return 'two weeks at home in a row';
      passWeek(); a.work = 'mine'; a.stress = 199; if (!/Everyone at work comes home first/.test(homeStripHTML())) return 'a tired worker reads: ' + homeStripHTML();
      a.work = null; if (!/Nobody is at work/.test(homeStripHTML())) return 'an empty mine reads: ' + homeStripHTML();
      return !homeWhy() || 'still refused after a march: ' + homeWhy();
    });
    await step('works: an old save without works loads empty; broken ones are repaired', async () => {
      await DEV.toHub({ empty: 1 }); const g = JSON.parse(JSON.stringify(G)); delete g.works; g.roster[0].work = 'mine';
      let n = normalizeSave(g); if (!n || n.works.cleared.length || Object.keys(n.works.sites).length || n.roster[0].work) return 'old save';
      g.works = { cleared: [5, 1], sites: { mine: { plot: 1, plan: 'nope', stop: 'wild', weeks: 7 }, castle: { plot: 0 } } }; g.roster[1].work = 'mine'; g.roster[2].work = 'lodge';
      n = normalizeSave(JSON.parse(JSON.stringify(g))); if (!n) return 'broken save refused';
      g.works.sites.lodge = { plot: 0, plan: 'game', total: { gold: 40, food: 6 }, last: { week: 1, gold: 0, food: 3 } }; // rations, before 2026-12-22
      const o = normalizeSave(JSON.parse(JSON.stringify(g))).works.sites.lodge; delete g.works.sites.lodge;
      if (o.total.goods !== 6 || o.total.gold !== 40 || o.last.goods.food !== 3) return 'old rations: ' + JSON.stringify(o);
      const m = n.works.sites.mine; if (n.works.sites.castle || !m || m.plan !== 'seam' || m.stop !== 'careful' || m.weeks !== 0) return 'repair: ' + JSON.stringify(n.works);
      if (m.total.goods !== 0 || m.total.xp !== 0) return 'totals: ' + JSON.stringify(m.total);
      return (n.works.cleared.join() === '1' && n.roster[1].work === 'mine' && !n.roster[2].work) || 'cleared ' + n.works.cleared + ' ' + n.roster[2].work;
    });
  }

  /** Do two rectangles [x0, y0, x1, y1] overlap? */
  const boxHit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
  const around = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];

  async function smokeWorksMap(step) {
    await step('works map: plots never overlap the gate, its fire, camps or locations, in landscape and portrait', async () => {
      await DEV.toVillage({ best: '12', estate: '1', mine: '1', freeze: '1' });
      for (const [tag, w, h] of [['landscape', 1280, 800], ['portrait', 390, 844]]) {
        UI.vBox = /** @type {number[]} */ ([w, h]); const geo = villageGeo(), S = VSTYLE;
        const plots = vPlotSpots(geo).map(p => around(p.x, p.y, S.plotW, S.plotH));
        const gate = geo.portrait ? [VMID - 1, VE + .35, VMID + 1, VE + 1.5] : [VE, VMID - 1, VE + 1, VMID + 1];
        const fp = vPt(geo, V_FIRE[0], V_FIRE[1]), others = [gate, around(fp[0], fp[1], 2, 2),
          ...geo.camps.map(c => [c.x - .9, c.y - .7, c.x + .9, c.y + .9]), ...vLocSpots(geo.portrait).map(p => around(p[0], p[1], 3.25, 3.65))];
        for (let i = 0; i < plots.length; i++) {
          if (plots[i][0] < 0 || plots[i][1] < 0 || plots[i][2] > geo.WC || plots[i][3] > geo.HC) return `${tag}: plot ${i} outside the world`;
          if (others.some(o => boxHit(plots[i], o))) return `${tag}: plot ${i} overlaps the gate, fire, a camp or a location`;
          for (let j = i + 1; j < plots.length; j++) if (boxHit(plots[i], plots[j])) return `${tag}: plots ${i} and ${j} overlap`;
        }
      }
      UI.vBox = null; return true;
    });
    await step('works map: plots are plain forest until built (no marker); building clears only the forest inside the plot', async () => {
      for (const best of ['0', '2', '3', '6']) {
        await DEV.toVillage({ best, freeze: '1' }); if ($$('.vplot, .vws, .vstake').length) return `best ${best}: something marks the plots`;
      }
      await DEV.toVillage({ best: '5', freeze: '1' }); G.gold = 5000; const geo = villageGeo(), key = t => t.x.toFixed(3) + ',' + t.y.toFixed(3);
      const before = vForestTrees(geo), seen = new Set(before.map(key)); G.works.cleared = [0];
      const after = vForestTrees(geo), now = new Set(after.map(key)), p0 = vPlotSpots(geo)[0];
      const gone = before.filter(t => !now.has(key(t))), added = after.filter(t => !seen.has(key(t)));
      if (added.length || gone.length < 6) return `forest: ${added.length} added, ${gone.length} removed`;
      if (gone.some(t => Math.hypot(t.x - p0.x, t.y - p0.y) > VSTYLE.plotClearR + 1.6)) return 'a tree was removed outside plot 0';
      renderVillage(); return !$$('.vplot, .vws, .vstake').length || 'a cleared plot shows a marker';
    });
  }

  /** Click an element by its selector (the delegated data-act input, as a finger would). */
  const tap = sel => { const el = /** @type {HTMLElement | null} */ ($(sel)); if (!el || /** @type {any} */ (el).disabled) return false; el.click(); return true; };

  async function smokeWorksBuild(step) {
    await step('works build: all three tray rows are open from the start; picking lights the 2 plots; Cancel pays nothing; a tap on a plot pays once', async () => {
      await DEV.toVillage({ best: '0', tray: '1', freeze: '1' }); G.gold = 3000; renderVillage();
      const row = id => /** @type {HTMLButtonElement | null} */ ($('.vplan[data-a1="' + id + '"]'));
      if (!row('lodge') || !row('mine') || !row('veterans')) return 'tray rows: all should be open at best 0';
      G.gold = C('mine') - 50; renderVillage(); const poor = $$('.vplan[disabled]').map(e => e.textContent).join();
      if (row('mine') || !/50g short/.test(poor)) return 'mine 50g short: ' + poor;
      G.gold = 3000; renderVillage();
      if (!tap('.vplan[data-a1="lodge"]') || UI.vPlace !== 'lodge' || Number(G.gold) !== 3000 || $$('.vplot').length !== 2) return 'pick: ' + UI.vPlace + ' plots ' + $$('.vplot').length;
      if (!/Pick a plot/.test($('.vstatus').textContent)) return 'status line: ' + $('.vstatus').textContent;
      tap('[data-act="villageCancelPlace"]'); if (UI.vPlace || Number(G.gold) !== 3000 || worksData().sites.lodge || $$('.vplot').length) return 'Cancel left something behind';
      villagePick('lodge'); if (!tap('.vplot[data-a1="1"]')) return 'no lit plot 1';
      const j = villageJob(), site = () => /** @type {HTMLElement} */ ($('.vws[data-a1="lodge"]'));
      if (!j || j.plot !== 1 || Number(G.gold) !== 3000 - C('lodge') || UI.vPlace) return 'given to the builders: ' + JSON.stringify(j) + ' gold ' + G.gold;
      if ($$('.vws').length !== 1 || $$('.vstake').length || $$('.vplot').length) return 'map after building';
      if (!site().matches('.vjob.vsite') || !site().querySelector('.vscaf') || !/ready next week/.test(site().textContent)) return 'no building site: ' + site().className;
      UI.vBuild = UI.vTray = false; UI.vSel = null; render(); site().click();
      if (!$('#modal-root [data-vh="site"] [data-act="villageJobStop"]')) return 'the site has no page';
      closeModal(); document.body.classList.remove('reduce-motion'); passWeek(); render(); if (!site().matches('.vc') || !site().querySelector('.vc-new')) return 'no finish played: ' + site().className;
      villageConstructStop(); render(); if (site().matches('.vc,.vjob') || !/idle/.test(site().textContent)) return 'after the week: ' + site().className;
      site().click(); return !!$('#modal-root [data-vh="ws:lodge"]') || 'its page does not open';
    });
    await step('works build: select a site, every other empty plot lights, a tap moves it; Demolish has no charter', async () => {
      await DEV.toVillage({ works: '1', freeze: '1', build: '1' }); G.gold = 3000; const a = worksData().sites;
      if (Number(a.lodge.plot) !== 0 || Number(a.mine.plot) !== 1) return 'fixture plots';
      tap('.vws[data-a1="mine"]'); if (UI.vSel !== 'mine' || $$('.vplot').length) return 'selected mine: ' + $$('.vplot').length + ' plots to move to';
      worksDemolish('lodge'); render();
      if (UI.vSel !== 'mine' || $$('.vplot').length !== 1) return 'lit plots after demolishing the lodge: ' + $$('.vplot').length;
      if (!/Tap a free plot/.test($('.vstatus').textContent)) return 'move status: ' + $('.vstatus').textContent;
      tap('.vplot'); if (Number(a.mine.plot) !== 0 || UI.vSel !== 'mine') return 'did not move: ' + a.mine.plot;
      if (!tap('[data-act="villageDemolishAsk"]') || !new RegExp('building it again costs ' + C('mine') + 'g').test($('#modal-root').textContent)) return 'confirm text';
      tap('[data-act="confirmYes"]'); if (a.mine || UI.vSel || $$('.vws').length) return 'not demolished';
      G.gold = 3000; renderVillage(); tap('[data-act="villagePlanList"]'); tap('.vplan[data-a1="mine"]'); tap('.vplot');
      return (Number(G.gold) === 3000 - C('mine') && villageSiteId() === 'mine' && worksData().cleared.length === 2) || 'rebuild price ' + G.gold + ' cleared ' + worksData().cleared;
    });
    await step('works page: scrolling never lifts a pressed choice over the fixed header', async () => {
      await DEV.toVillage({ works: '1', freeze: '1' }); worksModal('mine');
      const m = $('.modal'), g = $('.ws-btns .btn[aria-pressed="true"]'), h = $('.win-head'), box = m.style.cssText; m.style.maxHeight = '260px';
      m.scrollTop += g.getBoundingClientRect().top - h.getBoundingClientRect().top - 6;
      const q = g.getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, h.getBoundingClientRect().top + 20);
      const ok = !!top && h.contains(top) && q.top < h.getBoundingClientRect().bottom; m.style.cssText = box; closeModal();
      return ok || 'over the header: ' + (top && top.className);
    });
    await step('works build: "place=lodge" lights the plots; a tap on the forest while placing keeps Build mode and the pick', async () => {
      await DEV.toVillage({ works: 'stakes', place: 'lodge', freeze: '1' });
      if ($$('.vplot').length !== 2 || !UI.vBuild) return 'lit plots ' + $$('.vplot').length;
      const w = $('#vworld'), r = w.getBoundingClientRect(), cs = +w.dataset.cs;
      const ev = (t, x, y) => w.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerType: 'mouse', button: 0, clientX: r.left + x * cs, clientY: r.top + y * cs }));
      ev('pointerdown', 1, 1); ev('pointerup', 1, 1);
      return (UI.vBuild && UI.vPlace === 'lodge') || 'a forest tap left Build mode or cancelled the pick';
    });
  }

  async function smokeWorksPages(step) {
    await step('works pages: all three site pages render (worker, idle, empty), nothing reads undefined or NaN', async () => {
      await DEV.toVillage({ works: '1', freeze: '1' });
      worksData().sites.veterans = { ...worksData().sites.mine, plan: 'drill' }; G.roster[5].xp = 40;
      for (const id of ['lodge', 'mine', 'veterans']) {
        for (const mode of ['worker', 'idle', 'nobody']) {
          const w = workerAt(id); if (w) w.work = null;
          if (mode === 'worker') { const h = G.roster[1]; h.level = 2; h.work = id; worksData().sites[id].left = 2; }
          if (mode === 'nobody') G.roster.forEach(h => { h.resting = true; });
          worksModal(id); const m = $('#modal-root .vmodal'), t = m ? m.textContent : '';
          if (!m || m.dataset.vh !== 'ws:' + id || /undefined|NaN|null/.test(t)) return `${id}/${mode}: ${m ? t.slice(0, 160) : 'no page'}`;
          if (mode === 'worker' && (!$('#modal-root [data-act="workRecall"]') || !/week/.test(t))) return `${id}: worker row missing`;
          if (mode !== 'worker' && !$('#modal-root [data-act="workAssign"], #modal-root .pg-row .btn[disabled]')) return `${id}/${mode}: no hero list`;
          closeModal(); G.roster.forEach(h => { h.resting = false; h.work = null; });
        }
      }
      return true;
    });
    await step('works pages: the buttons set Work / For / Stress limit, Assign puts a hero to work, Call home on the page frees them', async () => {
      await DEV.toVillage({ works: 'lodge', freeze: '1' }); const s = worksData().sites.lodge; G.roster.forEach(h => { h.stress = 0; });
      worksModal('lodge'); tap('#modal-root [data-a2="pelts"]'); tap('#modal-root [data-act="workSetWeeks"][data-a2="2"]');
      tap('#modal-root [data-act="workSetStop"][data-a2="steady"]');
      if (s.plan !== 'pelts' || s.weeks !== 2 || s.stop !== 'steady') return `settings: ${s.plan} ${s.weeks} ${s.stop}`;
      if (!$('#modal-root [data-a2="pelts"][aria-pressed="true"]')) return 'the chosen plan is not shown pressed';
      const h = G.roster[0]; workRecall(h.id); worksModal('lodge'); if (!tap(`#modal-root [data-act="workAssign"][data-a1="${h.id}"]`) || h.work !== 'lodge' || s.left !== 2) return 'assign failed: ' + workWhy(h, 'lodge');
      if (!$('#modal-root [data-act="workRecall"]')) return 'no Call home after assigning';
      heroDetail(h.id); if (!$('#modal-root .hp-work') || !/Hunter’s lodge/.test($('#modal-root .hp-work').textContent)) return 'no work row on the hero page';
      if (!$('#modal-root [data-act="dismissHero"]').disabled) return 'a worker can be dismissed';
      tap('#modal-root .hp-work [data-act="workRecall"]');
      return (!h.work && heroReady(h) && !$('#modal-root .hp-work')) || 'Call home did not free the hero or redraw the page';
    });
    await step('works pages: the worker shows on the map, in the roster and embark list; the Notice Board reports a week', async () => {
      await DEV.toVillage({ works: '1', freeze: '1' }); const h = G.roster[0];
      if (!$('.vwk[title*="working"]')) return 'no worker figure beside the site';
      if (!/At the Hunter’s lodge/.test(conditionOf(h)[1]) || !/Hunter’s lodge/.test(heroTags(h))) return 'condition / tag missing';
      gotoEmbark(); await DEV.sleep(40); if (!/1 hero is resting or at work/.test(document.body.textContent || '') || UI.party.includes(h.id)) return 'embark list: ' + UI.party.includes(h.id);
      await DEV.toVillage({ works: '1', freeze: '1' }); G.village.houses.board = [8, 0]; const g0 = G.gold; G.store = {}; G.week++; worksWeek(); render();
      const tile = villageNeeds().tiles.find(t => t.k === 'lodge'), idle = villageNeeds().tiles.find(t => t.k === 'mine');
      if (!tile || !/Brought <b>8 supplies/.test(tile.lines.join()) || !idle || !/Idle: assign/.test(idle.lines.join())) return 'board tiles: ' + (tile && tile.lines);
      if (G.gold !== g0 || worksData().sites.lodge.total.goods !== 8) return 'ledger';
      villageOpenBoard(); return (/Brought/.test($('#vboard-panel').textContent) && /Idle: assign a hero/.test($('#vboard-panel').textContent)) || 'board panel text';
    });
  }

  async function smokeWorksWalks(step) {
    await step('works walks: Assign sends the hero out from the gate, Call home back; no walk in Build mode or reduced motion; old asks lapse', async () => {
      await DEV.toVillage({ works: 'mine' }); const h = G.roster[2], fig = () => $$(`.vwk[data-a1="${h.id}"]`);
      const still = () => $$(`.vidle[data-a1="${h.id}"]:not(.vfire-hero)`), asks = () => (UI.vWork || []).slice();
      G.roster.forEach(x => { x.stress = 0; x.resting = false; }); workAssign(h.id, 'mine');
      if (asks().length !== 1 || !asks()[0].out) return 'no walk out was asked for';
      if (!fig().length || still().length) return 'the hero is not walking out (or already stands at the site)';
      UI.vWork = []; renderVillage(); if (!still().length) return 'a hero who has arrived is not standing at the site';
      workRecall(h.id); if (asks().length !== 1 || asks()[0].out) return 'no walk home was asked for';
      if (!fig().length || still().length) return 'the hero does not walk home';
      workAssign(h.id, 'mine'); UI.vBuild = true; renderVillage(); const goes = asks().length === 1 && fig().length === 1; UI.vBuild = false;
      if (!goes) return 'the hero is gone in Build mode';
      workAssign(h.id, 'mine'); document.body.classList.add('reduce-motion'); renderVillage(); const calm = asks().length === 0;
      document.body.classList.remove('reduce-motion'); if (!calm || !still().length) return 'reduced motion: no walk, the hero stands at the site at once';
      workRecall(h.id); UI.vWork = [{ id: h.id, plot: worksData().sites.mine.plot, out: false, t0: Date.now() - 60000 }];
      return !worksWalkList().length || 'a 60 s old walk was not dropped';
    });
  }

  async function smokeWorks(step) {
    await smokeWorksRules(step); await smokeWorksCamp(step); await smokeWorksLinks(step); await smokeWorksMap(step); await smokeWorksBuild(step); await smokeWorksPages(step); await smokeWorksWalks(step);
  }
  Object.assign(DEV, { smokeWorks });
})(window.DEV);
