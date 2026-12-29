/* The Hollow Estate · js/pictures.js
   Picture files that are painted onto a canvas (the snow of the road map, the people of the road, the shades of the foes): each
   is unpacked once, beside the game, and kept on a canvas of its own.
   Never draw an <img> onto a canvas while the game runs: the browser throws its unpacked pixels away as soon as nobody draws
   them, and unpacks the whole file again in the middle of the next frame that does (a phone froze for 230 ms at every crossroads
   over the snow of the map). Pictures shown by the page itself (<img> in HTML, CSS) are the browser's business and fine.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const PIC_KEEP=20; // pictures kept at once; the one not asked for longest is let go
/** By file: c: the canvas (null: still coming), on: whom to tell when it is there. */
const PICS=/** @type {Map<string,{c:HTMLCanvasElement|null,on:(()=>void)[]}>} */(new Map());
/** The picture of file `src`, ready to draw, or null while it is still coming. Asking for it is what fetches it, so ask early.
 *  came(): called once it is there. */
function picOf(src,came){ let P=PICS.get(src); if(P)PICS.delete(src); else{ P={c:null,on:[]}; void picLoad(src,P); }
 PICS.set(src,P); // the young end
 if(PICS.size>PIC_KEEP)PICS.delete(PICS.keys().next().value);
 if(came&&!P.c&&!P.on.includes(came))P.on.push(came); return P.c; }
/** Fetch and unpack a file, null if it is not there. On file:// a page may not fetch its own files: there an <img> is unpacked, and
 *  must be painted off at once. */
async function picOpen(src){ let b=/** @type {any} */(null);
 if(location.protocol!=='file:'&&window.createImageBitmap)
  try{ b=await createImageBitmap(await (await fetch(src)).blob()); }catch(e){ b=null; }
 if(!b){ b=new Image(); b.src=src; try{ await b.decode(); }catch(e){ console.warn('Hollow Estate: missing asset',src); return null; } }
 return b; }
async function picLoad(src,P){ const b=await picOpen(src); if(!b||PICS.get(src)!==P)return; // let go meanwhile
 const c=document.createElement('canvas'); c.width=b.width; c.height=b.height; c.getContext('2d').drawImage(b,0,0);
 if(b.close)b.close(); P.c=c; P.on.splice(0).forEach(f=>f()); }
onCanvasesLost(()=>PICS.clear());
