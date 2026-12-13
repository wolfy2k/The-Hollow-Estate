/* The Hollow Estate — Ještěd · js/scene-exterior-props.js
   Central weathered wooden crossroads signpost with adaptive forward boards
   & scrolled iron lantern, plus 6 richly detailed gothic outdoor props.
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

/* Draw one weathered forward-pointing wooden arrow board nailed to the crossroads signpost. */
function drawSignBoard(ctx,r,postX,by,tilt,bh,bw,hover,rec,interactive,s){
 const tip=17,isMs=r.type==='milestone';
 const bx=postX-14;
 const x0=interactive?clamp(bx,10,VW-bw-10):bx,x1=x0+bw;
 const y0=by-bh/2,y1=by+bh/2;
 if(interactive)s.doors.push({id:r.id,x:x0-4,y:y0-3,w:bw+8,h:bh+6});
 ctx.save();
 ctx.translate(postX,by); ctx.rotate(tilt*(PORTRAIT?.020:.036)); ctx.translate(-postX,-by);
 // grounded drop shadow behind plank
 ctx.fillStyle='rgba(3,5,10,.62)';
 ctx.beginPath();
 ctx.moveTo(x0-2,y0+4); ctx.lineTo(x1-tip,y0+4); ctx.lineTo(x1,by+4);
 ctx.lineTo(x1-tip,y1+4); ctx.lineTo(x0-2,y1+4); ctx.closePath(); ctx.fill();
 // notched arrow-shaped timber plank pointing forward along the road
 ctx.beginPath();
 ctx.moveTo(x0+3,y0); ctx.lineTo(x1-tip,y0); ctx.lineTo(x1,by);
 ctx.lineTo(x1-tip,y1); ctx.lineTo(x0+2,y1); ctx.lineTo(x0,by+4); ctx.lineTo(x0+3,by-2); ctx.closePath();
 const pg=ctx.createLinearGradient(0,y0,0,y1);
 if(hover){ pg.addColorStop(0,'#6a4f2a'); pg.addColorStop(.5,'#483318'); pg.addColorStop(1,'#291b0c'); }
 else if(isMs){ pg.addColorStop(0,'#574322'); pg.addColorStop(.5,'#3a2b14'); pg.addColorStop(1,'#21170a'); }
 else{ pg.addColorStop(0,'#453220'); pg.addColorStop(.5,'#2c1f13'); pg.addColorStop(1,'#170f09'); }
 ctx.fillStyle=pg; ctx.fill();
 // warm lantern light catching the left side of the board near the post
 const lg=ctx.createLinearGradient(x0,by,x0+bw*.55,by);
 lg.addColorStop(0,'rgba(255,204,114,.16)'); lg.addColorStop(1,'rgba(255,204,114,0)');
 ctx.fillStyle=lg; ctx.fill();
 ctx.strokeStyle=hover?'#ffd76a':isMs?'rgba(245,212,126,.85)':'rgba(8,10,14,.94)';
 ctx.lineWidth=hover?2.5:isMs?2.0:1.8; ctx.stroke();
 // weathered wood grain bevel lines
 ctx.strokeStyle='rgba(255,222,168,.11)'; ctx.lineWidth=1;
 ctx.beginPath();
 ctx.moveTo(x0+14,y0+bh*.28); ctx.lineTo(x1-tip-8,y0+bh*.28);
 ctx.moveTo(x0+20,y0+bh*.74); ctx.lineTo(x1-tip-14,y0+bh*.74); ctx.stroke();
 // uneven drifted snow cap along top plank edge + tiny icicles underneath
 ctx.fillStyle='rgba(218,236,252,.66)';
 ctx.beginPath(); ctx.moveTo(x0+4,y0+.5);
 ctx.quadraticCurveTo(x0+bw*.32,y0-3.2,x0+bw*.58,y0-.2);
 ctx.quadraticCurveTo(x0+bw*.76,y0-2.0,x1-tip-4,y0+.5);
 ctx.lineTo(x1-tip-4,y0+3.0); ctx.lineTo(x0+4,y0+3.0); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(186,222,250,.48)';
 for(const ix of [x0+bw*.28,x0+bw*.66]){
  ctx.beginPath(); ctx.moveTo(ix-2,y1); ctx.lineTo(ix,y1+6); ctx.lineTo(ix+2,y1); ctx.closePath(); ctx.fill();
 }
 // wrought-iron nails where plank meets post
 const nx=clamp(postX,x0+12,x1-22);
 ctx.fillStyle='#151a22';
 ctx.beginPath(); ctx.arc(nx,by-bh*.22,2.3,0,6.283); ctx.arc(nx,by+bh*.22,2.3,0,6.283); ctx.fill();
 // crisp two-line typography (road name + destination type)
 if(rec<.85){
  const info=extSignInfo(r),padL=18,padR=tip+8;
  const maxTxt=bw-padL-padR,cxT=x0+padL+maxTxt/2;
  let title=r.roadName||'Forest Track';
  let fs=bh<40?11:(PORTRAIT?11.5:12.5);
  ctx.font=`700 ${fs}px Cinzel,serif`; ctx.textAlign='center';
  while(ctx.measureText(title).width>maxTxt&&fs>9.2){ fs-=.5; ctx.font=`700 ${fs}px Cinzel,serif`; }
  if(ctx.measureText(title).width>maxTxt){
   while(title.length>5&&ctx.measureText(title+'…').width>maxTxt)title=title.slice(0,-1);
   title+='…';
  }
  ctx.fillStyle=hover?'#fff9e6':'#f2e6cc';
  ctx.fillText(title,cxT,by-bh*.07);
  ctx.font=`700 ${bh<40?10.5:(PORTRAIT?11:11.5)}px 'Crimson Pro',Georgia,serif`;
  ctx.fillStyle=hover?'#ffd76a':info.col;
  ctx.fillText(`${info.ic} ${info.lbl}`,cxT,by+bh*.31);
 }
 ctx.restore();
}

