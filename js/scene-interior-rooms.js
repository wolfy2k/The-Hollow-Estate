/* The Hollow Estate · js/scene-interior-rooms.js
   What tells one estate room from another: the look table (INT_ROOMS: what stands on the wall and on the floor), the stone walls,
   and what of their things is drawn in code. The furniture itself is painted: js/scene-room-art.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Per look: `wall` = large pieces in turn between the doors, `small` = narrow gaps in turn, `near` = pieces on the floor, `lit` = candles.
 *  @type {Record<string,{wall:string[],small:string[],near:string[],lit:boolean,guest?:number}>} */
const INT_ROOMS={
 hall:{wall:['window','portrait'],small:['sconce','portrait'],near:['coats','heap'],lit:true},
 gallery:{wall:['window','hearth','window','portrait'],small:['sconce','portrait'],near:['chair','table','heap'],lit:true},
 library:{wall:['shelf','window','shelf','shelf'],small:['sconce','portrait'],near:['books','lectern','books'],lit:true},
 vault:{wall:['rack','slit','grille'],small:['sconce','slit'],near:['sacks','crate'],lit:true},
 servants:{wall:['dresser','fire','window','pegs','casks'],small:['pegs','sconce'],near:['stool','bucket'],lit:true},
 steward:{wall:['banner','window','clock','window'],small:['sconce','banner'],near:['candles','candles','chair'],lit:true},
 empty:{wall:['window','ghost'],small:['ghost'],near:['sheet','heap','sheet'],lit:false}};
/** Which look a room wears. */
function intLook(r){ if(prisonOn())return prisonLook(r); if(mineOn())return mineLook(r);
 return{boss:'steward',entrance:'hall',curio:'library',treasure:'vault',rest:'servants',empty:'empty'}[r.type]||'gallery'; }
/** What is drawn in code; the furniture is painted (js/scene-room-art.js). */
const INT_PIECES=()=>({...ROOM_WALL_PIECES,slit:intSlit,ghost:intGhost,chains:intChains});
function intMix(c,v){ return `rgb(${c.map(x=>clamp(Math.round(x*v),0,255)).join()})`; }
/** Upright box lit from the left, inked: x centre, y top. */
function intBox(q,x,y,w,h,c,lw=1.6){ intFade(q,x-w/2,y,w,h,x-w/2,0,x+w/2,0,[[0,intMix(c,1.12)],[.5,intMix(c,.86)],[1,intMix(c,.5)]]);
 q.strokeStyle=INT_INK; q.lineWidth=lw; q.strokeRect(x-w/2,y,w,h); }

/* ---- stone rooms ---- */
/** Dressed blocks in uneven courses: the vault and the cellar. */
function intStoneWall(q,W,y0,y1,col,U,seed){ const bh=clamp(U*.092,20,40); q.fillStyle='#0b0d11'; q.fillRect(0,y0,W,y1-y0);
 for(let y=y0,j=0;y<y1;j++){ const h=Math.min(y1-y,bh*(.82+.36*extHash(seed+j*3.3)));
  for(let x=-extHash(seed+j*7.1)*bh*2,i=0;x<W;i++){ const v=extHash(seed+i*5.3+j*11.9),w=bh*(1.2+1.5*extHash(i*2.7+j*4.1+seed));
   q.fillStyle=intMix(col,.66+.6*v); q.beginPath(); q.roundRect(x+1,y+1,w-2,h-2,3); q.fill();
   q.fillStyle='rgba(220,230,242,.13)'; q.fillRect(x+3,y+1.5,w-6,1.5); q.fillStyle='rgba(0,0,0,.36)'; q.fillRect(x+2,y+h-4,w-4,2.6);
   if(v>.86){ q.fillStyle='rgba(0,0,0,.45)'; intPoly(q,[[x+w,y],[x+w-9,y],[x+w-4,y+8],[x+w,y+11]]); q.fill(); } // chipped corner
   x+=w; }
  y+=h; } }
/** Low barrel vault over the stone rooms: ribs springing from corbels, dark between them. */
function intVaultTop(q,W,top,col,U){ const n=Math.max(2,Math.round(W/(U*.95))),st=W/n,h=U*.16;
 for(let i=0;i<n;i++){ const x=i*st; q.beginPath(); q.moveTo(x,-2); q.lineTo(x,top+h); q.quadraticCurveTo(x+st/2,top-h*.75,x+st,top+h);
  q.lineTo(x+st,-2); q.closePath(); q.fillStyle='#07090c'; q.fill();
  for(const [lw,c] of [[13,INT_INK],[10,intMix(col,.74)],[2,intMix(col,1.2)]]){ q.strokeStyle=String(c); q.lineWidth=Number(lw);
   q.beginPath(); q.moveTo(x,top+h); q.quadraticCurveTo(x+st/2,top-h*.75,x+st,top+h); q.stroke(); } }
 for(let i=0;i<=n;i++){ intPoly(q,[[i*st-15,top+h-5],[i*st+15,top+h-5],[i*st+8,top+h+13],[i*st-8,top+h+13]]);
  intInk(q,intMix(col,.9),1.5); }
 intFade(q,0,top+h*.2,W,h*2.2,0,top+h*.2,0,top+h*2.4,[[0,'rgba(2,3,7,.5)'],[1,'rgba(2,3,7,0)']]); }
