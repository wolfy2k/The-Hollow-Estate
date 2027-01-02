/* Balance simulator engine: the REAL game rules (js/*.js) in a Node vm, with the drawing / sound / DOM layer stubbed so a
   fight or a run resolves in milliseconds. Shared by tools/sim.mjs (fights, runs, campaign). Dev tooling only.
   - Loads the logic files in index.html order (FILES). Nothing is copied: combat, stress, loot, camps, quests and the
     economy are the game's own functions. Animation (tween/gsleep) resolves at once, timers run as microtasks.
   - Deterministic: Math.random is a seeded mulberry32 (the same generator dev/dev-core.js installs for ?seed=); cosmetic
     randomness (fxRandom) gets its own seeded stream, so nothing reads the clock or an unseeded generator.
   - Overrides: set(path, value) writes into TUNE (e.g. 'exterior.mineCamp', 12) before a run. */
import vm from 'node:vm';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** Game files the simulator runs, in index.html load order (UI, village map, canvas and input files are left out). */
export const FILES = ['core', 'i18n', 'data', 'data-classes', 'data-enemies', 'data-missions', 'data-narration', 'data-places', 'data-tuning',
  'data-prisons', 'data-summit', 'state', 'skills', 'locations', 'archive', 'record', 'hub-roster', 'hub-town', 'hub-works', 'village-state', 'village-job', 'village-visit', 'village-visit-cause', 'village-growth', 'embark', 'embark-party',
  'expedition', 'expedition-camp', 'expedition-paths', 'expedition-people', 'expedition-wager', 'expedition-dark', 'expedition-gate', 'expedition-exterior', 'expedition-walk', 'expedition-errand', 'expedition-block', 'expedition-asleep', 'expedition-curio',
  'expedition-summit', 'expedition-finish', 'expedition-summary', 'combat', 'combat-rules', 'combat-actions', 'combat-effects', 'combat-foes', 'combat-flow'];
/** Top-level consts of the game the host reads (script-scoped, so they get a read-only property on the vm global). */
const CONSTS = ['TUNE', 'MISSIONS', 'LOCATIONS', 'CLASSES', 'ENEMIES', 'PROVISIONS', 'TRINKETS', 'PEOPLE', 'UPGRADES', 'upMax', 'VBUILD', 'QUEST_SCHEDULE',
  'HERO_QUEST_CLASSES', 'QUIRKS_NEG', 'QUIRKS_POS', 'recruitCost', 'heroUpCost', 'openCost', 'dismissCost', 'skillReady', 'plainIntent'];
const SRC = Object.fromEntries(FILES.map(f => [f, readFileSync(join(ROOT, 'js', f + '.js'), 'utf8')]));

/** mulberry32, as in dev/dev-core.js. */
export function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.reseed = n => { a = n >>> 0; };
  return f;
}

/* Every function of a drawing or sound file (scene*, ui*, audio*: they may not roll game dice, tools/check.mjs) is a no-op unless
   something real or a stub of PRE has the name, so a new animation the rules wait for needs no line here. */
const COSMETIC = readdirSync(join(ROOT, 'js')).filter(f => /^(scene|ui|audio)[\w-]*\.js$/.test(f) && !FILES.includes(f.slice(0, -3)));
const DRAWN = [...new Set(COSMETIC.flatMap(f => [...readFileSync(join(ROOT, 'js', f), 'utf8').matchAll(/^(?:async )?function ([\w$]+)/gm)].map(m => m[1])))];

/* Names the loaded logic calls but that live in files not loaded (canvas, HUD, audio, modals; find them by scanning FILES for
   names defined only in other js/ files): no-ops, or the small value the caller needs.
   A real definition in a loaded file replaces the stub (function declarations win). */
const NOOP_NAMES = ('updateHUD render renderVillage hint roadPanelsOff lookWhole narrate narrRelease narrLeave showEvent showGain msgHold msgNote msgLine msgReset howTo burst motes fxImpact fxMoment fxAura fxStain groundRing skillElem shake flash vignette srSay '
  + 'audio tut guideReset hideGuide tipDone toast popRes modal closeModal confirmModal setPreview '
  + 'strikeBegin strikeTo strikeTip runMs runUp runHome campBoard partyWins freePrisoner partyFlees flightEnds leaveFight stageAhead villageAhead partyAhead departAhead omenWarm pressWait renderPreview heroDetail villageGrowMark villageJobShow villageHouseView visitNews discoveryFx campArrivalFx expLog renderSkillBar villageTab embarkModal '
  + 'initEmbarkDrag villageBarRefresh spentGold titleParallax errandWorkStart toggleMap newGame').split(' ');