/* Central snow-dusted crossroads signpost with scrolled iron lantern & adaptive 2–3 forward boards. */
function drawSignpost(ctx,t,roomId,off,interactive,alpha=1){
 const s=scene();
 if(interactive){ s.doors=[]; s.doorLabelBottom=null; }
 if(alpha<=.01)return;
 const adj=(EXP.map&&EXP.map.adj&&EXP.map.adj[roomId])||[];
 if(!adj.length)return;
 const rm=EXP.map.rooms[roomId];
 const hasObj=rm&&((rm.type==='curio'||rm.type==='treasure'||rm.type==='rest')&&!rm.cleared||rm.type==='milestone');
 const postX=(PORTRAIT?VW*(hasObj?.22:.30):VW*(hasObj?.59:.68))+(off||0);
 const baseY=PORTRAIT?L.doorFloor+10:FLOOR;
 const rec=interactive?clamp(s.doorRec||0,0,1):0;
 const postH=clamp(PORTRAIT?(EFLOOR-L.stageTop)*.88:L.sprite*1.08,162,282);
 const topY=Math.max(L.stageTop+(PORTRAIT?18:24),baseY-postH);
 if(interactive)s.doorLabelBottom=topY-6;
 ctx.save(); ctx.globalAlpha*=alpha*(1-.62*rec);
 // contact shadow + sculpted snowdrift mound anchoring the post
 ctx.fillStyle='rgba(3,6,12,.58)';
 ctx.beginPath(); ctx.ellipse(postX,baseY+5,44,9,0,0,6.283); ctx.fill();
 extSnowBase(ctx,postX,baseY,42,13);
 // hewn timber vertical post with grain & iron bands
 const pw=16,pg=ctx.createLinearGradient(postX-pw/2,0,postX+pw/2,0);
 pg.addColorStop(0,'#4e3822'); pg.addColorStop(.5,'#2f2113'); pg.addColorStop(1,'#150e08');
 ctx.fillStyle=pg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.roundRect(postX-pw/2,topY,pw,baseY-topY+2,3); ctx.fill(); ctx.stroke();
 ctx.fillStyle='#191f2a'; ctx.fillRect(postX-pw/2-1,topY+14,pw+2,5);
 ctx.fillStyle='rgba(224,240,255,.86)';
 ctx.beginPath(); ctx.ellipse(postX,topY,pw*.76,5,0,Math.PI,0); ctx.closePath(); ctx.fill();
 // scrolled wrought-iron bracket & peaked crossroads lantern on party-facing side
 const lx=postX-25,ly=topY+22,glow=.74+.18*(reducedMotion()?0:Math.sin(t*2.1));
 ctx.strokeStyle='#141922'; ctx.lineWidth=2.6; ctx.lineCap='round';
 ctx.beginPath();
 ctx.moveTo(postX-pw/2+1,topY+9); ctx.lineTo(lx-3,topY+9); ctx.lineTo(lx,ly-9);
 ctx.moveTo(postX-pw/2+1,topY+24); ctx.quadraticCurveTo(postX-18,topY+14,lx+5,topY+9); ctx.stroke();
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+3,2,lx,ly+3,64);
 lg.addColorStop(0,`rgba(255,208,118,${.52*glow})`); lg.addColorStop(1,'rgba(255,170,70,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+3,64,0,6.283); ctx.fill(); ctx.restore();
 // lantern cap, glass cage & warm flame
 ctx.fillStyle='#191f28';
 ctx.beginPath(); ctx.moveTo(lx-9,ly-6); ctx.lineTo(lx,ly-13); ctx.lineTo(lx+9,ly-6); ctx.closePath(); ctx.fill();
 ctx.fillRect(lx-7,ly-6,14,19);
 ctx.fillStyle=`rgba(255,220,134,${.90*glow})`; ctx.fillRect(lx-4.2,ly-3.5,8.4,13);
 ctx.strokeStyle='#151a22'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(lx,ly-4); ctx.lineTo(lx,ly+10); ctx.stroke();
 // adaptive board sizing so 3 boards ALWAYS fit cleanly above the road even on Short Landscape (900x460)
 const kids=adj.map(id=>EXP.map.rooms[id]).filter(Boolean)
  .sort((a,b)=>(a.branchIdx??1)-(b.branchIdx??1));
 const availH=Math.max(106,(baseY-16)-(topY+24));
 const n=kids.length;
 const bh=PORTRAIT?Math.min(46,Math.floor((availH-6*(n-1))/n)):clamp(Math.floor((availH-8*(n-1))/Math.max(n,2.6)),36,44);
 const stepY=n>1?Math.min(PORTRAIT?51:53,Math.floor((availH-bh)/(n-1))):0;
 const stackH=bh+(n-1)*stepY;
 const firstY=topY+22+bh/2+Math.max(0,Math.min(20,(availH-stackH)*.38));
 const bw=PORTRAIT?Math.min(VW*(hasObj?.45:.58),hasObj?172:216):(hasObj?clamp(VW*.165,182,208):clamp(VW*.195,214,258));
 kids.forEach((r,idx)=>{
  const tilt=n===2?(idx===0?-.65:.65):(idx-1);
  const by=firstY+idx*stepY;
  const hover=interactive&&s.hoverDoor===r.id;
  drawSignBoard(ctx,r,postX,by,tilt,bh,bw,hover,rec,interactive,s);
 });
 ctx.restore();
}

