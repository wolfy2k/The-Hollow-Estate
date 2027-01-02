/* The Hollow Estate · js/scene-block.js
   What a blocked way looks like: the snow slide across the road and the Summit's trail, the rubble before a door, each painted in five
   stages from the whole heap to the way dug through it (assets/ink-slide.webp, ink-rubble.webp, made by dev/make_ink_block.py), and
   the two cards of the choice. No tool is drawn in the hero's hands, as nowhere else (owner).
   How it comes down: scene-block-fall.js. What it costs and does: expedition-block.js.
   Classic script (not a module): all js/ files share one global scope and must load in the order listed in index.html. */
'use strict';
const BLOCK_KEY='block',BLOCK_STAGES=5;
/** box: the sprite, w x h over its ground line; k: its size beside other finds; edge: its left end (px at k=1); dust: its colour. */
const BLOCK_ART={slide:{w:372,h:176,k:1.14,edge:-181,dust:'226,238,250'},rubble:{w:290,h:176,k:1.2,edge:-130,dust:'150,150,158'}};
/** Snow out of doors, stone under a roof. @returns {'slide'|'rubble'} */
function blockKind(){ return isExterior()||summitOn()?'slide':'rubble'; }
function blockName(){ return blockKind()==='slide'?Tx('Snow slide'):Tx('Rubble'); }
/** A stage of the heap with the ground at (x,y). Until its picture is here, plain drifts or stones stand for it. */
function blockStage(ctx,kind,n,x,y){ const A=BLOCK_ART[kind],k=A.k;
 ctx.drawImage(blockSprite(kind,n),x-A.w*k/2,y-A.h*k,A.w*k,(A.h+20)*k); }
function blockSprite(kind,n){ const A=BLOCK_ART[kind]; return campBake(`block-${kind}${n}`,A.w,A.h+20,g=>{ g.translate(A.w/2,A.h);
  const top=(4-n)*.25; for(const a of [-96,96,...n<4?[-34,30]:[]]){ const h=34+Math.abs(a)%7+80*top*(1-Math.abs(a)/130);
   if(kind==='slide')sumSnow(g,a*1.2-66,a*1.2+66,0,h,a); else pBlock(g,a,2,58,h,.8,a+7); } }); }
/** The heap as it is now: coming down stone by stone (s.blockFall 0..1: drawBlockFall), then whole, then dug away (s.blockOpen 0..4). */
function drawBlockHeap(ctx,x,y,kind=blockKind()){ const s=scene(),f=s.blockFall??1,last=BLOCK_STAGES-1;
 if(f>=1||reducedMotion()){ _blockCut=null; blockStage(ctx,kind,clamp(Math.round(s.blockOpen||0),0,last),x,y); return; }
 blockSprite(kind,0); drawBlockFall(ctx,f,x,y,blockFrom(y)); } // painted while the dust still trickles
/** Where it lies in a place (centre x): before the door it blocks, whole on the screen; up the Summit across the trail. */
function blockX(){ const half=BLOCK_ART[blockKind()].w/2*blockScale(); if(summitOn())return VW*(PORTRAIT?.56:.76);
 const to=EXP.block?EXP.block.to:-1,d=intDoors(EXP.room,intBackId(EXP.room)).find(q=>q.id===to);
 return clamp(d?intDoorAt(d,0).x:VW*.765,Math.min(half,VW/2),Math.max(VW-half,VW/2)); }
function blockScale(){ return clamp(L.sprite/272,.52,1.08)*BLOCK_ART[blockKind()].k; }
/** In a place: the heap over the room's own things; while the party walks off it slides away with the room. Up the Summit it lies out
 *  on the trail (summitToBlock): it comes into view with the land and is left behind with it. */
function drawRoomBlock(ctx,t,s){ const B=EXP.block,tr=s.transit; if(!B||tr&&(tr.arrived&&!tr.halt||tr.to!==B.to))return;
 const off=!tr?0:tr.halt?(tr.halt===1?tr.dist:0)-tr.travelled:intObjOff(intPan(s)),x=blockX()+off,y=objY();
 const A=BLOCK_ART[blockKind()],k=blockScale()/A.k,w=A.w*A.k*k; if(x<-w||x>VW+w)return;
 const live=!tr&&!B.done&&(s.blockFall??1)>=1,hover=live&&!s.busy&&!!s.hoverObj;
 sceneLight(x,y-70*k,w*.6,120*k,ctx.globalAlpha);
 if(!tr){ s.objectRect=live?{x:x-w/2,y:y-170*k,w,h:184*k}:null; setObjFoot(x,objFeetY(y),k,A.edge*A.k); }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(live&&!s.busy)softGlow(ctx,'0:255,190,100:1 1:255,170,80:0',x,y-70,210,150,(hover?.3:.14)+.05*Math.sin(t*2.2));
 drawBlockHeap(ctx,x,y); ctx.restore();
 if(live&&!s.busy)extObjectLabel(ctx,t,blockName(),x,y,k,false,hover,s,A.h*A.k+34); }
/** Centre and ground line of the heap now, on the road or in a place. */
function blockSpot(){ return{x:isExterior()?objectX():blockX(),y:objY(),w:BLOCK_ART[blockKind()].w*blockScale()}; }
/** How far (px) the party walks up to it: until the first of them stands before it; upright, where it lies above them, to the edge. */
function blockReach(){ const g=errandGeom(0); return Math.max(0,PORTRAIT?Math.min(26,VW-4-g.hf-g.home.x):g.stop.x-g.home.x); }
/** Snow or stone dust flies off it. */
function blockDust(n){ const s=scene(),p=blockSpot(),col=BLOCK_ART[blockKind()].dust; if(reducedMotion())return;
 for(let i=0;i<n;i++)s.particles.push({k:'dust',x:p.x+FR(-.42,.42)*p.w,y:p.y-FR(0,70),vx:FR(-70,70),vy:FR(-110,-20),life:FR(.5,1.1),max:1.1,
  col,size:FR(2.4,6),grav:150}); }
/** One stroke lands: its sound, a clod thrown behind, a small jolt. */
function blockStroke(i,tool){ const s=scene(),p=blockSpot(),x=p.x-p.w*.34;
 if(blockKind()==='slide')SFX.step(i%2>0); else if(tool)SFX.pick(); else SFX.rock();
 shake(tool?1.1:.7); if(reducedMotion())return;
 for(let n=0;n<7;n++)s.particles.push({k:'dust',x:x+FR(-14,14),y:p.y-FR(14,50),vx:FR(-210,-60),vy:FR(-190,-80),life:FR(.45,.8),max:.8,
  col:BLOCK_ART[blockKind()].dust,size:FR(2,4.6),grav:420}); }
/** The choice at a blocked way: bare hands and what they cost, or the shovel. As at a find: hands left, the tool right. */
function blockCards(){ const n=EXP.prov.shovel||0,P=blockPrice();
 return actCard({art:'hand',main:n<=0,act:'clearBlock',a1:'false',label:Tx('Dig by hand'),
   sub:`${Tx('All: −{pct}% HP, +{n} stress',P)}${P.light?` · ${Tx('−{light} light',P)}`:''}`})
  +actCard({art:'shovel',main:n>0,act:'clearBlock',a1:'true',n,disabled:n<=0,label:Tx('Use a shovel'),
   sub:n>0?Tx('costs nothing else'):Tx('none in the pack')}); }
