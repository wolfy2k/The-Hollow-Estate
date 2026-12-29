/* The Hollow Estate · js/scene-interior-decor.js
   Furniture of the estate rooms: what hangs where between the doors (intPlan), windows, stairs, portraits, sconces, hearth,
   the collapsed passage of a dead end, wreckage on the floor, and the pillars nearest the camera.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Fill the wall between the doors: [{kind,x,w,seed}] in wall px (0 = left corner). */
function intPlan(g,look,seed,doors,deadEnd){ const W=g.xR-g.xL,Q=INT_ROOMS[look],rock=!!INT_PAL[look].rock,out=[];
 const pier=rock?'post':'pier';
 const busy=doors.map(d=>[d.x-g.xL-d.w/2-16,d.x-g.xL+d.w/2+16]);
 if(deadEnd){ const w=PORTRAIT?W*.4:clamp(VW*.16,90,240),x=W*(PORTRAIT?.72:.76);
 out.push({kind:rock?'cavein':'ruin',x,w});
  busy.push([x-w*.66,x+w*.66]); }
 if(look==='hall'&&!PORTRAIT)out.push({kind:'stairs',x:W*.26,w:W*.4,last:1});
 if(look==='wheel'){ const r=Math.min(g.U*.4,W*.3),x=r*1.5; out.push({kind:'wheelslot',x,w:r*2}); busy.push([x-r*1.4,x+r*1.4]); }
 busy.sort((a,b)=>a[0]-b[0]); /** @type {number[][]} */ const free=[]; let c=8;
 busy.forEach(([a,b])=>{ if(a>c)free.push([c,a]); c=Math.max(c,b); }); if(W-8>c)free.push([c,W-8]);
 const big=clamp(g.U*.36,54,170); let n=0;
 for(const [a,b] of free){ const cells=Math.max(1,Math.round((b-a)/(big*1.25))),cw=(b-a)/cells;
  for(let i=0;i<cells;i++,n++){ const x=a+cw*(i+.5); if(cw<big*.42)continue;
   if(cw<big*.85){ out.push({kind:Q.small[cw>big*.6?n%Q.small.length:0],x,w:Math.min(cw*.7,big*.5),n}); continue; }
   const kind=Q.wall[n%Q.wall.length]; // a phone's hearth would hide behind the object
   out.push({kind:PORTRAIT&&kind==='hearth'?'portrait':kind,big:1,x,w:Math.min(big,cw*.78),n});
   if(i<cells-1&&Q.lit)out.push({kind:rock?'lamp':'sconce',x:a+cw*(i+1),w:20,n}); } }
 if(Q.guest)prisonGuestSlot(out,W);
 busy.forEach(([a,b],i)=>{ if(a>30&&(!i||a-busy[i-1][1]>20))out.push({kind:pier,x:a-2,w:20});
  if(b<W-30)out.push({kind:pier,x:b+2,w:20}); });
 out.sort((a,b)=>(a.last||0)-(b.last||0)); // the stair stands in front of what hangs on the wall
 return out.map(it=>({...it,seed:seed+(it.n||0)*13})); }
function intItem(q,g,look,it,out){
 const f={window:intWindow,portrait:intPortrait,sconce:intSconce,stairs:intStairs,ruin:intRuin,pier:intPier,
  ...INT_PIECES(),...MINE_PIECES(),...PRISON_PIECES()}[it.kind];
 q.save(); f(q,g,it,out,INT_PAL[look]); q.restore(); }
/** Fill and ink the current path. */
function intInk(q,fill,lw=1.6){ q.fillStyle=fill; q.fill(); q.strokeStyle=INT_INK; q.lineWidth=lw; q.stroke(); }
function intPoly(q,pts){ q.beginPath(); pts.forEach(([a,b],i)=>i?q.lineTo(a,b):q.moveTo(a,b)); q.closePath(); }

/* ---- windows ---- */
/** Tall lancet window: cut through the wall, leaded, snow on the sill, curtains in rags. */
function intWindow(q,g,it,out,pal){ const top=g.top-g.T+g.U*.13,bot=g.J-g.T-g.U*.3,w=it.w*.66,h=bot-top,x=it.x,hw=w/2;
 for(const e of [18,12]){ doorArch(q,x,hw+e,top-e-3,bot+4); q.fillStyle='rgba(2,4,8,.3)'; q.fill(); }
 q.globalCompositeOperation='destination-out'; doorArch(q,x,hw,top,bot); q.fillStyle='#000'; q.fill();
  q.globalCompositeOperation='source-over';
 out.wins.push({x:g.xL+x-hw,y:g.T+top,w,h}); intGlass(q,x,top,bot,w,h); windowStone(q,x,bot,w,h,[96,108,128]);
 if(pal.cloth)windowCloth(q,x,top-h*.09,hw,h,it.seed,pal.cloth); }