/* Outdoor curio / shelter / milestone / roadside-find renderer. */
function drawExteriorObject(ctx,t,roomId,off,interactive,alpha=1,roadObjName=null){
 const s=scene();
 if(interactive)s.objectRect=null;
 if(alpha<=.01)return;
 const roadObj=roadObjName?{name:roadObjName}:(interactive?s.extRoadObj:null);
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
  const hw=(roadObj?114:98)*k,rx=Math.max(0,x-hw),ry=Math.min(y-235*k,lyTop-24);
  const rw=Math.min(VW-rx,hw*2);
  s.objectRect={x:rx,y:ry,w:rw,h:(y+18)-ry};
 }
 const hover=interactive&&!!s.hoverObj;
 ctx.save(); ctx.globalAlpha*=alpha;
 const pulse=.8+.2*Math.sin(t*2.2);
 if(interactive){
  ctx.save(); ctx.globalCompositeOperation='screen';
  const og=ctx.createRadialGradient(x,y-96*k,8,x,y-96*k,(hover?215:185)*k);
  const col=kind==='milestone'?'255,218,128':'255,190,100';
  og.addColorStop(0,`rgba(${col},${(hover?.34:.18)+.08*pulse})`); og.addColorStop(1,`rgba(${col},0)`);
  ctx.fillStyle=og; ctx.beginPath(); ctx.arc(x,y-96*k,(hover?215:185)*k,0,6.283); ctx.fill(); ctx.restore();
 }
 ctx.save(); ctx.translate(x,y); ctx.scale(k,k); ctx.translate(-x,-y);
 if(interactive){
  ctx.strokeStyle=hover?'#ffd76a':kind==='milestone'?`rgba(255,224,132,${.42*pulse+.22})`:`rgba(255,200,90,${.30*pulse+.16})`;
  ctx.lineWidth=(hover?3.4:2.4)/k; ctx.beginPath(); ctx.ellipse(x,y+6,hover?94:86,hover?18:16,0,0,6.283); ctx.stroke();
 }
 ctx.save(); ctx.translate(x,y+8); ctx.scale(1,.18);
 const osh=ctx.createRadialGradient(0,0,8,0,0,118);
 osh.addColorStop(0,'rgba(0,0,0,.74)'); osh.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=osh; ctx.beginPath(); ctx.arc(0,0,118,0,6.283); ctx.fill(); ctx.restore();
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

