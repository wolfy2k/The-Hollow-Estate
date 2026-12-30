/* The Hollow Estate · js/scene-plates.js
   Canvas nameplates: HP/stress bars, status chips, intent chips, plate layout.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Plate metrics follow the Text-size setting through L.name: HP/stress
   numbers scale with it (bars grow to hold them), chip height likewise.
   The plate WIDTH is not touched — text shrinks to fit instead. */
let _pm=null;
function plateMetrics(){ if(_pm&&_pm.nm===L.name)return _pm; // memoised per Text-size/layout, no per-frame allocation
 const ts=clamp((G&&G.settings&&G.settings.text)||1,.9,1.3),fs=clamp(L.name*.86,10,15*ts),hpH=Math.round(fs*1.2),cfs=clamp(L.name*.86,10.5,14.5*ts);
 return _pm={nm:L.name,fs,hpH,stH:hpH-2,cfs,chipH:Math.round(cfs*1.26)}; }
/* Portrait combat plates share a full-size name row even when a long name needs smaller type. */
function combatPlateHeight(side){ const pm=plateMetrics();
 return 14+L.name+pm.hpH+(side==='hero'?3+pm.stH:0)+pm.chipH; }
/* Slim bars with the numbers inside them — the whole plate stays compact
   enough to live above the sprite's head. Returns the height used.
   o.pred = {lo,hi}: predicted damage drawn on the bar (solid = minimum,
   hatched pulsing = up to maximum, plus a KILL / DD tag). The pale strip
   between the live bar and u.trailHp is the damage trail. */
