/* The Hollow Estate: checks that the game speaks, looks and answers the same everywhere (run inside smoke(), suite tags "village", "exterior",
   "skills"): numbers, messages, headings, names, gold, choices, rows and portraits, the ways to close a window. The words themselves: tools/texts.mjs. */
'use strict';
(function (DEV) {
  const { toVillage, toExterior, toCombat, waitFor, sleep } = DEV;
  const HOUSES = ['coach', 'shop', 'tavern', 'smith', 'guild', 'abbey', 'sanitarium', 'graveyard', 'archive'];
  const PAGES = /** @type {Record<string, () => void>} */ ({ ...Object.fromEntries(HOUSES.map(id => [id, () => villageModal(id)])), roster: () => villageRoster(),
    embark: () => gotoEmbark(), settings: () => showSettings(), help: () => showHelp() });
  const open = () => !!$('#modal-root').innerHTML;
  const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
  const rich = () => toVillage({ best: '14', up: '1', estate: '1', mine: '3', works: '1', freeze: '1' });

  /** Whatever a player reads in `box`: the pieces of text on the screen, one by one. */
  function said(box) {
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), out = [];
    while (w.nextNode()) { const e = w.currentNode.parentElement; if (e && !e.closest('.set-ver,.set-lab,[hidden]') && e.getClientRects().length) out.push(w.currentNode.nodeValue.trim()); }
    return out.filter(Boolean);
  }
  /** "12840" and "-5" have one spelling in the game: "12,840" and "−5". */
  const oddNumber = box => said(box).find(t => /\d{4}/.test(t) || /(^|[\s(])-\d/.test(t)) || '';
  async function numbersCheck() {
    await rich(); G.gold = 12840; G.crests = 1200; Object.assign(G.roster[0], { stress: 120, affliction: 'Hopeless', quirks: ['Clumsy'], hp: 9 });
    render(); let bad = oddNumber(document.body); if (bad) return 'the map: ' + bad;
    for (const [id, go] of Object.entries(PAGES)) { go(); await sleep(0); bad = oddNumber(document.body); if (bad) return `${id}: ${bad}`; }
    heroDetail(G.roster[0].id); bad = oddNumber($('#modal-root')); if (bad) return 'a hero: ' + bad;
    closeModal(); if (!UI.vBoardOpen) villageToggleBoard(); bad = oddNumber(document.body); villageToggleBoard(); if (bad) return 'the Notice Board: ' + bad;
    villageBuild(); UI.vTray = true; render(); bad = oddNumber(document.body); villageBuild(); return !bad || 'Build: ' + bad;
  }
  /** A message is a sentence: a full stop at its end, one, whoever wrote it. */
  async function messagesCheck() {
    await rich(); const now = () => $('#toast').textContent;
    for (const [say, want] of [['Not enough gold', 'Not enough gold.'], ['It is done.', 'It is done.'], ['Who goes there?', 'Who goes there?'], ['+5%', '+5%.'],
      ['Three (of four)', 'Three (of four).'], ['“Fine.”', '“Fine.”']]) { toast(say); if (now() !== want) return `"${say}" is shown as "${now()}"`; }
    await toExterior({ camp: '2' }); toast('The lantern is already full'); const m = MSG.events[MSG.events.length - 1];
    return (m && /full\.<\/p>$/.test(m.html)) || 'on the road: ' + (m && m.html);
  }
  /** One look for one kind of thing, in every window: the section headings (face, size, colour, a hairline above and none below), the names
   *  under them (white), gold (colour and face; in a top bar it is white beside its coin), crests and busts (their two colours, drawn). */
  async function looksCheck() {
    await rich(); const face = {}, names = {}, gold = {}, purse = {}; let gem = '';
    const put = (o, at, e, k) => { (o[k] = o[k] || []).push(`${at}: ${e.textContent.trim().slice(0, 24)}`); }, seen = q => $$(q).filter(e => e.getClientRects().length);
    const HEAD = ':is(h3.emb-sec,.hp-h,.vb-sec,.arch-h,.lt-head,.store-head h3,.shop-split h3)', frame = e => getComputedStyle(e.closest('.store-head') || e);
    const look = at => {
      for (const e of seen(HEAD)) { const c = getComputedStyle(e), f = frame(e);
        put(face, at, e, [c.color, c.fontFamily.split(',')[0], c.fontSize, `line ${f.borderTopWidth}/${f.borderBottomWidth}`].join(' ')); }
      for (const e of seen(':is(.nb-n,.mission-card h3,.ros-txt>b,.need:not(.hot,.lvl) .need-txt>b,.sr-name b,.shop-item b)')) put(names, at, e, getComputedStyle(e).color);
      for (const e of seen('.gold:not(.loot-chip),.cc-total,.cg,.ld-c:not(.ok,.nx)>.ld-g:not(.off),.lt-gold')) if (/\d/.test(e.textContent)) { const c = getComputedStyle(e);
        put(gold, at, e, `${c.color} ${c.fontFamily.split(',')[0]}`); }
      for (const e of seen('.res b,.lc-n')) { const c = getComputedStyle(e); put(purse, at, e, `${c.color} ${c.fontFamily.split(',')[0]} ${c.fontWeight}`); }
      const bare = said(document.body).find(t => /[◆♟]/.test(t)); if (bare) gem = `${at}: "${bare.slice(0, 40)}" writes a crest or a bust as a letter`; };
    for (const [id, go] of Object.entries(PAGES)) { go(); look(id); }
    heroDetail(G.roster[0].id); look('hero'); closeModal(); if (!UI.vBoardOpen) villageToggleBoard(); look('board'); villageToggleBoard();
    await toExterior({ camp: '5' }); EXP.gold = 700; EXP.crests = 2; EXP.busts = 1; updateHUD(); look('road'); toggleLoot(); look('pack'); toggleLoot();
    modal(campRideHomeHTML()); look('ride home'); closeModal();
    const odd = o => Object.keys(o).length > 1 && Object.entries(o).map(([k, v]) => `${k} (${v[0]})`).join(' and ');
    for (const [n, o] of Object.entries({ headings: face, names, gold, purse })) { if (!Object.keys(o).length) return `no ${n} seen`; if (odd(o)) return `${n}: ${odd(o)}`; }
    return gem || true;
  }
  /** The parts to press: choices are as high everywhere, on and off is always the pair of words, a list that opens a page shows its line
   *  between the rows, a hero in a list has one portrait size, what unfolds has the arrow, and every page has its cross. */
  async function partsCheck() {
    await rich(); Object.assign(G.roster[1], { stress: 120, affliction: 'Hopeless' }); render(); const high = {}, size = {};
    const look = at => {
      for (const e of $$('#modal-root .btn-group>.btn')) if (e.getClientRects().length) high[getComputedStyle(e).minHeight] = at;
      for (const e of $$(':is(.ros-row,.need,.pg-who) .portrait')) if (e.getClientRects().length) { const c = getComputedStyle(e); size[`${c.width} x ${c.height}`] = at; }
      const flat = $$('.ros-row+.ros-row').find(e => !parseFloat(getComputedStyle(e).borderTopWidth)), fold = $$('.btn-quiet[aria-expanded]').find(e => !e.querySelector('.bi'));
      return flat ? at + ': rows without a line' : fold ? `${at}: "${fold.textContent}" has no arrow` : ''; };
    for (const [id, go] of Object.entries(PAGES)) { go(); const bad = look(id) || ($('#modal-root .win-head .x-btn') ? '' : id + ' has no cross'); if (bad) return bad; }
    closeModal(); if (!UI.vBoardOpen) villageToggleBoard(); const art = !!$('.vboard-panel .vm-art'), bad = look('board'); villageToggleBoard();
    if (bad || !art) return bad || 'the Notice Board has no picture';
    for (const [n, o] of Object.entries({ 'height of choices': high, 'size of portraits': size })) if (Object.keys(o).length !== 1) return `${n}: ${JSON.stringify(o)}`;
    await toExterior({ camp: '5' }); EXP.loot = TRINKETS.slice(0, 2).map(t => t.key); toggleLoot();
    const pics = $$('.lt-find .trk-pic path').filter(e => e.getAttribute('d')).length; toggleLoot(); if (pics !== 2) return 'the Pack shows no pictures of its trinkets';
    toggleLight(); const row = () => $$('#minimap .set-row .btn'), on = row().map(e => e.textContent).join(); row()[0].click(); const off = !lightAlertsOn(); row()[1].click(); toggleLight();
    return on === [Tx('Off'), Tx('On')].join() && off && lightAlertsOn() || 'light alerts: ' + on;
  }
  /** The cross, Esc, the phone's Back and the lit button of the bar: each closes any page of the village. */
  async function pagesCloseCheck() {
    await rich();
    for (const [id, go] of Object.entries(PAGES)) for (const [how, by] of /** @type {[string, () => void][]} */ ([['the cross', () => $('#modal-root .x-btn').click()], ['Esc', esc], ['Back', onBackButton],
      ['Close', () => $('#vdock [data-act="villageClose"]').click()]])) {
      go(); if (!open()) return id + ' did not open'; by(); if (open()) return `${how} does not close ${id}`; }
    for (const [how, by] of /** @type {[string, () => void][]} */ ([['Esc', esc], ['Back', onBackButton]])) {
      if (!UI.vBoardOpen) villageToggleBoard(); by(); if (UI.vBoardOpen) return how + ' does not close the Notice Board';
      if (!UI.vBuild) villageBuild(); by(); if (UI.vBuild) return how + ' does not leave Build'; }
    return true;
  }
  /** On the road: what is open, or asks, goes by Esc and by Back alike; an answer never says only "yes", and the way back stands first. */
  async function roadCloseCheck() {
    await toExterior({ camp: '2' }); const s = scene();
    const what = /** @type {[string, () => void, () => boolean][]} */ ([['the map', toggleMap, () => s.mapOpen], ['the lantern', toggleLight, () => s.lightOpen], ['the pack', toggleLoot, () => s.lootOpen],
      ['the menu', showExpeditionMenu, open], ['Retreat', () => { s.retreatConfirm = true; updateHUD(); }, () => s.retreatConfirm],
      ['the flare', () => confirmModal('?', () => {}, Tx('Fire the flare')), open]]);
    for (const [n, go, on] of what) for (const [how, by] of /** @type {[string, () => void][]} */ ([['Esc', esc], ['Back', onBackButton]])) {
      go(); if (!on()) return n + ' did not open'; by(); await sleep(0); if (on()) return `${how} does not close ${n}`; }
    confirmModal('?', () => {}, Tx('Flee')); const b = $$('#modal-root .foot .btn').map(e => e.dataset.act).join(); closeModal();
    return b === 'closeModal,confirmYes' || 'the answers of a question: ' + b;
  }

  /** The plates and the messages know a hero by the first name alone: no two of the living share one, however full the village is. */
  async function namesCheck() {
    await rich(); G.roster = []; G.coach = []; const cls = Object.keys(CLASSES);
    for (let i = 0; i < 22; i++) (i < 16 ? G.roster : G.coach).push(newHero(cls[i % cls.length]));
    const first = [...G.roster, ...G.coach].map(h => h.name.split(' ')[0]), twice = first.find((n, i) => first.indexOf(n) !== i);
    return !twice || 'two living heroes are called ' + twice;
  }
  /** "+20% protection for 3 rounds" on the skill is 3 rounds on the hero's card and plate too, whether they have acted this round or not. */
  async function roundsCheck() {
    const C = await toCombat({ cls: 'knight,witch,cantor,nun', level: '5' }), w = C.heroes.find(u => u.hero.cls === 'witch');
    const sk = CLASSES.witch.skills.find(x => x.key === 'Rime Armour'), n = sk.fx.rounds;
    C.phase = 'anim'; C.activeUid = w.uid; C.queue = C.heroes.slice(2).map(u => u.uid); // the first two have acted this round, the others have not
    for (const t of C.heroes) { t.buffs = []; addMod(t, sk.fx.buff, fxRounds(t, n), sk.key); }
    for (const t of C.heroes) {
      unitInfo(t); const card = $('#preview').textContent, plate = statusChips(t).map(c => c[0]).join(' ');
      if (!card.includes(`for ${n} rounds`)) return `${t.name}: the skill says ${n} rounds, the card: ${card.slice(0, 200)}`;
      if (!plate.includes('▲' + n)) return `${t.name}: the skill says ${n} rounds, the plate: ${plate}`; }
    return true;
  }
  /** A skill out of its rank says why and leaves Back, Fwd and Pass where they were: moving is what it advises. */
  async function wrongRankCheck() {
    const C = await toCombat({ cls: 'hunter,knight,cantor,nun', level: '5' }), u = C.heroes.find(x => x.hero.cls === 'hunter'); hideGuide();
    C.queue = C.queue.filter(id => id !== u.uid); C.activeUid = u.uid; C.phase = 'player'; C.selSkill = null; updateHUD();
    const i = skillsOf(u).findIndex(sk => !sk.from.includes(1)); if (i < 0) return 'every skill works from the front';
    selectSkill(i); const on = act => $$(`[data-act="${act}"]`).some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
    if (!/needs rank/.test($('#msg').textContent)) return 'it does not say why: ' + $('#msg').textContent;
    return ['moveActive', 'passTurn'].every(on) || 'the moves are gone while it says why';
  }

  /** A price button that is off only for lack of gold says how much is missing ("Need 130g more"), under it or in it, on every page. */
  async function shortCheck() {
    await rich(); G.gold = 5; G.shopStock = ['t5', 't9']; Object.assign(G.roster[1], { stress: 120, affliction: 'Hopeless', quirks: ['Clumsy'] });
    G.coach.forEach(h => { h.level = 2; }); render(); const seen = new Set();
    const look = at => {
      for (const b of $$('#modal-root .btn[disabled]')) {
        const p = b.textContent.match(/([\d,]+)g/); if (!p || !b.getClientRects().length || b.closest('.sr-btns,.pg-off') || b.dataset.act === 'recruit') continue;
        const need = `Need ${+p[1].replace(/,/g, '') - 5}g more`, box = b.closest('.act') || b.parentElement; seen.add(at);
        if (!box.textContent.includes(need)) return `${at}, ${b.textContent.trim()}: "${need}" is missing`; }
      return ''; };
    for (const id of ['coach', 'shop', 'tavern', 'smith', 'guild', 'abbey', 'sanitarium']) { villageModal(id); const bad = look(id); if (bad) return bad; }
    const h = G.coach[0]; if (!coachFoot(h).includes(`Need ${recruitCost(h) - 5}g more`)) return 'Recruit does not say what is missing';
    return seen.size === 7 || 'pages with a price: ' + [...seen];
  }
  /** Nothing sends you to do what cannot be done: upgrade a house at its last level; and a stressed hero at work is not "nobody". */
  async function limitCheck() {
    await rich(); const tops = UPGRADES.filter(u => isFinite(upMax(u))); if (!tops.length) return 'no house has a last level';
    for (const u of tops) G.upgrades[u.id] = upMax(u);
    G.roster.forEach(h => { for (const k in HERO_UP) h[k] = heroUpMax(k); }); while (G.roster.length < rosterCap()) G.roster.push(newHero('nun')); render();
    for (const u of tops) { villageModal(u.id); if (/upgrade the/i.test($('#modal-root').textContent)) return u.id + ' still asks for an upgrade'; }
    G.roster = G.roster.slice(0, 5); G.roster.forEach(h => { h.stress = 0; h.work = null; }); Object.assign(G.roster[0], { stress: 80, work: 'mine' }); villageModal('abbey');
    return !/Nobody needs/.test($('#modal-root').textContent) || 'the Abbey does not see the stressed hero at work';
  }
  /** One quest, one description: advised level and reward on the Notice Board and on its card at the Road Gate.
      A hero's training: the hero page and the Guild Hall. */
  async function oneThingCheck() {
    await rich(); if (!UI.vBoardOpen) villageToggleBoard(); const cards = $$('#vboard-panel .nb-card'); if (cards.length < 3) return 'quests: ' + cards.length;
    for (const c of cards) { const m = MISSIONS.find(x => x.id === c.querySelector('[data-act="embarkQuest"]').dataset.a1), gate = missionCardHTML(m, true, 'x', null);
      for (const t of [missionRecText(m), gFmt(missionReward(m))]) if (!c.textContent.includes(t) || !gate.includes(t)) return `${m.n}: "${t}" is not in both places`; }
    villageToggleBoard(); const h = G.roster[0]; h.skill = 1; const next = heroUpPreview(h, 'skill').match(/\+(\d+)% →.*\+(\d+)% →/);
    heroDetail(h.id); const now = $('.hp-gear').textContent;
    return (next && now.includes(`+${next[1]}% damage`) && now.includes(`+${next[2]}% healing`)) || `the Guild Hall: ${next && next.slice(1)}, the hero page: ${now}`;
  }
  /** The keys never lose their place: a button that is off once it is used (Fill, Restock) hands the focus to the window. */
  async function focusCheck() {
    await rich();
    for (const [act, a2] of [['buyProv', 'fill'], ['restockProv', null]]) {
      G.gold = 9000; G.store.food = 1; G.store.oil = 1; villageModal('shop');
      const b = $$(`#modal-root [data-act="${act}"]:not([disabled])`).find(e => !a2 || e.dataset.a2 === a2); if (!b) return act + ' is not there';
      b.focus(); b.click(); await sleep(60); if (!$('#modal-root .modal').contains(document.activeElement)) return act + ' drops the focus out of the window'; }
    return true;
  }
  /** Choices run from less to more, and in every question the way back stands left of the deed. */
  async function orderCheck() {
    await rich(); showSettings();
    const rows = $$('#modal-root .set-row').map(r => [...r.querySelectorAll('.btn')].map(b => b.textContent.trim())).filter(l => l.includes('Off')); closeModal();
    if (rows.length < 4 || rows.some(l => l[0] !== 'Off')) return 'Settings: ' + rows.map(l => l.join(' | ')).join('; ');
    const h = G.roster[1]; heroDetail(h.id); dismissHero(h.id); const b = $$('#modal-root .hp-dismiss .btn').map(e => e.dataset.act).join(); closeModal();
    if (b !== 'dismissNo,dismissYes') return 'Dismiss: ' + b;
    G.campaignWon = true; G.seenVictory = false; villageVictoryCheck(); const v = $$('#modal-root .foot .btn'), last = v[v.length - 1]; closeModal();
    if (!last || last.dataset.act !== 'closeModal') return 'the end of the campaign offers to forget the village first';
    toastHide(); villageBuild(); if (!UI.vBuild) return 'Build did not open'; const t = $('#toast'), strip = !!t && t.classList.contains('show'); villageBuild();
    return !strip || 'Build says the same thing in the dock and in a strip';
  }

  /** What a text promises is what happens: the notice countdown counts only the expeditions it names, the family's eldest is no worse than told. */
  async function promiseCheck() {
    await toVillage({ best: '6', estate: '1', freeze: '1' }); const left = () => +(/after (\d+) more completed/.exec(questNextLine()) || [])[1];
    const q = G.quests, a = left(); if (!(a > 0)) return 'the countdown: ' + questNextLine();
    for (const [won, back, want] of /** @type {[boolean, boolean, number][]} */([[false, true, a], [true, false, a > 1 ? a - 1 : 0]])) {
      const m = MISSIONS.find(x => x.id === 'short'); finishRewardsOf(m, won, back); const now = left(), posted = !q.sinceReveal;
      if (want ? now !== want : !posted) return `${won ? 'a won' : 'a given up'} quest: ${a} → ${now}`; }
    const top = G.roster[0]; top.level = 4; visitCome('family'); G.store.food = 9; const o = visitOpts().find(x => x.id === 'take');
    const said1 = +(/Level (\d)/.exec(JSON.stringify(o.fx)) || [])[1], n = G.roster.length; visitDo('take'); G.roster.forEach(h => { h.level = 0; });
    while (visitData().heir > G.week) G.week++; visitHeir(); const h = G.roster[n];
    return (!!h && h.level + 1 === said1) || `the eldest was promised at Level ${said1} and came at ${h && h.level + 1}`;
  }
  /** Only the count of quests: what finishExpedition does with it. */
  const finishRewardsOf = (m, won, back) => { EXP = /** @type {any} */({ mode: 'interior', missionId: m.id, gold: 0, crests: 0, busts: 0, loot: [], party: [], map: { rooms: [] } });
    finishRewards(m, false, won && !back); EXP = null; };
  /** In the open: what Dim leaves off the signposts, what a supply spares at a curio, what the surgeon does to the nerves, what hunger takes. */
  async function promiseRoadCheck() {
    await toExterior({ camp: '2' }); const foe = { type: 'battle', threat: 3 }, dim = signVeil(foe, { lbl: 'Hard foes · Brutal · 90g' }, 2);
    if (dim.lbl !== 'Hard foes') return 'at Dim a signpost says ' + dim.lbl;
    if (/how hard/.test(torchEffects(2).map(e => e[0]).join())) return 'Dim says it hides how hard the foes are, and shows it';
    for (const c of [...CURIOS, ...EXT_CURIOS]) for (const t of [c.bare, c.withItem].filter(Boolean)) { if (t[0][0] === 'beacon') continue;
      const never = !t.some(o => ['trap', 'hurt', 'stress', 'disease', 'quirk'].includes(o[0])); if (never !== (curioOdds(t)[1] === 'none')) return `${c.n}: harm ${curioOdds(t)[1]}`; }
    const h = partyHeroes()[1]; for (const [i, lv] of [[0, 0], [1, 5]]) { h.level = lv; h.hp = 5; h.stress = 10; const o = surgeonOpts(h, TUNE.people.surgeon)[i], n = +/\d+/.exec(o.fx.find(f => /stress/.test(f[1]))[1])[0];
      EXP.gold = 9999; o.run(); if (h.stress !== 10 + n) return `the surgeon says ${n} stress and gives ${h.stress - 10}`; }
    return true;
  }
  async function hungerCheck() {
    await DEV.toExplore(); hideGuide();
    for (const food of [2, 0]) { const id = EXP.map.adj[EXP.room][0]; EXP.torch = 100; EXP.prov.food = food; partyHeroes().forEach(h => { h.level = 0; h.quirks = []; h.trinkets = []; h.hp = 20; h.stress = 0; });
      MSG.events.length = 0; await corridorEvent(id, true, 'hunger'); const say = MSG.events.map(e => e.html).join(' '), h = partyHeroes()[0], n = (/\+(\d+) stress/.exec(say) || [])[1];
      if (!/Hunger/.test(say)) return 'hunger does not say its name: ' + say; if (food ? EXP.prov.food !== food - 1 || h.hp !== 20 : h.hp !== 17 || h.stress !== +n) return `hunger with ${food} rations: ${h.hp} HP, ${h.stress} stress; ${say}`; }
    return true;
  }
  /** A blocked way stops the party until one hero has cleared it with a shovel or all of them by hand; it takes a shovel, or what the card and the line say: in a place and on the road. */
  async function blockedCheck() {
    const W = /** @type {any} */ (window), B = TUNE.expedition.blocked, num = (re, say) => +(re.exec(say) || [])[1];
    try { for (const road of [false, true]) for (const [shovel, torch] of [[1, 80], [0, 80], [0, 0]]) {
      const at = `${road ? 'road' : 'place'}, ${shovel} shovel, light ${torch}: `; if (road) await DEV.toExterior({ camp: '2' }); else await DEV.toExplore(); hideGuide(); const s = scene(); s.speed = 8;
      DEV.event = 'blocked'; EXP.torch = 100; EXP.prov.shovel = shovel;
      const from = EXP.room, to = EXP.map.adj[from].find(id => !EXP.map.rooms[id].visited), r = EXP.map.rooms[to]; r.type = 'empty'; r.cleared = true; r.fled = null; moveToRoom(to);
      if (!await waitFor(() => blockHere() && !s.busy, 15000)) return at + 'nothing blocks the way';
      DEV.event = null; if (EXP.room !== from) return at + 'the party walked past it'; await moveToRoom(to); if (EXP.room !== from || !blockHere()) return at + 'a second tap walks through it';
      if (shovel) { scene().blockOpen = 0; G = /** @type {Game} */ (normalizeSave(JSON.parse(JSON.stringify(G)))); EXP = G.expedition; render(); hideGuide(); scene().speed = 8;
        if (!await waitFor(() => blockHere() && !scene().busy, 8000) || !$('#action-bar [data-act="clearBlock"]')) return at + 'a saved game forgets what blocks the way'; }
      EXP.torch = torch; partyHeroes().forEach(h => { h.level = 0; h.quirks = []; h.trinkets = []; h.hp = maxHp(h); h.stress = 0; }); updateHUD();
      const card = $('#action-bar [data-act="clearBlock"][data-a1="false"]').textContent, spade = $('#action-bar [data-act="clearBlock"][data-a1="true"]'); if (spade.disabled === !!shovel) return at + 'the shovel card';
      if (!shovel) { const hp = partyHeroes()[0].hp; await approachObject(); if (!blockHere() || partyHeroes()[0].hp !== hp) return at + 'a stray tap digs by hand'; }
      MSG.events.length = 0; let say = '', paid = /** @type {any} */ (null); const note = W.msgNote; W.msgNote = t => { say += t; if (!paid) { const h = partyHeroes()[0]; paid = { hp: h.hp, stress: h.stress, torch: EXP.torch, up: scene().partyOff }; } return note(t); }; let went = false; const near = blockReach() < 1, out = W.errandOut; /* near: the blocked door is right beside them, nobody has to step up */ W.errandOut = () => { went = true; return out(); };
      try { void clearBlock(true); if (!await waitFor(() => EXP.room === to && !s.busy, 20000)) return at + 'the party never walks on'; } finally { W.msgNote = note; W.errandOut = out; }
      if (!paid || went !== !!shovel || (paid.up > 0) !== (!shovel && !near)) return `${at}one hero ${went}, the party ${paid && paid.up} px: who walks up?`; if (scene().partyOff) return at + 'the party does not stand in its place afterwards'; if (/undefined|NaN/.test(say + card) || !say) return at + say + card; if (EXP.block || EXP.roadLeg) return at + 'it is still noted';
      const max = maxHp(partyHeroes()[0]), pct = num(/−(\d+)% HP/, say), n = num(/\+(\d+) stress/, say), light = num(/−(\d+) light/, say) || 0;
      if (shovel ? EXP.prov.shovel || paid.hp !== max || paid.stress || paid.torch !== torch : paid.hp !== max - Math.round(max * pct / 100) || paid.stress !== n || paid.torch !== torch - light || light !== Math.min(torch, B.light))
        return `${at}${paid.hp}/${max} HP, ${paid.stress} stress, light ${paid.torch}; ${say}`;
      if (!shovel && (num(/−(\d+)% HP/, card) !== pct || num(/\+(\d+) stress/, card) !== n || (num(/−(\d+) light/, card) || 0) !== light)) return `${at}the card says ${card}, the line ${say}`; } }
    finally { DEV.event = null; }
    return true;
  }
  /** A bandage heals what it says in the fight and in the shop, whoever ties it, and never over the full HP. */
  async function bandageCheck() {
    await toCombat({ cls: 'nun,cantor,witch,knight' }); await waitFor(() => { const u = activeUnit(); return EXP.combat && EXP.combat.phase === 'player' && !!u && u.side === 'hero'; }, 8000);
    const u = activeUnit(); u.hero.skill = 7; const top = u.maxHp;
    for (const max of [25, 38, 74]) for (const k of ['bandage', 'antivenom']) { const use = hp => { EXP.combat.provUsed = false; EXP.prov[k] = 1; EXP.prov[k === 'bandage' ? 'antivenom' : 'bandage'] = 0; u.maxHp = max; u.hp = hp;
      const it = combatProvs(u, EXP.combat).find(x => x[0] === k), n = +/(\d+) HP/.exec(it[2])[1]; combatProv(k); return n; };
      const n = use(5), pct = +/(\d+)% of max HP/.exec(PROVISIONS[k].d)[1]; if (u.hp !== 5 + n) return `${k}: says ${n} HP, heals ${u.hp - 5}`;
      if (n !== Math.round(max * pct / 100)) return `${k}: the shop says ${pct}% of ${max}, the fight ${n}`; const one = use(max - 1); if (one !== 1 || u.hp !== max) return `${k}: one HP missing, says ${one}`;
      const dot = k === 'bandage' ? 'bleed' : 'blight', says = hp => { EXP.combat.provUsed = false; EXP.prov[k] = 1; u.hp = hp; return (combatProvs(u, EXP.combat).find(x => x[0] === k) || [])[2] || ''; };
      u.dots = {}; if (/Stops/.test(says(5))) return `${k}: stops what the hero does not have`; u.dots = { [dot]: { dmg: 2, rounds: 2 } }; if (!/^Stops.* HP$/.test(says(5)) || !/^Stops \w+$/.test(says(max))) return `${k}: ${says(max)} at full HP`;
      const f = scene().floaters.length; combatProv(k); if (u.dots[dot] || u.hp !== max || scene().floaters.length !== f) return `${k}: at full HP it says +0 HP or stops nothing`; }
    u.maxHp = top; u.hp = Math.min(u.hp, top);
    return true;
  }

  async function villageSame(step) {
    await step('same: the notice countdown and the family’s promise come true as told', promiseCheck);
    await step('same: what you cannot pay says how much gold is missing, on every page', shortCheck);
    await step('same: nothing sends you to upgrade a house at its last level', limitCheck);
    await step('same: a quest and a hero’s training read alike wherever they are shown', oneThingCheck);
    await step('same: choices run from off to on, and the way back stands before the deed', orderCheck);
    await step('same: the keys keep their place in a window whose button has just gone off', focusCheck);
    await step('same: a number is written one way on every page (12,840 and −5)', numbersCheck);
    await step('same: a message ends like a sentence', messagesCheck);
    await step('same: headings, names, gold, crests and busts look alike in every window', looksCheck);
    await step('same: choices, rows, portraits and crosses look alike in every window', partsCheck);
    await step('same: every page of the village closes by its cross, Esc, Back and Close', pagesCloseCheck);
    await step('same: no two living heroes share a first name', namesCheck);
  }
  /** Sleeping staff: no door is free before the choice, a saved game keeps foes and choice, and each card does what it says. */
  async function asleepCheck() {
    const A = TUNE.expedition.asleep, was = A.wake, at = () => EXP.map.rooms[EXP.room], keys = () => at().asleep.map(f => f.key).join();
    const start = async (/** @type {number} */ wake, mission = 'medium') => { A.wake = was.map(() => wake); await DEV.toExplore({ mission, asleep: '1' }); scene().speed = 8; };
    try {
      await start(.45); const here = EXP.room, who = keys(), card = () => $('#action-bar [data-act="sneakAsleep"]'); await moveToRoom(EXP.map.adj[here][0]); if (EXP.room !== here) return 'a door is free before the choice';
      if (!card() || !/45%/.test(card().textContent)) return 'the card does not say the chance';
      G = /** @type {Game} */ (normalizeSave(JSON.parse(JSON.stringify(G)))); EXP = G.expedition; render(); hideGuide(); scene().speed = 8;
      if (!await waitFor(() => asleepHere() && !scene().busy && card(), 8000) || keys() !== who) return 'a saved game forgets the sleepers';
      void strikeAsleep(); if (!await waitFor(() => EXP.combat, 8000)) return 'striking starts no fight';
      if (EXP.combat.enemies.map(u => u.key).join() !== who) return 'other foes than those who slept';
      if (EXP.combat.enemies.some(u => u.hp !== Math.round(u.maxHp * A.strike))) return 'struck foes do not start wounded';
      await start(0); const n = EXP.explored, gold = EXP.gold; await sneakAsleep();
      if (EXP.combat || !at().slept || !at().cleared || EXP.explored !== n + 1 || EXP.gold !== gold) return 'sneaking past does not count the room, or pays';
      const back = EXP.room, next = EXP.map.adj[back][0]; EXP.map.rooms[next].type = 'empty'; await moveToRoom(next); if (EXP.room === back) return 'no way on after sneaking past'; await moveToRoom(back);
      if (EXP.combat || EXP.room !== back) return 'they woke on the way back';
      await start(1); void sneakAsleep(); if (!await waitFor(() => EXP.combat, 8000)) return 'they woke and nobody fights';
      if (EXP.combat.enemies.some(u => u.hp !== u.maxHp)) return 'woken foes are wounded';
      await start(0, 'coldkeep'); const rooms = EXP.map.rooms; if (rooms.filter(r => r.type === 'battle').length !== 2 || rooms.length !== 7) return 'the keep has not two groups of guards in 7 rooms';
      if (asleepIn(rooms.find(r => r.type === 'boss'))) return 'the jailers sleep'; await sneakAsleep();
      return !EXP.objectiveDone && at().slept || 'sneaking past guards frees the prisoner';
    } finally { A.wake = was; }
  }
  async function roadSame(step) {
    await step('same: Esc and Back close the same things on an expedition', roadCloseCheck);
    await step('same: Dim light, curio odds and the surgeon do what they say', promiseRoadCheck);
    await step('same: hunger says what it takes', hungerCheck);
    await step('same: a blocked way takes a shovel, or what it says', blockedCheck);
    await step('same: sleeping staff is struck or passed as the cards say', asleepCheck);
  }
  async function fightSame(step) {
    await step('same: a bonus lasts as many rounds on the card and the plate as its skill says', roundsCheck);
    await step('same: a bandage and antivenom heal the HP they say, whoever uses them', bandageCheck);
    await step('same: a skill out of its rank says why and leaves the moves in reach', wrongRankCheck);
  }
  Object.assign(DEV, { villageSame, roadSame, fightSame });
})(window.DEV);
