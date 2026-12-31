/* The Hollow Estate · js/village-fire.js
   The fire outside the Road Gate, where the heroes gather. It grows with the village (owner 2026-12-30): a few sticks in the snow, a
   ring of stones, a kettle on a tripod, the Village's walled hearth with its iron bar, the Town's great fire in an iron basket.
   The flames, embers, glow and smoke stay the same layers at every step; only what stands behind and before them changes.
   Purely cosmetic. Classic script (not a module): loaded before village-life.js, which seats the heroes round it. */
'use strict';
/** Per step: k size of the flames, y their foot, glow the pool of light (1 = as it always was). */
const VFIRE=[{k:.66,y:26,glow:.8},{k:1,y:25,glow:1},{k:.86,y:25.4,glow:1.06},{k:.96,y:21.6,glow:1.2},{k:1.26,y:17,glow:1.45}];
/** 0 sticks (the start), 1 ring of stones (4 buildings), 2 kettle (7), 3 hearth (Village), 4 great fire (Town). */
function villageFireStep(){ const s=villageStage(),n=villageBuilt().own; return s?s+2:n>=7?2:n>=4?1:0; }
/** One flame of three tongues, its foot at (x, y), as in vkFlame (js/village-craft.js). */
function vFlameSVG(x,y,w,h,col){ const p=(a,b)=>(x+w*a).toFixed(1)+' '+(y-h*b).toFixed(1);
 return `<path d="M${p(-.5,0)}Q${p(-.62,.34)} ${p(-.34,.62)}Q${p(-.3,.42)} ${p(-.14,.44)}Q${p(-.16,.76)} ${p(.1,1)}`
  +`Q${p(.06,.68)} ${p(.22,.5)}Q${p(.34,.56)} ${p(.36,.72)}Q${p(.66,.34)} ${p(.5,0)}Z" fill="${col}"/>`; }
/** A stroke with an ink edge: path, width, colour, and a thinner light on it. */
const vfBar=(d,w,col,lit='',ld=d)=>`<path d="${d}" stroke="#060a12" stroke-width="${w+1.5}" stroke-linecap="round" fill="none"/>`
 +`<path d="${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`
 +(lit?`<path d="${ld}" stroke="${lit}" stroke-width="${(w*.28).toFixed(2)}" stroke-linecap="round" fill="none"/>`:'');
const vfOval=(x,y,rx,ry,fill,w=0)=>
 `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${w?` stroke="#060a12" stroke-width="${w}"`:''}/>`;
const vfStone=(a,b,q,r,i)=>vfOval(a,b,q,r,i%2?'#33445a':'#53677f',.8)
 +`<ellipse cx="${(a-q*.22).toFixed(1)}" cy="${(b-r*.36).toFixed(1)}" rx="${(q*.6).toFixed(1)}" ry="${(r*.42).toFixed(1)}" `
 +`fill="${i%3?'#7f95ac':'#dfeaf6'}"/>`;
/** Crossed logs, their ends charred. */
const vfLogs=()=>vfBar('M8.6 22.6l22.6 3.2',2.9,'#46301e','#93704b','M9.4 22l12 1.7')
 +vfBar('M10 26.4l21-4.8',2.9,'#46301e','#93704b','M11 25.4l11-2.5');
/** The kettle, its bail hung at (20, y). */
const vfKettle=y=>vfBar(`M15.6 ${y+5.4}Q20 ${y-2.6} 24.4 ${y+5.4}`,.8,'#3a4859')
 +`<path d="M14.6 ${y+5}Q13.4 ${y+12.4} 20 ${y+12.6}Q26.6 ${y+12.4} 25.4 ${y+5}Z" fill="#1d2633" stroke="#060a12" stroke-width="1"/>`
 +`<path d="M16 ${y+6.4}Q15.6 ${y+10.4} 18 ${y+11.4}" stroke="#6d7f93" stroke-width=".9" fill="none" stroke-linecap="round"/>`
 +vfOval(20,y+5,5.6,1.5,'#3a4859',.8)
 +`<path d="M15.4 ${y+11}Q20 ${y+14.4} 24.6 ${y+11}" stroke="#e2571a" stroke-width=".9" fill="none" opacity=".75"/>`;