function drawBars(ctx,u,x,y,w,o){ o=o||{}; const pm=plateMetrics(),H=pm.hpH,frac=clamp(u.dispHp/u.maxHp,0,1);
 ctx.fillStyle='rgba(0,0,0,.85)'; ctx.fillRect(x-w/2,y,w,H);
 const bx=x-w/2+1,bw=w-2;
 ctx.fillStyle='rgba(96,44,50,.62)'; ctx.fillRect(bx,y+1,bw,H-2); // visible empty track, like the stress bar
 // damage trail: the HP just lost, pale, held then drained (drawUnit moves trailHp)
 const tf=u.trailHp!=null?clamp(u.trailHp/u.maxHp,0,1):frac;
 if(tf>frac+.002){ ctx.fillStyle='rgba(246,230,206,.88)'; ctx.fillRect(bx+bw*frac,y+1,bw*(tf-frac),H-2); }
 // HP thresholds at a glance: steady red, amber when hurt, bright alarm when critical
 ctx.fillStyle=u.dd?'#ff2e2e':frac>.5?'#c93a3a':frac>.25?'#e07a2e':'#ff4030';
 ctx.fillRect(bx,y+1,bw*frac,H-2);
 ctx.fillStyle='rgba(0,0,0,.65)';
 for(let q=1;q<4;q++)ctx.fillRect(x-w/2+(w*q/4)-.5,y+1,1,H-2); // quarter ticks: read HP without colour
 if(frac<=.25&&!u.dead){ctx.fillStyle='rgba(255,90,60,.55)';ctx.fillRect(bx,y+1,bw*frac,3);}
 // predicted damage on the target: solid = least it will do, hatched = up to the most
 let tag='';
 const pr=o.pred;
 if(pr&&u.hp>0){ const f0=clamp(u.hp/u.maxHp,0,1),f1=clamp((u.hp-pr.lo)/u.maxHp,0,1),f2=clamp((u.hp-pr.hi)/u.maxHp,0,1);
  ctx.fillStyle='#ffe9b0'; ctx.fillRect(bx+bw*f1,y+1,bw*(f0-f1),H-2);
  const hx=bx+bw*f2,hw=bw*(f1-f2);
  if(hw>.5){ const pa=o.rm?.75:.6+.3*Math.sin((o.t||0)*5.5);
   ctx.save();ctx.beginPath();ctx.rect(hx,y+1,hw,H-2);ctx.clip();
   ctx.fillStyle=`rgba(255,233,176,${pa*.5})`;ctx.fillRect(hx,y+1,hw,H-2);
   ctx.strokeStyle=`rgba(60,22,10,${pa})`;ctx.lineWidth=1.5;ctx.beginPath();
   for(let hh=hx-H;hh<hx+hw;hh+=5){ctx.moveTo(hh,y+H);ctx.lineTo(hh+H,y);}ctx.stroke();ctx.restore(); }
  if(u.side==='hero'){ if(!u.dd&&pr.hi>=u.hp)tag='DD'; }
  else if(pr.hi>=u.hp)tag=pr.lo>=u.hp?Tx('KILL'):Tx('KILL?'); }
 ctx.strokeStyle=frac<=.25?'rgba(255,120,90,.8)':'rgba(232,207,148,.35)';ctx.lineWidth=1;ctx.strokeRect(x-w/2+.5,y+.5,w-1,H-1);
 // numbers: compact glyph prefix + crisp dark backing behind digits so hatches never obscure them
 const hpTxt=Math.max(0,Math.round(u.hp))+'/'+u.maxHp,lt=tag||'♥';
 let f=pm.fs; ctx.font=`700 ${f}px "Crimson Pro",serif`;
 const tw=ctx.measureText(hpTxt).width+ctx.measureText(lt).width+12;
 if(tw>w-2){ f=Math.max(10,f*(w-2)/tw); ctx.font=`700 ${f}px "Crimson Pro",serif`; }
 const ty=y+H/2+f*.34,numW=ctx.measureText(hpTxt).width;
 ctx.fillStyle='rgba(4,7,12,.72)';
 ctx.fillRect(x+w/2-numW-6,y+1,numW+5,H-2);
 ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.92)';ctx.textAlign='left';
 if(tag){ const tgw=ctx.measureText(tag).width+6;
  ctx.fillStyle='rgba(164,35,42,.96)';ctx.fillRect(x-w/2+1,y+1,tgw,H-2);
  ctx.fillStyle='#fff';ctx.fillText(tag,x-w/2+4,ty); }
 else{ const lw=ctx.measureText(lt).width;
  ctx.fillStyle='rgba(4,7,12,.58)';ctx.fillRect(x-w/2+1,y+1,lw+5,H-2);
  ctx.fillStyle='#ffb8b2';ctx.strokeText(lt,x-w/2+3,ty);ctx.fillText(lt,x-w/2+3,ty); }
 ctx.textAlign='right';ctx.fillStyle='#fff';
 ctx.strokeText(hpTxt,x+w/2-3,ty);ctx.fillText(hpTxt,x+w/2-3,ty);
 if(u.side!=='hero')return H;
 return drawStressBar(ctx,u,x,y,w,pm,H,bx,bw,f);
}
/* Stress bar below HP for hero plates. */
function drawStressBar(ctx,u,x,y,w,pm,H,bx,bw,f){
 const sf=clamp((u.dispStress!=null?u.dispStress:u.hero.stress)/200,0,1),y2=y+H+3,SH=pm.stH;
 ctx.fillStyle='rgba(0,0,0,.85)'; ctx.fillRect(x-w/2,y2,w,SH);
 ctx.fillStyle='rgba(58,66,92,.78)'; ctx.fillRect(bx,y2+1,bw,SH-2);
 ctx.fillStyle=u.hero.stress>=150?'#ff4030':u.hero.stress>=100?'#ff8a3a':u.hero.stress>=60?'#ffd76a':'#9db8ff';
 ctx.fillRect(bx,y2+1,bw*sf,SH-2);
 ctx.save();ctx.beginPath();ctx.rect(bx,y2+1,bw*sf,SH-2);ctx.clip();
 ctx.strokeStyle='rgba(10,14,20,.52)';ctx.lineWidth=1.5;ctx.beginPath();
 for(let sx=x-w/2-SH;sx<x+w/2;sx+=6){ctx.moveTo(sx,y2+SH);ctx.lineTo(sx+SH-1,y2);}ctx.stroke();ctx.restore();
 // resolve-test tick at 100/200 (drawn before text backing so it never cuts across digits)
 ctx.fillStyle='rgba(255,255,255,.88)';ctx.fillRect(x-.75,y2-.5,1.5,SH+1);
 const stNum=Math.round(u.hero.stress)+'/200',stLbl=u.hero.stress>=100?'⚠':'↯'; let f2=f; // ⚠ past the breaking point: shape, not only colour
 ctx.font=`700 ${f2}px "Crimson Pro",serif`;
 const sw2=ctx.measureText(stNum).width+ctx.measureText(stLbl).width+12;
 if(sw2>w-2){ f2=Math.max(10,f2*(w-2)/sw2); ctx.font=`700 ${f2}px "Crimson Pro",serif`; }
 const sty=y2+SH/2+f2*.34,numW=ctx.measureText(stNum).width,lblW=ctx.measureText(stLbl).width;
 ctx.fillStyle='rgba(4,7,12,.76)';
 ctx.fillRect(x-w/2+1,y2+1,lblW+5,SH-2);
 ctx.fillRect(x+w/2-numW-6,y2+1,numW+5,SH-2);
 ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.92)';
 ctx.textAlign='left';ctx.fillStyle=u.hero.stress>=100?'#ffd08a':'#c9d6ff';
 ctx.strokeText(stLbl,x-w/2+3,sty);ctx.fillText(stLbl,x-w/2+3,sty);
 ctx.textAlign='right';ctx.fillStyle='#fff';
 ctx.strokeText(stNum,x+w/2-3,sty);ctx.fillText(stNum,x+w/2-3,sty);
 return H+3+SH;
}
/* the intent chip's own glyph per kind (⚔ attack, ⚔+ heavy, ⚔⚔ all, ↯ dread,
   ● bleed, ☣ blight, ⇤ moving); label colours come from intentOf */