/** Frosted panes (transparent: the night shows through). */
function intGlass(q,x,top,bot,w,h){ const hw=w/2; q.save(); doorArch(q,x,hw,top,bot); q.clip();
 intFade(q,x-hw,top,w,h,x-hw,top,x+hw,bot,[[0,'rgba(180,210,240,.13)'],[1,'rgba(20,34,54,.3)']]);
 for(const s of [-1,1]){ const f=q.createRadialGradient(x+s*hw,bot,2,x+s*hw,bot,w*.7);
  f.addColorStop(0,'rgba(220,236,250,.6)'); f.addColorStop(1,'rgba(220,236,250,0)'); q.fillStyle=f; q.fillRect(x-hw,top,w,h); }
 q.restore(); }
/* ---- on the wall ---- */
/** Engaged stone column beside a doorway: plinth, drums, carved capital. */
function intPier(q,g,it,_out,pal){ const H=g.J-g.T,top=g.top-g.T+g.U*.05,w=clamp(g.U*.052,9,22); q.fillStyle='rgba(2,3,6,.4)';
 q.fillRect(it.x-w/2-4,top+10,w+11,H-top-10); roomPiece(q,'stone','pier',it.x,H+3,w/.226,(H-top)/3.89,pal.stone||[92,104,124]); }
/** A dark ancestor in a gilt frame, half lost in old varnish; some hang crooked, some are slashed. */
function intPortrait(q,g,it){ const w=it.w*.6,h=w*1.36,sd=it.seed,m=w*.11,iw=w-m*2,ih=h-m*2;
 q.translate(it.x,g.top-g.T+g.U*.17+h/2); q.rotate((extHash(sd)-.5)*.07);
 q.fillStyle='rgba(2,3,6,.55)'; q.fillRect(-w/2+4,-h/2+8,w+5,h+5);
 q.save(); q.beginPath(); q.rect(-iw/2,-ih/2,iw,ih); q.clip(); intSitter(q,iw,ih,sd); intTexture(q,-iw/2,-ih/2,iw,ih,.75);
 intFade(q,-iw/2,-ih/2,iw,ih,-iw/2,-ih/2,iw/2,ih/2,[[0,'rgba(190,205,225,.12)'],[.35,'rgba(190,205,225,0)'],[1,'rgba(4,4,6,.5)']]);
 if(extHash(sd*7)>.6){ q.lineWidth=2.2; q.strokeStyle='#040506'; q.beginPath();
  for(let i=0;i<3;i++){ q.moveTo(-iw*.3+i*iw*.14,-ih*.3); q.quadraticCurveTo(-iw*.1+i*iw*.14,0,-iw*.02+i*iw*.15,ih*.3); } q.stroke(); }
 q.restore(); roomPiece(q,'curios','frame',0,w*1.181,w/1.38,w/1.38,[150,132,108]); } // the gilt gone dull
