/* `npm run sim -- campaign`: a whole campaign week by week from freshGame(), every rule the game's own (prices, relief, XP, quests,
   discovery, growth), with ONE stated spending and expedition policy (POLICY below, each step a real game function):
   VILLAGE, every week, in this order
     1 level up every hero who has the XP (levelUpHero)
     1b answer the visitor (--visits=0: never answer): the crew when gold allows, else advice; a mass for busts while the builders have work,
       else for all; a bench hero after the thief; food for the family; heirlooms towards the scarcer kind; the bet, or the heroes' game above
       30 stress; the drill for the main party's least experienced; the widow is paid when gold allows, else sent away;
       after a disaster the quartermaster's men (P.quarter: or 'stores'); Death is always paid, the hunter's bet taken, the tax paid (P.tax: or 'refuse')
     2 raise houses in --build order (default coach, shop, smith, tavern, guild, board, graveyard, abbey, sanitarium) when the gold
       is there; strictly in order (a dear house is saved for, not skipped)
     3 recruit arrivals until the roster holds --roster heroes (default 8), the most seasoned first: a paid veteran while the gold
       stays above --reserve (or whenever fewer than 4 are ready), else a free one (a week with no party of four has no expedition)
     4 Restock the storehouse (restockProv: the usual road pack)
     5 the main party (the 4 strongest ready heroes, one of them a healer unless --healer=0): Tavern for stress 30+, Abbey for 60+ (when a bench hero can stand in),
       Sanitarium for an affliction
     6 hero upgrades for the main party (weapon, armour, skill: the lowest one first) while gold stays above --reserve (default 150)
     7 house upgrades for crests/busts (buyUpgrade), the first affordable in --ups order (smith, guild, tavern, coach, abbey,
       sanitarium), repeated while any is affordable
     8 the heirloom broker (buyHeirloom): while gold is above --broker (default 800; 0 = never) and the party is at the house's limit, buy the heirloom the next Smith or
       Guild level is short of (the nearer one)
   EXPEDITION, one per week (finishExpedition passes the week, as in the game)
     a posted location quest not cleared yet whose Fit (partyFit) is --fit or better (default Comfortable), earliest location first,
     in its schedule order (the boss when posted), and not failed within the last --retry weeks (default 4); else the Mountain Road from --from (default par = the highest camp up to the
     best that the fresh party meets at a Fit ratio of at most --par, .65; fit = the same with the Fit word --fit; or best, best-N, N; push = the
     best camp when the stretch beyond reads --fit or better for the fresh party, else par) with the `runs` road policy (flee on). Repeats of cleared quests are never chosen. Worksites: --works;
     trinkets: --can=trinkets. The two free skill places are never changed. */
import { makeWorld, parseSets, rng } from './engine.mjs';
import { wearTrinkets, buyTrinkets, cureQuirk, heals } from './player.mjs';
import { playRoad, ROAD_DEFAULTS } from './road.mjs';
import { playMission } from './interior.mjs';
import { hashSeed, fx, table } from './util.mjs';

export const POLICY = { build: ['coach', 'shop', 'smith', 'tavern', 'guild', 'board', 'graveyard', 'abbey', 'sanitarium'],
  ups: ['smith', 'guild', 'tavern', 'coach', 'abbey', 'sanitarium'], roster: 8, reserve: 150, broker: 800, works: ['mine', 'lodge'], quarter: 'men', home: false, visits: true, healer: true, can: new Set(), fit: 'Comfortable', bossFit: 'Hard', from: 'par', par: .65,
  retry: 4 };
const FITS = ['Comfortable', 'Fair', 'Hard', 'Brutal'];
/** Rotation (--rot=1): a stressed hero gives way to a fresher one when the party is picked. Set per campaign. */
const P_ROT = { on: false };
/** A healer always marches (--healer=0 = the four strongest, healer or not). Set per campaign. */
const P_HEALER = { on: true };
const UPK = { smith: 'S', guild: 'G', tavern: 'T', abbey: 'A', coach: 'C', sanitarium: 'N' };

