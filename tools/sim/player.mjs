/* What an ordinary player does beyond the basic bot, each part switchable (`--can=trinkets,items,curios,tactics,quirks`, `player`, `all`, `none`),
   so its worth can be measured. Everything goes through the game's own functions; nothing here sees more than the screen shows.
     trinkets  the marching four wear the best two trinkets each (trinketValue, by what the hero does); a shop trinket is bought when a
               slot is free and the party's next weapon / armour / skill level costs as much or more
     items     in a fight: a bandage for a bleeding hero or one under 60% HP, antivenom for a blighted one (one item a turn, as the game allows)
     curios    worked when the odds written on them are worth it (curioWorth): with the matching provision, or bare-handed; else left alone
     tactics   every usable skill on every target is weighed in HP (tacticValue): damage, kills, bleed / blight, stuns, heals, stress care;
               kills and stuns count for more on a foe whose readable intent (intentVeil) is worse; weights fitted on `fights`, three parties
     moves     with tactics: a skill that drags or shoves a foe is worth what the new line of foes means (lineWorth): a foe out of its place has
               only a Weak Blow (nothing in a boss's room), and one from the back row comes into the others' reach
     quirks    the Sanitarium cures a bad quirk of a marching hero when a fifth hero can stand in and gold is not short (one a week) */

export const PLAYER_SKILLS = ['trinkets', 'items', 'curios', 'tactics', 'moves', 'quirks'];
/** The campaign's default: all but `quirks` (a cure benches a marching hero for a week and costs more than it gives, measured 2026-12-22). */
const PLAYER = PLAYER_SKILLS.filter(k => k !== 'quirks');
/** Parse `--can` into a Set. */
export function parseCan(v, fallback) {
  if (v === undefined || v === true) v = fallback;
  const l = v === 'all' ? PLAYER_SKILLS : v === 'player' ? PLAYER : v === 'none' || !v ? [] : String(v).split(',');
  for (const k of l) if (!PLAYER_SKILLS.includes(k)) throw new Error('--can knows ' + PLAYER_SKILLS.join(', ') + ', player, all, none; not ' + k);
  return new Set(l);
}

/* ---- trinkets ---- */
const MOD_WORTH = { dmg: 1, crit: 0.9, acc: 0.6, dodge: 1, prot: 1.2, hpPct: 0.8, stressRes: 0.4, spd: 2, bleedRes: 0.12, blightRes: 0.12 };
/** Does the hero heal others with a skill in the kit? */
export const heals = (ctx, h) => ctx.heroSkills(h).some(sk => ['ally', 'allA'].includes(sk.to) && sk.fx && sk.fx.healP);
export function trinketValue(ctx, h, id) {
  const t = ctx.TRINKETS.find(x => x.id === id); if (!t) return 0;
  return Object.entries(t.mod).reduce((a, [k, v]) => a + v * (k === 'healPct' ? (heals(ctx, h) ? 0.5 : 0) : MOD_WORTH[k] || 0), 0);
}
/** Hand the strongbox out to the marching four, best match first; the bench wears nothing. */
export function wearTrinkets(ctx, ids) {
  const G = ctx.G; G.roster.forEach(h => [...h.trinkets].forEach(t => ctx.unequipTrinket(h.id, t)));
  const pairs = ids.flatMap(id => G.trinkets.map(t => ({ id, t, v: trinketValue(ctx, ctx.heroById(id), t) }))).filter(p => p.v > 0).sort((a, b) => b.v - a.v);
  const used = new Set();
  for (const p of pairs) { const h = ctx.heroById(p.id); if (used.has(p.t) || h.trinkets.length >= 2) continue;
    ctx.equipTrinket(p.id, p.t); used.add(p.t); }
  ctx.closeModal();
}
/** Buy a shop trinket: a free slot, a use for it, and no cheaper gear level waiting. */
export function buyTrinkets(ctx, ids, reserve, log) {
  const G = ctx.G, price = ctx.TUNE.shop.trinketPrice, hs = ids.map(ctx.heroById);
  if (!ctx.villageHouses().shop || !hs.length) return;
  for (const t of [...ctx.shopOffer()]) {
    const next = Math.min(...hs.flatMap(h => ['weapon', 'armor', 'skill'].filter(k => h[k] < ctx.heroUpMax(k)).map(k => ctx.heroUpCost(h, k))));
    const good = G.trinkets.filter(id => hs.some(h => trinketValue(ctx, h, id) > 0)).length;
    if (good >= hs.length * 2 || next < price || G.gold - price < reserve || !hs.some(h => trinketValue(ctx, h, t) >= 4)) continue;
    ctx.buyShopTrinket(t); log.push('t' + price);
  }
}

