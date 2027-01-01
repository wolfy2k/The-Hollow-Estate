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
   --flee=judge: a person's judgement: run only when in that trouble AND the fight is not about to be won.
   SLOPPY (w.sloppy, --sloppy=.3): that share of turns goes to a random usable skill on a random target (a careless player).
   RECORD (w.rec): every fight's cost and every skill used, for `sim fun`.
   PLAYER (player.mjs, --can): `items` uses bandages and antivenom, `tactics` replaces 1)-3) of smart. */

import { chooseTactic, useItem } from './player.mjs';

export const BOTS = ['naive', 'smart'];
export const MAX_ROUNDS = 40; // a fight still running after this many rounds counts as lost (stalemate)

/** Expected damage of `sk` from actor u to target t (ctx functions are the game's). */
function expDmg(ctx, u, sk, t) {
  if (!(sk.mult > 0)) return 0;
  const a = ctx.unitStats(u), d = ctx.unitStats(t), T = ctx.TUNE.combat;
  const hit = Math.min(T.hitMax, Math.max(T.hitMin, sk.acc + a.acc - d.dodge)) / 100;
  const crit = t.open ? 1 : Math.min(1, Math.max(0, (sk.crit || 0) + a.crit) / 100);
  let dmg = (a.dmg[0] + a.dmg[1]) / 2 * sk.mult * (1 + a.dmgPct / 100) * (1 - d.prot / 100) * ctx.comboMult(sk, t);
  if (t.mark > 0) dmg *= T.markMult;
  return dmg * hit * (1 + crit * (T.critMult - 1));
}

/** The bot's choice for the active hero: {sk, targets} or {move:±1} or {pass:true}. */
export function choose(ctx, u, bot) {
  // in the order of the class's list, not of the hero's places: which skill comes "first" must not hang on the player's choice
  const all = ctx.CLASSES[u.hero.cls].skills;
  const usable = [...ctx.usableSkills(u)].sort((a, b) => all.indexOf(a) - all.indexOf(b)), tgs = sk => ctx.validTargets(u, sk);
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
/** In trouble (wantFlee): would a person run? Not when the foes fall sooner than the party does. */
function judge(ctx, C) {
  const mean = u => { const s = ctx.unitStats(u); return (s.dmg[0] + s.dmg[1]) / 2; }, F = C.enemies.filter(e => !e.dead), H = C.heroes.filter(u => !u.dead);
  const win = F.reduce((a, e) => a + e.hp / (1 - ctx.unitStats(e).prot / 100), 0) / Math.max(1, H.reduce((a, u) => a + mean(u) * 0.9, 0));
  const hold = H.reduce((a, u) => a + Math.max(2, u.hp), 0) / Math.max(1, F.reduce((a, e) => a + mean(e) * 0.75, 0));
  return win > 1.2 && win > hold * 0.6; // rounds to finish them, rounds until the party is spent
}
/** A careless turn: any usable skill on anybody. */
function slip(w, u) { const ctx = w.ctx, us = ctx.usableSkills(u); if (!us.length) return null;
  const sk = us[Math.floor(w.srand() * us.length)], ts = ctx.validTargets(u, sk);
  return { sk, slip: true, targets: ['self', 'allE', 'allA'].includes(sk.to) || sk.sweep ? ts : [ts[Math.floor(w.srand() * ts.length)]] }; }
/** What `sim fun` keeps of a fight while it runs. */
function watch(ctx, C) { const sum = f => C.heroes.reduce((a, u) => a + f(u), 0);
  return { hs: [...C.heroes], hp0: sum(u => u.simHp0), max: sum(u => u.maxHp), dd: false, turns: [], foes: C.enemies.map(e => e.key), kinds: {}, opened: new Set(), omen: null }; }
function look(F, C) { for (const u of F.hs) if (u.dd || u.dead) F.dd = true;
  if (C.omen && C.omen !== F.omen) { F.omen = C.omen; F.kinds[C.omen.kind] = (F.kinds[C.omen.kind] || 0) + 1; }
  for (const e of C.enemies) if (e.open) F.opened.add(e.uid); }

/** Play the fight that is starting in world w to its end. Returns {win, fled, rounds, stalemate}. */
export async function playFight(w, bot, opts = {}) {
  const ctx = w.ctx; let C = null, guard = 0, n0 = 0, F = null;
  const done = r => { if (F) { const end = F.hs.reduce((a, u) => a + (u.dead ? 0 : Math.max(0, u.hp)), 0);
    w.rec.push({ week: ctx.G.week, lost: (F.hp0 - end) / F.max, dd: F.dd, win: r.win, turns: F.turns, foes: F.foes, kinds: F.kinds, opened: F.opened.size }); }
    return r; };
  for (;;) {
    await w.settle();
    const now = ctx.EXP && ctx.EXP.combat;
    if (now && now !== C) { C = now; n0 = now.heroes.length; if (w.rec) F = watch(ctx, now); }
    if (now && F) look(F, now);
    if (!now) break;
    if (now.round > MAX_ROUNDS || ++guard > 4000) { ctx.EXP.combat = null; return done({ win: false, rounds: now.round, stalemate: true }); }
    if (now.phase !== 'player') { if (now.ending) continue; break; }
    const u = ctx.activeUnit(); if (!u) break;
    if (opts.reload && opts.reload()) continue; // the game was closed here and goes on from its save
    if (opts.flee && ((wantFlee(ctx, now, n0) && (!w.judge || judge(ctx, now))) || (opts.avoid && opts.avoid(now)))) { ctx.fleeCombat(); continue; }
    const can = w.can || new Set(); if (can.has('items')) useItem(ctx, u, now);
    const c = (w.sloppy && w.srand() < w.sloppy && slip(w, u)) || (can.has('tactics') && chooseTactic(ctx, u, expDmg, can.has('moves')))
      || choose(ctx, u, bot);
    if (F && c.sk) F.turns.push([u.hero.cls, u.hero.id, c.sk.key, !!c.slip]);
    if (c.sk) ctx.executeSkill(u, c.sk, c.targets); else if (c.move) ctx.moveActive(c.move); else ctx.passTurn();
  }
  const alive = !!C && C.heroes.some(u => !u.dead), win = alive && !C.enemies.some(u => !u.dead);
  return done({ win, fled: alive && !win, rounds: C ? C.round : 0, stalemate: false });
}
