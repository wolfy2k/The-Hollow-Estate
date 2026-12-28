/* The Hollow Estate · js/village-archive-way.js
   The map of an expedition on the page of its week: the way the party walked (js/record.js, routeStop), the light of its lantern going from
   stop to stop, and under it what happened at the stop it stands on. The road runs to and fro, one row from camp to camp; a house, a mine
   or the summit is laid out as its own map. The picture under it: js/village-archive-land.js.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
// px of the drawing; ms a stop is shown when the way walks on by itself
const WAY={wide:620,slim:350,side:44,row:78,top:54,lane:10,ms:1900};
/** The way of week w, if this browser has it. */
const wayOf=w=>archHave.w===w?archHave.way:null;
/** Where everything of the way lies: {W,H, at: room number -> [x,y], pairs: the legs walked, each once}. On the road also dir (the way
    it runs at a room), inside doors (every passage known) and rw, rh (the size of a room). */
function wayPlan(way){ const W=innerWidth<760?WAY.slim:WAY.wide,seen=new Set(),pairs=[];
 way.stops.slice(1).forEach((s,i)=>{ const a=way.stops[i].r,b=s.r,k=Math.min(a,b)+':'+Math.max(a,b); if(a===b||seen.has(k))return;
  seen.add(k); pairs.push([a,b]); });
 return {W,pairs,...(way.d?wayRoad(way,W):wayRooms(way,W))}; }
/** The road in rows from camp to camp, to and fro; a camp it goes on from lies in the bend. */
function wayRoad(way,W){ const D=way.d,P=WAY.side,at={},dir={},row=dep=>{ let i=0; while(i<D.length-2&&dep>D[i+1])i++; return i; };
 const rows=1+Math.max(...way.rooms.filter(r=>r.on).map(r=>row(r.depth||0)));
 way.rooms.forEach(r=>{ const dep=r.depth||0,i=Math.min(rows-1,row(dep)),k=clamp((dep-D[i])/(D[i+1]-D[i]),0,1),x=P+(i%2?1-k:k)*(W-2*P);
  const bend=k===1&&i<rows-1,y=WAY.top+(i+(bend?.5:0))*WAY.row,camp=r.type==='milestone'||r.type==='entrance';
  at[r.no]=[x,camp?y:y+clamp(r.y||0,-1.5,1.5)*WAY.lane+Math.sin(x*.021+i*2)*7]; dir[r.no]=bend?[0,1]:[i%2?-1:1,0]; });
 return {H:2*WAY.top+(rows-1)*WAY.row,at,dir}; }
/** A house as its own map lies, only drawn as wide as the page. */
function wayRooms(way,W){ const xs=way.rooms.map(r=>r.x||0),ys=way.rooms.map(r=>r.y||0),x0=Math.min(...xs),y0=Math.min(...ys),at={},P=W/9;
 const w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,sx=Math.min((W-2*P)/(w||1),135),sy=Math.min(sx*1.15,84),off=(W-w*sx)/2,top=44;
 way.rooms.forEach(r=>{ at[r.no]=[off+((r.x||0)-x0)*sx,top+((r.y||0)-y0)*sy]; });
 const on=new Set(way.rooms.map(r=>r.no)),doors=way.rooms.flatMap(r=>(r.to||[]).filter(id=>on.has(id)&&(id>r.no
  ||!((way.rooms.find(q=>q.no===id)||{}).to||[]).includes(r.no))).map(id=>[r.no,id]));
 return {H:2*top+h*sy,at,doors,...wayRoomSize(way.rooms.map(r=>at[r.no]))}; }
/** The size of a room: as large as leaves a passage between any two. */
function wayRoomSize(list){ let rw=76,rh=46; list.forEach(([x,y],i)=>list.slice(0,i).forEach(([a,b])=>{ const dx=Math.abs(x-a),
 dy=Math.abs(y-b);
  if(dx>=dy*1.2)rw=Math.min(rw,dx-14); else rh=Math.min(rh,dy-14); })); return {rw:Math.max(28,rw),rh:Math.max(26,rh)}; }
