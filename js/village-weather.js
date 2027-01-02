/* The Hollow Estate · js/village-weather.js
   The weather over the map village, another one every week: a calm night, thick snow, a hard wind or fog. One place says what it is;
   the snow in the air, chimney smoke, the camps' flag, the mist and the sound of the wind all follow it. Looks and sound only.
   A flake is never a layer of its own: a handful of them is one small picture that moves (docs/PERFORMANCE.md).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** n: handfuls of flakes in the air; secs: how long one takes to cross; side: how far it is carried for each step down;
 *  smoke: [to the side, up (cells), seconds]; flag: seconds of a flap; mist: how thick; beds: the wind you hear (AIR);
 *  halo: how wide the light of a lamp spreads; flick: how long its flicker takes (1 = as always); lean: how far flames lie (degrees).
 *  What that weather does to the ground, the trees and the houses: VSKYLAND (village-weather-land.js). */
const VWEATHER={
 calm:{n:7,secs:[15,22],side:.08,smoke:[.12,-1.1,6.6],flag:4.2,mist:.7,beds:{wind:.14},halo:1,flick:1.15,lean:0},
 snow:{n:30,secs:[9,14],side:.18,smoke:[.3,-.95,5.4],flag:2.8,mist:.9,beds:{wind:.28},halo:1.15,flick:1,lean:3},
 wind:{n:12,secs:[3.4,5],side:1.9,smoke:[1.3,-.34,2.9],flag:.85,mist:.4,beds:{wind:.75,storm:.2},halo:.85,flick:.42,lean:24},
 fog:{n:0,secs:[18,26],side:.05,smoke:[.06,-.7,7.6],flag:5.5,mist:1.9,beds:{wind:.08},halo:2.1,flick:1.5,lean:0}};
/** Dev: show this one; '' = by the calendar. */
let _vSkyForce='';
/** The weather of week w. The first week is calm; then every four weeks bring all four, in an order of their own, never one twice
 *  running. */
function villageWeather(w=G.week){ if(VWEATHER[_vSkyForce])return _vSkyForce; if(w<2)return 'calm';
 const kinds=Object.keys(VWEATHER),round=Math.floor((w-2)/4),deal=vWeekDeal(kinds,'sky',round);
 if(deal[0]===(round?vWeekDeal(kinds,'sky',round-1).pop():'calm'))deal.splice(0,2,deal[1],deal[0]); // never the last: see above
 return deal[(w-2)%4]; }
/** Which way it blows that week: 1 to the right, -1 to the left. */
const villageWindWay=(w=G.week)=>villageHash('way'+w+(G.salt||0))%2?1:-1;
/** What the village adds to its own air: the wind of the week. */
const villageBeds=()=>VWEATHER[villageWeather()].beds;
/** One handful of flakes, as the background of its box: soft dots, in a hard wind drawn out to streaks. */
function vFlakes(r,streak){ return Array.from({length:7},()=>{ const s=1.3+r()*2.3,a=(.6+r()*.4).toFixed(2);
 const x=(12+r()*76).toFixed(0),y=(4+r()*92).toFixed(0),size=streak?[9+r()*11,s*.5]:[s,s];
 return `radial-gradient(${size.map(v=>v.toFixed(2)+'px').join(' ')} at ${x}% ${y}%,`
  +`rgba(244,249,255,${a}) 42%,rgba(214,230,250,0))`; }).join(); }
/** The snow in the air. way: villageWindWay. */
function villageSnowHTML(kind,way,narrow){ const W=VWEATHER[kind],r=villageRng(villageHash('vsnow'+kind)),out=[],hard=W.side>1;
 const n=Math.round(W.n*(narrow?.6:1)),reach=W.side*110,turn=hard?way*Math.atan(1/W.side)*57.3:0;
 for(let i=0;i<n;i++){ const at=(i+r())/n,dur=W.secs[0]+r()*(W.secs[1]-W.secs[0]); // as many blown in from the side as it takes
  out.push(`<i style="left:calc(${(at*100).toFixed(1)}% + ${((at-(way>0?1:0))*reach).toFixed(0)}vh);background:${vFlakes(r,hard)};`
   +`--sx:${(way*reach).toFixed(0)}vh;--sr:${turn.toFixed(1)}deg;`
   +`animation-duration:${dur.toFixed(1)}s;animation-delay:-${(r()*dur).toFixed(1)}s"></i>`); }
 return out.join(''); }
/** In fog: banks that creep through the village itself, some of them before the houses. They belong to the map and go along with it. */
function villageFogHTML(geo){ if(villageWeather()!=='fog')return ''; const cs=geo.cs,way=villageWindWay(),out=[];
 for(let i=0;i<9;i++){ const r=villageRng(villageHash('bank'+i)),x=VMARGIN+VGRID*(i%3+.2+r()*.6)/3,y=VMARGIN+VGRID*((i/3|0)+.35+r()*.5)/3;
  const w=3.4+r()*2.4,h=.8+r()*.7;
  out.push(`<i class="vmist${i%3===1?' vnear':''}" style="left:${(x*cs).toFixed(0)}px;top:${(y*cs).toFixed(0)}px;`
   +`width:${(w*cs).toFixed(0)}px;height:${(h*cs).toFixed(0)}px;--a:${(.2+r()*.12).toFixed(2)};`
   +`--mx:${(way*(.9+r())*cs).toFixed(0)}px;--my:0px;`
   +`animation-duration:${(26+r()*18).toFixed(0)}s;animation-delay:-${(r()*40).toFixed(0)}s"></i>`); }
 return out.join(''); }
/** Bring the village on screen to the weather of its week; the same as before: nothing is touched. */
function villageSky(vil){ const s=/** @type {HTMLElement} */(vil.querySelector('.vsnow')),kind=villageWeather(),way=villageWindWay();
 if(!s||s.dataset.sky===kind+way)return; s.dataset.sky=kind+way; const W=VWEATHER[kind],[x,y,secs]=W.smoke;
 for(const k in VWEATHER)vil.classList.toggle('sky-'+k,k===kind);
 for(const [k,v] of Object.entries({'--wx':way*x,'--wy':y,'--ws':secs+'s','--wf':W.flag+'s','--wd':way,'--mist':W.mist,
  '--halo':W.halo,'--wq':W.flick,'--lean':-way*W.lean+'deg'}))vil.style.setProperty(k,String(v));
 s.innerHTML=villageSnowHTML(kind,way,vil.classList.contains('vport')); }