function mainParty(ctx) {
  // strength first, but a stressed hero rests while a fresher one can go (rotation): 10 stress costs as much as one gear level
  const pow = h => h.level * 10 + h.weapon + h.armor + h.skill - (h.affliction ? 5 : 0) - (P_ROT.on ? h.stress / 10 : 0);
  const ready = ctx.G.roster.filter(ctx.heroReady).sort((a, b) => pow(b) - pow(a)).slice(0, 4);
  if (P_HEALER.on && ready.length === 4 && !ready.some(h => heals(ctx, h))) { // the weakest of the four makes room, for one at most 2 levels below
    const nurse = ctx.G.roster.filter(h => ctx.heroReady(h) && heals(ctx, h)).sort((a, b) => pow(b) - pow(a))[0];
    if (nurse && nurse.level >= ready[3].level - 2) ready[3] = nurse; }
  return ready.length === 4 ? ctx.bestPartyOrder(ready.map(h => h.id)).filter(Boolean) : ready.map(h => h.id);
}

/** Is the main party at the Smith's / Guild's level limit, with a further house level still to buy? */
function brokerNeeds(ctx, id) {
  if (ctx.G.upgrades[id] >= ctx.upMax(ctx.UPGRADES.find(u => u.id === id))) return false;
  const keys = id === 'smith' ? ['weapon', 'armor'] : ['skill'];
  return mainParty(ctx).map(ctx.heroById).every(h => keys.every(k => h[k] >= ctx.heroUpMax(k)));
}

/** Worksites (--works=mine,lodge): build them in that order once every house of --build stands and the gold is there. */
function buildWorks(ctx, P, log) {
  if (!P.works.length || !P.build.every(id => ctx.villageHouses()[id])) return;
  for (const id of P.works) { if (ctx.worksData().sites[id]) continue;
    if (ctx.G.gold - ctx.TUNE.works.sites[id].cost < P.reserve || !ctx.worksBuild(id, ctx.worksFreePlots()[0])) break;
    log.push('+' + id); }
}
/** Bench heroes go to work (the most experienced first, never one of the marching four); a stressed one drinks first. The mine digs
 *  deep from Level 3; the lodge always provisions (what finds no room is sold); the camp drills the least experienced. */
function staffWorks(ctx, log) {
  const G = ctx.G, main = new Set(mainParty(ctx));
  for (const id of ctx.worksStanding()) {
    const bench = G.roster.filter(h => !main.has(h.id) && ctx.heroReady(h) && !h.affliction).sort((a, b) => b.level - a.level || a.stress - b.stress);
    const site = ctx.worksData().sites[id]; site.stop = 'steady'; if (id === 'veterans') bench.sort((a, b) => a.xp - b.xp);
    for (const h of bench) {
      if (id === 'mine') site.plan = h.level >= 2 ? 'deep' : 'seam';
      if (h.stress >= 30 && !ctx.reliefWhy('tavern', h)) { const g = G.gold; ctx.relief(h.id, 'tavern'); log.push('wtav' + (g - G.gold)); }
      if (!ctx.workWhy(h, id)) { ctx.workAssign(h.id, id); break; }
    }
  }
}