/** A small barred opening high under the vault; the moon still finds it. */
function intSlit(q,g,it,out){ const w=it.w*.42,h=g.U*.2,x=it.x,y=g.top-g.T+g.U*.2,hw=w/2; doorArch(q,x,hw+9,y-9,y+h+7);
 intInk(q,'#4a525e',2);
 q.globalCompositeOperation='destination-out'; doorArch(q,x,hw,y,y+h); q.fillStyle='#000'; q.fill();
  q.globalCompositeOperation='source-over';
 out.wins.push({x:g.xL+x-hw,y:g.T+y,w,h}); doorArch(q,x,hw,y,y+h); q.strokeStyle=INT_INK; q.lineWidth=2.4; q.stroke();
 intBars(q,[.2,.5,.8].map(f=>[[x-hw+w*f,y+(f===.5?1:h*.14)],[x-hw+w*f,y+h]]),3,'#2b313b');
 q.fillStyle='#dfeaf5'; q.beginPath(); q.ellipse(x,y+h+1,hw,4,0,Math.PI,0); q.fill(); }

/* ---- the empty room ---- */
/** Where a picture hung for a hundred years: clean paper, a nail, sometimes its frame on the floor. */
function intGhost(q,g,it){ const w=it.w*.6,h=w*1.35,x=it.x,y=g.top-g.T+g.U*.17; q.fillStyle='rgba(190,205,222,.13)';
 q.fillRect(x-w/2,y,w,h);
 q.strokeStyle='rgba(6,8,12,.4)'; q.lineWidth=2; q.strokeRect(x-w/2,y,w,h); q.fillStyle='#0b0d11'; q.beginPath();
  q.arc(x,y-5,2.4,0,6.283); q.fill();
 if(extHash(it.seed*3)<.4)return; const H=g.J-g.T; q.translate(x+w*.1,H-3); q.rotate(-.13); q.strokeStyle=INT_INK; q.lineWidth=10;
  q.strokeRect(-w*.45,-h*.72,w*.9,h*.7);
 q.strokeStyle='#5e4a28'; q.lineWidth=7; q.strokeRect(-w*.45,-h*.72,w*.9,h*.7); q.fillStyle='rgba(8,8,10,.72)';
  q.fillRect(-w*.41,-h*.69,w*.82,h*.64); }
/** Iron rings and manacles: someone was kept here. */
function intChains(q,g,it){ const H=g.J-g.T,x=it.x,y=H-g.U*.62,d=Math.min(it.w*.3,g.U*.1),r=Math.max(3,g.U*.011);
 for(const s of [-1,1]){ const X=x+s*d,n=Math.round(g.U*(s<0?.26:.2)/(r*2.2)); q.beginPath(); q.arc(X,y-r*2,r*1.9,0,6.283);
  q.strokeStyle=INT_INK; q.lineWidth=r*1.5; q.stroke();
  q.strokeStyle='#5d6675'; q.lineWidth=r*.8; q.stroke();
  for(let i=0;i<n;i++){ q.beginPath(); q.ellipse(X+Math.sin(i*.4+s)*1.6,y+i*r*2.2,i%2?r*.35:r*.8,r*1.5,0,0,6.283);
  q.strokeStyle=INT_INK; q.lineWidth=r*.95; q.stroke();
   q.strokeStyle='#707a8a'; q.lineWidth=r*.45; q.stroke(); }
  q.beginPath(); q.arc(X,y+n*r*2.2+r*2,r*2.7,0,6.283); q.strokeStyle=INT_INK; q.lineWidth=r*1.7; q.stroke(); q.strokeStyle='#626b7a';
  q.lineWidth=r; q.stroke(); }
 q.strokeStyle='rgba(185,195,208,.3)'; q.lineWidth=1.5; q.beginPath(); for(let i=0;i<11;i++){ if(i%5===4)continue;
  q.moveTo(x-d*.6+i*5,y+g.U*.34); q.lineTo(x-d*.6+i*5-2,y+g.U*.38); }
 q.stroke(); } // days scratched into the stone
