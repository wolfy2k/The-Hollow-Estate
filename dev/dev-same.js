/* The Hollow Estate: checks that the game speaks, looks and answers the same everywhere (run inside smoke(), suite tags "village", "exterior",
   "skills"): numbers, messages, the colour of gold, section titles, the ways to close a window. The words themselves: tools/texts.mjs. */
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
  /** Section titles have one face and one colour, and gold has one colour, in every window (the purse in a top bar is white beside its coin). */
  async function looksCheck() {
    await rich(); const face = {}, gold = {}, put = (o, at, e, c) => { const k = c.color + (o === face ? ' ' + c.fontFamily.split(',')[0] : ''); (o[k] = o[k] || []).push(`${at}: ${e.textContent.trim().slice(0, 24)}`); };
    const look = at => {
      for (const e of $$('#modal-root :is(h2,h3,h4,.lt-head),#hud-loot .lt-head,.vb-sec,.nb-n')) if (e.getClientRects().length) put(face, at, e, getComputedStyle(e));
      for (const e of $$('.gold:not(.loot-chip),.cc-total,.cg,.ld-g:not(.off),.lt-gold')) if (e.getClientRects().length && /\d/.test(e.textContent)) put(gold, at, e, getComputedStyle(e)); };
    for (const [id, go] of Object.entries(PAGES)) { go(); look(id); }
    closeModal(); if (!UI.vBoardOpen) villageToggleBoard(); look('board'); villageToggleBoard();
    await toExterior({ camp: '5' }); EXP.gold = 700; updateHUD(); look('road'); toggleLoot(); look('pack'); toggleLoot();
    const odd = o => Object.keys(o).length > 1 && Object.entries(o).map(([k, v]) => `${k} (${v[0]})`).join(' and ');
    return (odd(face) && 'titles: ' + odd(face)) || (odd(gold) && 'gold: ' + odd(gold)) || true;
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

  async function villageSame(step) {
    await step('same: a number is written one way on every page (12,840 and −5)', numbersCheck);
    await step('same: a message ends like a sentence', messagesCheck);
    await step('same: titles have one face and gold one colour in every window', looksCheck);
    await step('same: every page of the village closes by its cross, Esc, Back and Close', pagesCloseCheck);
    await step('same: no two living heroes share a first name', namesCheck);
  }
  async function roadSame(step) {
    await step('same: Esc and Back close the same things on an expedition', roadCloseCheck);
  }
  async function fightSame(step) {
    await step('same: a bonus lasts as many rounds on the card and the plate as its skill says', roundsCheck);
    await step('same: a skill out of its rank says why and leaves the moves in reach', wrongRankCheck);
  }
  Object.assign(DEV, { villageSame, roadSame, fightSame });
})(window.DEV);
