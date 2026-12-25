/* The Hollow Estate · js/scene-sheet.js
   The sheet: one canvas that holds the small pictures the stage lays down again and again: glows, light streaks, sparks, flakes,
   the metal and glass of the lanterns. Each is painted once, from its drawing, when it is first asked for.
   Why one canvas: the graphics chip takes any number of pictures from the same source in one go (about 5 µs each), a picture from
   another source is a job of its own (20 µs), a line or outline drawn in the frame costs 90 µs. Measured with the canvas really on
   the GPU; what the game's own thread spends tells nothing about it (docs/PERFORMANCE.md).
     sheetPic(key,w,h,draw)            a picture of w x h px: its place on the sheet
     sheetDraw(ctx,p,x,y,w,h)          lay it over a box of the scene
     sheetLay(ctx,key,x,y,w,h,draw)    a small drawing that never changes, kept sharp for the scale it is drawn at (it may be turned)
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SHEET_W=1024,SHEET_H=1536;
/** c,g: the sheet; pics: place by key; rows: by height class the row that is being filled; y: where the next row starts; wipes: how
 *  often it was full and was begun anew (dev readout). */
const SHEET={c:document.createElement('canvas'),g:/** @type {any} */(null),
 pics:/** @type {Map<string,{x:number,y:number,w:number,h:number}>} */(new Map()),
 rows:/** @type {Record<number,{x:number,y:number}>} */({}),y:0,wipes:0};
onCanvasesLost(()=>SHEET.pics.clear());
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>SHEET.pics.clear());
function sheetPic(key,w,h,draw){ const old=SHEET.pics.get(key); if(old)return old;
 if(!SHEET.g){ SHEET.c.width=SHEET_W; SHEET.c.height=SHEET_H; SHEET.g=SHEET.c.getContext('2d'); }
 const tall=[10,34,66,130,258].find(v=>h+2<=v)||h+2; let r=SHEET.rows[tall];
 if(!SHEET.pics.size||((!r||r.x+w+2>SHEET_W)&&SHEET.y+tall>SHEET_H)){ // full (or lost): everything is painted again when it is asked for
  if(SHEET.pics.size)SHEET.wipes++; SHEET.pics.clear(); SHEET.rows={}; SHEET.y=0; r=/** @type {any} */(null);
  SHEET.g.clearRect(0,0,SHEET_W,SHEET_H); }
 if(!r||r.x+w+2>SHEET_W){ r=SHEET.rows[tall]={x:0,y:SHEET.y}; SHEET.y+=tall; }
 const p={x:r.x+1,y:r.y+1,w,h},g=SHEET.g; r.x+=w+2; SHEET.pics.set(key,p);
 g.save(); g.beginPath(); g.rect(p.x,p.y,w,h); g.clip(); g.translate(p.x,p.y); STILL.inside++;
 try{ draw(g); }finally{ STILL.inside--; g.restore(); } return p; }
function sheetDraw(ctx,p,x,y,w,h){ ctx.drawImage(SHEET.c,p.x,p.y,p.w,p.h,x,y,w,h); }
function sheetLay(ctx,key,x,y,w,h,draw){ if(STILL.inside){ draw(ctx); return; }
 const T=ctx.getTransform(),k=Math.ceil(Math.hypot(T.a,T.b)*5)/4; // a quarter finer than the screen: it stays crisp when it swings
 const W=Math.ceil(w*k),H=Math.ceil(h*k); if(!(k>0)||W>SHEET_W/2||H>400){ draw(ctx); return; }
 sheetDraw(ctx,sheetPic(key+'|'+k,W,H,g=>{ g.scale(k,k); g.translate(-x,-y); draw(g); }),x,y,W/k,H/k); }
lanternKeep=sheetLay;