/** The visitor's choice by one stated rule each (the header, 1b). */
function answerVisit(ctx, P, log) {
  const G = ctx.G, now = ctx.visitNow(); if (!now || !P.visits) return;
  const opts = ctx.visitOpts(), open = id => opts.some(o => o.id === id && !o.why), main = mainParty(ctx), hs = main.map(ctx.heroById);
  const rich = n => G.gold - ctx.visitGold(n) >= P.reserve, T = ctx.TUNE.visits.who, avg = hs.reduce((a, h) => a + h.stress, 0) / Math.max(1, hs.length);
  const work = ctx.villagePlansReady().length || ctx.worksReady().length || ctx.upgradesReady().length;
  const rows = id => opts.find(o => o.id === id).rows().filter(r => !r.why).map(r => r.arg);
  const pick = { carpenter: () => [work && rich(T.carpenter.gold + 300) && open('crew') ? 'crew' : 'advice'],
    monk: () => [work && G.busts >= T.monk.busts + 2 && open('heroes') || !open('all') ? 'heroes' : 'all'],
    thief: () => { const h = open('hunt') && rows('hunt').find(id => !main.includes(id)); return h ? ['hunt', h] : ['let']; },
    family: () => [open('take') ? 'take' : 'guide'],
    merchant: () => { const d = G.crests - G.busts, n = Math.min(6, Math.floor(Math.abs(d) / 4) * 2);
      return n >= 2 && open('swap') ? ['swap', (d > 0 ? 'c' : 'b') + n] : null; },
    dice: () => avg >= 30 && open('play') ? ['play'] : rich(T.dice.bet) && open('bet') ? ['bet'] : null,
    soldier: () => { const a = open('train') ? hs.filter(h => rows('train').includes(h.id)).sort((x, y) => x.xp - y.xp)[0] : null; return a ? ['train', a.id] : ['smith']; },
    death: () => { const o = opts.find(x => x.id === 'back'); return !open('back') ? ['rest'] : o.rows ? ['back', rows('back')[0]] : ['back']; },
    pilgrims: () => [avg >= 30 && open('feast') ? 'feast' : 'gifts'],
    deserter: () => { const a = open('lesson') && rich(T.deserter.gold) ? rows('lesson')[0] : null; return a ? ['lesson', a] : ['talk']; },
    hunter: () => [rich(T.hunter.gold) && open('bet') ? 'bet' : 'game'],
    tax: () => [P.tax === 'refuse' || !open('pay') ? 'refuse' : 'pay'],
    quarter: () => open(P.quarter) ? [P.quarter] : ['stores'],
    widow: () => [rich(T.widow.gold) && open('pay') ? 'pay' : 'refuse'] }[now.k]();
  if (pick && ctx.visitDo(...pick) !== null) log.push('v:' + now.k + '/' + pick[0]);
}

