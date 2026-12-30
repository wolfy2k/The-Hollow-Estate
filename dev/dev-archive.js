/* The Hollow Estate: checks of the Archive (run inside smoke(); suite tag "economy").
   What the archivist writes down on its own (js/archive.js), what a page and a foe cost, that an old save opens, and the window. */
'use strict';
(function (DEV) {
  const text = () => ($('#modal-root .ros-detail') || { textContent: '' }).textContent;
  const press = (act, a1) => { const b = $(`#modal-root [data-act="${act}"]` + (a1 == null ? '' : `[data-a1="${a1}"]`)); if (b) b.click(); return !!b; };
  /** Every choice a visitor offers, as the archivist would note it. */
  const choices = who => { devVisitCause(who); visitCome(who); return visitOpts().map(o => o.id); };

  async function smokeArchive(step) {
    await step('archive: weeks and foes are written down without the house, from a real expedition', async () => {
      await DEV.toExterior({ camp: '1' }); villageDemolish('archive'); await DEV.sleep(100); bookNote('hire', { n: 'A B', c: 'nun' });
      const names = partyHeroes().map(h => h.name), w = G.week;
      bookMeet(['wolf']); bookKill('wolf'); EXP.camp = 2; EXP.gold = 120; EXP.extractedBy = 'milestone'; EXP.fought = true;
      finishExpedition(true); await DEV.sleep(150); const p = bookData().weeks[w], t = p && p.trip;
      if (!t || t.how !== 'camp' || t.camp !== 2 || t.gold < 120) return 'trip: ' + JSON.stringify(t);
      if (t.who.map(h => h.n).join() !== names.join()) return 'party: ' + JSON.stringify(t.who);
      if (!p.ev.some(n => n.k === 'hire')) return 'notes of the village are gone';
      const f = bookData().foes.wolf; if (f.w !== w || f.n !== 1) return 'foe: ' + JSON.stringify(f);
      G.gold = 999; return !bookBuy('page', w) || 'sold a page without the house';
    });
    await step('archive: a page costs more every week, the running week is not for sale, one payment, kept in the save', async () => {
      await DEV.toVillage({ book: '14', freeze: '1' }); const T = TUNE.archive, last = G.week - 1;
      if (bookPages()[0] !== last || bookBuy('page', G.week)) return 'the running week is for sale';
      if (pagePrice(last) !== T.page || pagePrice(1) !== T.page + T.pageStep * (last - 1)) return 'prices: ' + pagePrice(last) + ', ' + pagePrice(1);
      G.gold = T.page - 1; if (bookBuy('page', last)) return 'sold too cheap'; G.gold = 100;
      if (!bookBuy('page', last) || bookBuy('page', last) || G.gold !== 100 - T.page) return 'paid twice or not at all';
      if (bookBuy('foe', 'krakonos')) return 'sold a foe nobody has met'; const s = normalizeSave(JSON.parse(JSON.stringify(G)));
      if (s.book.read.join() !== String(last) || Object.keys(s.book.weeks).length !== 14) return 'not kept in the save';
      const o = normalizeSave({ ...JSON.parse(JSON.stringify(G)), book: undefined }).book;
      return (o && !o.read.length && !Object.keys(o.foes).length) || 'an old save has no records';
    });
    await step('archive: the window lists, sells and opens weeks and foes; every kind of week and foe reads whole', async () => {
      await DEV.toVillage({ book: '14', freeze: '1', best: '30', estate: '1' }); G.gold = 1000; hubTab('archive');
      if ($$('#modal-root .arch-row').length !== 14 || !/Week 14/.test(text())) return 'list of weeks: ' + text().slice(0, 60);
      if (!press('archiveBuy') || G.gold !== 1000 - TUNE.archive.page || !/In the village/.test(text())) return 'the button did not sell the page';
      if (!press('archiveStep', 1) || !/Week 13/.test(text())) return 'no step to the next page';
      const b = bookData(), bad = () => /undefined|null|NaN|\{\w+\}|\[object/.exec(text());
      b.read = bookPages(); b.known = Object.keys(ENEMIES); b.known.forEach(k => { b.foes[k] = { w: 1, n: 2 }; });
      for (const w of bookPages()) { archivePick(w); if (bad()) return `week ${w}: ${bad()[0]}`; }
      if (!press('archiveTab', 'foes')) return 'no tab of the foes';
      for (const k of b.known) { archivePick(k); if (bad() || !text().includes(ENEMIES[k].name) || !$('#modal-root .hp-skill')) return 'foe page: ' + k; }
      for (const who of Object.keys(VISITORS)) for (const o of choices(who)) if (!BOOK_NOTES.visit({ who, o }, 1)) return `no words for ${who}.${o}`;
      closeModal(); return true;
    });
  }
  Object.assign(DEV, { smokeArchive });
})(window.DEV);