/* Sculpted multi-lobe snowdrift that melts naturally into the road surface (never a flat oval). */
function extSnowBase(ctx,x,y,rx,ry=15){
 ctx.save();
 const g=ctx.createLinearGradient(0,y-ry*1.4,0,y+7);
 g.addColorStop(0,'#d4e7f8'); g.addColorStop(.48,'#6c8aa8');
 g.addColorStop(.82,'rgba(30,46,66,.85)'); g.addColorStop(1,'rgba(18,30,46,0)');
 ctx.fillStyle=g;
 ctx.beginPath();
 ctx.moveTo(x-rx,y+5);
 ctx.quadraticCurveTo(x-rx*.62,y-ry*.85,x-rx*.22,y-ry*.62);
 ctx.quadraticCurveTo(x+rx*.12,y-ry*1.12,x+rx*.52,y-ry*.58);
 ctx.quadraticCurveTo(x+rx*.82,y-ry*.42,x+rx,y+5);
 ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(226,242,255,.45)'; ctx.lineWidth=1.5;
 ctx.beginPath();
 ctx.moveTo(x-rx*.86,y); ctx.quadraticCurveTo(x-rx*.34,y-ry*.82,x+rx*.14,y-ry*.86);
 ctx.quadraticCurveTo(x+rx*.56,y-ry*.64,x+rx*.86,y+1); ctx.stroke();
 ctx.restore();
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

/* Helper: draw a detailed spoked iron-rimmed carriage wheel. */
function extWheel(ctx,cx,cy,r,spokes=10){
 ctx.save(); ctx.translate(cx,cy);
 ctx.strokeStyle='#12161d'; ctx.lineWidth=8; ctx.beginPath(); ctx.arc(0,0,r,0,6.283); ctx.stroke();
 ctx.strokeStyle='#4e351c'; ctx.lineWidth=4.6; ctx.beginPath(); ctx.arc(0,0,r-1,0,6.283); ctx.stroke();
 ctx.strokeStyle='rgba(205,228,248,.32)'; ctx.lineWidth=1.4; ctx.beginPath(); ctx.arc(0,0,r+2.5,-Math.PI*.85,-Math.PI*.15); ctx.stroke();
 ctx.strokeStyle='#2f1f10'; ctx.lineWidth=2.3;
 for(let i=0;i<spokes;i++){
  const a=i*Math.PI*2/spokes;
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(Math.cos(a)*(r-3),Math.sin(a)*(r-3)); ctx.stroke();
 }
 ctx.fillStyle='#24180c'; ctx.strokeStyle='#b4904a'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.arc(0,0,r*.22,0,6.283); ctx.fill(); ctx.stroke();
 ctx.restore();
}

/* 1. Overturned Manor Coach: curved gothic roofline, brass trim, shattered mullion window, dual wheels & spilled trunk. */
function extPropCoach(ctx,x,y){
 // spilled iron-bound luggage trunk in snow to the left
 ctx.save(); ctx.translate(x-86,y-14); ctx.rotate(.14);
 const tk=ctx.createLinearGradient(-22,-18,22,12);
 tk.addColorStop(0,'#543720'); tk.addColorStop(1,'#1c1109');
 ctx.fillStyle=tk; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.roundRect(-22,-16,44,28,3); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#a88642'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(-12,-16); ctx.lineTo(-12,12); ctx.moveTo(12,-16); ctx.lineTo(12,12); ctx.stroke();
 ctx.restore();
 // main tilted manor carriage hull
 ctx.save(); ctx.translate(x+4,y-36); ctx.rotate(-.30);
 // broken coach shaft extending to the left
 ctx.fillStyle='#2d1e11'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(-98,10); ctx.lineTo(-56,-6); ctx.lineTo(-54,4); ctx.lineTo(-92,18); ctx.closePath(); ctx.fill(); ctx.stroke();
 // curved gothic carriage cabin body
 const cg=ctx.createLinearGradient(-74,-104,78,22);
 cg.addColorStop(0,'#4f3520'); cg.addColorStop(.45,'#2e1e11'); cg.addColorStop(1,'#140c07');
 ctx.fillStyle=cg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.6;
 ctx.beginPath();
 ctx.moveTo(-66,18); ctx.quadraticCurveTo(-78,-22,-74,-78);
 ctx.quadraticCurveTo(0,-106,74,-78); ctx.quadraticCurveTo(78,-22,66,18);
 ctx.closePath(); ctx.fill(); ctx.stroke();
 // curved carriage roof cornice + tarnished brass luggage rail
 ctx.fillStyle='#1d1510';
 ctx.beginPath(); ctx.moveTo(-78,-74); ctx.quadraticCurveTo(0,-108,78,-74);
 ctx.lineTo(74,-66); ctx.quadraticCurveTo(0,-94,-74,-66); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#b28d46'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.moveTo(-54,-88); ctx.quadraticCurveTo(0,-106,54,-88); ctx.stroke();
 // carriage door panel + gilded estate diamond crest + tarnished brass handle
 ctx.strokeStyle='rgba(196,158,84,.68)'; ctx.lineWidth=2;
 ctx.strokeRect(-34,-68,68,74);
 ctx.fillStyle='#b28d46';
 ctx.beginPath(); ctx.moveTo(0,-16); ctx.lineTo(9,-6); ctx.lineTo(0,4); ctx.lineTo(-9,-6); ctx.closePath(); ctx.fill();
 // recessed arched frosted window with cracked dark glass & mullions
 ctx.fillStyle='#0c1420'; ctx.strokeStyle='#c29d52'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.roundRect(-24,-60,48,34,4); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(176,214,244,.38)'; ctx.lineWidth=1.3;
 ctx.beginPath(); ctx.moveTo(-24,-43); ctx.lineTo(24,-43); ctx.moveTo(0,-60); ctx.lineTo(0,-26);
 ctx.moveTo(-16,-56); ctx.lineTo(6,-36); ctx.stroke();
 // tarnished brass side coach lamp
 ctx.fillStyle='#242a34'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.6;
 ctx.fillRect(-68,-64,12,18); ctx.strokeRect(-68,-64,12,18);
 ctx.fillStyle='rgba(255,212,122,.28)'; ctx.fillRect(-65,-61,6,11);
 // rear iron-rimmed spoked wheel canted against the sky + half-buried lower wheel
 extWheel(ctx,50,-66,33,10);
 extWheel(ctx,-44,8,24,8);
 // sculpted snow piled along the tilted roof & wheel rim
 ctx.fillStyle='rgba(222,238,252,.84)';
 ctx.beginPath(); ctx.moveTo(-72,-74);
 ctx.quadraticCurveTo(-22,-106,24,-92); ctx.quadraticCurveTo(46,-84,56,-76);
 ctx.quadraticCurveTo(6,-88,-66,-68); ctx.closePath(); ctx.fill();
 ctx.restore();
 extSnowBase(ctx,x,y,112,17);
}

/* 2. Wayside Shrine (Boží Muka): chamfered stone shaft, wrought-iron cross, arched alcove & flickering candles. */
function extPropShrine(ctx,t,x,y){
 ctx.save();
 // stepped stone base
 const bg=ctx.createLinearGradient(x-42,0,x+42,0);
 bg.addColorStop(0,'#778ba2'); bg.addColorStop(.5,'#4a5c72'); bg.addColorStop(1,'#222d3e');
 ctx.fillStyle=bg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.3;
 ctx.fillRect(x-42,y-22,84,22); ctx.strokeRect(x-42,y-22,84,22);
 // chamfered gothic pillar shaft + wider lantern head
 const sg=ctx.createLinearGradient(x-32,0,x+32,0);
 sg.addColorStop(0,'#889db4'); sg.addColorStop(.48,'#52657b'); sg.addColorStop(1,'#253142');
 ctx.fillStyle=sg;
 ctx.beginPath(); ctx.moveTo(x-22,y-22); ctx.lineTo(x-18,y-86); ctx.lineTo(x-30,y-92);
 ctx.lineTo(x-30,y-152); ctx.lineTo(x+30,y-152); ctx.lineTo(x+30,y-92);
 ctx.lineTo(x+18,y-86); ctx.lineTo(x+22,y-22); ctx.closePath(); ctx.fill(); ctx.stroke();
 // weathered stone cracks
 ctx.strokeStyle='rgba(10,16,26,.48)'; ctx.lineWidth=1.2;
 ctx.beginPath(); ctx.moveTo(x-16,y-58); ctx.lineTo(x-4,y-52); ctx.moveTo(x+18,y-114); ctx.lineTo(x+28,y-108); ctx.stroke();
 // shingled pitched roof + iron wayside cross finial + snow cap & icicles
 ctx.fillStyle='#241911';
 ctx.beginPath(); ctx.moveTo(x-46,y-148); ctx.lineTo(x,y-194); ctx.lineTo(x+46,y-148); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='#151b24'; ctx.lineWidth=2.8;
 ctx.beginPath(); ctx.moveTo(x,y-194); ctx.lineTo(x,y-224); ctx.moveTo(x-11,y-212); ctx.lineTo(x+11,y-212); ctx.stroke();
 ctx.fillStyle='rgba(226,242,255,.88)';
 ctx.beginPath(); ctx.moveTo(x-44,y-150); ctx.lineTo(x,y-196); ctx.lineTo(x+44,y-150);
 ctx.lineTo(x+31,y-150); ctx.lineTo(x,y-182); ctx.lineTo(x-31,y-150); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(182,224,254,.72)';
 for(const ix of [-34,-18,18,34]){
  ctx.beginPath(); ctx.moveTo(x+ix-2.2,y-148); ctx.lineTo(x+ix,y-136); ctx.lineTo(x+ix+2.2,y-148); ctx.closePath(); ctx.fill();
 }
 // recessed gothic niche + warm candle trio
 ctx.fillStyle='#090e16';
 ctx.beginPath(); ctx.moveTo(x-16,y-96); ctx.lineTo(x-16,y-126); ctx.arc(x,y-126,16,Math.PI,0); ctx.lineTo(x+16,y-96); ctx.closePath(); ctx.fill(); ctx.stroke();
 const fl=.88+.14*(reducedMotion()?0:Math.sin(t*5.4));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const cg=ctx.createRadialGradient(x,y-114,2,x,y-114,58*fl);
 cg.addColorStop(0,'rgba(255,214,120,.92)'); cg.addColorStop(.5,'rgba(255,156,56,.34)'); cg.addColorStop(1,'rgba(255,140,40,0)');
 ctx.fillStyle=cg; ctx.beginPath(); ctx.arc(x,y-114,58*fl,0,6.283); ctx.fill(); ctx.restore();
 for(const [dx,ch] of [[-7,12],[0,16],[7,10]]){
  ctx.fillStyle='#e8dcc0'; ctx.fillRect(x+dx-2,y-96-ch,4,ch);
  ctx.fillStyle='#ffea9c'; ctx.beginPath(); ctx.ellipse(x+dx,y-99-ch,2.4,4.8,0,0,6.283); ctx.fill();
 }
 ctx.restore(); extSnowBase(ctx,x,y,58,14);
}

/* 3. Frozen Well: coursed cobblestone cylinder, timber windlass, frozen rope & icicle gable roof. */
function extPropWell(ctx,x,y){
 ctx.save();
 // coursed cobblestone masonry wall
 const sg=ctx.createLinearGradient(x-54,0,x+54,0);
 sg.addColorStop(0,'#74889e'); sg.addColorStop(.5,'#47596d'); sg.addColorStop(1,'#222d3c');
 ctx.fillStyle=sg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.3;
 ctx.fillRect(x-52,y-74,104,74); ctx.strokeRect(x-52,y-74,104,74);
 ctx.strokeStyle='rgba(8,12,20,.58)'; ctx.lineWidth=1.4;
 for(let row=0;row<4;row++){
  const ry=y-74+row*18;
  ctx.beginPath(); ctx.moveTo(x-52,ry); ctx.lineTo(x+52,ry); ctx.stroke();
  for(let c=0;c<4;c++){
   const cx=x-42+c*26+(row%2)*12;
   if(cx>x-50&&cx<x+50){ ctx.beginPath(); ctx.moveTo(cx,ry); ctx.lineTo(cx,ry+18); ctx.stroke(); }
  }
 }
 // carved coping rim
 ctx.fillStyle='#8195ac'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.fillRect(x-57,y-82,114,10); ctx.strokeRect(x-57,y-82,114,10);
 // timber posts, diagonal braces & wooden windlass with crank + frozen bucket
 ctx.fillStyle='#362416';
 ctx.fillRect(x-46,y-168,11,88); ctx.strokeRect(x-46,y-168,11,88);
 ctx.fillRect(x+35,y-168,11,88); ctx.strokeRect(x+35,y-168,11,88);
 ctx.fillStyle='#4a3320'; ctx.fillRect(x-38,y-134,76,12); ctx.strokeRect(x-38,y-134,76,12);
 ctx.strokeStyle='#191f28'; ctx.lineWidth=3;
 ctx.beginPath(); ctx.moveTo(x+46,y-128); ctx.lineTo(x+58,y-128); ctx.lineTo(x+58,y-114); ctx.stroke();
 // frozen rope & iced wooden bucket
 ctx.strokeStyle='#9cb2c6'; ctx.lineWidth=2.4;
 ctx.beginPath(); ctx.moveTo(x,y-122); ctx.lineTo(x,y-92); ctx.stroke();
 ctx.fillStyle='#3d2918'; ctx.strokeStyle='#05070c'; ctx.lineWidth=1.8;
 ctx.beginPath(); ctx.moveTo(x-13,y-94); ctx.lineTo(x+13,y-94); ctx.lineTo(x+10,y-76); ctx.lineTo(x-10,y-76); ctx.closePath(); ctx.fill(); ctx.stroke();
 // shingled roof, crystalline icicles & snow cap
 ctx.beginPath(); ctx.moveTo(x-66,y-162); ctx.lineTo(x,y-210); ctx.lineTo(x+66,y-162); ctx.closePath();
 ctx.fillStyle='#2a1d12'; ctx.fill(); ctx.stroke();
 ctx.fillStyle='rgba(176,224,254,.84)';
 for(let i=-4;i<=4;i++){ const ix=x+i*13;
  ctx.beginPath(); ctx.moveTo(ix-3,y-162); ctx.lineTo(ix,y-142-((i*7)&9)); ctx.lineTo(ix+3,y-162); ctx.closePath(); ctx.fill(); }
 ctx.fillStyle='rgba(226,242,255,.88)';
 ctx.beginPath(); ctx.moveTo(x-64,y-164); ctx.lineTo(x,y-212); ctx.lineTo(x+64,y-164);
 ctx.lineTo(x+48,y-164); ctx.lineTo(x,y-196); ctx.lineTo(x-48,y-164); ctx.closePath(); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,78,15);
}