/* ---- the Sanitarium's bad quirks ---- */
export function cureQuirk(ctx, ids, reserve, log) {
  const G = ctx.G; if (!ctx.villageHouses().sanitarium || G.roster.filter(ctx.heroReady).length < 5) return;
  const bad = ids.map(ctx.heroById).flatMap(h => h.quirks.filter(q => ctx.QUIRKS_NEG.some(x => x.key === q)).map(q => ({ h, q })));
  const pickOne = bad.sort((a, b) => b.h.quirks.length - a.h.quirks.length || b.h.level - a.h.level)[0];
  if (!pickOne || G.gold - ctx.sanCost('quirk', pickOne.h) < reserve * 4) return;
  const g = G.gold; ctx.treatQuirk(pickOne.h.id, pickOne.q); if (G.gold < g) log.push('qk' + (g - G.gold));
}

/* ---- curios ---- */
const OUTCOME = { loot: 10, lootSmall: 5, heirloom: 11, trinket: 13, stressHeal: 4, heal: 4, beacon: 0, trap: -8, hurt: -6, stress: -6, disease: -9, quirk: -2 };
const odds = table => (table || []).reduce((a, [k, p]) => a + p * (OUTCOME[k] || 0), 0);
/** Is this curio worth working now? With its provision in the pack that is what the party uses (the game's own default). */
export function curioWorth(ctx, curio) {
  const P = ctx.EXP.prov, n = curio.item ? P[curio.item] || 0 : 0;
  if (n > 0) return odds(curio.withItem || curio.bare) > (['food', 'oil', 'bandage'].includes(curio.item) ? (n > 2 ? 3 : 8) : 0);
  return odds(curio.bare) > 1 && ctx.partyHeroes().every(h => h.hp > ctx.maxHp(h) * 0.35);
}

/* ---- fights ---- */
/** Bandage / antivenom for the active hero when it is needed (free, once a turn). */
export function useItem(ctx, u, C) {
  const low = u.hp / u.maxHp < 0.6, want = k => (k === 'bandage' ? u.dots.bleed || low : k === 'antivenom' ? u.dots.blight || low : false);
  const it = ctx.combatProvs(u, C).find(([k]) => want(k)); if (it) ctx.combatProv(it[0]);
}
const AVG = v => (v[0] + v[1]) / 2;
const THREAT = { heavy: 1.5, aoe: 2.2, stress: 1.2, bleed: 1.3, blight: 1.3, attack: 1, unseen: 1, move: 0.3, stun: 0.2 };
/** What the big attack that foe t has announced would cost, in HP (0 = none, or too dark to see its shadow). */
function omenWorth(ctx, t) {
  const C = ctx.EXP.combat, o = C.omen; if (!o || o.by !== t.uid || ctx.torchBand() < 1) return 0;
  const sk = ctx.omenSkill(o), ts = ctx.omenTargets(o), blow = AVG(ctx.unitStats(t).dmg) * sk.mult, v = ts[0];
  let w = blow * ts.length;
  if (o.kind === 'hunt' && v && v.hp < blow * 1.2) w += 14; // it could fell the hero
  if (o.kind === 'dread' && v) w += sk.stress * (v.hero.stress + sk.stress >= 95 ? 0.9 : 0.35);
  return o.kind === 'drag' ? w + 6 : w;
}
/** HP a foe's coming turn is worth to the party: its shadow, in a boss's room what its plate shows at this light, else a plain blow. */
function menace(ctx, t) { const a = AVG(ctx.unitStats(t).dmg);
  return ctx.isBossFight() ? a * (THREAT[ctx.intentVeil(ctx.intentOf(t)).kind] ?? 1) : omenWorth(ctx, t) || a; }