/** The fight a note tells of, from the week's list. */
const wayFight=(t,e)=>(t.fights||[]).find(f=>f.n===e.n);
/** The mark of a room: what stood there, in the colour it has on the signposts, and whether somebody fell. */
function waySign(way,t,r){ const ev=way.stops.filter(s=>s.r===r.no).flatMap(s=>s.e);
 const fights=ev.filter(e=>e.k==='fight').map(e=>wayFight(t,e)).filter(Boolean),k=fights.length?'battle':r.type;
 const ic=fights.some(f=>f.boss)?'♜':{curio:'✦',treasure:'◆',rest:'☾',person:'♙',battle:'⚔',boss:'♜',
  entrance:wayOutside(way)?'':'⌂'}[k]||'';
 return {ic,col:(EXT_SIGN_META[k]||EXT_SIGN_META.battle).col,fell:fights.some(f=>f.fell)}; }
/** The name of a place on the way. */
function wayName(way,r){ if(way.m==='exterior')return exteriorRoomTitle(/** @type {any} */(r));
 return r.peak?Tx('The Summit Cross'):place(missionById(way.m)).rooms[r.type]||Tx('A Room'); }
/** The stop that is open now. */
const wayAt=way=>clamp(UI.archStop||0,0,way.stops.length-1);

/* ---- the drawing ---- */
/** The picture (js/village-archive-land.js) and on it a button for every room they came to. */
function wayMapHTML(way,t){ const V=wayPlan(way),now=wayAt(way),S=way.stops,here=S[now].r,pc=(v,of)=>(v/of*100).toFixed(2)+'%';
 const btns=way.rooms.filter(r=>r.on).map(r=>{ const g=waySign(way,t,r),name=wayName(way,r),camp=r.type==='milestone'&&!!way.d;
  const mine=S.map((s,j)=>s.r===r.no?j:-1).filter(j=>j>=0),i=mine.find(j=>j>=now)??mine[mine.length-1];
  const face=camp?`<b class="way-camp">${r.camp}</b>`:g.ic?wayMark(g.ic):'';
  return uiBtn({label:face+(g.fell?'<i class="way-fell">†</i>':''),flat:true,act:'wayStop',a1:i,pressed:r.no===here,
   aria:name+(g.fell?', '+Tx('somebody fell here'):''),cls:`way-b${mine[0]<=now?' gone':''}${camp?' camp':g.ic?'':' plain'}`,
   attrs:`style="left:${pc(V.at[r.no][0],V.W)};top:${pc(V.at[r.no][1],V.H)};--wc:${g.col}"`}); });
 return `<div class="way-map" style="aspect-ratio:${V.W}/${Math.round(V.H)}"><canvas class="way-land" aria-hidden="true" width="${
  V.W*WLAND.px}" height="${Math.round(V.H*WLAND.px)}"></canvas>${btns.join('')}</div>`; }

/* ---- what happened at a stop ---- */
/** One thing that happened, as a line; a fight with its button to watch. */
function wayEvent(w,t,e){ if(e.k==='fight'){ const f=wayFight(t,e); return f?archFightRow(w,f):''; }
 const p=x=>`<p>${x}</p>`; if(e.k==='find'){ const c=findCurio(e.c),o=(e.i&&c.withItem||c.bare).find(x=>x[0]===e.o);
  return p(`<b>${c.n}.</b> ${o?o[2]:''}`); }
 return {chest:()=>p(Tx('They broke open what was locked here.')),rest:()=>p(Tx('They rested by a fire.')),
  camp:()=>p(Tx('They reached Camp {n}.',{n:e.c})),
  person:()=>PEOPLE[e.who]?p(Tx('Somebody was here: {who}.',{who:PEOPLE[e.who].n})):'',
   flare:()=>p(Tx('They fired the Signal Flare and waited for the coach.'))}[e.k]?.()||''; }
