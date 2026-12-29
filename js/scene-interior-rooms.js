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
const INT_PIECES=()=>({...ROOM_WALL_PIECES,slit:intSlit,ghost:intGhost});
function intMix(c,v){ return `rgb(${c.map(x=>clamp(Math.round(x*v),0,255)).join()})`; }

/* ---- stone rooms ---- */
/** A small barred opening high under the vault; the moon still finds it. */
function intSlit(q,g,it,out,pal){ const w=it.w*.42,h=g.U*.2,x=it.x,y=g.top-g.T+g.U*.2,hw=w/2; doorArch(q,x,hw+16,y-14,y+h+12);
 q.fillStyle='rgba(2,4,8,.34)'; q.fill();
 q.globalCompositeOperation='destination-out'; doorArch(q,x,hw,y,y+h); q.fillStyle='#000'; q.fill();
  q.globalCompositeOperation='source-over';
 out.wins.push({x:g.xL+x-hw,y:g.T+y,w,h}); roomPiece(q,'stone','slit',x,y+h,w/.63,h/.84,pal.stone||null); }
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