/* 4. Hunter's Lean-To: notched log shelter, split firewood stack & crackling stone-ring campfire. */
function extPropShelter(ctx,t,x,y){
 ctx.save();
 const lg=ctx.createLinearGradient(x-86,y-150,x+86,y);
 lg.addColorStop(0,'#523922'); lg.addColorStop(.5,'#2f2012'); lg.addColorStop(1,'#140d07');
 ctx.fillStyle=lg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.4;
 ctx.beginPath(); ctx.moveTo(x-86,y); ctx.lineTo(x-56,y-154); ctx.lineTo(x+76,y-108); ctx.lineTo(x+86,y); ctx.closePath();
 ctx.fill(); ctx.stroke();
 // horizontal stacked log grooves along the back wall
 ctx.fillStyle='#0a0e16'; ctx.beginPath(); ctx.moveTo(x-58,y); ctx.lineTo(x-42,y-126); ctx.lineTo(x+54,y-94); ctx.lineTo(x+54,y); ctx.closePath(); ctx.fill();
 ctx.strokeStyle='rgba(92,66,40,.42)'; ctx.lineWidth=2;
 for(let ly=y-18;ly>y-102;ly-=15){ ctx.beginPath(); ctx.moveTo(x-52,ly); ctx.lineTo(x+50,ly); ctx.stroke(); }
 // split firewood stack beside the right post
 for(let r=0;r<3;r++)for(let c=0;c<3-r;c++){
  ctx.fillStyle='#6c4c2c'; ctx.strokeStyle='#080a0e'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.arc(x+58+c*10+r*5,y-8-r*8,5,0,6.283); ctx.fill(); ctx.stroke();
 }
 // heavy drifted snow roof blanket
 ctx.fillStyle='rgba(224,240,254,.88)';
 ctx.beginPath(); ctx.moveTo(x-64,y-156); ctx.lineTo(x+82,y-108); ctx.lineTo(x+72,y-95); ctx.lineTo(x-58,y-138); ctx.closePath(); ctx.fill();
 // cobblestone fire-ring + layered flickering flames & warm campfire glow
 const fl=.86+.18*(reducedMotion()?0:Math.sin(t*7.2));
 ctx.save(); ctx.globalCompositeOperation='screen';
 const fg=ctx.createRadialGradient(x-12,y-26,4,x-12,y-26,104*fl);
 fg.addColorStop(0,'rgba(255,204,104,.88)'); fg.addColorStop(.48,'rgba(255,126,46,.38)'); fg.addColorStop(1,'rgba(255,100,30,0)');
 ctx.fillStyle=fg; ctx.beginPath(); ctx.arc(x-12,y-26,104*fl,0,6.283); ctx.fill(); ctx.restore();
 for(const sx of [-28,-18,-6,6,14]){
  ctx.fillStyle='#4b5c70'; ctx.strokeStyle='#070a10'; ctx.lineWidth=1.4;
  ctx.beginPath(); ctx.ellipse(x+sx,y-4,7,4.5,0,0,6.283); ctx.fill(); ctx.stroke();
 }
 ctx.fillStyle='#ff8a34'; ctx.beginPath(); ctx.moveTo(x-24,y-6); ctx.quadraticCurveTo(x-12,y-50*fl,x,y-6); ctx.closePath(); ctx.fill();
 ctx.fillStyle='#ffe286'; ctx.beginPath(); ctx.moveTo(x-18,y-6); ctx.quadraticCurveTo(x-12,y-34*fl,x-6,y-6); ctx.closePath(); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,106,16);
}