/** What it is worth to shield, ward, calm or heal ally t against the announced attack. */
function answerWorth(ctx, C, u, fx, t) {
  const o = C.omen, e = o && C.enemies.find(x => x.uid === o.by); if (!e || e.dead || ctx.torchBand() < 2 || !ctx.omenTargets(o).includes(t)) return 0;
  const blow = AVG(ctx.unitStats(e).dmg) * ctx.omenSkill(o).mult, fells = t.hp < blow * 1.2; let v = 0;
  if (fx.block && !t.block) v += blow * 0.5;
  if (fx.guard && !t.guard && o.kind !== 'wind')
    v += (o.kind === 'dread' ? 9 : o.kind === 'drag' ? 7 : blow * 0.45 + (fells ? 9 : 0)) * (u.hp / u.maxHp > 0.4 ? 1 : 0.3);
  if ((fx.heal || fx.healP) && fells && t.hp < t.maxHp) v += 6;
  if (fx.stressHeal && o.kind === 'dread' && t.hero.stress > 50) v += 5;
  return fx.ward && fells ? v + 8 : v;
}
/* ---- moving foes ---- */
/** HP a foe's ordinary turn costs the party from this rank: the mean of the skills that work there, else a Weak Blow (js/combat-foes.js). */
function threatAt(ctx, C, t, rank) {
  const a = AVG(ctx.unitStats(t).dmg), n = C.heroes.length, l = ctx.skillsOf(t).filter(s => s.from.includes(rank) && ctx.skillReady(t, s));
  if (!l.length) return ctx.plainIntent(t) ? 0 : a * 0.45;
  return l.reduce((x, s) => { const fx = s.fx || {}, many = s.to === 'allE' ? n : 1; let v = a * (s.mult || 0) * 0.85 * many + (s.stress || 0) * 0.25 * many;
    for (const k of ['bleed', 'blight']) if (fx[k]) v += fx[k][0] * fx[k][1] * 0.35 * many;
    return x + v + (fx.stun ? a * fx.stun / 100 : 0) + (fx.debuff || fx.mark || fx.pull || fx.push ? 1.5 : 0); }, 0) / l.length;
}
/** The best blow each other hero could land on this line of foes, in HP, a kill counting more. */
function reachOf(ctx, C, u, line, expDmg) {
  return C.heroes.reduce((sum, h, i) => { if (h.dead || h.stun || h === u) return sum; let best = 0;
    for (const s of ctx.skillsOf(h)) { if (!(s.mult > 0) || !s.from.includes(i + 1) || !Array.isArray(s.to) || !ctx.skillReady(h, s)) continue;
      line.forEach((t, k) => { if (!s.to.includes(k + 1)) return; const e = Math.min(t.hp, expDmg(ctx, h, s, t));
        best = Math.max(best, e + 7 * e / t.hp + (e >= t.hp * 0.95 ? 3 : 0)); }); }
    return sum + best; }, 0);
}
/** What dragging or shoving foe `t` is worth: the turns the new line loses and the reach it gives the party, against the line as it stands. */
function lineWorth(ctx, C, u, fx, t, expDmg) {
  const old = C.enemies, i = old.indexOf(t), j = Math.max(0, Math.min(old.length - 1, i + (fx.push || 0) - (fx.pull || 0)));
  if (i < 0 || i === j) return 0;
  const line = old.filter(e => e !== t); line.splice(j, 0, t);
  // a shadow strikes from any rank, and a stunned foe has no turn to lose
  const cost = l => l.reduce((a, e, k) => a + (e.stun || omenWorth(ctx, e) > 0 ? 0 : threatAt(ctx, C, e, k + 1)), 0);
  return (cost(old) - cost(line)) * 0.9 + (reachOf(ctx, C, u, line, expDmg) - reachOf(ctx, C, u, old, expDmg)) * 0.5;
}
const dotChance = (ctx, fx, res) => Math.min(1, Math.max(0, (fx[2] - res + ctx.TUNE.combat.dotBaseChance) / 100));
/** What using `sk` on foe `t` is worth, in HP. */
function foeValue(ctx, C, u, sk, t, expDmg, moves) {
  const a = ctx.unitStats(u), d = ctx.unitStats(t), T = ctx.TUNE.combat, fx = sk.fx || {}, m = menace(ctx, t), avg = AVG(a.dmg);
  const hit = Math.min(T.hitMax, Math.max(T.hitMin, sk.acc + a.acc - d.dodge)) / 100, b = t.dots.blight;
  const burst = fx.detonate && b ? hit * b.dmg * b.rounds * fx.detonate : 0;
  const e = Math.min(t.hp, expDmg(ctx, u, sk, t) + burst), lost = burst ? b.dmg * b.rounds * 0.7 * hit : 0; // the ticks it would have done anyway
  const shadow = omenWorth(ctx, t) > 0, waits = shadow || (C.queue || []).includes(t.uid) ? 1 : 0.6; // still to act this round
  // damage, a bonus for the share of the foe's HP it takes (focus fire), and the turn a kill saves (its intent)
  let v = (e - lost) * 0.8 + 7 * Math.min(1, e / t.hp) * hit + (e >= t.hp * 0.95 ? (m + 3) * hit * waits : 0); const left = t.hp - e;
  for (const k of ['bleed', 'blight']) { const x = ctx.dotOf(fx, k, a); if (!x) continue; const old = t.dots[k] ? t.dots[k].dmg * t.dots[k].rounds : 0;
    v += Math.max(0, Math.min(left, x.dmg * x.rounds) - old) * 0.7 * hit * dotChance(ctx, [0, 0, x.chance], d[k + 'Res']); }
  if (fx.stun && !t.stun && left > 0) v += (m * waits + (shadow ? avg * 0.55 : 0)) * hit * ctx.stunChance(fx, t) / 100; // broken = open to a crit
  if (fx.mark && !t.mark && left > 6) v += Math.min(left, avg * 3) * 0.25 * hit;
  if (fx.debuff && left > 0 && !t.buffs.some(x => x.src === sk.key)) { const q = fx.debuff;
    v += hit * (-(q.acc || 0) / 100 * m * 1.6 - (q.dmg || 0) / 100 * m * 1.6 - (q.prot || 0) / 100 * avg * 2.5 - (q.dodge || 0) / 100 * avg * 2); }
  if (moves && fx.open && left > 0 && !t.open) { const i = C.enemies.indexOf(t); // moved = the next hit on it is a sure crit
    if (fx.pull ? i > 0 : i < C.enemies.length - 1) v += avg * 0.55 * hit; }
  if (moves && (fx.pull || fx.push) && left > 0) v += lineWorth(ctx, C, u, fx, t, expDmg) * hit;
  if (fx.healSelfP && ctx.foeState(t, fx.healIf)) v += Math.min(u.maxHp * fx.healSelfP, u.maxHp - u.hp) * hit;
  if (fx.leechAlly) { const l = Math.min(...C.heroes.map(h => h.hp / h.maxHp)); if (l < 0.95) v += e * fx.leechAlly * (l < 0.5 ? 1.6 : 0.8); }
  return v;
}
/** What using `sk` for ally `t` is worth, in HP. */
function allyValue(ctx, C, u, sk, t, expDmg) {
  const fx = sk.fx || {}, a = ctx.unitStats(u), miss = t.maxHp - t.hp, frac = t.hp / t.maxHp, st = t.hero ? t.hero.stress : 0; let v = 0;
  const inc = C.enemies.reduce((x, e) => x + menace(ctx, e), 0) / Math.max(1, C.heroes.length), avg = AVG(ctx.unitStats(t).dmg); // a round's blows per hero
  v += answerWorth(ctx, C, u, fx, t);
  if (fx.heal || fx.healP) v += Math.min(miss, AVG(ctx.healRange(fx, a, t.maxHp))) * (frac < 0.35 ? 2.8 : frac < 0.6 ? 1.8 : 0.8) + (t.dd ? 25 : 0);
  if (fx.stressHeal) v += Math.min(st, fx.stressHeal) * (st >= 80 ? 0.9 : st >= 45 ? 0.5 : 0.15);
  if (fx.cure) for (const k of ['bleed', 'blight']) if (t.dots[k]) v += t.dots[k].dmg * t.dots[k].rounds * 0.9;
  if (fx.block && !t.block) v += inc * 0.45 * (frac < 0.5 ? 1.4 : 1) * Math.min(1.5, fx.block);
  if (fx.guard && !t.guard) v += inc * (0.25 + (0.9 - frac) * 0.6) * (u.hp / u.maxHp > 0.4 ? 1 : 0.2);
  if (fx.selfRiposte && !u.riposte) v += C.enemies.length * 1.2 + AVG(a.dmg) * 0.35;
  if (fx.taunt && !t.taunt) v += inc * (1.2 * u.hp / u.maxHp - 0.3);
  if (fx.ward && t.dd) v += 14;
  if (fx.riposte && !t.riposte) v += C.enemies.length * 2 + avg * 0.5;
  if (fx.refresh) v += Object.values(t.cd || {}).filter(x => x > 0).length * avg * 0.35;
  if (fx.buff && !t.buffs.some(b => b.src === sk.key)) v += ((fx.buff.prot || 0) * inc + (fx.buff.dmg || 0) * avg) / 100 * 1.4;
  if (fx.extra) v += 1.05 * Math.max(0, ...ctx.usableSkills(t).filter(s => s.mult > 0).flatMap(s => ctx.validTargets(t, s).map(e => expDmg(ctx, t, s, e))));
  return v;
}
/** The player's choice for the active hero: the skill and target worth the most; null = nothing usable. */
export function chooseTactic(ctx, u, expDmg, moves) {
  const C = ctx.EXP.combat; let best = null; const take = (sk, targets, v) => { if (!best || v > best.v) best = { sk, targets, v }; };
  for (const sk of ctx.usableSkills(u)) { const ts = ctx.validTargets(u, sk); if (!ts.length) continue;
    const fx = sk.fx || {}, price = (sk.cd || 0) * 0.3 + (sk.uses ? 1.2 : 0) + (fx.hpCost ? u.maxHp * fx.hpCost * (u.hp / u.maxHp < 0.4 ? 2 : 0.8) : 0);
    const foe = t => foeValue(ctx, C, u, sk, t, expDmg, moves), ally = t => allyValue(ctx, C, u, sk, t, expDmg);
    if (sk.to === 'allE' || sk.sweep) take(sk, ts, ts.reduce((a, t) => a + foe(t), 0) - price);
    else if (sk.to === 'allA' || sk.to === 'self') take(sk, ts, ts.reduce((a, t) => a + ally(t), 0) - price);
    else ts.forEach(t => take(sk, [t], (sk.to === 'ally' ? ally(t) : foe(t)) - price)); }
  if (best && best.v < 0.3) return null; // nothing worth a turn: the basic bot decides
  return best;
}