function village(ctx, P, log) {
  const G = ctx.G;
  G.roster.forEach(h => { if (h.work) ctx.workRecall(h.id); });
  G.roster.forEach(h => { for (let n = 0; n < 4 && !ctx.levelUpWhy(h); n++) ctx.levelUpHero(h.id); });
  answerVisit(ctx, P, log);
  for (const id of P.build) { if (ctx.villageHouses()[id]) continue; const spot = ctx.vFirstSpot(id);
    if (spot && ctx.villageRaise(id, spot[0], spot[1])) log.push('+' + id); else break; }
  if (ctx.villageHouses().coach) {
    ctx.seatVolunteer(); // the game does this when the village is drawn
    // the most seasoned arrival first: a veteran when the gold (above --reserve) pays for it, else a free one
    for (let n = 0; n < 12 && G.roster.length < Math.min(P.roster, ctx.rosterCap()); n++) {
      const need = G.roster.filter(ctx.heroReady).length < 4, ok = h => { const c = ctx.recruitCost(h);
        return c === 0 || (need ? G.gold >= c : G.gold - c >= P.reserve); };
      const pickH = G.coach.filter(ok).sort((a, b) => b.level - a.level)[0]; if (!pickH) break;
      const c = ctx.recruitCost(pickH); ctx.recruit(G.coach.indexOf(pickH)); log.push(c ? 'r' + c : 'r'); }
  }
  buildWorks(ctx, P, log);
  { const g = G.gold; ctx.restockProv(); if (g > G.gold) log.push('sup' + (g - G.gold)); }
  const party = mainParty(ctx).map(ctx.heroById);
  const can = (k, h) => ctx.villageHouses()[k] && !ctx.reliefWhy(k, h);
  for (const h of party) {
    const g = G.gold, paid = t => log.push(t + (g - G.gold));
    if (h.affliction && ctx.cureCan().includes(h)) { ctx.treatAffliction(h.id); paid('cure'); }
    else if (h.stress >= 60 && can('abbey', h)) { ctx.relief(h.id, 'abbey'); paid('abb'); }
    else if (h.stress >= 30 && can('tavern', h)) { ctx.relief(h.id, 'tavern'); paid('tav'); }
  }
  if (P.can.has('trinkets')) buyTrinkets(ctx, mainParty(ctx), P.reserve, log);
  for (;;) { // gear, lowest level first
    let best = null;
    for (const h of mainParty(ctx).map(ctx.heroById)) for (const k of ['weapon', 'armor', 'skill']) {
      if (ctx.heroUpWhy(h, k) || G.gold - ctx.heroUpCost(h, k) < P.reserve) continue;
      if (!best || h[k] < best.h[best.k]) best = { h, k }; }
    if (!best) break;
    const g = G.gold; ctx.heroUp(best.h.id, best.k, ''); log.push(best.k[0] + (g - G.gold));
  }
  for (let n = 0; n < 50; n++) { const held = ['smith', 'guild'].filter(id => ctx.villageHouses()[id] && brokerNeeds(ctx, id)); // save for the limit first
    const cost = u => ctx.upCost(u), saving = new Set(held.flatMap(id => Object.keys(cost(ctx.UPGRADES.find(u => u.id === id)))));
    const ready = ctx.upgradesReady().filter(u => (held.includes(u.id) || !Object.keys(cost(u)).some(k => k !== 'gold' && saving.has(k)))
      && G.gold - (cost(u).gold || 0) >= Math.min(G.gold, P.reserve)).map(u => u.id), id = P.ups.find(x => ready.includes(x));
    if (!id) break; ctx.buyUpgrade(id); log.push(UPK[id] + G.upgrades[id]); }
  if (P.broker > 0 && ctx.villageHouses().shop) for (let n = 0; n < 40 && G.gold - ctx.TUNE.shop.heirloomPrice >= P.broker; n++) {
    // only a limit that holds the main party back is worth gold: otherwise save for the next weapon / armour / skill level
    const need = ['smith', 'guild'].filter(id => ctx.villageHouses()[id] && brokerNeeds(ctx, id)).map(id => { const u = ctx.UPGRADES.find(x => x.id === id),
      c = ctx.upCost(u), k = Object.keys(c)[0]; return { id, k, short: c[k] - G[k] }; }).sort((a, b) => a.short - b.short)[0];
    if (!need || ctx.villageBusyWhy()) break; ctx.buyHeirloom(need.k); log.push(need.k === 'crests' ? '$◆' : '$♟');
    const id = P.ups.find(x => ctx.upgradesReady().some(u => u.id === x));
    if (id) { ctx.buyUpgrade(id); log.push(UPK[id] + G.upgrades[id]); }
  }
  if (P.can.has('quirks')) cureQuirk(ctx, mainParty(ctx), P.reserve, log);
  if (P.can.has('trinkets')) wearTrinkets(ctx, mainParty(ctx));
  staffWorks(ctx, log);
}

/** Highest camp <= best whose road foes the party meets at `fit` or better, by the embark Fit formula (fitAgainst, locations.js). */
function roadFitCamp(ctx, ids, fit) {
  const hs = ids.map(ctx.heroById);
  for (let c = ctx.pathBest(); c > 0; c--) if (FITS.indexOf(ctx.fitAgainst(ctx.extScaleAt(c), hs).label) <= FITS.indexOf(fit)) return c;
  return 0;
}

/** --from=par: the highest camp (up to the best) whose road the fresh party meets at a Fit ratio of at most --par (default .65, well
    inside Comfortable): every camp pays more than the last, so start as high as a whole run can be walked. */