/* 5. Village Milestone: carved Bohemian granite obelisk with bevelled cap, gilded village crest & scrolled lantern. */
function extPropMilestone(ctx,t,x,y){
 ctx.save();
 // two-tier stepped weathered granite plinth
 const bg=ctx.createLinearGradient(x-52,0,x+52,0);
 bg.addColorStop(0,'#7489a0'); bg.addColorStop(.5,'#47596e'); bg.addColorStop(1,'#1e2938');
 ctx.fillStyle=bg; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.3;
 ctx.fillRect(x-50,y-18,100,18); ctx.strokeRect(x-50,y-18,100,18);
 ctx.fillRect(x-40,y-32,80,15); ctx.strokeRect(x-40,y-32,80,15);
 // bevelled gothic stone pillar with pitched carved cap
 const sg=ctx.createLinearGradient(x-34,0,x+34,0);
 sg.addColorStop(0,'#8fa4bc'); sg.addColorStop(.45,'#576c84'); sg.addColorStop(1,'#263446');
 ctx.fillStyle=sg;
 ctx.beginPath();
 ctx.moveTo(x-32,y-32); ctx.lineTo(x-26,y-158); ctx.lineTo(x-31,y-164);
 ctx.lineTo(x,y-192); ctx.lineTo(x+31,y-164); ctx.lineTo(x+26,y-158); ctx.lineTo(x+32,y-32);
 ctx.closePath(); ctx.fill(); ctx.stroke();
 // bevelled light facet on left edge + recessed gothic tablet + stone cracks
 ctx.fillStyle='rgba(218,236,255,.16)';
 ctx.beginPath(); ctx.moveTo(x-30,y-34); ctx.lineTo(x-25,y-158); ctx.lineTo(x-10,y-158); ctx.lineTo(x-14,y-34); ctx.closePath(); ctx.fill();
 ctx.fillStyle='rgba(12,20,32,.36)'; ctx.strokeStyle='rgba(206,226,246,.22)'; ctx.lineWidth=1.3;
 ctx.beginPath(); ctx.moveTo(x-19,y-52); ctx.lineTo(x-17,y-140); ctx.arc(x,y-140,17,Math.PI,0); ctx.lineTo(x+19,y-52); ctx.closePath(); ctx.fill(); ctx.stroke();
 ctx.strokeStyle='rgba(10,16,26,.55)'; ctx.lineWidth=1.4;
 ctx.beginPath(); ctx.moveTo(x-27,y-72); ctx.lineTo(x-14,y-64); ctx.lineTo(x-19,y-52);
 ctx.moveTo(x+24,y-102); ctx.lineTo(x+14,y-94); ctx.stroke();
 // gilded village house/bell crest + carved homeward arrow
 ctx.strokeStyle='#ffd76a'; ctx.lineWidth=2.6; ctx.lineCap='round'; ctx.lineJoin='round';
 ctx.beginPath(); ctx.moveTo(x-10,y-134); ctx.lineTo(x,y-146); ctx.lineTo(x+10,y-134);
 ctx.moveTo(x-7,y-134); ctx.lineTo(x-7,y-124); ctx.lineTo(x+7,y-124); ctx.lineTo(x+7,y-134); ctx.stroke();
 ctx.beginPath(); ctx.moveTo(x+11,y-106); ctx.lineTo(x-11,y-106);
 ctx.moveTo(x-4,y-113); ctx.lineTo(x-12,y-106); ctx.lineTo(x-4,y-99); ctx.stroke();
 ctx.fillStyle='rgba(255,226,144,.90)'; ctx.font='700 9.5px Cinzel,serif'; ctx.textAlign='center';
 ctx.fillText('VILLAGE',x,y-78);
 // snow cap on pitched granite crown
 ctx.fillStyle='rgba(226,242,255,.88)';
 ctx.beginPath(); ctx.moveTo(x-32,y-164); ctx.lineTo(x,y-194); ctx.lineTo(x+32,y-164);
 ctx.lineTo(x+20,y-164); ctx.lineTo(x,y-182); ctx.lineTo(x-20,y-164); ctx.closePath(); ctx.fill();
 // scrolled wrought-iron lantern arm + peaked glass lantern casting golden glow onto stone
 const lx=x+44,ly=y-134,fl=.85+.15*(reducedMotion()?0:Math.sin(t*2.4));
 ctx.strokeStyle='#141a24'; ctx.lineWidth=3; ctx.lineCap='round';
 ctx.beginPath(); ctx.moveTo(x+27,y-150); ctx.lineTo(lx+3,y-150); ctx.lineTo(lx,ly-10);
 ctx.moveTo(x+27,y-132); ctx.quadraticCurveTo(x+38,y-142,lx-4,y-150); ctx.stroke();
 ctx.save(); ctx.globalCompositeOperation='screen';
 const lg=ctx.createRadialGradient(lx,ly+3,3,lx,ly+3,84*fl);
 lg.addColorStop(0,`rgba(255,220,126,${.72*fl})`); lg.addColorStop(.5,'rgba(255,176,72,.26)'); lg.addColorStop(1,'rgba(255,170,64,0)');
 ctx.fillStyle=lg; ctx.beginPath(); ctx.arc(lx,ly+3,84*fl,0,6.283); ctx.fill(); ctx.restore();
 ctx.fillStyle='#191f28';
 ctx.beginPath(); ctx.moveTo(lx-10,ly-7); ctx.lineTo(lx,ly-15); ctx.lineTo(lx+10,ly-7); ctx.closePath(); ctx.fill();
 ctx.fillRect(lx-8,ly-7,16,21);
 ctx.fillStyle='#ffe496'; ctx.fillRect(lx-5,ly-4,10,14);
 ctx.strokeStyle='#151b24'; ctx.lineWidth=1.3;
 ctx.beginPath(); ctx.moveTo(lx,ly-5); ctx.lineTo(lx,ly+11); ctx.stroke();
 ctx.restore(); extSnowBase(ctx,x,y,74,15);
}

