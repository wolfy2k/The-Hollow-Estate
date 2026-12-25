/* The Hollow Estate: checks of the wagers by the camp fire (js/expedition-wager.js; run inside smoke(), suite tag "road" / "wager"). */
'use strict';
(function (DEV) {
  const { toExterior } = DEV;
  /** Before the gambler, behind Camp 6, with an offer of the given kind. */
  async function atTable(kind) {
    await toExterior({ start: '6' }); hideGuide(); const room = EXP.map.rooms[EXP.map.adj[EXP.room][0]]; EXP.wager = null; room.parent = EXP.room; EXP.room = room.id; EXP.depth = room.depth;
    Object.assign(room, { type: 'person', who: 'gambler', cleared: false, visited: true, curio: null }); EXP.gold = 900; wagerRoll(room, 6); Object.assign(room.wager, { kind, stake: 200, prize: 'crest', n: kind === 'whole' ? 60 : 3 });
    const on = stopsAhead(room.id); if (!on.some(r => r.type === 'battle')) Object.assign(on[0], { type: 'battle', threat: 1, cleared: false, who: '' }); // he only stands where foes are left
    updateHUD(); return room; }
  const purse = () => [EXP.gold, EXP.crests].join();

  async function offerCheck() {
    await toExterior({ start: '6', camp: '7' }); await restAtCamp(); if (EXP.map.rooms[EXP.room].wager) return 'the camp fire still offers a wager';
    const room = await atTable('quick'); if (!$('#action-bar [data-act=speakPerson]')) return 'no card in the dock';
    const g = EXP.gold; speakPerson(); if (!$('#modal-root [data-act=personTake]') || !$('#modal-root').textContent.includes(wagerGoal(room.wager))) return 'no window, or it does not say what he asks'; personTake(0);
    if (EXP.gold !== g - 200 || !EXP.wager || $('#modal-root').innerHTML || !room.cleared) return 'the stake did not leave the purse';
    if ($('#action-bar [data-act=speakPerson]')) return 'he offers twice';
    if (!/Wager/.test($('#hud-title').textContent)) return 'the top bar does not show it';
    toggleLoot(); const pack = $('#minimap').textContent; toggleLoot(); if (!pack.includes(wagerGoal(EXP.wager)) || !pack.includes(wagerRule(EXP.wager))) return 'the Pack does not repeat its rules';
    await atTable('quick'); EXP.gold = 50; speakPerson(); const off = $('#modal-root [data-act=personTake]').disabled; closeModal(); personTake(0); return (off && !EXP.wager) || 'an offer the party cannot pay'; }

  async function endCheck() {
    const put = async kind => { const r = await atTable(kind); takeWager(); return r; }, fight = (threat, ambush) => { EXP.map.rooms[EXP.room].threat = threat; EXP.combat = /** @type {any} */({ roomId: EXP.room, roadAmbush: !!ambush, round: 1, heroes: [] }); };
    const done = () => { EXP.combat = null; }; let p, g, c;
    await put('quick'); p = purse(); g = EXP.gold; c = EXP.crests; fight(1); wagerFail(3); if (purse() !== p || !EXP.wager) return 'round 3 of 3 loses it';
    if (!wagerWin(1) || EXP.gold !== g + 400 || EXP.crests !== c + 1 || EXP.wager) return 'a fight won in time does not pay twice the stake and a crest'; done();
    await put('quick'); p = purse(); fight(2); wagerFail(4); done(); if (EXP.wager || purse() !== p) return 'round 4 of 3 does not lose it';
    for (const k of ['quick', 'hard', 'whole']) { await put(k); fight(3); wagerFail(); done(); if (EXP.wager) return 'fleeing does not lose "' + k + '"'; }
    for (const k of ['quick', 'hard', 'whole']) { await put(k); const r = wagerArrive(7); if (!r || r.won) return '"' + k + '" is won by walking round every fight'; }
    await atTable('hard'); const near = stopsAhead(EXP.room).filter(r => r.type === 'battle'); near.forEach((r, i) => { r.threat = i ? 1 : 2; }); takeWager();
    if (!near.some(r => r.threat === 3)) return 'no Hard foes on the stretch ahead';
    fight(2); wagerFail(9); if (!EXP.wager || wagerWin(2) || !EXP.wager) return 'an ordinary fight decides the wager about Hard foes'; fight(3, true); if (wagerWin(0)) return 'an ambush counts as Hard foes';
    fight(3); if (!wagerWin(3) || EXP.wager) return 'Hard foes beaten do not win it'; done();
    await put('whole'); g = EXP.gold; partyHeroes().forEach(h => { h.hp = maxHp(h); }); if (wagerArrive(6)) return 'its own camp decides it'; wagerWin(1); if (!EXP.wager) return 'a won fight alone wins "whole"';
    let r = wagerArrive(7); if (!r || !r.won || EXP.gold !== g + 400) return 'a whole party that has fought does not win';
    await put('whole'); wagerWin(1); partyHeroes()[1].hp = 5; if (!wagerTight(null)) return 'no warning while a hero is too hurt'; r = wagerArrive(7); if (!r || r.won) return 'a badly hurt hero does not lose it';
    // the last foes before the camp are told, only while a fight is still needed
    await put('quick'); const M = EXP.map, stop = (id, type, ...on) => { M.rooms[id] = { ...M.rooms[EXP.room], id, type, cleared: false, threat: 1 }; M.adj[id] = on; }, from = (...on) => { M.adj[EXP.room] = on; return wagerLastFoes(); };
    stop(900, 'milestone'); stop(901, 'battle', 900); stop(902, 'empty', 900); stop(903, 'empty', 901, 902); if (!from(901, 902) || from(901) || from(901, 903) || !from(902, 903) || from(902)) return 'the warning about the last foes comes at the wrong crossroads';
    EXP.wager.kind = 'hard'; if (from(901, 902)) return 'ordinary foes pass for Hard ones'; M.rooms[901].threat = 3; if (!from(901, 902)) return 'no warning about the last Hard foes'; EXP.wager.won = true; EXP.wager.kind = 'whole'; if (from(901, 902)) return 'a warning although the fight is won';
    await put('hard'); const s = JSON.parse(JSON.stringify(EXP)); if (!s.wager || s.wager.kind !== 'hard') return 'a save forgets it';
    EXP.room = 0; g = EXP.gold; const line = wagerLeave(); return (EXP.gold === g && /undecided/.test(line)) || 'left on the road, the stake came back'; }

  async function wagerChecks(step) {
    await step('wager: one offer a trip, from the gambler on the way, none by the fire; the stake is put down', offerCheck);
    await step('wager: each kind is won and lost as it says, and a ride home from elsewhere leaves the stake', endCheck);
  }
  Object.assign(DEV, { wagerChecks });
})(window.DEV);