/** The sitter: three-quarter head lit from one side, deep eye sockets, dark dress melting into the ground. */
function intSitter(q,iw,ih,sd){ const lady=extHash(sd*3)>.5,s=extHash(sd*5)>.5?1:-1,R0=iw*.155,hy=-ih*.12;
 const bg=q.createRadialGradient(s*iw*.12,-ih*.12,2,0,0,ih*.62); bg.addColorStop(0,'#33322a'); bg.addColorStop(.5,'#191a18');
  bg.addColorStop(1,'#08090b');
 q.fillStyle=bg; q.fillRect(-iw/2,-ih/2,iw,ih);
 q.fillStyle=lady?'#23131a':'#12151d'; 
 q.beginPath(); q.moveTo(-iw*.5,ih*.52); q.bezierCurveTo(-iw*.46,ih*.16,-iw*.2,ih*.13,-iw*.07,ih*.06);
 q.lineTo(iw*.07,ih*.06); q.bezierCurveTo(iw*.2,ih*.13,iw*.46,ih*.16,iw*.5,ih*.52); q.fill(); // shoulders
 q.strokeStyle='rgba(150,140,120,.16)'; q.lineWidth=1.4; q.beginPath(); q.moveTo(s*iw*.12,ih*.09);
  q.quadraticCurveTo(s*iw*.4,ih*.16,s*iw*.45,ih*.42); q.stroke();
 q.fillStyle='#0d0b0c'; q.beginPath(); // hair behind the head
 if(lady)q.ellipse(0,hy-R0*.1,R0*1.34,R0*1.75,0,0,6.283); else q.ellipse(-s*R0*.16,hy-R0*.32,R0*1.08,R0*1.28,0,0,6.283); q.fill();
 q.fillStyle='#7a6a55'; q.fillRect(-R0*.4,hy+R0*.8,R0*.8,R0*.9);
 const f=q.createLinearGradient(s*R0,hy-R0,-s*R0,hy+R0); f.addColorStop(0,'#c2b093'); f.addColorStop(.42,'#8d7b62');
  f.addColorStop(1,'#2c241f');
 q.fillStyle=f; q.beginPath(); q.moveTo(-R0*.82,hy-R0*.5); q.bezierCurveTo(-R0*.8,hy-R0*1.35,R0*.8,hy-R0*1.35,R0*.82,hy-R0*.5);
 q.bezierCurveTo(R0*.86,hy+R0*.5,R0*.42,hy+R0*1.3,0,hy+R0*1.34); q.bezierCurveTo(-R0*.42,hy+R0*1.3,-R0*.86,hy+R0*.5,-R0*.82,hy-R0*.5);
  q.fill();
 const dab=(x,y,rx,ry,c)=>{ q.fillStyle=c; q.beginPath(); q.ellipse(x*R0,hy+y*R0,rx*R0,ry*R0,0,0,6.283); q.fill(); };
 for(const e of [-1,1]){ dab(e*.36+s*.08,-.16,.25,.17,'rgba(18,12,12,.75)'); dab(e*.36+s*.1,-.14,.055,.05,'rgba(220,215,195,.75)'); }
 dab(s*.02,.2,.1,.3,'rgba(24,16,14,.35)'); dab(s*.06,.72,.26,.06,'rgba(40,18,18,.75)'); dab(-s*.45,.35,.3,.6,'rgba(16,10,10,.35)');
 q.fillStyle='#0d0b0c'; q.beginPath(); q.moveTo(-R0*.95,hy-R0*.25); q.bezierCurveTo(-R0,hy-R0*1.6,R0,hy-R0*1.6,R0*.95,hy-R0*.25);
 q.bezierCurveTo(R0*.6,hy-R0*(lady?1.05:.85),-R0*.2,hy-R0*.95,-R0*.95,hy-R0*.25); q.fill();
 q.fillStyle='rgba(190,182,164,.8)'; if(lady){ for(let i=-3;i<=3;i++){ q.beginPath();
  q.arc(i*R0*.24,hy+R0*(1.85-Math.abs(i)*.09),R0*.09,0,6.283); q.fill(); } }
 else{ intPoly(q,[[-R0*.42,hy+R0*1.35],[R0*.42,hy+R0*1.35],[R0*.2,hy+R0*2.3],[-R0*.1,hy+R0*2.5]]); q.fill(); } }
/** Wrought iron sconce. The flame is drawn per frame (intFlames); its light on the wall and the shadow under the pan are baked. */
function intSconce(q,g,it,out){ const k=clamp(g.U/390,.6,1.15)*1.12,x=it.x,y=g.J-g.T-g.U*.47;
 out.flames.push({x:g.xL+x,y:g.T+y-14*k,k}); q.translate(x,y); q.scale(k,k);
 q.save(); q.globalCompositeOperation='overlay'; oilDab(q,0,-22,62,78,'255,190,110',.8); q.restore();
  oilDab(q,0,-18,34,44,'255,176,96',.16);
 oilDab(q,2,34,22,26,'2,3,6',.6); roomPiece(q,'stone','sconce',0,0,100); }
/** The grand stair, climbing away to the left behind the party; its landing runs on into the corner. */
function intStairs(q,g,it){ const H=g.J-g.T; roomPiece(q,'oak','stairs',it.x+it.w/2,H+2,it.w/4.24,g.U*.52/2.17); }
/** Dead end: an archway choked with fallen masonry, a little cold light falling in over it. */
function intRuin(q,g,it,_out,pal){ const H=g.J-g.T,D=ROOM_DOOR,k=Math.min(it.w/D.W,g.U*.73/D.H);
 const h=Math.min(g.U*.66,k*1.12*D.H),x=it.x,y=H-h,w=k*D.W;
 q.save(); intDoorShape(q,x,w/2,y,H); q.clip(); q.fillStyle='#06080c'; q.fillRect(x-w/2,y,w,h);
 const c=q.createRadialGradient(x+w*.1,y+h*.2,2,x,y+h*.25,h*.4); c.addColorStop(0,'rgba(140,175,215,.35)');
 c.addColorStop(1,'rgba(140,175,215,0)'); q.fillStyle=c; q.fillRect(x-w/2,y,w,h); q.restore();
 roomPiece(q,'door','frame',x,H,k,h/D.H,prisonOn()?pal.stone:null); roomPiece(q,'curios','choke',x,H,extHash(it.seed)>.5?k:-k,k); }

