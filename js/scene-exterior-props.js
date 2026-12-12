/* The Hollow Estate — Ještěd · js/scene-exterior-props.js
   Central illustrated wooden signpost with clickable perspective-aligned
   direction boards, plus 6 layered outdoor procedural props & curios.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const EXT_SIGN_META={
 battle:{ic:'⚔',lbl:'Ambush',col:'#ff9d8c'},
 curio:{ic:'✦',lbl:'Discovery',col:'#8ce4d8'},
 treasure:{ic:'◆',lbl:'Stash',col:'#ffd76a'},
 rest:{ic:'☾',lbl:'Shelter',col:'#ffc98c'},
 milestone:{ic:'⌂',lbl:'Village Milestone',col:'#fff1bc'},
 empty:{ic:'·',lbl:'Quiet Track',col:'#c6d6e6'}
};
function extSignInfo(r){
 if(r.uncharted)return {ic:'?',lbl:'Uncharted',col:'#b6d2ec'};
 return EXT_SIGN_META[r.type]||EXT_SIGN_META.empty;
}
/* Draw one wooden arrow board nailed to the central signpost. */
function drawSignBoard(ctx,r,postX,by,dir,bh,bw,hover,rec,interactive,s){
 const tip=18,isMs=r.type==='milestone';
 const bx=dir<0?postX-bw+14:postX-14;
 const x0=clamp(bx,10,VW-bw-10),x1=x0+bw;
 const y0=by-bh/2,y1=by+bh/2;
 if(interactive)s.doors.push({id:r.id,x:x0-4,y:y0-3,w:bw+8,h:bh+6});
 ctx.save();
 ctx.translate(postX,by); ctx.rotate(dir*(PORTRAIT?.018:.028)); ctx.translate(-postX,-by);
 // drop shadow behind plank
 ctx.fillStyle='rgba(3,5,10,.55)';
 ctx.beginPath();
 if(dir<0){
  ctx.moveTo(x0+tip,y0+4); ctx.lineTo(x1+2,y0+4); ctx.lineTo(x1+2,y1+4);
  ctx.lineTo(x0+tip,y1+4); ctx.lineTo(x0,by+4);
 }else{
  ctx.moveTo(x0-2,y0+4); ctx.lineTo(x1-tip,y0+4); ctx.lineTo(x1,by+4);
  ctx.lineTo(x1-tip,y1+4); ctx.lineTo(x0-2,y1+4);
 }
 ctx.closePath(); ctx.fill();
 // arrow-shaped timber plank
 ctx.beginPath();
 if(dir<0){
  ctx.moveTo(x0+tip,y0); ctx.lineTo(x1,y0); ctx.lineTo(x1,y1);
  ctx.lineTo(x0+tip,y1); ctx.lineTo(x0,by);
 }else{
  ctx.moveTo(x0,y0); ctx.lineTo(x1-tip,y0); ctx.lineTo(x1,by);
  ctx.lineTo(x1-tip,y1); ctx.lineTo(x0,y1);
 }
 ctx.closePath();
 const pg=ctx.createLinearGradient(0,y0,0,y1);
 if(hover){ pg.addColorStop(0,'#5d4626'); pg.addColorStop(.5,'#423018'); pg.addColorStop(1,'#291c0d'); }
 else if(isMs){ pg.addColorStop(0,'#4f3e20'); pg.addColorStop(.5,'#352814'); pg.addColorStop(1,'#21170a'); }
 else{ pg.addColorStop(0,'#3e2d1d'); pg.addColorStop(.5,'#2a1e13'); pg.addColorStop(1,'#18110a'); }
 ctx.fillStyle=pg; ctx.fill();
 ctx.strokeStyle=hover?'#ffd76a':isMs?'rgba(245,212,126,.85)':'rgba(10,12,16,.92)';
 ctx.lineWidth=hover?2.6:isMs?2.0:1.8; ctx.stroke();
 // subtle wood grain lines & snow dusting along top plank edge
 ctx.strokeStyle='rgba(255,220,165,.12)'; ctx.lineWidth=1;
 ctx.beginPath(); ctx.moveTo(x0+18,y0+bh*.35); ctx.lineTo(x1-18,y0+bh*.35); ctx.stroke();
 ctx.fillStyle='rgba(218,236,252,.52)';
 ctx.fillRect(x0+(dir<0?tip+2:4),y0-.5,bw-tip-8,2.6);
 // two iron nail heads where board crosses post
 const nx=clamp(postX,x0+22,x1-22);
 ctx.fillStyle='#191f28';
 ctx.beginPath(); ctx.arc(nx,by-7,2.4,0,6.283); ctx.arc(nx,by+7,2.4,0,6.283); ctx.fill();
 // two-line crisp text (road name + destination type)
 if(rec<.85){
  const info=extSignInfo(r),padL=dir<0?tip+8:12,padR=dir>0?tip+8:12;
  const maxTxt=bw-padL-padR,cxT=x0+padL+maxTxt/2;
  let title=r.uncharted?'Uncharted Track':(r.roadName||'Forest Track');
  let fs=PORTRAIT?11.5:12.5;
  ctx.font=`700 ${fs}px Cinzel,serif`; ctx.textAlign='center';
  while(ctx.measureText(title).width>maxTxt&&fs>9.5){ fs-=.5; ctx.font=`700 ${fs}px Cinzel,serif`; }
  if(ctx.measureText(title).width>maxTxt){
   while(title.length>5&&ctx.measureText(title+'…').width>maxTxt)title=title.slice(0,-1);
   title+='…';
  }
  ctx.fillStyle=hover?'#fff9e6':'#f0e4ca';
  ctx.fillText(title,cxT,by-3);
  ctx.font=`700 ${PORTRAIT?11:11.5}px 'Crimson Pro',Georgia,serif`;
  ctx.fillStyle=hover?'#ffd76a':info.col;
  ctx.fillText(`${info.ic} ${info.lbl}`,cxT,by+13);
 }
 ctx.restore();
}
/* Central snow-dusted crossroads signpost with hanging lantern & 2–3 boards. */
function drawSignpost(ctx,t,roomId,off,interactive,alpha=1){
 const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; }
 if(alpha<=.01)return;
 const adj=(EXP.map&&EXP.map.adj&&EXP.map.adj[roomId])||[];
 if(!adj.length)return;
 const rm=EXP.map.rooms[roomId];
 const hasObj=rm&&((rm.type==='curio'||rm.type==='treasure'||rm.type==='rest')&&!rm.cleared||rm.type==='milestone');
 const postX=(PORTRAIT?VW*(hasObj?.32:.50):VW*(hasObj?.62:.72))+(off||0);
 const baseY=PORTRAIT?L.doorFloor+10:FLOOR;
 const rec=interactive?clamp(s.doorRec||0,0,1):0;
 const postH=clamp(PORTRAIT?(EFLOOR-L.stageTop)*.92:L.sprite*1.08,165,280);
 const topY=Math.max(L.stageTop+28,baseY-postH);
 if(interactive)s.doorLabelBottom=topY-6;
 ctx.save(); ctx.globalAlpha*=alpha*(1-.62*rec);
 // contact shadow + snowdrift mound anchoring the post
 ctx.fillStyle='rgba(3,6,12,.58)';
 ctx.beginPath(); ctx.ellipse(postX,baseY+5,44,10,0,0,6.283); ctx.fill();
 const drift=ctx.createLinearGradient(0,baseY-18,0,baseY+8);
 drift.addColorStop(0,'#bed4ea'); drift.addColorStop(.55,'#6b88a8'); drift.addColorStop(1,'#223348');
 ctx.fillStyle=drift; ctx.beginPath(); ctx.ellipse(postX,baseY+2,36,13,0,Math.PI,0); ctx.closePath(); ctx.fill();
 // hewn timber vertical post
 const pw=15,pg=ctx.createLinearGradient(postX-pw/2,0,postX+pw/2,0);
 pg.addColorStop(0,'#493520'); pg.addColorStop(.5,'#2e2013'); pg.addColorStop(1,'#160e08');
 ctx.fillStyle=pg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.roundRect(postX-pw/2,topY,pw,baseY-topY+2,3); ctx.fill(); ctx.stroke();
 // snow cap + weathered iron collar at post crown
 ctx.fillStyle='#191f2a'; ctx.fillRect(postX-pw/2-1,topY+14,pw+2,5);
 ctx.fillStyle='rgba(220,238,252,.82)';
 ctx.beginPath(); ctx.ellipse(postX,topY,pw*.72,4.5,0,Math.PI,0); ctx.closePath(); ctx.fill();
 // hanging iron crossroads lantern
 const lx=postX+24,ly=topY+18,glow=.72+.18*(reducedMotion()?0:Math.sin(t*2.1));
 ctx.strokeStyle='#151a22'; ctx.lineWidth=2.5;
 ctx.beginPath(); ctx.moveTo(postX+pw/2-1,topY+8); ctx.lineTo(lx+2,topY+8); ctx.lineTo(lx,ly-6); ctx.stroke();
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+4,2,lx,ly+4,56);
 lg.addColorStop(0,`rgba(255,205,112,${.46*glow})`); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+4,56,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#1c2028'; ctx.fillRect(lx-6,ly-5,12,17);
 ctx.fillStyle=`rgba(255,216,128,${.85*glow})`; ctx.fillRect(lx-3.5,ly-2,7,11);
 // sort branches top-to-bottom cleanly with guaranteed tap height (>= 44px)
 const kids=adj.map(id=>EXP.map.rooms[id]).filter(Boolean)
  .sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const bh=PORTRAIT?46:44,stepY=PORTRAIT?51:54;
 const bw=PORTRAIT?Math.min(VW*(hasObj?.44:.60),hasObj?172:218):(hasObj?clamp(VW*.16,178,204):clamp(VW*.19,205,256));
 const firstY=topY+44;
 kids.forEach((r,idx)=>{
  const dir=(r.branchIdx??1)===0?-1:1;
  const by=firstY+idx*stepY;
  const hover=interactive&&s.hoverDoor===r.id;
  drawSignBoard(ctx,r,postX,by,dir,bh,bw,hover,rec,interactive,s);
 });
 ctx.restore();
}
/* Outdoor curio / shelter / milestone / roadside-find renderer. */
function drawExteriorObject(ctx,t,roomId,off,interactive,alpha=1){
 const s=scene();
 if(interactive)s.objectRect=null;
 if(alpha<=.01)return;
 const roadObj=s.extRoadObj;
 const room=EXP.map.rooms[roomId==null?EXP.room:roomId];
 let kind='',label='',active=false;
 if(roadObj){
  kind=extPropKind(roadObj.name); label=roadObj.name; active=true;
 }else if(room){
  if(room.type==='milestone'){ kind='milestone'; label=PORTRAIT?'Milestone':'Village Milestone (Safe Return)'; active=true; }
  else if((room.type==='curio'||room.type==='treasure'||room.type==='rest')&&!room.cleared){
   kind=room.type==='treasure'?'chest':room.type==='rest'?'shelter':extPropKind(room.curio||'');
   label=room.type==='treasure'?'Snowbound Strongbox':room.type==='rest'?'Hunter’s Lean-To':room.curio;
   active=true;
  }
 }
 if(!active)return;
 const x=(PORTRAIT?VW*(roadObj?.50:.78):VW*(roadObj?.74:.87))+(off||0);
 const y=PORTRAIT?EFLOOR+42:FLOOR;
 if(x<-240||x>VW+240)return;
 const k=clamp(L.sprite/272,.52,1.08);
 const lyTop=Math.max(L.stageTop+28,y-250*k);
 if(interactive){
  const hw=(roadObj?112:96)*k,rx=Math.max(0,x-hw),ry=Math.min(y-235*k,lyTop-24);
  const rw=Math.min(VW-rx,hw*2);
  s.objectRect={x:rx,y:ry,w:rw,h:(y+18)-ry};
 }
 const hover=interactive&&!!s.hoverObj;
 ctx.save(); ctx.globalAlpha*=alpha;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(interactive){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-96*k,8,x,y-96*k,(hover?210:185)*k);
  const col=kind==='milestone'?'255,218,128':'255,190,100';
  og.addColorStop(0,`rgba(${col},${(hover?.34:.18)+.08*pulse})`); og.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(x,y-96*k,(hover?210:185)*k,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(interactive){
  ctx.strokeStyle=hover?'#ffd76a':kind==='milestone'?`rgba(255,224,132,${.42*pulse+.22})`:`rgba(255,200,90,${.30*pulse+.16})`;
  ctx.lineWidth=(hover?3.4:2.4)/k; ctx.beginPath(); ctx.ellipse(x,y+6,hover?94:86,hover?18:16,0,0,6.283); ctx.stroke();
 }
 ctx.save(); ctx.translate(x,y+8); ctx.scale(1,.18);
 const osh=ctx.createRadialGradient(0,0,8,0,0,115);
 osh.addColorStop(0,'rgba(0,0,0,.72)'); osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh; ctx.beginPath(); ctx.arc(0,0,115,0,6.283); ctx.fill(); ctx.restore();
 if(kind==='coach')extPropCoach(ctx,x,y);
 else if(kind==='shrine')extPropShrine(ctx,t,x,y);
 else if(kind==='well')extPropWell(ctx,x,y);
 else if(kind==='shelter')extPropShelter(ctx,t,x,y);
 else if(kind==='milestone')extPropMilestone(ctx,t,x,y);
 else if(kind==='cairn')extPropCairn(ctx,x,y);
 else { propChest(ctx,x,y); extSnowBase(ctx,x,y,88); }
 ctx.restore();
 if(interactive)extObjectLabel(ctx,t,label,x,y,k,kind==='milestone',hover,s);
 ctx.restore();
}
function extPropKind(name){
 if(/Coach/.test(name))return 'coach';
 if(/Shrine/.test(name))return 'shrine';
 if(/Well/.test(name))return 'well';
 if(/Cairn|Cart/.test(name))return 'cairn';
 return 'chest';
}
function extSnowBase(ctx,x,y,rx){
 const g=ctx.createLinearGradient(0,y-22,0,y+6);
 g.addColorStop(0,'#d4e6f6'); g.addColorStop(.55,'#7e9bb8'); g.addColorStop(1,'#293a4f');
 ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(x,y+2,rx,16,0,Math.PI,0); ctx.closePath(); ctx.fill();
}
function extObjectLabel(ctx,t,label,x,y,k,isMs,hover,s){
 ctx.save(); ctx.textAlign='center';
 let txt=label;
 if(s&&s.curioChoice){
  const curio=activeCurio(),hasItem=!!(curio&&curio.item&&(EXP.prov[curio.item]||0)>0);
  if(hover)txt=hasItem?`Click · Use ${PROVISIONS[curio.item].n}`:'Click · Search Bare-handed';
 }
 let fs=13.5; ctx.font=`700 ${fs}px Cinzel,serif`;
 let tw=ctx.measureText(txt).width;
 if(tw>VW-44){ fs=Math.max(10.5,fs*(VW-44)/tw); ctx.font=`700 ${fs}px Cinzel,serif`; tw=ctx.measureText(txt).width; }
 const ly=Math.max(L.stageTop+28,y-250*k);
 const lx=clamp(x,tw/2+14,Math.max(tw/2+14,VW-tw/2-14));
 ctx.fillStyle=hover?'rgba(74,56,24,.95)':isMs?'rgba(42,32,14,.90)':'rgba(4,7,12,.84)';
 ctx.beginPath(); ctx.roundRect(lx-tw/2-9,ly-17,tw+18,24,5); ctx.fill();
 ctx.strokeStyle=hover?'#ffd76a':isMs?'#ffd76a':'rgba(201,164,92,.65)'; ctx.lineWidth=hover?2.2:1.5; ctx.stroke();
 ctx.fillStyle=hover?'#fffdf2':isMs?'#fff4cf':'#ffe9b8'; ctx.fillText(txt,lx,ly);
 ctx.fillStyle=hover?'#fff4c2':'#ffd76a'; ctx.font='900 16px Cinzel,serif';
 ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.8)';
 const my=ly+22+Math.sin(t*3)*2.5;
 ctx.strokeText('▼',x,my); ctx.fillText('▼',x,my);
 ctx.restore();
}
/* 1. Overturned Coach buried in snowdrift. */
function extPropCoach(ctx,x,y){
 ctx.save(); ctx.translate(x,y-28); ctx.rotate(-.32);
 const cg=ctx.createLinearGradient(-84,-90,84,20);
 cg.addColorStop(0,'#46301b'); cg.addColorStop(.5,'#2a1c10'); cg.addColorStop(1,'#140d07');
 ctx.fillStyle=cg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.5;
 ctx.beginPath(); ctx.roundRect(-78,-84,156,92,14); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#101824'; ctx.fillRect(-30,-66,56,42);
 ctx.strokeStyle='#a88642'; ctx.lineWidth=2.4; ctx.strokeRect(-30,-66,56,42);
 // tilted spoked wheel jutting upward
 ctx.strokeStyle='#3b2714'; ctx.lineWidth=6;
 ctx.beginPath(); ctx.arc(46,-76,34,0,6.283); ctx.stroke();
 ctx.strokeStyle='#06080d'; ctx.lineWidth=2; ctx.stroke();
 for(let i=0;i<8;i++){ const a=i*Math.PI/4;
  ctx.beginPath(); ctx.moveTo(46,-76); ctx.lineTo(46+Math.cos(a)*31,-76+Math.sin(a)*31); ctx.stroke(); }
 ctx.fillStyle='rgba(220,238,252,.74)';
 ctx.beginPath(); ctx.ellipse(-18,-84,56,8,0,Math.PI,0); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,106);
}
/* 2. Wayside Shrine with glowing niche candle. */
function extPropShrine(ctx,t,x,y){
 ctx.save();
 const sg=ctx.createLinearGradient(x-38,0,x+38,0);
 sg.addColorStop(0,'#7b8ea4'); sg.addColorStop(.5,'#4d5e74'); sg.addColorStop(1,'#293445');
 ctx.fillStyle=sg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.4;
 ctx.fillRect(x-28,y-148,56,148); ctx.strokeRect(x-28,y-148,56,148);
 // pitched shingled roof + snow cap
 ctx.fillStyle='#241a12';
 ctx.beginPath(); ctx.moveTo(x-46,y-146); ctx.lineTo(x,y-196); ctx.lineTo(x+46,y-146); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(224,240,255,.86)';
 ctx.beginPath(); ctx.moveTo(x-44,y-148); ctx.lineTo(x,y-198); ctx.lineTo(x+44,y-148); ctx.lineTo(x+32,y-148); ctx.lineTo(x,y-184); ctx.lineTo(x-32,y-148); ctx.closePath(); ctx.fill();
 // recessed arch niche + warm candle
 ctx.fillStyle='#0b1018';
 ctx.beginPath(); ctx.moveTo(x-16,y-76); ctx.lineTo(x-16,y-116); ctx.arc(x,y-116,16,Math.PI,0); ctx.lineTo(x+16,y-76); ctx.closePath(); ctx.fill(); ctx.stroke();
 const fl=.88+.14*Math.sin(t*5.4);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const cg=ctx.createRadialGradient(x,y-98,2,x,y-98,52*fl);
 cg.addColorStop(0,'rgba(255,212,118,.88)'); cg.addColorStop(1,'rgba(255,150,50,0)');
 ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(x,y-98,52*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#ffeaa8'; ctx.beginPath(); ctx.ellipse(x,y-96,3.2,6,0,0,6.283); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,54);
}
/* 3. Frozen Well with blue icicles and timber roof. */
function extPropWell(ctx,x,y){
 ctx.save();
 const sg=ctx.createLinearGradient(x-54,0,x+54,0);
 sg.addColorStop(0,'#6e8298'); sg.addColorStop(.5,'#47586c'); sg.addColorStop(1,'#253040');
 ctx.fillStyle=sg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.3;
 ctx.fillRect(x-52,y-74,104,74); ctx.strokeRect(x-52,y-74,104,74);
 ctx.fillStyle='#342315';
 ctx.fillRect(x-46,y-168,10,94); ctx.strokeRect(x-46,y-168,10,94);
 ctx.fillRect(x+36,y-168,10,94); ctx.strokeRect(x+36,y-168,10,94);
 // roof + icicles
 ctx.beginPath(); ctx.moveTo(x-64,y-162); ctx.lineTo(x,y-208); ctx.lineTo(x+64,y-162); ctx.closePath();
 ctx.fillStyle='#2a1d12'; ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(176,222,252,.82)';
 for(let i=-4;i<=4;i++){ const ix=x+i*12;
  ctx.beginPath(); ctx.moveTo(ix-3,y-162); ctx.lineTo(ix,y-144-((i*7)&7)); ctx.lineTo(ix+3,y-162); ctx.closePath(); ctx.fill(); }
 ctx.fillStyle='rgba(222,238,252,.85)';
 ctx.beginPath(); ctx.moveTo(x-62,y-164); ctx.lineTo(x,y-210); ctx.lineTo(x+62,y-164); ctx.lineTo(x+48,y-164); ctx.lineTo(x,y-196); ctx.lineTo(x-48,y-164); ctx.closePath(); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,74);
}
/* 4. Hunter's Lean-To (rest shelter) with crackling campfire. */
function extPropShelter(ctx,t,x,y){
 ctx.save();
 const lg=ctx.createLinearGradient(x-86,y-150,x+86,y);
 lg.addColorStop(0,'#4e3720'); lg.addColorStop(.5,'#2f2012'); lg.addColorStop(1,'#160e07');
 ctx.fillStyle=lg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.4;
 // pitched log lean-to shelter
 ctx.beginPath(); ctx.moveTo(x-86,y); ctx.lineTo(x-56,y-152); ctx.lineTo(x+74,y-108); ctx.lineTo(x+86,y); ctx.closePath();
 ctx.fill(); ctx.stroke();
 // dark sheltered interior
 ctx.fillStyle='#0a0d14'; ctx.beginPath(); ctx.moveTo(x-58,y); ctx.lineTo(x-42,y-126); ctx.lineTo(x+52,y-94); ctx.lineTo(x+52,y); ctx.closePath(); ctx.fill();
 // thick snow blanket on roof
 ctx.fillStyle='rgba(222,238,252,.86)';
 ctx.beginPath(); ctx.moveTo(x-64,y-154); ctx.lineTo(x+80,y-108); ctx.lineTo(x+72,y-96); ctx.lineTo(x-58,y-138); ctx.closePath(); ctx.fill();
 // warm campfire ring in front
 const fl=.86+.18*Math.sin(t*7.2);
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(x-12,y-24,4,x-12,y-24,96*fl);
 fg.addColorStop(0,'rgba(255,196,96,.85)'); fg.addColorStop(.5,'rgba(255,126,48,.34)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(x-12,y-24,96*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#ffcf72'; ctx.beginPath(); ctx.moveTo(x-22,y-8); ctx.quadraticCurveTo(x-12,y-46*fl,x-2,y-8); ctx.closePath(); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,102);
}
/* 5. Village Milestone: carved granite post with gilded arrow & warm travel lantern. */
function extPropMilestone(ctx,t,x,y){
 ctx.save();
 const sg=ctx.createLinearGradient(x-36,0,x+36,0);
 sg.addColorStop(0,'#98acc0'); sg.addColorStop(.5,'#64778c'); sg.addColorStop(1,'#384658');
 ctx.fillStyle=sg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.6;
 ctx.beginPath(); ctx.moveTo(x-34,y); ctx.lineTo(x-28,y-152);
 ctx.arc(x,y-152,28,Math.PI,0); ctx.lineTo(x+34,y); ctx.closePath(); ctx.fill(); ctx.stroke();
 // carved gilded village emblem & home arrow
 ctx.strokeStyle='#ffd76a'; ctx.lineWidth=3.2; ctx.lineCap='round'; ctx.lineJoin='round';
 ctx.beginPath(); ctx.moveTo(x+14,y-114); ctx.lineTo(x-14,y-114);
 ctx.moveTo(x-5,y-124); ctx.lineTo(x-15,y-114); ctx.lineTo(x-5,y-104); ctx.stroke();
 ctx.fillStyle='rgba(255,224,140,.85)'; ctx.font='900 13px Cinzel,serif'; ctx.textAlign='center';
 ctx.fillText('HOME',x,y-82);
 // snow cap + side iron lantern glowing gold
 ctx.fillStyle='rgba(228,242,255,.88)';
 ctx.beginPath(); ctx.ellipse(x,y-178,28,7,0,Math.PI,0); ctx.closePath(); ctx.fill();
 const lx=x+42,ly=y-134,fl=.85+.15*(reducedMotion()?0:Math.sin(t*2.4));
 ctx.strokeStyle='#151b24'; ctx.lineWidth=3;
 ctx.beginPath(); ctx.moveTo(x+28,y-146); ctx.lineTo(lx,y-146); ctx.lineTo(lx,ly-6); ctx.stroke();
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+4,3,lx,ly+4,74*fl);
 lg.addColorStop(0,`rgba(255,220,126,${.68*fl})`); lg.addColorStop(1,'rgba(255,175,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+4,74*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#1b2029'; ctx.fillRect(lx-7,ly-5,14,19);
 ctx.fillStyle='#ffe292'; ctx.fillRect(lx-4,ly-2,8,13);
 ctx.restore(); extSnowBase(ctx,x,y,66);
}
/* 6. Collapsed Cairn / Abandoned Supply Cart in the snow. */
function extPropCairn(ctx,x,y){
 ctx.save();
 // splintered cart shaft & wheel behind stones
 ctx.fillStyle='#3b2714'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(x-72,y-24); ctx.lineTo(x+66,y-98); ctx.lineTo(x+72,y-86); ctx.lineTo(x-64,y-12); ctx.closePath();
 ctx.fill(); ctx.stroke();
 // stacked slate cairn stones with ink contour
 [{dx:-64,w:66,h:52,c1:'#627488',c2:'#2e3a4a'},{dx:-18,w:78,h:78,c1:'#72859a',c2:'#364456'},
  {dx:30,w:58,h:54,c1:'#57687c',c2:'#283342'},{dx:-4,dy:-62,w:54,h:46,c1:'#7d90a6',c2:'#3d4b5e'}].forEach(b=>{
  const by=y+(b.dy||0),sg=ctx.createLinearGradient(x+b.dx,by-b.h,x+b.dx+b.w,by);
  sg.addColorStop(0,b.c1); sg.addColorStop(1,b.c2); ctx.fillStyle=sg;
  ctx.beginPath(); ctx.moveTo(x+b.dx,by); ctx.lineTo(x+b.dx+b.w*.22,by-b.h);
  ctx.lineTo(x+b.dx+b.w*.78,by-b.h*.86); ctx.lineTo(x+b.dx+b.w,by); ctx.closePath(); ctx.fill(); ctx.stroke();
 });
 ctx.fillStyle='rgba(222,238,252,.82)';
 ctx.beginPath(); ctx.ellipse(x+22,y-108,24,6,0,Math.PI,0); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,92);
}
