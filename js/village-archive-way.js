/* The Hollow Estate · js/village-archive-way.js
   The map of an expedition on the page of its week: the way the party walked (js/record.js, routeStop), the light of its lantern going from
   stop to stop, and under it what happened at the stop it stands on. The road is laid in rows, one from camp to camp, turning at every
   camp; a house, a mine or the summit is drawn as its own map lies.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const WAY={wide:620,slim:350,pad:30,row:62,top:36,lane:13,ms:1700}; // px of the drawing; ms a stop is shown when the way walks on by itself
/** The way of week w, if this browser has it. */
const wayOf=w=>archHave.w===w?archHave.way:null;
/** Where every room of the way lies: {W,H,at: room number -> [x,y]}. */
function wayPlan(way){ const W=innerWidth<760?WAY.slim:WAY.wide,at={},P=WAY.pad;
 if(way.d){ const D=way.d,row=dep=>{ let i=0; while(i<D.length-2&&dep>D[i+1])i++; return i; };
  const rows=1+Math.max(...way.rooms.filter(r=>r.on).map(r=>row(r.depth||0)));
  way.rooms.forEach(r=>{ const i=Math.min(rows-1,row(r.depth||0)),k=clamp(((r.depth||0)-D[i])/(D[i+1]-D[i]),0,1),f=i%2?1-k:k;
   at[r.no]=[P+f*(W-2*P),WAY.top+i*WAY.row+(r.type==='milestone'||r.type==='entrance'?0:clamp(r.y||0,-1.4,1.4)*WAY.lane)]; });
  return {W,H:2*WAY.top+(rows-1)*WAY.row,at}; }
 const xs=way.rooms.map(r=>r.x||0),ys=way.rooms.map(r=>r.y||0),x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,
  h=Math.max(...ys)-y0;
 const sx=Math.min((W-2*P)/(w||1),130),sy=Math.min(sx,66),off=(W-w*sx)/2;
 way.rooms.forEach(r=>{ at[r.no]=[off+((r.x||0)-x0)*sx,P+((r.y||0)-y0)*sy]; });
 return {W,H:2*P+h*sy,at}; }
/** One leg of the way as a path: level at both ends on the road, round the bend after a camp, straight between rooms. */
function wayLeg(way,V,a,b){ const [x1,y1]=V.at[a],[x2,y2]=V.at[b]; if(!way.d)return `M${x1} ${y1}L${x2} ${y2}`;
 if(Math.abs(y2-y1)>WAY.row*.55){ const out=x1>V.W/2?24:-24; return `M${x1} ${y1}C${x1+out} ${y1} ${x1+out} ${y2} ${x2} ${y2}`; }
 const m=(x1+x2)/2; return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`; }
/** The fight a note tells of, from the week's list. */
const wayFight=(t,e)=>(t.fights||[]).find(f=>f.n===e.n);
/** The sign of a room: what stood there, a cross where somebody fell. */
function waySign(way,t,r){ const ev=way.stops.filter(s=>s.r===r.no).flatMap(s=>s.e),fights=ev.filter(e=>e.k==='fight').map(e=>wayFight(t,
 e)).filter(Boolean);
 const ic=fights.some(f=>f.boss)?'♜':fights.length?'⚔':{milestone:'⌂',entrance:'⌂',curio:'✦',treasure:'◆',rest:'☾',person:'♙',battle:'⚔',
  boss:'♜'}[r.type]||'';
 return {ic,fell:fights.some(f=>f.fell)}; }
/** The name of a place on the way. */
function wayName(way,r){ if(way.m==='exterior')return exteriorRoomTitle(/** @type {any} */(r));
 return r.peak?Tx('The Summit Cross'):place(missionById(way.m)).rooms[r.type]||Tx('A Room'); }
/** The stop that is open now. */
const wayAt=way=>clamp(UI.archStop||0,0,way.stops.length-1);

/* ---- the drawing ---- */
function wayMapHTML(way,t){ const V=wayPlan(way),now=wayAt(way),S=way.stops,here=S[now],[lx,ly]=V.at[here.r],pc=(v,
 of)=>(v/of*100).toFixed(2)+'%';
 const by=Object.fromEntries(way.rooms.map(r=>[r.no,r])),line=(a,b,c)=>`<path class="${c}" d="${wayLeg(way,V,a,b)}"/>`;
 const side=way.rooms.filter(r=>r.on).flatMap(r=>(r.to||[]).filter(id=>by[id]&&(!by[id].on||!way.d&&id>r.no)).map(id=>line(r.no,id,
  'way-side')));
 const legs=S.slice(1).map((s,i)=>s.r===S[i].r?'':line(S[i].r,s.r,i<now?'way-gone':'way-next'));
 const dots=way.rooms.filter(r=>!r.on).map(r=>`<circle class="way-dot" cx="${V.at[r.no][0]}" cy="${V.at[r.no][1]}" r="3.5"/>`);
 const btns=way.rooms.filter(r=>r.on).map(r=>{ const g=waySign(way,t,r),i=S.findIndex((s,j)=>s.r===r.no&&(j>=now||!S.some((x,
  q)=>q>=now&&x.r===r.no)));
  const name=wayName(way,r),camp=r.type==='milestone'; return uiBtn({label:(camp?`<b class="way-camp">${
   r.camp}</b>`:g.ic?wayMark(g.ic):'<i class="way-quiet"></i>')+(g.fell?'<i class="way-fell">†</i>':''),
   flat:true,act:'wayStop',a1:i,pressed:r.no===here.r,aria:name+(g.fell?', '+Tx('somebody fell here'):''),
   cls:'way-b'+(S.some((s,j)=>j<=now&&s.r===r.no)?' gone':'')+(camp?' camp':''),attrs:`style="left:${pc(V.at[r.no][0],
    V.W)};top:${pc(V.at[r.no][1],V.H)}"`}); });
 return `<div class="way-map" style="aspect-ratio:${V.W}/${Math.round(V.H)}"><svg viewBox="0 0 ${V.W} ${
  Math.round(V.H)}" aria-hidden="true">
  <defs><radialGradient id="way-glow"><stop offset="0" stop-color="#ffc861" stop-opacity=".55"/>
   <stop offset="1" stop-color="#ffc861" stop-opacity="0"/></radialGradient></defs>
  ${side.join('')}${dots.join('')}${legs.join('')}<g class="way-lamp"
   style="transform:translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)"><circle r="${
   Math.round(26+here.l*.34)}" fill="url(#way-glow)"/></g></svg>${btns.join('')}</div>`; }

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