/** Everybody as they came to the stop: life as a bar and a number, the stress beside it. */
function wayParty(way,s){ return `<div class="way-party">${s.h.map(([n,hp,max,
 st])=>`<span><b>${esc(bookFirst(n))}</b><i class="way-hp"><i style="transform:scaleX(${
  clamp(hp/(max||1),0,1).toFixed(2)})"></i></i><span class="small">${
  Tx('{hp} HP · {st} stress',{hp,st})}</span></span>`).join('')}</div>`; }
/** The words of a stop where nothing was written down. */
function wayQuiet(S,i,r){ if(!i)return Tx('Here they set out.'); if(S.slice(0,i).some(s=>s.r===r.no))return Tx('They came back this way.');
 return roomHasThing(/** @type {any} */(r))?Tx('They walked past and left it alone.'):Tx('Nothing happened. They walked on.'); }
function wayStopHTML(w,t,way){ const i=wayAt(way),S=way.stops,s=S[i],r=way.rooms.find(x=>x.no===s.r),got=i<S.length-1?S[i+1].g-s.g:0,
 last=i===S.length-1;
 const ev=s.e.map(e=>wayEvent(w,t,e)).filter(Boolean); if(got>0)ev.push(`<p class="gold">${Tx('+{n} gold',{n:got})}</p>`);
 if(last)ev.push(`<p><b>${bookEndWord(t)}.</b></p>`); else if(!ev.length)ev.push(`<p>${wayQuiet(S,i,r)}</p>`);
 const b=(icon,aria,act,a1,off=false)=>uiBtn({label:barIcon(icon),flat:true,act,a1,aria,disabled:off,cls:'ros-nav'});
 return `<div class="way-now"><div class="arch-top"><div class="arch-name"><b class="way-name">${wayName(way,r)}</b><span class="small">${
   Tx('Stop {i} of {n} · light {l}',{i:i+1,n:S.length,l:s.l})}</span></div><span class="arch-nav">${b('back',Tx('Stop before'),'wayStep',
    -1,!i)}${
   b(UI.archWalk?'pause':'play',UI.archWalk?Tx('Pause'):Tx('Walk the way'),'wayWalk')}${b('fwd',Tx('Next stop'),'wayStep',1,
    last)}</span></div>
  ${wayParty(way,s)}<div class="way-ev">${ev.join('')}</div></div>`; }
/** The whole part of the page: the map and its open stop. */
function wayHTML(w,t){ const way=wayOf(w); return way?wayMapHTML(way,t)+wayStopHTML(w,t,way):''; }

/* ---- walking it ---- */
let _wayT=0;
function wayGo(i,walk=false){ const way=wayOf(archSel()); if(!way)return; UI.archStop=clamp(i,0,way.stops.length-1);
 UI.archWalk=walk&&UI.archStop<way.stops.length-1;
 clearTimeout(_wayT); archiveDialog(); if(!UI.archWalk)return; const w=archSel();
 _wayT=setTimeout(()=>{ if($('#modal-root .way-map')&&!archFoes()&&archSel()===w&&UI.archWalk)wayGo(UI.archStop+1,true);
  else UI.archWalk=false; },WAY.ms); } // check-ok: a page is read in real time
function wayStop(i){ SFX.page(); wayGo(+i); }
function wayStep(d){ SFX.page(); wayGo((UI.archStop||0)+ +d); }
/** Let the lantern walk by itself, from the start again if it stands at the end. */
function wayWalk(){ const way=wayOf(archSel()); SFX.click(); if(!way)return; const at=wayAt(way);
 if(UI.archWalk)wayGo(at); else wayGo(at>=way.stops.length-1?0:at+1,true); }
registerFns({wayStop,wayStep,wayWalk});