function parCamp(ctx, ids, par) {
  for (let c = ctx.pathBest(); c > 0; c--) if (ctx.roadFitAt(ids, c).ratio <= par) return c;
  return 0;
}

/** --from=push: the best camp when the stretch beyond it reads --fit or better for the fresh party (push the frontier),
    else as --from=par. */
function pushCamp(ctx, ids, fit, par) {
  const best = ctx.pathBest(), hs = ids.map(ctx.heroById), row = ctx.extCompRow(best + 1);
  const f = ctx.fitAgainst(ctx.extScaleAt(best + 1), hs, ctx.TUNE.locations.fit.road[1] * (row.size[0] + row.size[1]) / 8);
  return FITS.indexOf(f.label) <= FITS.indexOf(fit) ? best : parCamp(ctx, ids, par);
}

function pickQuest(ctx, ids, P) {
  // with the best gear there is, waiting makes nobody readier: then a quest one word harder is tried too
  const cap = ctx.TUNE.shop.gearCap, full = cap > 0 && ids.every(id => { const h = ctx.heroById(id); return h.weapon >= cap && h.armor >= cap; });
  const ok = FITS.indexOf(P.fit) + (full ? 1 : 0);
  for (const l of ctx.questLocations()) for (const e of ctx.questSchedule(l)) {
    const m = ctx.MISSIONS.find(x => x.id === e.id);
    if (!m || !ctx.missionAvailable(m) || ctx.questCleared(m.id) || (m.objective === 'boss' && ctx.bossWon(m))) continue;
    if ((P.failed[m.id] || -99) > ctx.G.week - P.retry) continue; // failed lately: try it again only after --retry weeks
    const f = ctx.partyFit(m, ids), max = m.objective === 'boss' ? FITS.indexOf(P.bossFit) : ok; if (f && FITS.indexOf(f.label) <= max) return m;
  }
  return null;
}

/** What the week's work brought, for the week row. */
function worksLog(ctx, log) {
  for (const id of ctx.worksStanding()) { const l = ctx.worksData().sites[id].last || {};
    if (l.week === ctx.G.week) log.push(`${id}=${l.gold || 0}g${l.xp ? '+' + l.xp + 'xp' : ''}${ctx.goodsCount(l.goods) ? '+' + ctx.goodsCount(l.goods) + 's' : ''}`); }
}

async function week(w, P, road, bot) {
  const ctx = w.ctx, G = ctx.G, log = [], s0 = { gold: G.gold, crests: G.crests, busts: G.busts };
  village(ctx, P, log);
  const s1 = { gold: G.gold, crests: G.crests, busts: G.busts }, ids = mainParty(ctx), deaths0 = G.graveyard.length;
  if (ids.length < 4) { ctx.EXP = null; G.week++; ctx.refreshCoach(); return { what: 'no party', log, s0, s1, deaths: 0 }; }
  // --home=1: a week at home (homeWeek) after a hero's death or when the party averages 50+ stress
  if (P.home && (w.lost || ids.reduce((n, id) => n + ctx.heroById(id).stress, 0) / 4 >= 50) && ctx.homeWeek()) {
    w.lost = false; ctx.EXP = null; worksLog(ctx, log); return { what: 'home', log, s0, s1, deaths: 0 }; }
  const m = pickQuest(ctx, ids, P); let what;
  if (process.env.SIM_TRACE) process.stderr.write(`  trip ${m ? m.id : 'road'}\n`);
  if (m) {
    const store = { ...G.store }; ctx.UI.party = [...ids]; ctx.UI.mission = m.id; ctx.UI.prov = ctx.fitProv(store);
    const r = await playMission(w, bot, road.flee, road.feed); what = `${m.id} ${r.result}`;
    if (r.result !== 'win') P.failed[m.id] = G.week;
  } else {
    const best = ctx.pathBest(), from = P.from === 'adapt' ? Math.max(0, best - w.back) : P.from === 'fit' ? roadFitCamp(ctx, ids, P.fit)
      : P.from === 'par' ? parCamp(ctx, ids, P.par) : P.from === 'push' ? pushCamp(ctx, ids, P.fit, P.par)
      : P.from === 'best' ? best : P.from.startsWith('best-') ? Math.max(0, best - +P.from.slice(5)) : Math.min(best, +P.from);
    ctx.UI.mission = 'exterior';
    const r = await playRoad(w, ids, from, ctx.fullPack(), road, bot);
    what = `road ${from}>${from + r.camps} ${r.why}`;
    // adapt: starts w.back camps below the best; a run that lost a hero (or the party) backs off 3 camps (at most 8), a clean run of 3+ camps
    // comes 1 camp closer again (2 below at the closest)
    if (P.from === 'adapt') { const lost = G.graveyard.length > deaths0 || r.why === 'wipe';
      w.back = lost ? Math.min(8, w.back + 3) : r.camps >= 3 ? Math.max(2, w.back - 1) : w.back; }
  }
  ctx.EXP = null; w.lost = G.graveyard.length > deaths0; worksLog(ctx, log);
  return { what, log, s0, s1, deaths: G.graveyard.length - deaths0 };
}

