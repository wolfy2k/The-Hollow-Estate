/* The Hollow Estate · js/village-weekly.js
   What is different in the village from one week to the next (owner: lamps, walls and trees are static, a few things come and go):
   one little tale told over some weeks (a snowman, a fallen tree, a scarecrow that comes nearer, a broken cart), now and then
   something for one week only (crows, tracks, candles), and what your last expedition left behind (village-mood.js). At most a few
   things at a time; nothing can be tapped and nothing says what it means. Painted into the terrain, purely cosmetic (no game RNG).
   Classic script (not a module): loaded after village-lands.js. */
'use strict';
/** The tales and how many weeks each takes; a week without one follows it. */
const VWEEK_TALES=[['snowman',3],['fallen',3],['scarecrow',4],['cart',2]];
/** For one week only, each once in six weeks. */
const VWEEK_ONCE=['tracks','crows','fort','linen','drifts','candles'];
/** Dev: show exactly these ('name' or 'name:phase'); null = by the calendar. */
let _vWeekForce=/** @type {string[]|null} */(null);
/** A list in an order of its own for each round (and campaign). */
function vWeekDeal(list,what,round){ const r=villageRng(villageHash([what,round,G.salt||0].join())),a=[...list];
 for(let i=a.length-1;i>0;i--){ const j=(r()*(i+1))|0; [a[i],a[j]]=[a[j],a[i]]; } return a; }
/** What the village shows in week w, as 'name' or 'name:phase'. Never the same two weeks running: a tale moves on, and what is there
 *  for a week does not come again the next. */
function villageWeekPlan(w=G.week){ if(_vWeekForce)return _vWeekForce; const out=[],m=villageMood();
 if(m.grief)out.push('earth'); if(m.fled)out.push('stakes'); if(m.ash)out.push('ash');
 if(w<2)return out;
 const long=VWEEK_TALES.reduce((a,t)=>a+ +t[1]+1,0),round=Math.floor((w-2)/long); let i=(w-2)%long,tale='';
 for(const [n,l] of vWeekDeal(VWEEK_TALES,'tales',round)){ if(i<l){ tale=n+':'+(i+1); break; } i-=l+1; if(i<0)break; }
 if(tale)out.push(tale); if(out.length>1)return out; // enough to look at
 const at=w%VWEEK_ONCE.length,turn=Math.floor(w/VWEEK_ONCE.length),deal=vWeekDeal(VWEEK_ONCE,'once',turn);
 if(deal[0]===vWeekDeal(VWEEK_ONCE,'once',turn-1).pop())deal.splice(0,2,deal[1],deal[0]); // never the last one: the next deal looks at it
 if(!out.length||villageHash('also'+w+(G.salt||0))%5<2)out.push(deal[at]);
 return out; }
/** What of it shapes the terrain (villageTerrainKey). */
const villageWeekKey=()=>villageWeekPlan().join();

