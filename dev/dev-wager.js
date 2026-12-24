/* The Hollow Estate: checks of the wagers by the camp fire (js/expedition-wager.js; run inside smoke(), suite tag "road" / "wager"). */
'use strict';
(function (DEV) {
  const { toExterior } = DEV;
  /** At a camp reached on this trip, rested, with an offer of the given kind. */
  async function atFire(kind) {
    await toExterior({ start: '4', camp: '6' }); hideGuide(); const room = EXP.map.rooms[EXP.room]; EXP.wager = null; EXP.wagered = false; await restAtCamp();
    if (!room.wager) return null; room.wager = { ...room.wager, kind, stake: 200, prize: 'crest', n: kind === 'quick' ? 3 : kind === 'whole' ? 60 : 0 };
    updateHUD(); return room; }
  const purse = () => [EXP.gold, EXP.crests].join();

  async function offerCheck() {
    await toExterior({ start: '6', camp: '6' }); await restAtCamp(); if (EXP.map.rooms[EXP.room].wager) return 'the camp the party set out from offers a wager';
    await toExterior({ start: '0', camp: '2' }); await restAtCamp(); if (EXP.map.rooms[EXP.room].wager) return 'an offer before Camp ' + TUNE.wager.from;
    let room = await atFire('quick'); if (!room) return 'no offer after the rest'; if (!$('#action-bar [data-act=showWager]')) return 'no card in the dock';
    const g = EXP.gold; showWager(); if (!$('#modal-root [data-act=takeWager]')) return 'no window'; takeWager();
    if (EXP.gold !== g - 200 || !EXP.wager || $('#modal-root').innerHTML) return 'the stake did not leave the purse';
    if ($('#action-bar [data-act=showWager]') || wagerOffer()) return 'a second wager on one trip';
    if (!/Wager/.test($('#hud-title').textContent)) return 'the top bar does not show it';
    toggleLoot(); const pack = $('#minimap').textContent; toggleLoot(); if (!pack.includes(wagerGoal(EXP.wager)) || !pack.includes(wagerRule(EXP.wager))) return 'the Pack does not repeat its rules';
    if (campStakes().total !== g) return 'riding home from this very camp would not give the stake back';
    wagerLeave(); if (EXP.gold !== g || EXP.wager) return 'it did not come back';
    room = await atFire('quick'); EXP.gold = 50; updateHUD(); return !wagerOffer() || 'an offer the party cannot pay'; }

  async function endCheck() {
    let room = await atFire('quick'); takeWager(); let p = purse(), g = EXP.gold, c = EXP.crests; wagerSlow(3); if (purse() !== p) return 'round 3 of 3 loses it';
    if (!wagerQuick() || EXP.gold !== g + 400 || EXP.crests !== c + 1 || EXP.wager) return 'a fight won in time does not pay twice the stake and a crest';
    await atFire('quick'); takeWager(); p = purse(); wagerSlow(4); if (EXP.wager || purse() !== p) return 'round 4 of 3 does not lose it';
    await atFire('quick'); takeWager(); if (wagerArrive(7)) return 'a camp decides the wager about a fight';
    room = await atFire('whole'); takeWager(); g = EXP.gold; partyHeroes().forEach(h => { h.hp = maxHp(h); }); if (wagerArrive(6)) return 'its own camp decides it';
    let r = wagerArrive(7); if (!r || !r.won || EXP.gold !== g + 400) return 'a whole party does not win';
    room = await atFire('whole'); takeWager(); partyHeroes()[1].hp = 5; r = wagerArrive(7); if (!r || r.won) return 'a badly hurt hero does not lose it';
    await atFire('oil'); takeWager(); EXP.torch = 40; EXP.prov.oil = 3; useOil(); const oil = () => EXP.prov.oil; if (oil() !== 3 || !EXP.wager) return 'the first tap on the oil gives no warning';
    useOil(); if (oil() !== 2 || EXP.wager) return 'pouring oil does not lose it';
    await atFire('oil'); takeWager(); const s = JSON.parse(JSON.stringify(EXP)); if (!s.wager || s.wager.kind !== 'oil' || !s.wagered) return 'a save forgets it';
    EXP.room = 0; g = EXP.gold; const line = wagerLeave(); return (EXP.gold === g && /undecided/.test(line)) || 'left on the road, the stake came back'; }

  async function wagerChecks(step) {
    await step('wager: one offer a trip, by the fire of a camp the party has reached; the stake is put down', offerCheck);
    await step('wager: each kind is won and lost as it says, and a ride home from elsewhere leaves the stake', endCheck);
  }
  Object.assign(DEV, { wagerChecks });
})(window.DEV);
