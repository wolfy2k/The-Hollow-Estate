/* The Hollow Estate: checks of the people met on the road (js/expedition-people.js; run inside smoke(), suite "road" / "people"). */
'use strict';
(function (DEV) {
  const { toExterior, waitFor } = DEV;

  /** Who may stand where: never on the first stretches, one at most on each, and an offer that means something there. */
  function placeCheck() {
    const seen = {}, spots = { calm: 0, turning: 0, foes: 0 }, T = TUNE.people; let met = 0, all = 0;
    for (let i = 0; i < 1500; i++) {
      const c = i % 9, later = c > 0 && i % 2 === 1, m = genExteriorMap(later ? c - 1 : c); // later: a camp reached on this trip
      if (later) expandCrossroadsOn(m, m.rooms.find(r => r.camp === c).id);
      const ps = m.rooms.filter(r => r.type === 'person' && r.depth > campDepthOf(c, m));
      if (ps.length > 1 || (ps.length && c < T.from)) return `${ps.length} people on the stretch behind Camp ${c}`;
      if (c >= T.from) { all++; met += ps.length; }
      for (const r of ps) {
        seen[r.who] = (seen[r.who] || 0) + 1; const foes = stopsAhead(r.id, m).some(x => x.type === 'battle');
        spots[r.turning ? 'turning' : r.y <= LANE.mid ? 'calm' : 'foes']++;
        if (r.turning && !/Somebody/.test(extSignFull(r).lbl)) return 'a turning tells who waits there';
        if (['gambler', 'soldier'].includes(r.who) && !foes) return r.who + ' where no foes are left';
        if (r.who === 'gambler' && (c < TUNE.wager.from || !r.wager)) return 'a gambler without a wager, or too early';
        if (r.who === 'gambler' && !later) return 'a gambler before the party has earned a stake';
        if (r.who === 'smuggler' && legsToCamp(r.id, m)[0] < T.smuggler.legs) return 'a path that saves nothing';
      }
    }
    if (Object.keys(PEOPLE).length !== 10) return 'people in the table: ' + Object.keys(PEOPLE).length;
    const missing = Object.keys(PEOPLE).filter(k => !seen[k]); if (missing.length) return 'never met: ' + missing;
    if (Object.values(spots).some(n => n < met * .12)) return 'too few kinds of places: ' + JSON.stringify(spots);
    return (met / all > .3 && met / all < .8) || 'met on ' + (met / all).toFixed(2) + ' of the stretches';
  }

  /** Stand before somebody with a full pack, half stressed, in Dim light. */
  async function meet(who) {
    await toExterior({ start: '5' }); const r = DEV.meetPerson(who);
    partyHeroes().forEach(h => { h.stress = 50; h.hp = maxHp(h); }); Object.assign(EXP.prov, { food: 4, bandage: 3, oil: 3, antivenom: 0 }); EXP.torch = 40;
    if (who === 'scribe') EXP.wins = 1;
    if (who === 'surgeon') partyHeroes()[2].hp = 4;
    updateHUD(); return r;
  }

  /** What of the open sheet cannot be seen without scrolling, or '' ; it also leaves the person in sight. */
  function offersCut() {
    const m = $('#modal-root .modal'), foot = $('#modal-root .foot').getBoundingClientRect(), box = m.getBoundingClientRect();
    if (m.scrollHeight > m.clientHeight + 1 || $$('#modal-root .btn-offer').some(o => o.getBoundingClientRect().bottom > foot.top + 1)) return 'an offer is cut off';
    return PORTRAIT ? (box.top < innerHeight * .3 ? 'the sheet covers the person' : '') : box.right > innerWidth * .7 ? 'the sheet covers the person' : '';
  }

  /** Their answer comes at once, a second tap of the same finger takes nothing and does not close the sheet. */
  async function sheetCheck() {
    await meet('charcoal'); showEvent('The lantern', 'Something still being read'); speakPerson(); const w = $('#modal-root .modal-wrap');
    if (getComputedStyle($('#modal-root .btn-offer')).pointerEvents !== 'none') return 'an offer can be tapped the moment it opens';
    w.click(); if (!$('#modal-root .modal')) return 'the second tap closes it';
    if (!await waitFor(() => getComputedStyle($('#modal-root .btn-offer')).pointerEvents !== 'none', 1500)) return 'the offers stay asleep';
    if (!/you carry \d+g/.test(w.textContent) || !/you have 4/.test(w.textContent)) return 'it does not say what the party has';
    $('#modal-root .btn-offer').click(); return /Charcoal burner/.test($('#msg').textContent) || 'the answer waits behind older news: ' + $('#msg').textContent;
  }

  /** Every offer: the window opens from the dock, takes the price, gives what it says, and is made once. */
  async function offerCheck() {
    const purse = () => JSON.stringify([EXP.gold, EXP.prov, partyHeroes().map(h => h.stress)]), dock = () => $('#action-bar [data-act=speakPerson]');
    for (const who of Object.keys(PEOPLE)) {
      for (let i = 0, n = 1; i < n; i++) {
        const r = await meet(who); n = personOpts(who).length;
        if (!dock()) return who + ': no card in the dock';
        speakPerson(); const bs = $$('#modal-root [data-act=personTake]');
        if (bs.length !== n || bs[i].disabled) return who + ': the window';
        const cut = offersCut(); if (cut) return who + ': ' + cut;
        const before = purse(), light = EXP.torch, oil = EXP.prov.oil, exits = EXP.map.adj[EXP.room].length; bs[i].click();
        if (!r.cleared || $('#modal-root .modal')) return who + ': not settled';
        if (dock()) return who + ' offers twice';
        if (who !== 'messenger' && before === purse()) return `${who} ${i}: cost nothing`;
        const last = EXP.map.rooms[EXP.map.adj[EXP.room].at(-1)];
        const ok = {
          charcoal: () => EXP.prov.oil === oil + TUNE.people.charcoal.oil && EXP.torch === light, wounded: () => stopsAhead(EXP.room).every(x => x.known === 2),
          messenger: () => !!EXP.escort, smuggler: () => EXP.map.adj[EXP.room].length === exits + 1 && last.type === 'milestone',
          scribe: () => EXP.winXp === TUNE.people.scribe.xp, hurdy: () => partyHeroes().every(h => h.stress === 50 - TUNE.people.hurdy.stress), ferry: () => true,
          surgeon: () => i ? EXP.prov.bandage === 4 && partyHeroes()[2].hp === 4 : partyHeroes()[2].hp === maxHp(partyHeroes()[2]), soldier: () => !!EXP.vanguard, gambler: () => !!EXP.wager
        }[who]();
        if (!ok) return `${who} ${i}: did not do what it said`;
      }
    }
    return true;
  }

  /** Who cannot pay gives something of themselves: that offer shows only then, is the only one open, and does what it says. */
  async function altCheck() {
    const shown = who => { speakPerson(); const ts = $$('#modal-root .btn-offer').map(b => String(!b.disabled)).concat($$('#modal-root .offer-off').map(() => 'told')), cut = offersCut(); closeModal(); return cut || ts.join(); };
    for (const who of ['smuggler', 'scribe', 'ferry', 'surgeon', 'soldier']) {
      const r = await meet(who), more = who === 'surgeon'; if (shown() !== (more ? 'true,true' : 'true')) return `${who}: a party that can pay sees ` + shown();
      EXP.gold = 0; EXP.prov.food = 0; if (shown() !== (more ? 'true,told,told' : 'true,told')) return `${who}: a poor party sees ` + shown();
      const hp = partyHeroes().map(h => h.hp), st = partyHeroes()[0].stress, light = EXP.torch, exits = EXP.map.adj[EXP.room].length, T = TUNE.people[who]; personTake(1);
      const now = partyHeroes(), ok = {
        smuggler: () => now[0].stress > st && EXP.map.adj[EXP.room].length === exits + 1, scribe: () => now[0].stress > st && EXP.winXp >= 1,
        ferry: () => now.filter((h, i) => h.hp < hp[i] && h.hp > 0).length === 1, surgeon: () => now[2].hp > hp[2] && now[2].hp < maxHp(now[2]) && now[2].stress > 50,
        soldier: () => EXP.vanguard && EXP.torch === light && EXP.prov.oil === 3 - T.oil
      }[who]();
      if (!r.cleared || !ok) return who + ': the second offer did not do what it said';
    }
    await meet('soldier'); EXP.prov.food = EXP.prov.oil = 0; const lit = EXP.torch; personTake(1); if (!EXP.vanguard || EXP.torch !== lit - TUNE.people.soldier.light) return 'without oil he takes no light';
    await meet('surgeon'); EXP.gold = peoplePrice(TUNE.people.surgeon.bandage); if (personOpts('surgeon').filter(o => !o.why).length !== 2) return 'a bandage one can pay hides the free cure';
    await meet('charcoal'); EXP.prov.oil = PROVISIONS.oil.max; if (personOpts('charcoal').some(o => !o.why)) return 'she sells oil into a full pack';
    await meet('charcoal'); EXP.prov.antivenom += packSpace() - goodsCount(EXP.prov); if (personOpts('charcoal').some(o => !o.why)) return 'she sells oil where no space is left';
    EXP.prov.antivenom -= TUNE.people.charcoal.oil - TUNE.people.charcoal.food; if (personOpts('charcoal').map(o => !!o.why).join() !== 'true,false') return 'her bread does not make room';
    await meet('surgeon'); partyHeroes()[2].hp = maxHp(partyHeroes()[2]); const n = EXP.prov.bandage; personTake(0);
    if (EXP.prov.bandage !== n + 1) return 'with nobody hurt he sells no bandage';
    const sells = have => { EXP.prov.bandage = have; return !surgeonSale(1).why; }, max = PROVISIONS.bandage.max, h = G.roster.find(x => !EXP.party.includes(x.id)) || G.roster[G.roster.push(newHero('knight')) - 1], was = h.work;
    h.work = null; if (sells(max) || !sells(max - 1)) return 'the surgeon does not keep to the pack limit';
    h.work = 'lodge'; const ok = sells(max) && !sells(packMax('bandage')); h.work = was; return ok || 'with a hunter at the lodge the surgeon does not fill the bigger pack';
  }

  /** What they leave behind: the messenger costs light and pays at the camp, the soldier weakens the foes, the map holds for the next
      stretch, a party that cannot pay is told why. */
  async function afterCheck() {
    await meet('messenger'); personTake(0); const pay = EXP.escort.gold; EXP.torch = 80; extStepTorch();
    if (EXP.torch > 80 - TUNE.exterior.torchStep[0] - TUNE.people.messenger.light) return 'the messenger costs no light';
    if (JSON.parse(JSON.stringify(EXP)).escort.gold !== pay) return 'a save forgets him';
    const camp = stopsAhead(EXP.room).find(r => r.type === 'milestone'), g = EXP.gold, c = EXP.crests;
    G.path.best = 99; EXP.camp = 99; EXP.room = camp.id; EXP.depth = camp.depth; campRecordArrival(camp);
    if (EXP.gold !== g + pay || EXP.crests !== c + 1 || EXP.escort) return 'he does not pay at the camp';
    await meet('wounded'); personTake(0); const end = stopsAhead(EXP.room).find(r => r.type === 'milestone');
    expandCrossroads(end.id); EXP.room = end.id; EXP.depth = end.depth; EXP.torch = 30; roadLook();
    if (!stopsAhead(end.id).every(r => r.known === 2)) return 'his map ends at the camp';
    await meet('smuggler'); EXP.gold = 5; speakPerson(); const b = $('#modal-root .offer-off');
    const told = !!b && /only 5g/.test($('#modal-root').textContent); closeModal(); if (!told) return 'a poor party is not told why';
    await meet('soldier'); personTake(0); const f = EXP.map.rooms[EXP.room]; Object.assign(f, { type: 'battle', threat: 3, cleared: false });
    enterRoomCombat(); if (!await waitFor(() => EXP.combat, 6000)) return 'no fight';
    const u = EXP.combat.enemies[0], k = f.eased, hit = unitStats(u).dmg[0]; if (EXP.vanguard || !(k < .85)) return 'the foes are not weakened: ' + k;
    f.eased = 1; const full = unitStats(u).dmg[0]; f.eased = k; if (Math.abs(hit / full - k) > .001) return 'their blows are as hard as ever';
    const hp = ENEMIES[u.key].hp * foeScaleFor(ENEMIES[u.key]).hp * threatHpMul(f) * foeSturdy() * k * (u.sup ? TUNE.superior.hp : 1);
    if (u.maxHp < hp * .9 || u.maxHp > hp * 1.1) return `HP ${u.maxHp}, want ${hp}`;
    EXP.combat.roadAmbush = true; const amb = unitStats(u).dmg[0]; EXP.combat.roadAmbush = false; return amb === full || 'he helps in an ambush too';
  }

  /** The boards reckon with whoever helps and cross out what they said before: the soldier's Fit, the messenger's pay. Not in the dark. */
  async function boardCheck() {
    await toExterior({ start: '4', depth: '1' }); EXP.torch = 100; const at = EXP.depth + 1;
    const foe = t => /** @type {any} */ ({ id: 99, type: 'battle', threat: t, depth: at }), camp = /** @type {any} */ ({ id: 98, type: 'milestone', camp: 5, depth: at });
    const hurt = (p, gear) => { partyHeroes().forEach(h => { h.weapon = h.armor = gear; h.hp = Math.max(1, Math.round(maxHp(h) * p)); }); return extSignInfo(foe(2)); };
    if (extSignInfo(foe(3)).was || extSignInfo(camp).wasPay) return 'crossed out with nobody met'; const was = [1, 2, 3].map(t => roadBoardFit(foe(t)).ratio);
    EXP.vanguard = true; if (![1, 2, 3].every(t => roadBoardFit(foe(t)).ratio <= was[t - 1] * .801)) return 'the Fit forgets the soldier';
    const seen = new Set(), word = i => i.lbl.split(' · ')[0]; for (let n = 0; n < 60; n++) { const i = hurt(1 - n % 10 / 10, n / 10 | 0), old = FIT_LABELS.indexOf(roadBoardFit(foe(2), true).label); seen.add(old);
      if (word(i) !== FIT_LABELS[Math.max(0, old - 1)] || (i.was || '') !== (old ? FIT_LABELS[old] : '')) return `board "${i.lbl}", crossed out "${i.was}", want one step under ${FIT_LABELS[old]}`;
      if (i.was) { EXP.torch = 30; if (extSignInfo(foe(2)).was) return 'Dim light crosses out a word it does not show'; EXP.torch = 100; } }
    EXP.vanguard = false; if (seen.size < 4) return 'words tried: ' + [...seen]; if (extSignInfo(foe(2)).was) return 'crossed out without him';
    if (roadBoardFit({ ...foe(2), eased: .7 }).ratio >= roadBoardFit(foe(2)).ratio) return 'where the party fled the foes are strong again';
    EXP.escort = { gold: 130, light: 4 }; const c = extSignInfo(camp), x = campPay(5); EXP.escort = null;
    if (c.wasPay !== '+' + gFmt(x) || !c.lbl.endsWith('+' + gFmt(x + 130) + ' ◆')) return `camp board ${c.wasPay} > ${c.lbl}`;
    for (const [kind, threats] of /** @type {any} */ ([['quick', '1,2,3'], ['hard', '3'], ['whole', '']])) { EXP.wager = { kind, camp: 4, stake: 200, prize: 'bust', n: 3 };
      const on = [1, 2, 3].filter(t => { const i = extSignInfo(foe(t)), g = roadBoardGold(foe(t))[1]; return i.wasPay && i.bet && i.lbl.endsWith(`–${gFmt(Math.round((g + 400) / 10) * 10)} ♟`); }).join();
      if (on !== threats) return `wager "${kind}" shows its win on ⚔${on}`; EXP.torch = 30; if (extSignInfo(foe(3)).wasPay) return 'Dim light tells the gold'; EXP.torch = 100; }
    EXP.wager = null; const r = await meet('smuggler'); personTake(0); const way = EXP.map.adj[EXP.room].find(i => i === r.path);
    return (signTitle(EXP.map.rooms[way]) === 'Smuggler’s Path' && doorName(way).startsWith('Smuggler’s Path')) || 'her path has no name of its own';
  }

  async function peopleChecks(step) {
    await step('people: everybody stands alive, swaying at a pace of his own', () => {
      const still = Object.keys(PEOPLE).filter(id => !IDLE_POSE[id]); return !still.length || 'no idle: ' + still; });
    await step('people: one at most on a stretch, on the calm way, at a turning or among foes, everybody sooner or later', placeCheck);
    await step('people: every offer opens from the dock, takes its price, gives what it says, once', offerCheck);
    await step('people: the sheet shows what the party has, answers at once, takes no accidental tap', sheetCheck);
    await step('people: who cannot pay is offered something else, and only then', altCheck);
    await step('people: messenger, map and soldier last as long as they should; a price too high says why', afterCheck);
    await step('people: the boards reckon with whoever helps, and only in light', boardCheck);
  }
  Object.assign(DEV, { peopleChecks });
})(window.DEV);