function questText(ctx) {
  return ctx.LOCATIONS.map(l => { const sch = ctx.questSchedule(l).map(e => e.id), q = ctx.G.quests;
    if (!ctx.locationDiscovered(l.id)) return l.id[0].toUpperCase() + '-';
    const n = ids => sch.filter(id => ids.includes(id)).length;
    return l.id[0].toUpperCase() + n(q.revealed) + '/' + n(q.cleared); }).join(' ');
}

export const CAMPAIGN_COLS = [
  'wk      the week the expedition sets out in (G.week); one expedition per week',
  'gold    gold after the week; in = earned by the expedition, out = spent in the village before it (same for ◆ crests, ♟ busts)',
  'trip    road A>B why (start camp > last camp reached; why it ended, see `runs`) or a location mission id and its result',
  'party   main party: mean shown level, weapon / armour / skill tier (w a s); dead = heroes lost this week',
  'houses  houses standing; ups = upgrade levels S(mith) G(uild) T(avern) A(bbey) C(oach) N (Sanitarium)',
  'best    best camp (G.path.best); quests: per location (E estate, M mine, S summit) posted/cleared, "-" = not discovered',
  'stage   village growth stage (villageStage: 0 Hamlet, 1 Village, 2 Town)',
  'bought  the village phase: +house, sup<g> Restock, tav/abb/cure<g> relief, r<g> recruit, w/a/s<g> weapon/armour/skill level,',
  '        S2 = Smith reaches level 2 (G T A C N likewise), $◆ / $♟ = an heirloom from the broker',
];

function row(ctx, wk, r) {
  const G = ctx.G, ps = mainParty(ctx).map(ctx.heroById), av = f => ps.length ? ps.reduce((a, h) => a + f(h), 0) / ps.length : 0;
  const d = (k, a, b) => (b[k] - a[k] >= 0 ? '+' : '') + (b[k] - a[k]);
  return [wk, G.gold, d('gold', r.s1, G), d('gold', r.s0, r.s1),
    `${G.crests}(${d('crests', r.s1, G)}/${d('crests', r.s0, r.s1)})`, `${G.busts}(${d('busts', r.s1, G)}/${d('busts', r.s0, r.s1)})`,
    r.what, `L${fx(av(h => h.level + 1), 1)} ${fx(av(h => h.weapon), 1)}/${fx(av(h => h.armor), 1)}/${fx(av(h => h.skill), 1)}`,
    r.deaths || '', Object.keys(ctx.villageHouses()).length, Object.entries(UPK).map(([k, c]) => c + G.upgrades[k]).join(''),
    G.path.best, questText(ctx), ctx.villageStage(), r.log.join(' ')];
}