const INTENT_GLYPH={unseen:'?',attack:'⚔',heavy:'⚔+',aoe:'⚔⚔',stress:'↯',bleed:'●',blight:'☣',dot:'☣',move:'⇤'};
/* The enemy's intent for the plate. Outside the anim phase this may call
   intentOf (it rolls the next skill once and keeps it — exactly what the
   telegraph always did), memoised so it is not recomputed every frame.
   DURING anim it NEVER calls intentOf: the acting enemy has already
   cleared nextSkill, so intentOf would re-roll the next skill. It reads
   the cache instead (set here, and by enemyAct). */
function intentCached(u,C){ if(C.phase==='anim')return u._intent||null;
 const key=C.round+'|'+C.activeUid+'|'+C.heroes.length+'|'+C.enemies.indexOf(u)+'|'+(u.stun?1:0)+'|'+u.nextSkill
  +'|'+C.heroes.map(h=>h.taunt>0&&!h.stun?1:0).join('');
 if(!u._intent||u._intentKey!==key){ u._intent=intentOf(u); u._intentKey=key; }
 return u._intent; }
/** A small shield, centred on x, y: the guard's chip and the end of the guard line (drawn: fonts rarely have the sign). */
function shieldMark(ctx,x,y,h,col){ const w=h*.42; ctx.save(); ctx.fillStyle=col; ctx.beginPath();
 ctx.moveTo(x-w,y-h*.42); ctx.quadraticCurveTo(x,y-h*.62,x+w,y-h*.42); ctx.lineTo(x+w,y);
 ctx.quadraticCurveTo(x+w*.8,y+h*.35,x,y+h*.55); ctx.quadraticCurveTo(x-w*.8,y+h*.35,x-w,y); ctx.closePath(); ctx.fill(); ctx.restore(); }
