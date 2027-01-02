/* The Hollow Estate · js/village-weather.js
   The weather over the map village, another one every week: a calm night, thick snow, a hard wind or fog. One place says what it is;
   the snow in the air, chimney smoke, the camps' flag, the mist and the sound of the wind all follow it. Looks and sound only.
   A flake is never a layer of its own: a handful of them is one small picture that moves (docs/PERFORMANCE.md).
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** n: handfuls of flakes in the air; secs: how long one takes to cross; side: how far it is carried for each step down;
 *  smoke: [to the side, up (cells), seconds]; flag: seconds of a flap; mist: how thick; beds: the wind you hear (AIR);
 *  dim: the light under those clouds ('r,g,b,a'), without it white snow cannot be seen over white ground. */
const VWEATHER={
 calm:{n:7,secs:[15,22],side:.08,smoke:[.12,-1.1,6.6],flag:4.2,mist:.7,beds:{wind:.14},dim:'0,0,0,0'},
 snow:{n:46,secs:[8,13],side:.22,smoke:[.3,-.95,5.4],flag:2.8,mist:1.1,beds:{wind:.28},dim:'22,34,58,.3'},
 wind:{n:56,secs:[3.2,5],side:1.9,smoke:[1.3,-.34,2.9],flag:.85,mist:.6,beds:{wind:.75,storm:.2},
  dim:'18,28,48,.38'},
 fog:{n:3,secs:[18,26],side:.05,smoke:[.06,-.7,7.6],flag:5.5,mist:2,beds:{wind:.08},dim:'168,186,210,.2'}};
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
/** The snow in the air and, in fog, the banks that drift over the roofs. way: villageWindWay. */
function villageSnowHTML(kind,way,narrow){ const W=VWEATHER[kind],r=villageRng(villageHash('vsnow'+kind)),out=[],hard=W.side>1;
 const n=Math.round(W.n*(narrow?.6:1)),reach=W.side*110,turn=hard?way*Math.atan(1/W.side)*57.3:0;
 for(let i=0;i<n;i++){ const at=(i+r())/n,dur=W.secs[0]+r()*(W.secs[1]-W.secs[0]); // as many blown in from the side as it takes
  out.push(`<i style="left:calc(${(at*100).toFixed(1)}% + ${((at-(way>0?1:0))*reach).toFixed(0)}vh);background:${vFlakes(r,hard)};`
   +`--sx:${(way*reach).toFixed(0)}vh;--sr:${turn.toFixed(1)}deg;`
   +`animation-duration:${dur.toFixed(1)}s;animation-delay:-${(r()*dur).toFixed(1)}s"></i>`); }
 if(kind==='fog')for(let i=0;i<7;i++)out.push(`<b style="left:${(i%2?46:-18)+r()*16}%;top:${-20+i*15+r()*8}%;
  --mx:${(way*(10+r()*9)).toFixed(0)}%;`
   +`animation-duration:${(34+r()*20).toFixed(0)}s;animation-delay:-${(r()*50).toFixed(0)}s"></b>`);
 return out.join(''); }
/** Bring the village on screen to the weather of its week; the same as before: nothing is touched. */
function villageSky(vil){ const s=/** @type {HTMLElement} */(vil.querySelector('.vsnow')),kind=villageWeather(),way=villageWindWay();
 if(!s||s.dataset.sky===kind+way)return; s.dataset.sky=kind+way; const W=VWEATHER[kind],[x,y,secs]=W.smoke;
 for(const [k,v] of Object.entries({'--wx':way*x,'--wy':y,'--ws':secs+'s','--wf':W.flag+'s','--wd':way,'--mist':W.mist,
  '--sky':`rgba(${W.dim})`}))
  vil.style.setProperty(k,String(v));
 s.innerHTML=villageSnowHTML(kind,way,vil.classList.contains('vport')); }