/* ---- on the floor ---- */
/** Wreckage between the wall and the party, only where no door needs to be reached. */
function intNearArt(g,look,seed,plan,S){ const s=1+(g.sF-1)*(PORTRAIT?.12:.4),y=g.yAt(s),h=g.U*.5,f=g.spr(s)*g.wf;
 const {c,q}=intCanvas(VW,h+16,S),Y=h+2,k=clamp(g.U/390,.55,1.2); let n=0;
 const kit=INT_ROOMS[look].near,make={...ROOM_FLOOR_PIECES,...MINE_FLOOR_PIECES(),...PRISON_FLOOR_PIECES()},flames=[];
 for(const it of plan){ if(!it.big)continue; const x=g.C+(g.xL+it.x-g.C)*g.spr(s); n++;
  if(look==='hall'&&!PORTRAIT&&x<=VW*.5)continue; // the stairs stand there
  const fl=make[kit[(n+seed)%kit.length]](q,x,Y,k,it.seed); if(fl)fl.forEach(a=>flames.push({...a,y:a.y+y-Y,pf:f})); }
 return{c,x:0,y:y-Y,w:VW,h:h+16,f,flames}; }
function intShadow(q,x,y,r){ q.save(); q.translate(x,y); q.scale(1,.16); const g=q.createRadialGradient(0,0,2,0,0,r);
 g.addColorStop(0,'rgba(0,0,0,.7)'); g.addColorStop(1,'rgba(0,0,0,0)'); q.fillStyle=g; q.beginPath(); q.arc(0,0,r,0,6.283); q.fill();
  q.restore(); }
/* ---- shared layers ---- */
/** The night outside: sky, moon, the mountain and its ridge, baked once per screen size (1 canvas px = 1 stage px). */
function intOutsideArt(g){ return intPart('out|'+g.key,12,()=>{ const w=Math.round(VW*1.1),h=Math.max(140,Math.round(g.J-g.T));
 const {c,q}=intCanvas(w,h,1);
 const sill=h-g.U*.3; intFade(q,0,0,w,h,0,h-g.U,0,sill,[[0,'#0d1c38'],[.5,'#22406b'],[.86,'#5a7ba6'],[1,'#8aa4c4']]);
 const mx=w*(PORTRAIT?.47:.41),my=h-g.U*.74,mr=clamp(g.U*.05,10,22),hl=q.createRadialGradient(mx,my,mr*.4,mx,my,mr*7);
 hl.addColorStop(0,'rgba(228,240,255,.75)'); hl.addColorStop(.2,'rgba(170,205,245,.3)'); hl.addColorStop(1,'rgba(140,180,230,0)');
 q.fillStyle=hl; q.fillRect(0,0,w,h); q.fillStyle='#eef5ff'; q.beginPath(); q.arc(mx,my,mr,0,6.283); q.fill();
 for(let i=0;i<90;i++){ q.fillStyle=`rgba(232,244,255,${.2+.6*extHash(i*3.3)})`;
  q.fillRect(extHash(i*13.7)*w,h-g.U+extHash(i*5.9)*g.U*.45,1.4,1.4); }
 const m=extMountainCache(Math.max(150,Math.round(g.U*.62)),0),y=sill-m.far.height*.92;
 q.drawImage(m.far,0,y); extDrawPeak(q,m,w*(PORTRAIT?.4:.83),y+6,1); q.drawImage(m.ridge,0,y+m.far.height*.1); return c; }); }
/** A clustered stone pillar, almost black: the layer nearest the camera. */
function intFrontArt(g){ const rock=mineOn();
 return intPart((rock?'mfront|':'front|')+g.key,12,()=>{ const w=PORTRAIT?70:clamp(VW*.12,80,190),y=-70,h=VH+140;
 if(rock)return{c:mineFrontArt(w,h),y,w,h};
 const {c,q}=intCanvas(w,h,1);
 intFade(q,0,0,w*.82,h,0,0,w,0,[[0,'#030406'],[.62,'#0a0d13'],[.8,'#141a23'],[1,'#05070a']]);
 q.fillStyle='rgba(0,0,0,.6)'; for(const f of [.3,.55,.72])q.fillRect(w*f,0,3,h);
 intPoly(q,[[0,h],[0,h*.83],[w*.86,h*.85],[w*.98,h*.9],[w,h]]); q.fillStyle='#06080c'; q.fill();
 q.beginPath(); q.moveTo(0,0); q.lineTo(w,0); q.lineTo(w*.96,h*.15); q.quadraticCurveTo(w*.84,h*.17,w*.82,h*.23); q.lineTo(0,h*.23);
  q.fill();
 return{c,y,w,h}; }); }
