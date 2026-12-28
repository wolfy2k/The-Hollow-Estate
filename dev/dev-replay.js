/* The Hollow Estate: checks of recorded fights (run inside smoke(); suite tag "replay").
   A real fight is written down (js/record.js, js/record-store.js: the browser's store of tests), read back after a reload in the middle of it,
   and played again from the Archive (js/replay.js). That every foe, class and place plays as written: npm run sim -- replays. */
'use strict';
(function (DEV) {
  const { sleep, waitFor } = DEV;
  /** The party fights on its own: the first skill that has a target. Ends when `until` says so or the fight is over. */
  const fightOn = until => waitFor(() => { const C = EXP && EXP.combat; if (!C || until && until(C)) return true;
    const u = C.phase === 'player' && activeUnit(); if (!u || u.side !== 'hero') return false;
    const sk = usableSkills(u).find(s => validTargets(u, s).length); if (!sk) { passTurn(); return false; }
    const ts = validTargets(u, sk); executeSkill(u, sk, sk.to === 'party' || sk.aoe ? ts : [ts[0]]); return false; }, 60000, 20);
  const press = act => { const b = $(`[data-act="${act}"]`); if (b) b.click(); return !!b; };
  const key = k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const text = s => ($(s) || { textContent: '' }).textContent;
  let week = 0; const round = () => EXP.combat.round, speed = () => RP.speed;
  /** The page of the recorded week, open and paid for, with its button to watch. */
  async function toPage() { G.gold = 9999; if (!bookHas('page', week)) bookBuy('page', week); UI.archTab = 'weeks'; archiveFresh();
    archivePick(week, true); return waitFor(() => $('#modal-root [data-act="replayOpen"]'), 4000); }

  async function replayChecks(step) { const was = REC_STORE.off; REC_STORE.off = false; await recClear();
    try { await record(step); await play(step); await old(step); } finally { if (RP) replayClose(); await recClear(); REC_STORE.off = was; } }

  async function record(step) {
    await step('replay: a fight is written down, also over a reload in the middle of it, and the way walked with it', async () => {
      await DEV.toCombat({ enemies: 'hound,servant' }); week = G.week;
      if (!await fightOn(C => C.round >= 2 && C.phase === 'player')) return 'the fight stands still';
      const mark = EXP.combatState.rec; if (!mark || !mark.len) return 'the save does not know the record';
      await sleep(80); EXP = deserializeExp(JSON.parse(JSON.stringify(EXP))); render(); // as a reload does (js/hub.js)
      if (!EXP.combat || !REC || REC.n !== mark.n) return 'the record does not go on after a reload';
      if (!await fightOn()) return 'the fight stands still after the reload';
      await sleep(80); const o = await recGet(recKey(week, mark.n)), f = (EXP.fights || [])[0];
      if (!o || !o.end || !o.start || o.wait) return 'record: ' + JSON.stringify(o).slice(0, 80);
      const rounds = Array.from({ length: o.end.r }, (_, i) => i + 1).join();
      if (o.acts.filter(a => a.r).map(a => a.r).join() !== rounds) return 'rounds are missing or double';
      if (!f || f.how !== o.end.how || f.r !== o.end.r) return 'line: ' + JSON.stringify(f);
      return EXP.route.some(s => s.e.some(e => e.k === 'fight')) || 'the way does not know of the fight';
    });
    await step('replay: the page of the week lists its fights with a button to watch', async () => {
      const cid = G.cid; if (!EXP.over) finishExpedition(true); await sleep(200);
      const t = bookData().weeks[week].trip; if (!t.fights || !t.fights.length) return 'no fights in the book';
      const way = await recGet(recKey(week, 0)); if (!way || !way.stops.length || !way.rooms.length) return 'the way walked is not kept';
      const fight = await recGet(recKey(week, 1)); EXP = null; await DEV.toVillage({ book: '3', freeze: '1', estate: '1' });
      if (await recHave(week).then(l => l.length)) return 'a new campaign keeps the old records';
      G.week = Math.max(G.week, week + 1); G.cid = cid; await recPut(recKey(week, 1), fight);
      bookData().weeks[week] = { ev: [], trip: t }; return await toPage() || 'no button: ' + text('#modal-root .ros-detail').slice(0, 200);
    });
  }

  async function play(step) {
    await step('replay: it runs as it was written, the keys lead through it, and the village is untouched', async () => {
      const g = JSON.stringify(G), saved = localStorage.getItem(SAVE_KEY), state = () => JSON.stringify(recState(EXP.combat, [])); press('replayOpen');
      if (!await waitFor(() => RP && EXP && EXP.combat && EXP.combat.round > 0, 8000)) return 'did not open';
      if (speed() !== 2 || !/Round 1 of/.test(text('#hud-title'))) return 'head: ' + text('#hud-title') + ' ×' + speed();
      if ($$('#skill-bar .skill-card').length || !$('.rp-bar')) return 'the dock of a fight is there';
      key(' '); await sleep(50); const at = RP.i, seen = state(); await sleep(700);
      if (!RP.paused || RP.i !== at || state() !== seen) return 'a pause does not stand still';
      key('ArrowRight'); if (round() !== 2 || !RP.paused) return 'next round: ' + round();
      key('ArrowLeft'); key('ArrowLeft'); if (round() !== 0) return 'back to the start: ' + round();
      key(' '); press('replaySpeed'); if (speed() !== 4) return 'speed ×' + speed();
      if (!await waitFor(() => RP.over && $('#modal-root .foot [data-act="replayClose"]'), 60000)) return 'no end';
      const { lost, drift } = RP; if (lost || drift) return `not as written: lost ${lost}, drift ${drift}`;
      press('replayClose'); await sleep(150);
      if (RP || EXP || UI.screen !== 'hub' || !$('#modal-root .arch [data-act="replayOpen"]')) return 'not back on the page';
      if (JSON.stringify(G) !== g) return 'the campaign has changed';
      return localStorage.getItem(SAVE_KEY) === saved || 'something was saved';
    });
  }

  async function old(step) {
    await step('replay: a record from older rules still plays; one of a foe that is gone says so; a new campaign forgets them', async () => {
      const k = recKey(week, 1), o = await recGet(k); o.acts.find(a => a.u < 10 && a.s).s = 'No Such Skill';
      o.acts.filter(a => a.r)[1].st.heroes[0].hp = 7; await recPut(k, o); await toPage(); press('replayOpen');
      if (!await waitFor(() => RP && EXP && EXP.combat, 8000)) return 'did not open'; replaySpeed();
      if (!await waitFor(() => RP.over, 60000)) return 'no end with a missing skill';
      if (!RP.drift) return 'the drift was not seen'; replayClose();
      o.start.foes[0] = 'nobody'; await recPut(k, o); await sleep(100); press('replayOpen'); await sleep(400);
      if (RP || UI.screen !== 'hub' || !/faded/.test(document.body.textContent)) return 'no word about a page that cannot be shown';
      await recClear(); return (await recHave(week)).length === 0 || 'records are still there';
    });
  }
  Object.assign(DEV, { replayChecks });
})(window.DEV);