/* ---- Where it stands ---- */
/** The things of this week as items for villageDrawTerrain (grid cells), in cells where nothing static stands. */
function villageWeekItems(houses,deco,portrait){ const out=[],P=deco.paths,ids=Object.keys(houses); if(!ids.length)return out;
 const taken=new Set(deco.items.map(d=>Math.floor(d.x)+','+Math.floor(d.y))),cells=[],salt=G.salt||0;
 for(let y=0;y<VGRID-1;y++)for(let x=0;x<VGRID;x++){ const k=x+','+y; // not behind the trees or a roof, nor under a name plate
  if(!P.occ.has(k)&&!P.cells.has(k)&&!taken.has(k)&&!P.occ.has(x+','+(y+1))&&!P.occ.has(x+','+(y-1))
   &&(portrait||x<VGRID-1||Math.abs(y-VGRID/2)>1))cells.push({x,y,k}); }
 const mid=id=>[houses[id][0]+vSize(id)[0]/2,houses[id][1]+vSize(id)[1]/2],far=c=>Math.min(...ids.map(id=>Math.hypot(mid(id)[0]-c.x-.5,
   mid(id)[1]-c.y-.5)));
 const lane=c=>V_NB.some(([dx,dy])=>P.cells.has((c.x+dx)+','+(c.y+dy))),free=k=>cells.some(c=>c.k===k);
 const pick=(n,ok)=>{ const L=cells.filter(ok); return L.sort((a,
   b)=>villageHash(n+salt+a.k)-villageHash(n+salt+b.k))[0]; };
 const put=(n,c,p=0,dx=.5)=>{ if(!c)return; const i=cells.indexOf(c); if(i>=0)cells.splice(i,1);
  out.push({t:'week',n,p,x:c.x+dx,y:c.y+.68,flip:villageHash(n+salt+c.k)%2>0}); };
 for(const it of villageWeekPlan()){ const [n,ph]=it.split(':'),p=+ph||1;
  if(n==='tracks')out.push({t:'week',n,x:0,y:0,flat:true,pts:vWeekTracks(mid(ids[villageHash(n+G.week+salt)%ids.length]),portrait)});
  else if(n==='drifts')out.push({t:'week',n,x:0,y:0,flat:true,at:[...ids.flatMap(id=>
   vWeekDrifts(houses[id][0],houses[id][1],vSize(id)[0],vSize(id)[1])),
   ...P.aprons.flatMap(([x,y])=>[[x-.36,y+.02,.26],[x+.36,y+.02,.26],[x-.4,y+.2,.2],[x+.4,y+.2,.2]])]});
  else if(n==='ash'){ const [x,y]=vPt({portrait},V_FIRE[0],V_FIRE[1]); out.push({t:'week',n,x:x-VMARGIN,y:y-VMARGIN,flat:true}); }
  else if(n==='stakes')for(const [u,v] of portrait?[[1.95,.8],[1.95,-.8]]:[[.75,.88],[1.7,.95]]){ const [x,y]=vPt({portrait},V_U0+u,VMID+v);
   out.push({t:'week',n,x:x-VMARGIN,y:y-VMARGIN,flip:v<0||u>1.6}); }
  else if(n==='crows'){ const f=deco.items.find(d=>d.t==='fence'); if(f)out.push({t:'week',n,x:f.x+.5,y:f.y+.58,p:[.185,.27,.155][f.k%3]});
   else put(n,pick(n,()=>true)); }
  else if(n==='scarecrow')put(n,vWeekNearer(cells,p,ids.map(mid)),p);
  else if(n==='fallen'){ const two=c=>free((c.x+1)+','+c.y);
   put(n,pick(n,c=>two(c)&&(lane(c)||lane({x:c.x+1,y:c.y})))||pick(n,two),p,1); }
  else if(n==='earth'){ const g=houses.graveyard;
   const by=c=>g?Math.hypot(c.x-.5-g[0],c.y-.5-g[1]):-far(c); // as near the graves as there is room
   put(n,cells.slice().sort((a,b)=>by(a)-by(b))[0]); }
  else if(n==='candles')put(n,pick(n,c=>far(c)>1.9&&!lane(c))||pick(n,c=>!lane(c))||cells[0]);
  else put(n,pick(n,n==='cart'?lane:c=>far(c)<2.6&&!lane(c))||pick(n,()=>true),p); }
 return out; }