/** Who guards whom: a gold line along the floor from the guard to the guarded, a shield at the guarded end. */
function drawGuardLinks(ctx,C,t,rm){ C.heroes.forEach(u=>{ const g=!u.dead&&guardOf(u); if(!g)return;
 const x0=g.homeX,y0=g.homeY+6,x1=u.homeX,y1=u.homeY+6,mx=(x0+x1)/2,my=Math.max(y0,y1)+(PORTRAIT?14:20);
 const line=(w,col)=>{ ctx.lineWidth=w; ctx.strokeStyle=col; ctx.beginPath(); ctx.moveTo(x0,y0);
  ctx.quadraticCurveTo(mx,my,x1,y1); ctx.stroke(); };
 ctx.save(); ctx.lineCap='round'; line(6,'rgba(20,12,4,.6)'); ctx.setLineDash([9,6]); ctx.lineDashOffset=rm?0:-t*14;
 line(2.6,'rgba(255,215,106,.95)');
 ctx.restore(); const sx=(x0+2*mx+x1)/4,sy=(y0+2*my+y1)/4;
 shieldMark(ctx,sx,sy,21,'rgba(20,12,4,.85)'); shieldMark(ctx,sx,sy,16,'#ffd76a'); }); }
/* Statuses as small coloured signs on the plate, without boxes — full names live in the
   tap-to-inspect preview, never as text stacked over the body. The intent
   chip ([glyph,col,true]) is always leftmost; chipRow picks what
   fits, the rest is "+n". */
function statusChips(u){ const chips=[],C=EXP&&EXP.combat;
 // only bosses' rooms (and the Alpha) show every intent; elsewhere a shadow announces the big attacks (combat-foes.js)
 if(u.side==='enemy'&&C&&!u.stun&&!u.dead&&plainIntent(u)){
  const it=intentVeil(intentCached(u,C));
  if(it)chips.push([INTENT_GLYPH[it.kind]||it.label.split(' ')[0],it.lured?'#ff9a4a':it.col,true,it.short||'',it.tgt||'']); }
 if(u.dd)chips.push([`☠ ${Tx('DD')}`,'#ff5040']);
 if(u.taunt>0)chips.push(['‼'+u.taunt,'#ff9a4a']);
 if(u.guard&&guardOf(u))chips.push([String(u.guard.r),'#ffd76a',false,'','','shield']);
 if(u.block>0)chips.push(['½'.repeat(u.block),'#bfe3ff']);
 if(u.ward>0)chips.push(['∞'+u.ward,'#ffe9b8']);
 if(u.riposte)chips.push(['⚔'+u.riposte.r,'#ffd76a']);
 if(u.dots&&u.dots.bleed)chips.push(['●'+u.dots.bleed.rounds,'#ff6a5c']);
 if(u.dots&&u.dots.blight)chips.push(['☣'+u.dots.blight.rounds,'#9fe86a']);
 if(u.stun)chips.push(['★','#ffe9a8']); else if(u.dazed>0)chips.push(['☆'+u.dazed,'#ffe9a8']);
 if(u.mark>0)chips.push(['◎'+u.mark,'#ff9ecf']);
 const buffR=(u.buffs||[]).filter(b=>Object.values(b.mod).some(v=>v>0));
 const debuffR=(u.buffs||[]).filter(b=>Object.values(b.mod).some(v=>v<0));
 if(debuffR.length)chips.push(['▼'+Math.max(...debuffR.map(b=>b.rounds)),'#c9a7e8']);
 if(buffR.length)chips.push(['▲'+Math.max(...buffR.map(b=>b.rounds)),'#ffe9b8']);
 if(u.side==='hero'&&u.hero.affliction)chips.push(['✶','#ffab9e']);
 if(u.side==='hero'&&u.hero.virtue)chips.push(['✦','#7fd4c9']);
 return chips; }
/** THE plate behind a label in the scene (a door, an object, the way back): flat and dark with a thin gold line under it; pointed at,
 *  it warms and the line turns amber, like a chosen button. */
function tagPlate(ctx,x,y,w,h,hover){ x=Math.round(x); y=Math.round(y); // whole pixels: the thin line is as clear on every plate
 ctx.fillStyle=hover?'rgba(52,37,14,.95)':'rgba(14,13,12,.86)'; ctx.beginPath(); ctx.roundRect(x,y,w,h,3); ctx.fill();
 ctx.fillStyle=hover?'#e8a33d':'rgba(201,164,92,.5)'; ctx.fillRect(x+2,y+h-(hover?2:1),w-4,hover?2:1); }
