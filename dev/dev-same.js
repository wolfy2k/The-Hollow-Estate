/* The Hollow Estate: checks that the game speaks, looks and answers the same everywhere (run inside smoke(), suite tags "village", "exterior",
   "combat"): numbers, messages, the colour of gold, section titles, the ways to close a window. The words themselves: tools/texts.mjs. */
'use strict';
(function (DEV) {
  const { toVillage, toExterior, waitFor, sleep } = DEV;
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

  async function villageSame(step) {
    await step('same: a number is written one way on every page (12,840 and −5)', numbersCheck);
    await step('same: a message ends like a sentence', messagesCheck);
    await step('same: titles have one face and gold one colour in every window', looksCheck);
    await step('same: every page of the village closes by its cross, Esc, Back and Close', pagesCloseCheck);
  }
  async function roadSame(step) {
    await step('same: Esc and Back close the same things on an expedition', roadCloseCheck);
  }
  Object.assign(DEV, { villageSame, roadSame });
})(window.DEV);