/* 6. Collapsed Cairn / Abandoned Supply Cart: weathered slate monoliths, broken spoked wheel & estate crate. */
function extPropCairn(ctx,x,y){
 ctx.save();
 // splintered cart shaft & half-buried spoked wheel behind stones
 ctx.fillStyle='#3b2714'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
 ctx.beginPath(); ctx.moveTo(x-74,y-22); ctx.lineTo(x+68,y-102); ctx.lineTo(x+74,y-90); ctx.lineTo(x-66,y-10); ctx.closePath();
 ctx.fill(); ctx.stroke();
 extWheel(ctx,x+48,y-38,28,8);
 // stacked weathered slate cairn stones
 [{dx:-66,w:66,h:54,c1:'#687b90',c2:'#2d394a'},{dx:-20,w:78,h:80,c1:'#788ca2',c2:'#354356'},
  {dx:28,w:56,h:52,c1:'#5a6d82',c2:'#263242'},{dx:-6,dy:-64,w:56,h:48,c1:'#8498ae',c2:'#3d4c60'}].forEach(b=>{
  const by=y+(b.dy||0),sg=ctx.createLinearGradient(x+b.dx,by-b.h,x+b.dx+b.w,by);
  sg.addColorStop(0,b.c1); sg.addColorStop(1,b.c2); ctx.fillStyle=sg;
  ctx.strokeStyle='#05070c'; ctx.lineWidth=2.2;
  ctx.beginPath(); ctx.moveTo(x+b.dx,by); ctx.lineTo(x+b.dx+b.w*.20,by-b.h);
  ctx.lineTo(x+b.dx+b.w*.78,by-b.h*.86); ctx.lineTo(x+b.dx+b.w,by); ctx.closePath(); ctx.fill(); ctx.stroke();
 });
 // weathered supply crate wedged at left front
 ctx.fillStyle='#452e1a'; ctx.strokeStyle='#05070c'; ctx.lineWidth=2;
 ctx.fillRect(x-86,y-36,38,34); ctx.strokeRect(x-86,y-36,38,34);
 ctx.strokeStyle='#1c232d'; ctx.lineWidth=2;
 ctx.beginPath(); ctx.moveTo(x-86,y-36); ctx.lineTo(x-48,y-2); ctx.stroke();
 // snow cap on top cairn boulder
 ctx.fillStyle='rgba(226,242,255,.86)';
 ctx.beginPath(); ctx.ellipse(x+22,y-110,25,6.5,0,Math.PI,0); ctx.fill();
 ctx.restore(); extSnowBase(ctx,x,y,98,16);
}