/* One compact plate — name, bars, status chips — drawn entirely above the
   sprite's head with clearance, sized to the rank spacing so neighbouring
   plates never collide. o.headY is the top of the sprite. o.reserve keeps
   the chip row's height even when empty (combat), so plates hold still as
   statuses come and go; the plate rect is cached on the unit (u._plate)
   for plate-aware floaters. */
function drawPlate(ctx,o){ const w=clamp(L.spacing-8,56,112),pm=plateMetrics(),u=o.unit,{label,ns}=plateName(o.label,w,u.side);
 const barsH=u.side==='hero'?pm.hpH+3+pm.stH:pm.hpH;
 const chipsH=(o.chips&&o.chips.length)||o.reserve?pm.chipH+3:0;
 const nameH=o.reserve&&PORTRAIT?L.name:ns;
 const hgt=o.reserve&&PORTRAIT?combatPlateHeight(u.side):4+nameH+3+barsH+chipsH+4;
 const bottom=o.headY-(o.reserve&&compactCombatRanks()?8:PORTRAIT&&o.reserve?11:13);
 const top=Math.max(L.stageTop+3,bottom-hgt); // never slide under the top bar
 // a plate never leaves the screen, even for an edge-rank figure
 const px=clamp(o.x,w/2+4,Math.max(w/2+4,VW-w/2-4))+(o.dx||0);
 const lowHp=u.side==='hero'&&(u.dd||(u.hp>0&&u.hp/u.maxHp<=.25));
 const hiStr=u.side==='hero'&&u.hero&&(u.hero.stress>=100||!!u.hero.affliction);
 const danger=o.danger||(lowHp?'hp':hiStr?(u.hero.stress>=150?'panic':'stress'):null);
 const col=o.labelCol||(lowHp?'#ff8b7a':danger==='panic'?'#ffb88a':'#f3e5c0');
 const body=g=>{ g.fillStyle=PLATE_BG[danger||'']||PLATE_BG['']; g.beginPath(); g.roundRect(px-w/2,top,w,hgt,3); g.fill();
  g.font=`700 ${ns}px Cinzel,serif`; g.textAlign='center'; g.fillStyle=col; g.fillText(label,px,top+4+ns*.92);
  drawBars(g,u,px,top+4+nameH+3,w-10,o); plateChips(g,o.chips,px,top+4+nameH+3+barsH+3,w,pm); };
 ctx.save(); ctx.globalAlpha*=o.alpha!=null?o.alpha:1;
 if(o.pred&&!o.rm&&o.pred.hi>o.pred.lo)body(ctx); // the hatched part of the bar pulses
 else still(ctx,'plate|'+(u.side==='hero'?'h'+u.hero.id:u.uid),plateKey(o,label,ns,w,hgt,danger,col),px-w/2-3,top-3,w+6,hgt+6,body);
 plateRims(ctx,o,danger,px,top,w,hgt); ctx.restore();
 const rect={top,w,x:px,bot:top+hgt};
 if(o.reserve)u._plate=rect;
 return rect; }
const PLATE_BG={hp:'rgba(28,6,9,.88)',panic:'rgba(26,11,8,.86)',stress:'rgba(18,10,26,.86)','':'rgba(14,13,12,.86)'};
/** All that the resting picture of a plate shows. */
function plateKey(o,label,ns,w,hgt,danger,col){ const u=o.unit,r=v=>v==null?'':(+v).toFixed(2);
 return [label,ns,L.name,w,hgt,danger,col,u.hp,u.maxHp,r(u.dispHp),r(u.trailHp),u.dd?1:0,u.dead?1:0,u.hero?u.hero.stress:'',r(u.dispStress),
  o.pred?o.pred.lo+'-'+o.pred.hi:'',(o.chips||[]).join(';')].join('|'); }