/** Milestones of one campaign (week numbers; '-' = never within the run). */
function milestones(ctx, hist) {
  const first = f => { const h = hist.find(f); return h ? h.wk : '-'; };
  return { smith3: first(h => h.ups.smith >= 3), guild3: first(h => h.ups.guild >= 3),
    capped: first(h => ['tavern', 'abbey', 'coach', 'sanitarium'].every(k => h.ups[k] >= 3)), allHouses: first(h => h.houses >= 9),
    stage1: first(h => h.stage >= 1), stage2: first(h => h.stage >= 2), mine: first(h => h.mine), summit: first(h => h.summit),
    bosses: hist.at(-1).bosses, best: hist.at(-1).best, deaths: ctx.G.graveyard.length, gold: ctx.G.gold, level: hist.at(-1).level,
    gear: hist.at(-1).gear };
}

/** Keep every fight (fight.mjs) and how every wager by the fire ended ('won', 'lost', 'left' = went home first). */
function recordAll(w) { const ctx = w.ctx, settle = ctx.wagerSettle, leave = ctx.wagerLeave; w.rec = []; w.wagers = []; w.met = [];
  const note = (g, end) => w.wagers.push({ kind: g.kind, stake: g.stake, week: ctx.G.week, end });
  ctx.wagerSettle = won => { const r = settle(won); if (r) note(r.w, won ? 'won' : 'lost'); return r; };
  ctx.wagerLeave = () => { const g = ctx.EXP.wager; if (g) note(g, 'left'); return leave(); }; }
/** One campaign of `weeks` weeks under one variant and seed: its week rows and its milestones. */
export async function oneCampaign(args, P, road, set, seed) {
  const w = makeWorld({ seed: hashSeed(seed, 'campaign'), set }), ctx = w.ctx;
  w.back = 4; w.can = P.can; w.sloppy = P.sloppy || 0; w.srand = rng(hashSeed(seed, 'sloppy')); w.judge = !!P.judge; if (args.record) recordAll(w);
  P_ROT.on = !!P.rot; P_HEALER.on = P.healer !== false; P.failed = {};
  w.run('G=freshGame(); UI.screen="hub";');
  const hist = [], rows = [];
  for (let wk = 1; wk <= args.weeks; wk++) {
    w.reseed(hashSeed(seed, 'week', wk));
    if (process.env.SIM_TRACE) process.stderr.write(`week ${wk}\n`);
    const g = ctx.G.week, r = await week(w, P, road, args.bot);
    const ps = mainParty(ctx).map(ctx.heroById), av = f => ps.reduce((a, h) => a + f(h), 0) / Math.max(1, ps.length);
    hist.push({ wk: g, ups: { ...ctx.G.upgrades }, houses: Object.keys(ctx.villageHouses()).length, stage: ctx.villageStage(),
      mine: ctx.locationDiscovered('mine'), summit: ctx.locationDiscovered('summit'), best: ctx.G.path.best,
      bosses: ['boss', 'perkmistr', 'krakonos'].filter(id => ctx.questCleared(id)).length,
      level: av(h => h.level + 1), gear: av(h => (h.weapon + h.armor) / 2), kit: av(h => (h.weapon + h.armor + h.skill) / 3),
      gold: ctx.G.gold, inc: ctx.G.gold - r.s1.gold, out: r.s0.gold - r.s1.gold, trip: r.what, dead: r.deaths, trinkets: ctx.G.trinkets.length,
      levels: ctx.G.roster.map(h => h.level + 1) });
    if ((wk - 1) % args.every === 0 || wk === args.weeks) rows.push(row(ctx, g, r));
  }
  return { rows, hist, fights: w.rec, wagers: w.wagers, met: w.met, m: milestones(ctx, hist) };
}

