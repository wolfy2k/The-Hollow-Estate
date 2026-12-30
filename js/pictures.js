/* The Hollow Estate · js/pictures.js
   Picture files that are painted onto a canvas (the snow of the road map, the people of the road, the shades of the foes): each
   is unpacked once, beside the game, and kept on a canvas of its own.
   Never draw an <img> onto a canvas while the game runs: the browser throws its unpacked pixels away as soon as nobody draws
   them, and unpacks the whole file again in the middle of the next frame that does (a phone froze for 230 ms at every crossroads
   over the snow of the map). Pictures shown by the page itself (<img> in HTML, CSS) are the browser's business and fine.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PIC_KEEP=16; // pictures kept at once; the one not asked for longest is let go
/** By file: c: the canvas (null: still coming), on: whom to tell when it is there, bad: it will not come. */
const PICS=/** @type {Map<string,{c:HTMLCanvasElement|null,on:(()=>void)[],bad?:boolean}>} */(new Map());
/** The picture of file `src`, ready to draw, or null while it is still coming. Asking for it is what fetches it, so ask early.
 *  came(): called once it is there. */
function picOf(src,came){ let P=PICS.get(src); if(P)PICS.delete(src); else{ P={c:null,on:[]}; void picLoad(src,P); }
 PICS.set(src,P); // the young end
 if(PICS.size>PIC_KEEP)PICS.delete(PICS.keys().next().value);
 if(came&&!P.c&&!P.on.includes(came))P.on.push(came); return P.c; }
/** Asked for and still on its way. */
const picComing=src=>{ const P=PICS.get(src); return !!P&&!P.c&&!P.bad; };
/** Fetch and unpack a file, null if it is not there. On file:// a page may not fetch its own files: there an <img> is unpacked, and
 *  must be painted off at once. */
async function picOpen(src){ let b=/** @type {any} */(null);
 if(location.protocol!=='file:'&&window.createImageBitmap)
  try{ b=await createImageBitmap(await (await fetch(src)).blob()); }catch(e){ b=null; }
 if(!b){ b=new Image(); b.src=src; try{ await b.decode(); }catch(e){ console.warn('Hollow Estate: missing asset',src); return null; } }
 return b; }
async function picLoad(src,P){ const b=await picOpen(src); if(!b)P.bad=true;
 if(!b||PICS.get(src)!==P)return; // let go meanwhile
 const c=document.createElement('canvas'); c.width=b.width; c.height=b.height; c.getContext('2d').drawImage(b,0,0);
 if(b.close)b.close(); P.c=c; P.on.splice(0).forEach(f=>f()); }
onCanvasesLost(()=>PICS.clear());
/* The picture files the page itself shows and those of the foes (IMG, js/scene-fx.js). All asked for at once they share the line, and
   what is seen next comes as late as what is met in an hour. So they come in waves, soonest needed first (picturesAhead). */
/** Files of IMG that are not here yet. */
const IMG_LEFT=/** @type {Set<string>} */(new Set());
/** Fetch a file of IMG, once; settles when it is here, or will not come. */
function imgFetch(src){ const im=IMG[src]; if(!IMG_LEFT.has(src)||im._in)return im&&im._in||Promise.resolve();
 im._in=new Promise(r=>{ const end=()=>{ IMG_LEFT.delete(src); r(); };
  im.addEventListener('load',end); im.addEventListener('error',end); });
 im.src=src; return im._in; }
/** What a hero, a foe or a thing looks like: its picture file, or the outlines it is drawn from. */
const lookFetch=src=>PAINTERS[src]?figFetch(PAINTERS[src].F):imgFetch(src);
const lookHere=src=>PAINTERS[src]?figHere(PAINTERS[src].F):!IMG_LEFT.has(src);
/** Wave after wave. One file that hangs holds the next wave up for so many ms at most. */
const IMG_WAVE=12000;
async function imgWaves(waves){ for(const w of waves)
 await Promise.race([Promise.all(w.map(lookFetch)),new Promise(r=>setTimeout(r,IMG_WAVE))]); } // check-ok: no game flow
/** All that is left, now: the road may need any of them. */
const imgAll=()=>Promise.all([...(EXP?partyHeroes().map(h=>CLASSES[h.cls].img):[]),...Object.keys(PAINTERS),...IMG_LEFT].map(lookFetch));
/** Settles once every wave was sent and answered: only then the offline copy may use the line (offlineCopy, js/ui.js). */
let imgQuiet=/** @type {Promise<any>} */(new Promise(()=>{})); // picturesAhead says it