/** A round low wall seen from a little above: rows of stones on its front, n in a row; (rx, ry) its rim at height y, h high. */
function vfWall(y,rx,ry,h,n){ const l=20-rx,R=20+rx;
 let o=`<path d="M${l} ${y}V${y+h}Q20 ${y+h+ry*2} ${R} ${y+h}V${y}Q20 ${y+ry*2} ${l} ${y}Z" `
  +'fill="#151d28" stroke="#060a12" stroke-width="1.2"/>';
 for(let k=0;k<2;k++)for(let i=0;i<n;i++){ const t=(i+.5+(k?.25:-.25))/n*2-1; if(Math.abs(t)>1.02)continue;
  const x=20+rx*t*.97,q=rx/n*(1.02-.34*t*t),yy=y+ry*Math.sqrt(Math.max(0,1-t*t))*1.02+h*(k?.76:.27);
  o+=`<rect x="${(x-q).toFixed(1)}" y="${(yy-h*.22).toFixed(1)}" width="${(q*2-.5).toFixed(1)}" height="${(h*.45).toFixed(1)}" rx="1" `
   +`fill="${['#53677f','#42546b','#5d7189'][(i*2+k)%3]}"/>`
   +`<path d="M${(x-q+.8).toFixed(1)} ${(yy-h*.15).toFixed(1)}h${(q*1.1).toFixed(1)}" `
   +'stroke="#8fa4ba" stroke-width=".6" stroke-linecap="round"/>'; }
 return o; }
/** The snowy rim of the wall in front of the fire, melted in the middle. */
const vfRim=(y,rx,ry)=>[[-1,-.42],[.46,1]].map(([a,b])=>{
 const P=(t,k=1)=>`${(20+rx*t).toFixed(1)} ${(y+ry*Math.sqrt(1-t*t)*k).toFixed(1)}`;
 return `<path d="M${P(a)}Q${P((a+b)/2,1.1)} ${P(b)}" stroke="#dfeaf6" stroke-width="2" stroke-linecap="round" fill="none"/>`; }).join('');