const MKEYS = ['smith3', 'guild3', 'capped', 'allHouses', 'stage1', 'stage2', 'mine', 'summit', 'bosses', 'best', 'level', 'gear', 'deaths',
  'gold'];
/** Median of one milestone over seeds ('-' = never counts as later than any week). */
function median(vals, key) {
  const n = vals.map(v => (v === '-' ? Infinity : v)).sort((a, b) => a - b), m = n[(n.length - 1) >> 1];
  return m === Infinity ? '-' : ['level', 'gear'].includes(key) ? fx(m, 1) : Math.round(m);
}

export async function runCampaign(args) {
  const P = { ...POLICY, ...args.policy }, road = { ...ROAD_DEFAULTS, ...args.road };
  const variants = args.vs ? args.vs.split(';').map((s, i) => ({ name: 'v' + (i + 1), set: { ...args.set, ...parseSets(s) }, text: s }))
    : [{ name: 'base', set: args.set, text: args.setText || '' }];
  const out = { head: '', cols: ['note'], rows: [], defs: CAMPAIGN_COLS, table, extra: '' }, mrows = [];
  for (const v of variants) {
    const ms = [];
    for (let k = 0; k < args.seeds; k++) {
      const c = await oneCampaign(args, P, road, v.set, args.seed + k); ms.push(c.m);
      if (variants.length === 1 && args.seeds === 1) out.rows = c.rows;
    }
    mrows.push([v.name + (v.text ? ' ' + v.text : ''), ...MKEYS.map(k => median(ms.map(m => m[k]), k))]);
  }
  const pol = `build ${P.build.join('>')} · ups ${P.ups.join('>')} · roster ${P.roster} · reserve ${P.reserve} · broker ${P.broker}`
    + ` · fit ${P.fit} (bosses ${P.bossFit}) · road from ${P.from}${P.rot ? ' · rotation' : ''}${P.healer ? ' · a healer marches' : ''}, boards ${road.boards}, flee ${road.flee ? 'on' : 'off'},`
    + ` home hp<${road.hp}% st>=${road.stress}${road.feed ? ` fed to ${road.feed}%` : ''} · oil under ${road.oilAt} light`
    + ` · works ${P.works.join('+') || 'none'}${P.home ? ' · weeks at home' : ''} · can ${[...P.can].join('+') || 'nothing more'}`;
  const seeds = args.seeds > 1 ? '..' + (args.seed + args.seeds - 1) : '';
  out.head = `campaign · ${args.weeks} weeks · bot ${args.bot} · seed ${args.seed}${seeds}`
    + ` · ${pol}${args.setText ? ' · set ' + args.setText : ''}`;
  if (out.rows.length) out.cols = ['wk', 'gold', 'in', 'out', '◆(in/out)', '♟(in/out)', 'trip', 'party', 'dead', 'houses', 'ups',
    'best', 'quests', 'stage', 'bought'];
  else out.rows = [['(week table only for one variant and one seed; milestones below)']];
  const mcols = ['variant', 'Smith3', 'Guild3', 'T/A/C/N 3', '9 houses', 'Village', 'Town', 'mine', 'summit', 'bosses', 'best', 'Lv',
    'gear', 'graves', 'gold'];
  const med = args.seeds > 1 ? `; median of ${args.seeds} seeds` : '';
  out.extra = `\nmilestones (the week each was first true, "-" = not within ${args.weeks} weeks${med}):\n`
    + table(mcols, mrows)
    + '\n  Smith3/Guild3 = upgrade level 3 · T/A/C/N 3 = Tavern, Abbey, Stagecoach and Sanitarium all at their cap 3'
    + '\n  Village/Town = growth stage 1/2 · mine/summit = discovered · bosses = location bosses cleared (Steward, Perkmistr, Krakonoš)'
    + '\n  best camp, main party level and gear ((w+a)/2), graves and gold: at the end';
  return out;
}
