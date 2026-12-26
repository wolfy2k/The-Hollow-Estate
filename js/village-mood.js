/* The Hollow Estate · js/village-mood.js
   How the map village takes your last expedition, until the next week: after a good one people wait at the gate for the party and
   the Tavern is loud; for a beaten boss a great fire burns by the gate with a crowd around it; after a death somebody mourns at the
   fresh cross, fewer people are out and nobody cheers. Read from the graveyard and G.homecoming (set in expedition-finish.js).
   Purely cosmetic (no game RNG). Classic script (not a module): loaded after village-doings.js. */
'use strict';
/** joy: 0, 1 = came home well, 2 = a boss is beaten. grief: how many fell on the last expedition. fled: it turned back or was
 *  lost. ash: the great fire burned last week. */
function villageMood(){ const h=G.homecoming,now=!!h&&h.week===G.week,grief=G.graveyard.filter(d=>d.week===G.week-1).length;
 return {joy:now&&h.boss?2:now&&h.won&&!grief?1:0,grief,fled:now&&!h.won,ash:!!h&&(now?!!h.ash:h.boss&&h.week===G.week-1)}; }
/** The mood as part of what a render compares (vLifeKey). */
const villageMoodKey=()=>{ const m=villageMood(); return m.joy+'/'+m.grief; };

/* ---- At the gate ---- */
/** Where they wait for the party: [cells past the gate, across the road], on the side away from the fire
 *  (upright: below the gate's plate). */
const VGREET=[[.75,.52],[1.3,.62],[.3,.68],[1.8,.56],[1.05,.98]],VGREET_UP=[[1.4,.5],[1.85,.6],[1.4,.92],[2.25,.52],[1.9,1.02]];
/** The party comes up the road: people step out of the gate to meet it, cheer (or, when somebody is missing, only stand there),
 *  and go home once everybody is at the fire (`last` ms from now). Once per expedition. */
function villageGreet(geo,gen,P,last){ const m=villageMood(),H=G.homecoming; if(!H||H.week!==G.week||H.met)return;
 const n=m.joy>1?5:m.joy?3:m.grief?2:0; if(!n)return; H.met=true; save();
 const kinds=['wife','elder','child','woodman','traveller'],fx=vPt(geo,V_FIRE[0],V_FIRE[1])[0];
 for(let i=0;i<n;i++){ const [u,v]=(geo.portrait?VGREET_UP:VGREET)[i],at=vPt(geo,V_U0+u,VMID+vRoadWave(V_U0+u)+v),who=vDoWho([kinds[i]]);
  const gate=[vPt(geo,V_U0+.2,VMID+.1),vPt(geo,VE-.1,VMID)],c=P.chains[FRI(0,P.chains.length-1)];
  const way=[...gate].reverse().concat([at]),d0=i*650+FR(0,250),walk=villageArc(way).pop()/who.sp*1000+d0;
  vDoRun(geo,gen,who,{k:m.grief?'bow':'cheer',key:'greet'+i,at,face:geo.portrait||at[0]>fx+.6?-1:1,
   ms:Math.max(5000,last+2200+i*700-walk),
   way,out:vSmoothLine([at,...gate,...[...c].reverse().map(vDoCell)])},false,d0); } }

/* ---- A beaten boss ---- */
/** The crowd around the great fire (cells from it), behind it and at its sides so that the party has its places in front. */
const VFEAST=[[-1.12,.02],[-.86,-.42],[-.34,-.62],[.3,-.64],[.84,-.44],[1.14,-.02]];
/** Upright the gate's plate is above the fire and the road beside it, so they stand on the forest side. */
const VFEAST_UP=[[-1.12,.02],[-.86,-.42],[-.38,-.62],[.04,-.64],[-1,.5],[-.6,.9]];
function villageFeastHTML(geo){ if(UI.vBuild||villageMood().joy<2||!Object.keys(villageHouses()).length)return '';
 const r=villageRng(villageHash('feast'+G.week)),[fx,fy]=vPt(geo,V_FIRE[0],V_FIRE[1]);
 const kinds=['woodman','wife','child','elder','traveller','wife'];
 return (geo.portrait?VFEAST_UP:VFEAST).map(([x,y],i)=>{ const K=VWALK_KINDS.find(k=>k.k===kinds[i]);
  const c=VWALK_CLOAKS[(r()*VWALK_CLOAKS.length)|0];
  const who={kind:K.k,sz:K.sz,c,v:(r()*6)|0};
  return vDoHTML(geo.cs,who,[fx+x,fy+y],x<0?1:-1,i%3===2?'chat':'cheer',' vfeast'); }).join(''); }

/* ---- A death ---- */
/** At the fresh cross (inside the graveyard's art, js/village-folk.js): one on their knees, one standing by with a candle. */
function villageMournersHTML(){ if(!villageMood().grief)return ''; const c=VWALK_CLOAKS[G.week%VWALK_CLOAKS.length];
 return `<i class="vrecruit vmourn" style="left:42%;top:66%;--wk:.86">${villageKneelSVG(villageWalkerSVG('wife',c,0))}</i>`
  +`<i class="vrecruit vmourn" style="left:33.5%;top:60%;--wk:.86">${villageWalkerSVG('monk',c,1)}</i>`; }

/** What is heard: the Tavern above all after a good expedition; after a death it is silent and the Abbey sings. */
function villageMoodSounds(near){ const m=villageMood(),out=[];
 for(const o of near){
  if(m.grief&&!m.joy){ if(o.id!=='tavern'&&o.id!=='smith')out.push(o); if(o.id==='abbey')out.push(o,o); continue; }
  out.push(o); if(m.joy&&o.id==='tavern'){ const loud={id:o.id,v:Math.min(1.5,o.v*1.6)};
   out.push(loud,loud,loud); } }
 return out; }
