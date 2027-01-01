/* The Hollow Estate · js/core.js
   Helpers, dev-speed flag, and the delegated data-act input dispatch.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
// DOM helpers are typed loosely on purpose: the game assumes its own markup exists.
/** @type {(s:string)=>any} */
const $=s=>document.querySelector(s);
/** @type {(s:string)=>any[]} */
const $$=s=>[...document.querySelectorAll(s)];
const R=(a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* Cosmetic randomness (particles, snow, sound pitch): never the seeded game RNG, so a seeded run
   (?seed=) plays out the same whatever the viewport size or frame rate. */
const fxRandom=/** @type {any} */(window).__fxRandom||Math.random.bind(Math), FR=(a,b)=>a+fxRandom()*(b-a), FRI=(a,b)=>Math.floor(FR(a,b+1));
let UID=1; const uid=()=>'u'+(UID++)+'_'+Date.now().toString(36);
/* Animation speed is a testing aid only, not a player control: players
   always run at 1× (tap-to-skip still hurries walks and animations).
   Test sessions can opt in with ?dev=1 (2×, or &speed=N), or from the
   console via HOLLOW_DEV.setSpeed(2). Nothing about it is saved. */
const DEV_PARAMS=new URLSearchParams(location.search);
const DEV_SPEED=DEV_PARAMS.get('dev')==='1'
 ?clamp(parseFloat(DEV_PARAMS.get('speed'))||2,.25,8):1;
/** Keyboard-only hint text: empty on touch-first devices (no physical keys to press). */
const kbd=(t,sep=' · ')=>window.matchMedia&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches?'':sep+t;
/** The verb for pressing something: Tap on touch-first devices, Click with a mouse. */
const tapVerb=()=>kbd('x')?Tx('Click'):Tx('Tap');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/** Stable keys: `key` = the English name an entry was first written with. Saves, rules and pictures use the key, never the name
    on screen (`n`), so a name can be translated or reworded. Reworded? Write the old name as `key:'...'` in the table. */
function stableKeys(...tables){ tables.flat().forEach(x=>{ x.key=x.key||x.n; }); }
/** The entry of `table` with this key, or undefined. @param {any[]} table @param {string|null} [key] @returns {any} */
const byKey=(table,key)=>table.find(x=>x.key===key);
/* ============================== INPUT ==============================
   Every control carries data-act (+ data-a1/data-a2 arguments) and one
   delegated listener dispatches it. Never inline handler attributes:
   some desktop app webviews serve the page under a CSP that lets the
   script block run (nonce) but blocks inline event handlers — the
   title rendered, the snow fell, and every button was dead on PC
   while the same build worked by touch on the phone. Delegation also
   covers controls re-rendered into innerHTML on every screen. */
const ACTIONS={
 modalBackdrop:(a1,a2,el,e)=>{ if(e.target===el&&!el.classList.contains('hold'))closeWindow(); },
 closeModal:()=>closeWindow(), // the player's own closing, not the one the code uses
 confirmYes:()=>{ closeModal(); if(_confirmCb)_confirmCb(); },
 narratorModalBtn:()=>{ if(_narratorCb)_narratorCb(); else closeModal(); },
 hideGuide:()=>hideGuide(),
 closeModalRender:()=>{ closeModal(); render(); },
 mapMove:id=>{ toggleMap(); moveToRoom(id); },
 setSort:k=>{ UI.sort=k; render(); },
 pickMission:id=>{ UI.mission=id; const mm=MISSIONS.find(x=>x.id===id);
  if(mm&&mm.mode!=='exterior'&&UI.prov&&UI.prov.flare)UI.prov.flare=0;
  SFX.click(); render(); },
 backToVillage:()=>{ UI.screen='hub'; render(); window.scrollTo(0,0); }};
/* The browser may drop the pixels of every canvas at once (a phone clearing out background tabs, a graphics driver reset).
   A canvas repainted each frame heals by itself; a file that keeps painted canvases empties its cache here, so they are
   painted again on next use. Fired by the #snow canvas (ui.js), the one canvas that is always on the page. */
const CANVAS_LOST=/** @type {(()=>void)[]} */([]);
function onCanvasesLost(fn){ CANVAS_LOST.push(fn); }
function canvasesLost(){ CANVAS_LOST.forEach(fn=>fn()); }
/* Plain game functions a control may invoke by name (data-act="name"). Each file registers the ones it
   defines at its own bottom with registerFns({...}); anything not registered is ignored, so markup can
   never reach an arbitrary global. `npm run check` fails on a data-act that nothing registers. */
const ACTION_REG=new Map();
/** @param {Record<string,Function>} fns */
function registerFns(fns){ for(const k of Object.keys(fns))ACTION_REG.set(k,fns[k]); }
function actArg(v){ if(v==null)return undefined;
 if(v==='true')return true; if(v==='false')return false;
 if(/^-?\d+(\.\d+)?$/.test(v))return Number(v); return v; }
/* These spend something and redraw the list, so another hero's button slides under the finger: the second tap of a double tap
   (same place, within half a second of the redraw, so a slow phone counts too) is dropped. Buying supplies one by one (+1) is
   meant to be tapped fast and is not here. */
const TAP_ONCE=new Set(['recruit','relief','treatAffliction','treatQuirk','upWeapon','upArmor','upSkill','buyUpgrade','buyShopTrinket',
 'shuffleCoach','dismissYes','villageJobStop','workAssign','workRecall','levelUpHero','archiveBuy']);
let _tap={t:-1e4,x:0,y:0};
/** Whether this click is the second tap of a double tap on a TAP_ONCE button (keyboard and scripted clicks have detail 0). */
function tapRepeat(e){ return e.detail>0&&e.timeStamp-_tap.t<500&&Math.hypot(e.clientX-_tap.x,e.clientY-_tap.y)<30; }
document.addEventListener('click',e=>{
 const el=e.target.closest&&e.target.closest('[data-act]');
 if(!el||el.disabled||tapRepeat(e))return;
 const name=el.dataset.act;
 const fn=ACTIONS[name]||ACTION_REG.get(name);
 if(typeof fn==='function'){ const n=sndAsked; fn(actArg(el.dataset.a1),actArg(el.dataset.a2),el,e);
  if(n===sndAsked&&name!=='modalBackdrop'&&el.matches('button,[role="button"]'))SFX.click(); } // no control is mute
 if(e.detail>0&&TAP_ONCE.has(name))_tap={t:performance.now(),x:e.clientX,y:e.clientY}; });
/* Who moves by keyboard sees what has the focus (css: `.by-key`), until the next press of a mouse or a finger. */
const movesByKey=()=>document.documentElement.classList.contains('by-key');
document.addEventListener('keydown',e=>{
 if(e.key==='Tab'||e.key.startsWith('Arrow'))document.documentElement.classList.add('by-key'); },true);
document.addEventListener('pointerdown',()=>document.documentElement.classList.remove('by-key'),true);
/* Keyboard activation for the card-style controls (real <button>s get
   Enter/Space natively, which lands in the click listener above). */
document.addEventListener('keydown',e=>{
 if(e.key!=='Enter'&&e.key!==' ')return;
 const el=e.target.closest&&e.target.closest('[data-act][role="button"]');
 if(el){ e.preventDefault(); el.click(); } });
/* Title parallax (was an inline onpointermove — same CSP trap). */
document.addEventListener('pointermove',e=>{
 const el=e.target.closest&&e.target.closest('.title-screen');
 if(el)titleParallax(e,el); });