const PRE = `
    function floater(){ __scene.floaters=[{}]; } // useOil tags the text it has just made
 var __noop=function(){}; ${NOOP_NAMES.map(n => `var ${n}=__noop;`).join('')}
 var SFX=new Proxy({}, {get:()=>__noop});
 var __scene={floaters:[],particles:[],projectiles:[],rings:[],slashes:[],speed:1,busy:false,narrSeen:{}};
 var floater=()=>{ __scene.floaters=[{}]; }; // the caller may tag the text it just raised (useOil)
 var scene=()=>__scene, reducedMotion=()=>true, kbdHint='';
 var tween=(ms,fn)=>{ try{ fn&&fn(1,1); }catch(e){} return Promise.resolve(); }, gsleep=()=>Promise.resolve(), pace=()=>1;
 var PORTRAIT=false, SHORT=false, VW=1280, VH=720;
 var L={stageTop:100,stageBot:600,spacing:100,sprite:200,objFloor:500,plateH:20};
 var __pos=()=>({x:0,y:0,scale:1});
 var heroPos=__pos, enemyPos=__pos, partyPos=__pos, campHeroPos=__pos, enemyXs=a=>a.map(()=>0), fy=()=>0, cy=()=>0, UH=()=>100;
 var objectX=()=>0, objY=()=>500, objTopY=()=>0, portraitHTML=()=>'', uiBtn=()=>'', wasNow=()=>'', fromTo=()=>'';
 var intDoors=()=>[], intBackId=()=>-1, intBackAfter=()=>EXP.room, summitOn=()=>false, landShift=()=>0;
 var errandIndex=()=>{ const e=__scene.errand; return e?EXP.party.indexOf(e.id):-1; }, errandLength=()=>100;
 var errandPose=()=>({}), errandMainPart=()=>({x:0,y:0,sc:1}), PARALLAX={}, panAt=()=>0;
 var BLOCK_KEY='block', BLOCK_STAGES=5, blockDust=()=>{}, blockStroke=()=>{}, blockReach=()=>0, flash=()=>{};
 var villageNeeds=()=>({tiles:[],ups:[],hot:false}), skillDisabledReason=()=>'';
`;

/** A fresh game world. opts: {seed, set: {path: value}}. Returns helpers around one vm context. */
export function makeWorld(opts = {}) {
  const rand = rng(opts.seed || 1), fx = rng(((opts.seed || 1) ^ 0x5bd1e995) >>> 0);
  const nop = () => {};
  const store = new Map();
  const ctx = vm.createContext({
    console, URLSearchParams, Proxy, Promise, JSON,
    document: { addEventListener: nop, querySelector: () => null, querySelectorAll: () => [], activeElement: null },
    window: { __fxRandom: fx, matchMedia: () => ({ matches: false }), scrollTo: nop, addEventListener: nop },
    matchMedia: () => ({ matches: false }),
    location: { search: '' },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
    setTimeout: f => { if (typeof f === 'function') queueMicrotask(f); return 0; }, clearTimeout: nop,
    requestAnimationFrame: nop, performance: { now: () => 0 },
  });
  vm.runInContext('Math.random=__r; delete globalThis.__r;', Object.assign(ctx, { __r: rand }));
  vm.runInContext(PRE, ctx, { filename: 'sim-stubs' });
  for (const f of FILES) vm.runInContext(SRC[f], ctx, { filename: 'js/' + f + '.js' });
  vm.runInContext(DRAWN.map(n => `if(typeof ${n}==='undefined')globalThis.${n}=__noop;`).join(''), ctx);
  // after load: the save is never written (it would cost a JSON round trip per turn), the summary is never drawn
  vm.runInContext('save=function(){}; snapshotCombat=function(){}; walkIn=async function(){}; resetSceneAfterRun=function(){};', ctx);
  // what a hero brought into the fight: foes may strike before the bot first looks at it (watch in fight.mjs)
  vm.runInContext('{const make=makeHeroUnit; makeHeroUnit=function(h,i){const u=make(h,i); u.simHp0=u.hp; return u;};}', ctx);
  // the game's `let` globals are script-scoped: give the host a property for each (ctx.G = ... writes the real binding)
  for (const k of ['G', 'EXP', 'UI'])
    vm.runInContext(`Object.defineProperty(globalThis,'${k}',{get(){return ${k};},set(v){${k}=v;}})`, ctx);
  for (const k of CONSTS) vm.runInContext(`Object.defineProperty(globalThis,'${k}',{get(){return ${k};}})`, ctx);
  const run = code => vm.runInContext(code, ctx);
  const w = { ctx, run, rand, reseed: n => { rand.reseed(n); fx.reseed((n ^ 0x5bd1e995) >>> 0); } };
  w.set = (path, value) => setPath(run('TUNE'), path, value);
  for (const [k, v] of Object.entries(opts.set || {})) w.set(k, v);
  w.settle = () => new Promise(r => setImmediate(r)); // every microtask (the whole animation chain) has run
  return w;
}

/** Write value at a dotted path of obj ('exterior.mineCamp'); numeric keys index arrays. Throws on an unknown path. */
export function setPath(obj, path, value) {
  const ks = path.split('.'); let o = obj;
  for (const k of ks.slice(0, -1)) { if (o[k] == null || typeof o[k] !== 'object') throw new Error('unknown setting ' + path); o = o[k]; }
  const last = ks.at(-1);
  if (!(last in o)) throw new Error('unknown setting ' + path);
  o[last] = value;
}

/** Parse "a.b=1,c.d=[1,2],e={...}" into {path: value} (values are JSON, else plain strings). */
export function parseSets(s) {
  const out = {}; if (!s) return out;
  // split on commas that are not inside [] or {}
  let depth = 0, cur = '';
  const parts = [];
  for (const ch of s) { if ('[{'.includes(ch)) depth++; if (']}'.includes(ch)) depth--;
    if (ch === ',' && !depth) { parts.push(cur); cur = ''; } else cur += ch; }
  if (cur) parts.push(cur);
  for (const p of parts) { const i = p.indexOf('='); if (i < 0) throw new Error('--set needs path=value: ' + p);
    const v = p.slice(i + 1); let val; try { val = JSON.parse(v); } catch { if (/^[[{]/.test(v)) throw new Error('--set: not valid JSON (write 0.5, not .5): ' + p); val = v; }
    if (typeof val === 'string' && v.trim() !== '' && !isNaN(+v)) val = +v; // .8, -.5: numbers JSON cannot read
    out[p.slice(0, i)] = val; }
  return out;
}