/** The scarecrow in its p-th week: from the edge of the wood straight towards the nearest house, each time a cell or two closer. */
function vWeekNearer(cells,p,mids){ const far=c=>Math.min(...mids.map(m=>Math.hypot(m[0]-c.x-.5,m[1]-c.y-.68))); // from its foot (put)
 const edge=cells.filter(c=>c.x===0||c.y===0||c.x===VGRID-1);
 const from=(edge.length?edge:cells).slice().sort((a,b)=>far(b)-far(a)||villageHash('crow'+a.k)-villageHash('crow'+b.k))[0];
   if(!from)return null;
 const to=mids.slice().sort((a,b)=>Math.hypot(a[0]-from.x,a[1]-from.y)-Math.hypot(b[0]-from.x,b[1]-from.y))[0],been=new Set();
 // a full village has few free places: every step nearer than the last, and enough nearer ones left for the steps to come
 const below=c=>new Set(cells.map(o=>Math.round(far(o)*10)).filter(d=>d<Math.round(far(c)*10))).size;
 let at=from; for(let i=0;i<p;i++){ const t=[0,.34,.6,.8][i],x=from.x+(to[0]-.5-from.x)*t,y=from.y+(to[1]-.5-from.y)*t;
  const left=cells.filter(c=>!been.has(c.k)),near=left.filter(c=>(!i||far(c)<far(at)-.05)&&below(c)>=3-i);
  const next=(near.length?near:left).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]; if(!next)break;
  at=next; been.add(at.k); }
 return at; }
/** Out of the wood on the near side, once around the house whose middle is given, and back beside its own track. */
function vWeekTracks(at,portrait){ const [x,y]=at,s=x<VGRID/2?-1:1,up=y<VGRID/2?-1:1;
 // sideways the wall stands on the right: there the animal comes along its foot, from the wood above or below
 const wall=!portrait&&s>0,far=up<0?-1.4:VGRID+.4;
 const out=wall?[[VGRID-.25,far]]:[[s<0?-1.4:VGRID+.4,y+up*1.9],[x+s*2.3,y+up*1.5]];
 for(let i=0;i<=9;i++){ const a=(i/10+.02)*6.283,tx=x+s*Math.cos(a)*1.42;
  out.push([portrait?tx:Math.min(tx,VGRID+.1),y+up*Math.sin(a)*1.38+.25]); }
 const back=wall?[[VGRID+.1,y+up*1.7],[VGRID+.05,far]]:[[x+s*2.4,y+up*.9],[s<0?-1.4:VGRID+.4,y+up*1.1]];
 return vSmoothLine([...out,...back]); }
/** Snow blown against a house: [x, y, half width], banked up at the foot of its walls (the picture of the house hides the inner half). */
const vWeekDrifts=(x,y,w,h)=>[[0,.7,.62],[-.2,.79,.4],[.16,.86,.5],[1,.71,.6],[1.1,.8,.38],[.86,.87,.48],[.5,.9,.4]]
 .map(([a,b,r])=>[a*w+x+VMARGIN,b*h+y+VMARGIN,r*(w>1?1:.6)]);

/* ---- The pictures ---- */
/** One thing of the week, painted where it stands. */
function vWeekThing(c,d){ c.save(); c.lineJoin='round'; c.lineCap='round'; if(d.pts){ vWeekPaws(c,d.pts,d.x,d.y); c.restore(); return; }
 if(d.at){ for(const [x,y,r] of [...d.at].sort((a,b)=>a[1]-b[1]))vWeekMound(c,x,y,r); c.restore(); return; }
 const [w,draw]=VWEEK_ART[d.n]; c.translate(d.x,d.y); if(w)vFoot(c,w*.12,.01,w*1.25,w*.36,.55); if(d.flip)c.scale(-1,1);
 vkTo(c,0,0,1,()=>draw(c,d.p||0,vkRng(d.x,d.y))); c.restore(); }
/** A heap of blown snow, r cells to each side: bright on top, blue at the foot. */
function vWeekMound(c,x,y,r){ vFoot(c,x+r*.12,y+r*.1,r*1.2,r*.3,.2); const g=c.createLinearGradient(0,y-r*.42,0,y+r*.14);
 g.addColorStop(0,'rgba(240,247,254,.97)'); g.addColorStop(.5,'rgba(206,221,238,.9)'); g.addColorStop(1,'rgba(168,188,212,0)');
   c.fillStyle=g;
 c.beginPath(); c.moveTo(x-r,y+r*.1); c.bezierCurveTo(x-r*.7,y-r*.2,x-r*.4,y-r*.46,x-r*.02,y-r*.4);
   c.bezierCurveTo(x+r*.5,y-r*.34,x+r*.6,y-r*.05,x+r,y+r*.1);
 c.quadraticCurveTo(x,y+r*.24,x-r,y+r*.1); c.fill(); }
