/* The Hollow Estate · js/village-toil.js
   People at work in the map village (owner 2026-12-31: "more alive"): masons at the scaffolds of the wall, a man at the stakes of the
   Hamlet, somebody at the woodpile, at the kettle over the fire, with a broom in the lane, children at the snowman. Nobody is added:
   they are some of the people who are out anyway (js/village-doings.js), at things that already stand there.
   The arm with its tool is a layer of its own over the body, turned about the shoulder (css/village.css, .vtoil-arm): no repaint.
   Purely cosmetic. Classic script (not a module): loaded before village-doings.js. */
'use strict';
/** A line with its ink edge along the path d, w wide. */
const vtLine=(d,w,col)=>`<path d="${d}" fill="none" stroke="${VF_INK}" stroke-width="${w+1.5}" stroke-linecap="round"/>`
 +`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
const vtRod=(a,b,x,y,w=1.7)=>vtLine(`M${a} ${b}L${x} ${y}`,w,'#7a5836');
/** The far arm, reaching to (x, y) behind the near one. */
const vtFar=(c,s,x,y)=>vtLine(`M20.4 20.2Q${(20+x)/2} ${(21+y)/2+1.6} ${x} ${y}`,2.6,vfShade(c,.66))
 +`<circle cx="${x}" cy="${y}" r="1.5" fill="${vfShade(s,.85)}" ${vfInk(.8)}/>`;
const vtBroom=(a,b,x,y)=>{ const l=Math.hypot(x-a,y-b),u=(x-a)/l,v=(y-b)/l;
 const p=(f,s)=>`${(x+u*f-v*s).toFixed(1)} ${(y+v*f+u*s).toFixed(1)}`;
 return vtRod(a,b,x,y,1.5)+`<path d="M${p(-1,-1.4)}L${p(7,-3.6)}L${p(7.6,3.4)}L${p(-1,1.4)}Z" fill="#a8854e" ${vfInk(.9)}/>`
  +`<path d="M${p(1,0)}L${p(6.6,0)}M${p(1,-.8)}L${p(6.4,-2)}M${p(1,.8)}L${p(6.6,2)}" stroke="#6b4f2a" stroke-width=".7"/>`; };
/** The head of a hammer, w x h, turned round (x, y). */
const vtHead=(x,y,w,h,turn,col)=>`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="1" transform="rotate(${turn} ${x} ${y})" `
 +`fill="${col}" ${vfInk(.95)}/>`;
const vtAxe=`<path d="M36.4 35.6L41.4 39.4L39 45.4Q35 44.6 33.6 40.4Z" fill="#a9b4c2" ${vfInk(1)}/>`
 +'<path d="M34 40.8Q35.4 44 38.6 44.9" stroke="#eaf1f9" stroke-width=".9" fill="none"/>';
/** A mason: leather apron, felt cap, the hammer in the hand. Out only while there is work (VWALK_KINDS: w 0). */
VF_KIND.mason=(c,v,s,o)=>vfFig({backArm:vfBackArm(c,s),legs:vfLegs('#3a3228','#1e1611'),
 cloak:vfCoat(c,{belt:'#3a2a1c'})+`<path d="M13.4 20.6L22.6 20.6L24.6 41.4Q18.6 43.6 12.4 41.4Z" fill="#7b5b3c" ${vfInk(1)}/>`
  +'<path d="M12.8 29.4h10.8" stroke="#3a2a1c" stroke-width="1.3"/>'
  +'<path d="M15 32.4h6.4v4.6H15Z" fill="none" stroke="#4d3823" stroke-width=".9"/>',
 head:vfHead(s,'#5a3c28',v%4?'#6b5038':'')
  +`<path d="M10.8 9.8C10.6 5.4 14 3.2 17.8 3.4C21.6 3.6 23.6 6 23.6 9.6Z" fill="#8c8578" ${vfInk(1)}/>`
  +'<path d="M10.8 9.8h12.8" stroke="#5e584e" stroke-width="1.8" stroke-linecap="round"/>',
 arm:vtRod(25.4,29.6,25,39)+vtHead(25.1,39.9,7,3.8,0,'#8b95a3')+vfArm(c,s,[25.4,30.4]),...o});
/** Per work: `walk` what is carried there and away (parts of the figure instead of its own), `far` what the other hand holds (it does
 *  not move), `arm` the near arm with its tool in the pose of the blow, fx the place of chips or snow (% of the figure). */
const VTOIL={
 mason:{fx:[92,52],far:(c,s)=>vtFar(c,s,29.6,27.6)+vtLine('M29 27.6h5',1.2,'#aeb9c6'), // the chisel
  arm:(c,s)=>vtRod(26.4,25,31.8,15.8)+vtHead(32.1,14.6,7.4,4,30,'#8b95a3')+vfArm(c,s,[26.4,24.6])},
 stake:{far:(c,s)=>vtFar(c,s,30,24.6),arm:(c,s)=>vtRod(25.6,22,34.6,11.4)+vtHead(34.9,9,8.6,6.4,40,'#8a6a44')+vfArm(c,s,[26,21.6])},
 chop:{fx:[104,76],far:()=>'',arm:(c,s)=>vtFar(c,s,29.6,31.6)+vtRod(24.4,28.8,38.6,39.4,1.9)+vtAxe+vfArm(c,s,[26.6,30.4])},
 stir:{far:(c,s)=>vtFar(c,s,25.6,31.4),arm:(c,s)=>vtRod(26.2,12.6,41,25.4,1.3)+vfArm(c,s,[30,16.4])},
 sweep:{fx:[100,95],walk:()=>({front:vtBroom(27,33,18.4,4.6),back:''}),far:()=>'',
  arm:(c,s)=>vtFar(c,s,28.6,31)+vtBroom(22.6,16.4,33.4,43.6)+vfArm(c,s,[25.4,24.4])},
 play:{fx:[92,48],far:(c,s)=>vtFar(c,s,28.4,29),arm:(c,s)=>vfArm(c,s,[28,24.4])}};
/** Somebody for work k: the same person carries the tool there (`svg`), works with it (`toil`) and takes it along. `even`: the variant
 *  of the figure that has nothing else in its hands. */
function vToilWho(k,who,kneel=false){ const T=VTOIL[k],K=VF_KIND[who.kind],v=who.v&~1,s=VF_SKIN[v%VF_SKIN.length];
 const box='viewBox="0 0 38 56" aria-hidden="true"',c=who.kind==='monk'?'#3c2c20':who.c,own=T.walk?T.walk():null;
 const body=vfAlive(`<svg ${box}>${K(who.c,v,s,{arm:'',front:'',mid:'',backArm:'',back:T.far(c,s)})}</svg>`);
 const arm=kneel?`<g transform="translate(1.5 9) rotate(7 17 44)">${T.arm(c,s)}</g>`:T.arm(c,s);
 return {...who,v,svg:own?vfAlive(`<svg ${box}>${K(who.c,v,s,own)}</svg>`):villageWalkerSVG(who.kind,who.c,v),
  toil:(kneel?villageKneelSVG(body):body)+`<svg class="vtoil-arm${kneel?' low':''}" ${box}>${arm}</svg>`
   +(T.fx?`<i class="vtoil-fx" style="left:${T.fx[0]}%;top:${T.fx[1]+(kneel?14:0)}%"></i>`:'')}; }

/* ---- Where there is work ---- */
/** The things of the ground that are named so: static ones by kind, those of the week by name and phase. */
const vtProps=k=>_vTer.items.filter(d=>d.t==='prop'&&d.k===k);
const vtWeek=(n,...p)=>_vTer.items.filter(d=>d.t==='week'&&d.n===n&&p.includes(d.p));
/** A spot dx, dy from a thing at (x, y), if there is a way to it: over the snow round the houses (`via`) to a lane (`cell`). */
function vtBy(P,key,x,y,dx,dy,face,more={}){ const at=[x+dx,y+dy],cx=Math.floor(x-VMARGIN),cy=Math.floor(y-VMARGIN),k=cx+','+cy;
 const free=(a,b)=>a>=0&&b>=0&&a<VGRID&&b<VGRID&&!P.occ.has(a+','+b);
 if(!free(cx,cy)||P.occ.has(Math.floor(at[0]-VMARGIN)+','+Math.floor(at[1]-VMARGIN)))return [];
 const way=vLaneTo([{x:cx,y:cy,c:0,k}],P.cells,free,P.occ);
 return way&&way.length<9?[{key,at,face,cell:way[way.length-1],via:way.slice(1,-1),...more}]:[]; }
/** The scaffolds of the wall (one mason up on the planks, one on his knees at the stones), the stakes set last, a broken cart. */
function vtMason(P,geo){ const sites=_vTer.all.filter(d=>d.t==='wall'&&d.works);
 const p=geo.portrait,high=p?.225:.19;
 return [...sites.flatMap(({x,y},i)=>[{key:'mason'+i,at:[x+.24,y+.03],up:[x-.06,y-high],face:p&&!i?-1:1,wall:true},
   {key:'stones'+i,at:[x-.5,y+.05],face:1,wall:true,kneel:true}]),
  ...vtWeek('cart',1).flatMap(d=>vtBy(P,'wright',d.x,d.y,-.5,.05,1,{kneel:true}))]; }
/** The stakes nearest to the end of the row; sideways those below the gate stand behind its plate. */
function vtStake(){ const d=_vTer.all.filter(o=>o.stakes&&(o.p||!o.s||o.d0>1)).pop(); if(!d)return [];
 const [x,y]=vWallAt(d.p,d.s,(d.d0+d.d1)/2); return [{key:'stake',at:d.p?[x-.2,y+.17]:[x-.3,y+.12],face:1,wall:true}]; }
/** In the lane, a step from its middle, where no house stands above (its plate hangs there) and no door opens. */
function vtSweep(P){ const out=[]; for(const c of P.chains)for(const k of c.slice(2,-1)){ const [x,y]=k.split(',').map(Number);
  if(P.doors.includes(k)||P.occ.has(x+','+(y-1))||P.occ.has(x+','+(y-2)))continue; const [a,b]=vDoCell(k);
  out.push({key:'sweep'+k,at:[a-.12,b+.08],face:1,cell:k}); }
 return out; }
const VTOIL_SPOTS={mason:vtMason,stake:vtStake,sweep:vtSweep,
 chop:P=>[...vtProps(1).flatMap((d,i)=>vtBy(P,'chop'+i,d.x,d.y,.25+d.s*.56,.03,-1)),
  ...vtWeek('fallen',1).flatMap(d=>vtBy(P,'fell',d.x,d.y,-.2,.12,1))],
 stir:(P,geo)=>{ const n=villageFireStep(),[x,y]=vPt(geo,V_FIRE[0],V_FIRE[1]);
  return n<2||n>3||_vAtFire.size||villageMood().joy>1||_vDoAt.has('fire0')?[]:[{key:'fire0',at:[x-.3,y+.05],face:1,fire:true,over:2}]; },
 play:P=>[...vtWeek('snowman',1,2).map(d=>({...d,g:.27})),...vtWeek('fort',1).map(d=>({...d,g:.6}))].flatMap(d=>[-1,1].flatMap(s=>
  vtBy(P,'play'+s,d.x,d.y,d.g*s,.05,-s)))};
/** From work at the wall to every door: outside through the gate, inside along the wall to the lanes that begin there. */
function vtWallWays(geo,P,at){ const gate=vWallSide(geo,at)>0?[vPt(geo,V_U0+.2,VMID)]:[];
 return P.chains.map(c=>vSmoothLine([at,...gate,vPt(geo,VE-.1,VMID),...[...c].reverse().map(vDoCell)])); }
/** Up the ladder to the planks, or down again. */
function vToilClimb(el,cs,S,down){ const [gx,gy]=S.at,[x,y]=S.up,px=n=>(n*cs).toFixed(1)+'px';
 const p=[[gx,gy],[gx-.09,y],[x,y]].map(q=>({transform:`translate(${px(q[0])},${px(q[1])})`}));
 const a=el.animate(down?p.reverse():p,{duration:1500,fill:down?'forwards':'none'}); _vWalks.add(a); el.classList.add('vclimb');
 a.onfinish=()=>{ _vWalks.delete(a); if(!down)el.classList.remove('vclimb'); }; }