/** What stands behind the flames and what before them, per step. */
function vFireBuilt(n){ const W='#46301e',L='#93704b',I='#1d2633',M='#6d7f93';
 const ring=[[7.6,23.6,2.5],[9.4,20.4,2],[11,27.2,2.6],[16.2,28.7,2.4],[21.8,29,2.7],[27.4,27.8,2.3],[31.6,24.8,2.6],[30.4,21,2]]
  .map(([a,b,q],i)=>vfStone(a,b,q,+(q*.72).toFixed(2),i)).join('');
 const hole=(y,rx,ry)=>vfOval(20,y,rx,ry,'#33445a',1.2)+vfOval(20,y+.4,rx-2.4,ry-1.2,'#1a0f0c')+vfOval(20,y+.9,rx-4.4,ry-2,'#a83c12');
 if(!n)return [vfBar('M12.4 25.4l14.6 2.4',1.7,W,L)+vfBar('M13 28l13.6-4.4',1.7,W,L)+vfBar('M18.4 23.4l3.6 5.6',1.6,W,L),
  vfBar('M29.6 28.4l5.4 1.4',1.5,W,L)+vfBar('M30.4 30l5-1.8',1.4,W,L)];
 if(n===1)return [vfLogs(),ring];
 if(n===2)return [vfLogs()+vfBar('M20 -4.6L25.2 21',1.5,W,L),
  ring+vfBar('M19.4 -5.6L6.4 28.4',1.7,W,L)+vfBar('M20.8 -5.6L34 28',1.7,W,L)+vfBar('M20 -2.6V4',.7,I)+vfKettle(3)
  +'<path d="M17.8 -3.2h4.4" stroke="#c9ab7c" stroke-width="1.5" stroke-linecap="round"/>'];
 if(n===3)return [hole(20,14,4.8),vfWall(20,14,4.8,7.4,6)+vfRim(20,14,4.8)
  +vfBar('M4.6 27V.4',1.6,I,M)+vfBar('M35.4 27V.4',1.6,I,M)+vfBar('M3.4 1.2H36.6',1.5,I,M,'M4 .8H36')+vfKettle(1.6)];
 const T=[-1,-.52,0,.52,1],top=w=>`<ellipse cx="20" cy="6.2" rx="11" ry="2.8" fill="none" ${w}/>`;
 const rib=(t,w=1.3)=>vfBar(`M${(20+7*t).toFixed(1)} 20Q${(20+11.6*t).toFixed(1)} 14 ${(20+11*t).toFixed(1)} 5.4`,w,I,M);
 return [hole(22,12.4,4.2)+top('stroke="#060a12" stroke-width="2.4"')+top('stroke="#1d2633" stroke-width="1.2"')
   +rib(-.45,1)+rib(.45,1),
  vfWall(22,12.4,4.2,8.4,5)+vfRim(22,12.4,4.2)+T.map(t=>rib(t)).join('')
  +vfBar('M9 6.2Q20 11.8 31 6.2',1.5,I,M,'M10 6.4Q16 9 20 9')+vfBar('M11.4 15.6Q20 20 28.6 15.6',1.3,I,M)
  +T.map(t=>`<path d="M${(19+11*t).toFixed(1)} ${(6.4+2.4*(1-t*t)).toFixed(1)}l1 -4.4l1 4.4z" `
   +'fill="#3a4859" stroke="#060a12" stroke-width=".7"/>').join('')]; }
/** The fire's picture: what is built, flickering flames, embers, a warm pool of light and a thread of smoke. */
function villageFireHTML(geo){ const cs=geo.cs,[x,y]=vPt(geo,V_FIRE[0],V_FIRE[1]),n=villageFireStep();
 const {k,y:f,glow}=VFIRE[n],[back,front]=vFireBuilt(n),fl=(dx,dy,w,h,col)=>vFlameSVG(20+dx,f+dy,w*k,h*k,col);
 const box='viewBox="0 0 40 30"',at=`style="transform-origin:50.7% ${(f/.3).toFixed(1)}%"`;
 return `<i class="vgfire${villageMood().joy>1?' feast':''}" data-step="${n}" aria-hidden="true"`
  +` style="left:${(x*cs).toFixed(1)}px;top:${(y*cs).toFixed(1)}px;--fk:${glow};`
  +`z-index:${11+Math.floor(y-VMARGIN)}"><i class="vgfire-glow"></i><svg ${box}>`
  +`<ellipse cx="20" cy="${n>2?28.4:24.5}" rx="${n>2?17:13}" ry="${n>2?5:4.2}" fill="rgba(8,12,20,.42)"/>${back}</svg>`
  // each flame and ember is a layer of its own: they flicker without a repaint
  +`<svg class="vgf-fl" ${at} ${box}>${fl(0,0,13,20.5,'#c9481a')}${fl(-.2,.1,10.6,16.6,'#f07f22')}</svg>`
  +`<svg class="vgf-fl vgf-fl2" ${at} ${box}>${fl(.2,.2,7.6,12,'#ffb43e')}${fl(.2,.3,4.4,7,'#fff0b4')}</svg>`
  +`<i class="vgf-em"></i><i class="vgf-em vgf-em2"></i><svg ${box}>${front}</svg>`
  +(n===2||n===3?`<svg class="vtool" data-tool="fire0" ${box}>${vfBar(`M20.6 ${n===2?8:6.6}L28 ${n===2?-3:-4.4}`,1,'#7a5836')}</svg>`:'')
  +'<i class="vsmoke vgf-smoke"></i></i>'; }
