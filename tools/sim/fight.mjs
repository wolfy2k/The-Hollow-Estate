/* One fight in the vm world, played by a stated bot; returns what it cost. Used by `sim fights` and `sim runs`.
   BOTS (the hero policy; enemies always use the game's own AI: enemyAct / nextSkillOf / intentOf):
     naive  first usable skill of the kit (kit order) on the game's default target (first foe; an ally skill: the most hurt ally);
            pass when nothing is usable. The same policy as autoPlay in dev/dev-smoke.js.
     smart  1) a heal (fx.heal) on the most hurt ally if one is under 50% HP (Death's Door first);
            2) else the attack with the highest expected damage (dmg range x mult x skill/trinket % x hit chance x (1 - PROT),
               marks counted, an attack on all foes summed), a blow that is expected to kill first;
            3) else the first usable skill (buffs, stress heals); 4) else step one rank if that makes a skill usable, else pass.
   Neither bot flees, uses combat provisions (bandage, antivenom, oil) or swaps kits. */

export const BOTS = ['naive', 'smart'];
export const MAX_ROUNDS = 40; // a fight still running after this many rounds counts as lost (stalemate)

/** Expected damage of `sk` from actor u to target t (ctx functions are the game's). */
function expDmg(ctx, u, sk, t) {
  if (!(sk.mult > 0)) return 0;
  const a = ctx.unitStats(u), d = ctx.unitStats(t), T = ctx.TUNE.combat;
  const hit = Math.min(T.hitMax, Math.max(T.hitMin, sk.acc + a.acc - d.dodge)) / 100;
  const crit = Math.min(1, Math.max(0, (sk.crit || 0) + a.crit) / 100);
  let dmg = (a.dmg[0] + a.dmg[1]) / 2 * sk.mult * (1 + a.dmgPct / 100) * (1 - d.prot / 100);
  if (t.mark > 0) dmg *= T.markMult;
  return dmg * hit * (1 + crit * (T.critMult - 1));
}

/** The bot's choice for the active hero: {sk, targets} or {move:±1} or {pass:true}. */
export function choose(ctx, u, bot) {
  const usable = ctx.usableSkills(u), tgs = sk => ctx.validTargets(u, sk);
  const many = sk => sk.to === 'self' || sk.to === 'allE' || sk.to === 'allA';
  const hurt = ts => [...ts].sort((a, b) => (+b.dd - +a.dd) || (a.hp / a.maxHp - b.hp / b.maxHp))[0];
  const one = sk => { const ts = tgs(sk); return many(sk) ? ts : [sk.to === 'ally' ? hurt(ts) : ts[0]]; };
  if (bot === 'naive') return usable.length ? { sk: usable[0], targets: one(usable[0]) } : { pass: true };
  // smart
  const heal = usable.find(sk => sk.fx && sk.fx.heal);
  if (heal) { const t = hurt(tgs(heal)); if (t && (t.dd || t.hp / t.maxHp < 0.5)) return { sk: heal, targets: [t] }; }
  let best = null;
  for (const sk of usable) {
    if (!(sk.mult > 0) || sk.to === 'ally' || sk.to === 'allA' || sk.to === 'self') continue;
    const ts = tgs(sk);
    if (sk.to === 'allE') { const s = ts.reduce((a, t) => a + Math.min(t.hp, expDmg(ctx, u, sk, t)), 0);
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

/** Play the fight that is starting in world w to its end. Returns {win, rounds, stalemate}. */
export async function playFight(w, bot) {
  const ctx = w.ctx; let C = null, guard = 0;
  for (;;) {
    await w.settle();
    const now = ctx.EXP && ctx.EXP.combat;
    if (now) C = now;
    if (!now) break;
    if (now.round > MAX_ROUNDS || ++guard > 4000) { ctx.EXP.combat = null; return { win: false, rounds: now.round, stalemate: true }; }
    if (now.phase !== 'player') { if (now.ending) continue; break; }
    const u = ctx.activeUnit(); if (!u) break;
    const c = choose(ctx, u, bot);
    if (c.sk) ctx.executeSkill(u, c.sk, c.targets); else if (c.move) ctx.moveActive(c.move); else ctx.passTurn();
  }
  const win = !!C && C.heroes.some(u => !u.dead) && !C.enemies.some(u => !u.dead);
  return { win, rounds: C ? C.round : 0, stalemate: false };
}