/** Paw prints along a line, left and right in turn. */
function vWeekPaws(c,pts,ox,oy){ let left=0,i=0; for(let n=1;n<pts.length;n++){ const [ax,ay]=pts[n-1],
   [bx,by]=pts[n],l=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/l,uy=(by-ay)/l;
  for(let t=left;t<l;t+=.17){ const g=i++%2?1:-1,x=ox+ax+ux*t-uy*.05*g,y=oy+ay+uy*t+ux*.05*g;
   vkOval(c,x+.008,y+.014,.043,.034,'rgba(232,243,254,.5)',0);
   vkOval(c,x,y,.036,.028,'rgba(22,34,54,.8)',0); vkOval(c,x+ux*.045,y+uy*.045,.022,.018,'rgba(22,34,54,.7)',0); left=t+.17-l; } } }
/** What hangs on the Road Gate this week: black cloth when somebody fell, a green wreath for a beaten boss. In the pixels of the
 *  gate's own picture. */
function villageGateDress(portrait){ const m=villageMood(),P=portrait; if(!m.grief&&m.joy<2)return '';
 const svg=h=>`<svg class="vgate-art vgate-dress" viewBox="0 0 ${P?'520 374':'340 520'}" aria-hidden="true">${h}</svg>`;
 if(m.grief)return svg(P?
  '<path d="M166 112Q214 158 260 118Q306 158 354 112L350 128Q306 182 260 138Q214 182 170 128Z '
   +'M166 112l-8 78 14-9 10 12 2-70z M354 112l8 78-14-9'
   +'-10 12-2-70z" '
   +'fill="#14151b" stroke="#04060a" stroke-width="3"/>'
   +'<path d="M190 140q22 14 44 2M286 142q22 12 44-2M168 130l-2 46M352 130l2 46" '
   +'stroke="#3d4350" stroke-width="3" fill="none"/>'
  :'<path d="M102 410Q132 424 164 410L168 496 156 486 146 502 134 488 122 503 112 488 99 497Z" '
   +'fill="#14151b" stroke="#04060a" stroke-width="3"/>'
   +'<path d="M116 420l-2 62M134 424l0 60M151 421l3 60" '
    +'stroke="#3d4350" stroke-width="3" fill="none"/>');
 const [x,y,r]=P?[260,112,25]:[134,446,24],leaf=Array.from({length:14},(_,i)=>{ const a=i*.449,q=r+(i%2?4:-3);
  return `<ellipse cx="${(x+Math.cos(a)*q).toFixed(1)}" cy="${(y+Math.sin(a)*q).toFixed(1)}" rx="9" ry="5" `
   +`transform="rotate(${(a*57.3+60).toFixed(0)} ${
   (x+Math.cos(a)*q).toFixed(1)} ${(y+Math.sin(a)*q).toFixed(1)})" fill="${i%3?'#2f5138':'#456f4c'}"/>`; }).join('');
 return svg(`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#0a120d" stroke-width="17"/>`
  +`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#223c2a" stroke-width="12"/>${leaf}`
  +`<path d="M${x-3} ${y+r}l-13 30 9-3 4 8 6-34zM${x+3} ${y+r}l13 30-9-3-4 8-6-34z" `
   +`fill="#8c2f28" stroke="#1a0808" stroke-width="2"/>`
  +`<circle cx="${x}" cy="${y+r}" r="6.5" fill="#a63c32" stroke="#1a0808" stroke-width="2"/>`
  +`<path d="M${x-r} ${y-r*.55}q${r*.9} -${r*.95} ${r*1.9} -2" stroke="#e4effa" `
   +`stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`); }