const PLATE_NAMES=/** @type {Map<string,{label:string,ns:number}>} */(new Map());
/** The name on a plate w wide and its type size, measured once. */
function plateName(label,w,side){ const key=[label,w,L.name,side].join('|'); let r=PLATE_NAMES.get(key); if(r)return r;
 const q=textRuler(); let ns=L.name; q.font=`700 ${ns}px Cinzel,serif`; let tw=q.measureText(label).width;
 // a two-word foe that would need tiny type goes by its last word (Snowdrift Stalker: Stalker)
 if(side==='enemy'&&tw*12>ns*(w-12)&&label.includes(' ')){ label=label.split(' ').pop(); tw=q.measureText(label).width; }
 if(tw>w-12)ns=Math.max(10.5,ns*(w-12)/tw);
 if(PLATE_NAMES.size>60)PLATE_NAMES.clear(); PLATE_NAMES.set(key,r={label,ns}); return r; }
/** The lines round a plate: who acts, who can be hit, who is in danger (this one pulses). */
function plateRims(ctx,o,danger,px,top,w,hgt){ if(!o.accent&&!danger)return;
 const c=danger==='hp'?'255,74,58':danger==='panic'?'255,120,64':'210,136,255';
 const dCol=danger?`rgba(${c},${o.rm?.92:.58+.38*Math.abs(Math.sin((o.t||0)*3.8))})`:null;
 ctx.beginPath(); ctx.roundRect(px-w/2,top,w,hgt,3); ctx.strokeStyle=o.accent||dCol; ctx.lineWidth=o.accentW||2; ctx.stroke();
 if(o.accent&&dCol){ ctx.strokeStyle=dCol;ctx.lineWidth=1.4;
  ctx.beginPath();ctx.roundRect(px-w/2+2,top+2,w-4,hgt-4,2);ctx.stroke(); } }
/** The signs of a plate that find room side by side, so that none ever stands on the next hero's plate: three at most, the first matter
 *  most, the rest are counted ("+2"). First with their words, then closer together and a little smaller, then one sign fewer. */
function chipRow(ctx,list,room,pm){ const CH=pm.chipH,gap=3;
 // intent chip: glyph + word + target ranks ("● Bleed ›1–2"), shortened step by step when space is tight
 const text=([glyph,,intent,short,tgt],brief)=>!intent?(brief?glyph.split(' ')[0]:glyph)
  :glyph+(short&&!brief?' '+short:'')+(tgt?(tgt==='all'?' ›all':' ›'+tgt):'');
 const lay=(chips,cfs,brief,pad,least)=>{ ctx.font=`700 ${cfs}px "Crimson Pro",serif`;
  const labels=chips.map(c=>text(c,brief)),icW=chips.map(c=>c[5]?CH*.72:0),
   widths=labels.map((txt,i)=>Math.max(least,ctx.measureText(txt).width+pad+icW[i]));
  return {chips,labels,icW,widths,cfs,gap,total:widths.reduce((a,b)=>a+b,0)+(chips.length-1)*gap}; };
 for(let n=Math.min(list.length,3);;n--){ const rest=list.length-n,chips=rest?[...list.slice(0,n),['+'+rest,'#d8e2f0']]:list;
  let row=lay(chips,pm.cfs,false,8,CH+4); if(row.total<=room)return row;
  row=lay(chips,pm.cfs,true,7,CH); if(row.total<=room)return row;
  const least=Math.max(10,pm.cfs*.82); row=lay(chips,pm.cfs,true,2,0);
  if(row.total>room)row=lay(chips,Math.max(least,pm.cfs*room/row.total*.98),true,2,0);
  if(row.total<=room||n===1)return row; } }
/** The row of statuses (and the intent) at the foot of a plate; cy2 its top. */
function plateChips(ctx,list,px,cy2,w,pm){ if(!list||!list.length)return;
 const CH=pm.chipH,{chips,labels,icW,widths,cfs,gap,total}=chipRow(ctx,list,w-8,pm); let cx=px-total/2; ctx.textAlign='center';
 chips.forEach(([,col,,,,icon],i)=>{ const cw=widths[i];
  ctx.fillStyle=col;ctx.fillText(labels[i],cx+cw/2+icW[i]/2,cy2+CH/2+cfs*.34); // a word in its colour is enough: the plate is its frame
  if(icon)shieldMark(ctx,cx+3+icW[i]/2,cy2+CH/2,CH*.6,col);
  cx+=cw+gap; }); }
