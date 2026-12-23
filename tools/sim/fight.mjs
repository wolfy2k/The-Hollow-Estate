/* One fight in the vm world, played by a stated bot; returns what it cost. Used by `sim fights` and `sim runs`.
   BOTS (the hero policy; enemies always use the game's own AI: enemyAct / nextSkillOf / intentOf):
     naive  first usable skill of the kit (kit order) on the game's default target (first foe; an ally skill: the most hurt ally);
            pass when nothing is usable. The same policy as autoPlay in dev/dev-smoke.js.
     smart  1) a heal (fx.healP) on the most hurt ally if one is under 50% HP (Death's Door first);
            2) else the attack with the highest expected damage (dmg range x mult x skill/trinket % x hit chance x (1 - PROT),
               marks counted, an attack on all foes summed), a blow that is expected to kill first;
            3) else the first usable skill (buffs, stress heals); 4) else step one rank if that makes a skill usable, else pass.
   FLEE (opts.flee; off in `sim fights`, on in `runs` / `campaign`, --flee=0 turns it off): before acting, a hero tries the game's
   fleeCombat (TUNE.combat.fleeChance) when the fight is not a boss's and a hero has died in it, a hero is at Death's Door,
   or the party is under 35% of its total HP; with opts.avoid(C) (road --flee=avoid) also whenever that returns true. Neither bot swaps kits.
   PLAYER (player.mjs, --can): `items` uses bandages and antivenom, `tactics` replaces 1)-3) of smart. */

import { chooseTactic, useItem } from './player.mjs';

export const BOTS = ['naive', 'smart'];
export const MAX_ROUNDS = 40; // a fight still running after this many rounds counts as lost (stalemate)

/** Expected damage of `sk` from actor u to target t (ctx functions are the game's). */
function expDmg(ctx, u, sk, t) {
  if (!(sk.mult > 0)) return 0;
  const a = ctx.unitStats(u), d = ctx.unitStats(t), T = ctx.TUNE.combat;
  const hit = Math.min(T.hitMax, Math.max(T.hitMin, sk.acc + a.acc - d.dodge)) / 100;
  const crit = Math.min(1, Math.max(0, (sk.crit || 0) + a.crit) / 100);
  let dmg = (a.dmg[0] + a.dmg[1]) / 2 * sk.mult * (1 + a.dmgPct / 100) * (1 - d.prot / 100) * ctx.comboMult(sk, t);
  if (t.mark > 0) dmg *= T.markMult;
  return dmg * hit * (1 + crit * (T.critMult - 1));
}

/** The bot's choice for the active hero: {sk, targets} or {move:±1} or {pass:true}. */
export function choose(ctx, u, bot) {
  const usable = ctx.usableSkills(u), tgs = sk => ctx.validTargets(u, sk);
  const many = sk => sk.to === 'self' || sk.to === 'allE' || sk.to === 'allA' || !!sk.sweep;
  const hurt = ts => [...ts].sort((a, b) => (+b.dd - +a.dd) || (a.hp / a.maxHp - b.hp / b.maxHp))[0];
  const one = sk => { const ts = tgs(sk); return many(sk) ? ts : [sk.to === 'ally' ? hurt(ts) : ts[0]]; };
  if (bot === 'naive') return usable.length ? { sk: usable[0], targets: one(usable[0]) } : { pass: true };
  // smart
  const heal = usable.find(sk => sk.fx && sk.fx.healP);
  if (heal) { const t = hurt(tgs(heal)); if (t && (t.dd || t.hp / t.maxHp < 0.5)) return { sk: heal, targets: many(heal) ? tgs(heal) : [t] }; }
  let best = null;
  for (const sk of usable) {
    if (!(sk.mult > 0) || sk.to === 'ally' || sk.to === 'allA' || sk.to === 'self') continue;
    const ts = tgs(sk);
    if (sk.to === 'allE' || sk.sweep) { const s = ts.reduce((a, t) => a + Math.min(t.hp, expDmg(ctx, u, sk, t)), 0);
      if (!best || s > best.score) best = { sk, targets: ts, score: s }; continue; }
    for (const t of ts) { const e = expDmg(ctx, u, sk, t), s = e >= t.hp ? 1000 + t.maxHp : e;
      if (!best || s > best.score) best = { sk, targets: [t], score: s }; }
  }
  if (best) return best;
  if (usable.length) return { sk: usable[0], targets: one(usable[0]) };
  const C = ctx.EXP.combat, arr = C.heroes, i = arr.indexOf(u);
  for (const dir of [-1, 1]) { const j = i + dir; if (j < 0 || j >= arr.length) continue;
    const rank = j + 1; if (ctx.skillsOf(u).some(sk => sk.from.includes(rank))) return { move: dir }; }
  return { pass: true };
}

/** Should the party try to run now (see FLEE above)? */
function wantFlee(ctx, C, n0) {
  if (ctx.isBossFight()) return false;
  const hp = C.heroes.reduce((a, u) => a + Math.max(0, u.hp), 0), max = C.heroes.reduce((a, u) => a + u.maxHp, 0);
  return C.heroes.length < n0 || C.heroes.some(u => u.dd) || hp < max * 0.35;
}

/** Play the fight that is starting in world w to its end. Returns {win, fled, rounds, stalemate}. */
export async function playFight(w, bot, opts = {}) {
  const ctx = w.ctx; let C = null, guard = 0, n0 = 0;
  for (;;) {
    await w.settle();
    const now = ctx.EXP && ctx.EXP.combat;
    if (now && now !== C) { C = now; n0 = now.heroes.length; }
    if (!now) break;
    if (now.round > MAX_ROUNDS || ++guard > 4000) { ctx.EXP.combat = null; return { win: false, rounds: now.round, stalemate: true }; }
    if (now.phase !== 'player') { if (now.ending) continue; break; }
    const u = ctx.activeUnit(); if (!u) break;
    if (opts.flee && (wantFlee(ctx, now, n0) || (opts.avoid && opts.avoid(now)))) { ctx.fleeCombat(); continue; }
    const can = w.can || new Set(); if (can.has('items')) useItem(ctx, u, now);
    const c = (can.has('tactics') && chooseTactic(ctx, u, expDmg)) || choose(ctx, u, bot);
    if (c.sk) ctx.executeSkill(u, c.sk, c.targets); else if (c.move) ctx.moveActive(c.move); else ctx.passTurn();
  }
  const alive = !!C && C.heroes.some(u => !u.dead), win = alive && !C.enemies.some(u => !u.dead);
  return { win, fled: alive && !win, rounds: C ? C.round : 0, stalemate: false };
}
