/* The Hollow Estate · js/scene-interior-summit-snow.js
   The snow of the summit close up: the ridge trail (trodden, its edges banked, boot prints in it) and the slope below it
   (hummocks of drifted snow lit by the moon, wind ripples, dry grass and bilberry poking through, stones), the snow ghosts
   of the top (spruces buried in rime), and the drifts passing right in front of the camera.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const SUM_STONE=['#a2aab8','#5c6472','#262b36'];
/** A closed, smooth, irregular outline round (x,y) as the current path. */
function sumBlob(g,x,y,rx,ry,sd,n=11,j=.2){ const p=[],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
 for(let i=0;i<n;i++){ const a=i/n*6.283,k=1-j/2+j*extHash(sd+i*1.37); p.push([x+Math.cos(a)*rx*k,y+Math.sin(a)*ry*k]); }
 const s=m(p[n-1],p[0]); g.beginPath(); g.moveTo(s[0],s[1]);
 for(let i=0;i<n;i++){ const e=m(p[i],p[(i+1)%n]); g.quadraticCurveTo(p[i][0],p[i][1],e[0],e[1]); } g.closePath(); }
/** Fill the current path lit from the upper left (colours light..dark), with a soft dark edge. */
function sumLit(g,x0,y0,x1,y1,cols,edge=.5){ const gr=g.createLinearGradient(x0,y0,x1,y1);
 cols.forEach((c,i)=>gr.addColorStop(i/(cols.length-1),c)); g.fillStyle=gr; g.fill();
 if(edge){ g.strokeStyle=`rgba(6,9,16,${edge})`; g.lineWidth=1.2; g.stroke(); } }
/** A rounded stone of quartzite. */
function sumStone(g,x,y,rx,ry,sd){ sumBlob(g,x,y,rx,ry,sd); sumLit(g,x-rx,y-ry,x+rx*.7,y+ry,SUM_STONE); }
/** A snow ghost (a spruce buried in rime): a leaning column of crusted lumps, lopsided, stubs of branches pushing out of
 *  it, a crooked tip; lit from the moon, blue in its hollows, rime feathers on its windward side. */
function sumSnowGhost(q,x,y,h,sd){ const n=13,lean=h*.16*(extHash(sd)-.35);
 for(let i=0;i<n;i++){ const f=i/n,side=extHash(sd+i*4.3)<.5?-1:1,cx=x+lean*f+side*h*.05*extHash(sd+i*2.1),cy=y-h*(.05+f*.86),
  w=h*.2*Math.pow(1-f,.7)*(.65+.6*extHash(sd+i*3.7)),hh=h*.075*(1.2-f*.4); // bottom up: each lump leans on the one below
  const g=q.createRadialGradient(cx-w*.4,cy-hh*.5,1,cx,cy,w*1.15); g.addColorStop(0,'#f4f8fd'); g.addColorStop(.5,'#c8d3e4');
  g.addColorStop(1,'#71809c'); q.fillStyle=g; q.beginPath();
  q.moveTo(cx-w,cy+hh*.3); q.bezierCurveTo(cx-w*1.05,cy-hh*.9,cx-w*.2,cy-hh*1.3,cx+w*.15,cy-hh); // a lump, its top heaped
  q.bezierCurveTo(cx+w*.7,cy-hh*1.1,cx+w*1.1,cy-hh*.2,cx+w*(1+.25*side),cy+hh*.5);
  q.quadraticCurveTo(cx,cy+hh*.9,cx-w,cy+hh*.3); q.fill();
  if(extHash(sd+i*9.1)<.35&&f<.75){ const bx=cx+side*w*.9,by=cy; q.fillStyle='#dfe7f2'; q.beginPath(); // a stub of a branch
   q.ellipse(bx+side*w*.25,by,w*.35,hh*.35,side*.3,0,6.283); q.fill(); } }
 q.fillStyle='#e6edf6'; q.beginPath(); q.moveTo(x+lean-h*.025,y-h*.9); q.quadraticCurveTo(x+lean+h*.02,y-h*1.08,x+lean+h*.06,y-h*1.02);
 q.quadraticCurveTo(x+lean+h*.02,y-h*.98,x+lean+h*.03,y-h*.9); q.fill(); // the crooked tip
 q.strokeStyle='rgba(60,74,104,.35)'; q.lineWidth=1.2; q.beginPath(); // hollows between the lumps
 for(let i=1;i<n-2;i+=2){ const f=i/n,cy=y-h*(.05+f*.86),w=h*.12*(1-f); q.moveTo(x+lean*f-w*.2,cy+h*.02); q.lineTo(x+lean*f+w,cy+h*.03); }
 q.stroke(); q.strokeStyle='rgba(236,244,252,.75)'; q.lineWidth=1.2; q.beginPath(); // rime feathers into the wind
 for(let i=0;i<12;i++){ const f=extHash(sd+i*5.3),yy=y-h*(.08+f*.8),xx=x+lean*f-h*.2*Math.pow(1-f,.7)*.8,l=4+8*extHash(sd+i*7.7);
  q.moveTo(xx,yy); q.lineTo(xx-l,yy-l*.25); } q.stroke(); }
/** Shapes dim in the cloud on the ridge behind (cloud and storm): spruces, snow ghosts and rocks, paler the further. */
function sumMistTile(band){ const h=PORTRAIT?140:220;
 return sumTile('mist'+band,1500,h,function*(q,w,H){ const col=band===2?'rgba(150,160,176,.55)':'rgba(40,52,72,.6)';
  q.fillStyle=col; q.beginPath(); q.moveTo(0,H); for(let x=0;x<=w;x+=30)q.lineTo(x,H-10-6*Math.sin(x*.011)); q.lineTo(w,H); q.fill();
  for(let i=0;i<14;i++){ if(i%2)yield; const x=(i+.5)*w/14+(extHash(i*2.7)-.5)*60,hh=H*(.35+.5*extHash(i*5.1));
   q.save(); q.globalAlpha=.55; if(band===2)sumSnowGhost(q,x,H-6,hh,i*5);
   else sumRimeSpruce(q,x,H-6,hh,.6,i*5); q.restore(); }
  q.globalCompositeOperation='source-atop'; q.fillStyle=band===2?'rgba(140,150,166,.55)':'rgba(70,84,110,.35)'; q.fillRect(0,0,w,H); }); }
/** One soft hummock of snow: shadowed under, lit on its moonward (left) top. */
function sumHummock(q,x,y,rw,rh){ sumGlow(q,x+.15*rw,y+.35*rh,rw,rh/rw,'22,30,52',.14);
 sumGlow(q,x-.18*rw,y-.25*rh,rw*.8,rh/rw,'222,232,246',.16); }
/** A soft round glow of colour rgb ('r,g,b') at alpha a, r wide, squashed to sy. */
function sumGlow(q,x,y,r,sy,rgb,a){ q.save(); q.translate(x,y); q.scale(1,sy); const g=q.createRadialGradient(0,0,2,0,0,r);
 g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(1,`rgba(${rgb},0)`); q.fillStyle=g; q.beginPath(); q.arc(0,0,r,0,6.283);
 q.fill(); q.restore(); }
/** A tuft of dry grass (bent by the west wind) or a bilberry twig poking out of the snow. */
function sumTuft(q,x,y,s,sd){ if(extHash(sd)<.6){ q.strokeStyle='rgba(196,176,128,.75)'; q.lineWidth=1.1; q.beginPath();
  for(let k=0;k<6;k++){ const l=s*(.5+.6*extHash(sd+k)),a=(extHash(sd+k*2.3)-.3)*.9; q.moveTo(x+k*1.6-4,y);
   q.quadraticCurveTo(x+k*1.6-4+l*.2,y-l*.6,x+k*1.6-4+Math.sin(a)*l+l*.35,y-l*Math.cos(a)); } q.stroke(); return; }
 q.strokeStyle='#2a3a30'; q.lineWidth=1.4; q.beginPath(); q.moveTo(x,y); q.lineTo(x+1,y-s); q.moveTo(x,y-s*.4); q.lineTo(x-s*.35,y-s*.75);
 q.moveTo(x+1,y-s*.6); q.lineTo(x+s*.4,y-s*.9); q.stroke(); q.fillStyle='#e6eef8'; q.fillRect(x-s*.4,y-s*.8,s*.3,1.5); }
/** The ridge trail and the slope under it falling away into the cloud (one tile, scrolled 1:1 with the party's steps), from `top` down
 *  to the foot of the screen. A fight stands a few pixels higher or lower: it gets the same picture (extLike), stretched to fit. */
function sumGround(ctx,band,top,camX,par){ const h=VH+40-top; sumScroll(ctx,sumGroundTile(band,h),camX,par,top,SUM_GPX,h); }
function sumGroundTile(band,h){ const low=SUM_CREST+pathUp()+pathDn(),kind='ground'+band+'|'+VW+'x'+VH,old=extLike(SUM_TILE,kind,h);
 return sumKept(old?old.key:kind+'|'+Math.round(h),1200,h,function*(q,w,H){ const crest=[];
  for(let x=0,u=0;x<=w;x+=10,u=x/w*6.283)crest.push([x,5.6+3.4*Math.sin(u*3)+1.4*Math.sin(u*11+1)+1.2*(extHash(x/10%120)-.5)]);
  q.save(); q.beginPath(); q.moveTo(0,H); crest.forEach(p=>q.lineTo(p[0],p[1])); q.lineTo(w,H); q.closePath();
  q.clip(); // the wind's own line against the sky
  intFade(q,0,0,w,H,0,0,0,H,[[0,'#b6c4d8'],[.1,'#7c8ca8'],[.5,'#3e4a64'],[1,band===2?'#363e4c':'#262f44']]);
  for(let r=0;r<3;r++){ const y0=low+10+r*(H-low-10)/3,rw=110+r*90; // hummocks: bigger the nearer
   for(let x=-rw;x<w+rw;x+=rw*(1.1+.9*extHash(r*13+x*.01))){ const y=y0+(extHash(x*.07+r)-.5)*30;
    for(const o of [-w,0,w])sumHummock(q,x+o,y,rw,rw*.14); } yield; }
  const D=[]; for(let i=0;i<34;i++)D.push([extHash(i*3.3+band)*w,low+14+Math.pow(extHash(i*5.7),.8)*(H-low-20),i]);
  D.sort((a,b)=>a[1]-b[1]); 
  for(const [n,[x,y,i]] of D.entries()){ if(n%9===8)yield; const l=(60+190*y/H)*(.6+.7*extHash(i*7.1)); // wind-carved drifts, far to near
   for(const o of [-w,0,w])sumSastruga(q,x+o,y,l,l*(.055+.05*extHash(i*2.9))); }
  yield; sumHareTracks(q,w,H,low+7); yield;
  for(let i=0;i<band*2;i++){ const x=extHash(i*9.3+band)*w,y=low+14+extHash(i*4.9)*(H-low-34),r=5+9*(y/H)*(.6+.6*extHash(i));
   sumBoulder(q,x,y,r,i*5+band); } // a few small stones, only higher up
  for(let c=0;c<(band===2?3:8);c++){ const x=extHash(c*6.7+1)*w,y=low+12+extHash(c*8.3)*(H-low-32),n=2+Math.floor(extHash(c*2.2)*4);
   oilDab(q,x,y+2,18+22*y/H,4+4*y/H,'24,34,58',.3); // grass in clumps, standing in its own hollow
   for(let k=0;k<n;k++)sumTuft(q,x+(k-n/2)*(6+9*y/H),y+(extHash(c+k*3)-.5)*8*y/H,(8+17*(y/H))*(.7+.5*extHash(c*5+k)),c*11+k); }
  sumTrail(q,w,SUM_CREST,low);
  intFade(q,0,0,w,H,0,H*.55,0,H,[[0,'rgba(10,14,26,0)'],[1,'rgba(10,14,26,.35)']]); q.restore(); },SUM_GPX); }
const SUM_CREST=13; // the ridge's own line lies this far above the trail
const SUM_GPX=1.5; // the ground is the nearest thing on screen: baked sharper than the hills
/** One sastruga: a drift the west wind carved, l long and h high. A long lit back rising to a crest, its steep lee side in shade. */
function sumSastruga(q,x,y,l,h){ const pk=[x+l*.68,y-h],end=[x+l,y+h*.25];
 const back=()=>{ q.beginPath(); q.moveTo(x,y); q.bezierCurveTo(x+l*.25,y-h*.15,x+l*.45,y-h*1.05,pk[0],pk[1]); };
 back(); q.quadraticCurveTo(x+l*.6,y+h*.5,x+l*.3,y+h*1.1); q.quadraticCurveTo(x+l*.12,y+h*.6,x,y); q.closePath();
 const a=q.createLinearGradient(0,y-h,0,y+h*1.1); a.addColorStop(0,'rgba(222,232,248,.42)'); a.addColorStop(1,'rgba(222,232,248,0)');
 q.fillStyle=a; q.fill();
 q.beginPath(); q.moveTo(pk[0],pk[1]); q.quadraticCurveTo(x+l*.9,y-h*.75,end[0],end[1]);
 q.quadraticCurveTo(x+l*.8,y+h*1.5,x+l*.38,y+h*1.5); q.quadraticCurveTo(x+l*.64,y+h*.45,pk[0],pk[1]); q.closePath();
 const b=q.createLinearGradient(0,y-h,0,y+h*1.5); b.addColorStop(0,'rgba(20,30,56,.5)'); b.addColorStop(1,'rgba(20,30,56,0)');
 q.fillStyle=b; q.fill();
 back(); const e=q.createLinearGradient(x,0,pk[0],0); e.addColorStop(0,'rgba(240,246,255,0)'); e.addColorStop(.8,'rgba(240,246,255,.6)');
 e.addColorStop(1,'rgba(240,246,255,.25)'); q.strokeStyle=e; q.lineWidth=1+h*.05; q.stroke(); }
/** A hare crossed here: two long hind prints side by side, two small ones in line behind them, bounding off downhill. */
function sumHareTracks(q,w,H,y){ let x=w*.42; const p=(px,py,a,b)=>{ q.fillStyle='rgba(30,42,72,.55)'; q.beginPath();
  q.ellipse(px,py,a,b,.25,0,6.283); q.fill(); q.fillStyle='rgba(232,240,252,.4)'; q.beginPath();
   q.ellipse(px+.6,py+b*.9,a*.9,b*.4,.25,0,3.14);
  q.fill(); };
 for(let i=0;y<H-6;i++){ const k=.7+1.5*y/H; p(x,y,3.4*k,1.2*k); p(x+1.5*k,y+3.4*k,3.4*k,1.2*k); p(x-8*k,y+1.2*k,1.7*k,.9*k);
  p(x-13*k,y+1.8*k,
   1.7*k,.9*k); x+=(30+10*extHash(i))*k; y+=(5+7*extHash(i*3.1))*k; } }
/** The trail along the crest, from y0 to y1 of the tile: a broad bed of trodden, greyer snow under the party's feet, cut into the
 *  slope. A lit bank on its far side with its shade, a heaped lip on the near one, boot prints both ways over its whole breadth. */
function sumTrail(q,w,y0,y1){ const deep=y1-y0,wv=(x,a,b,c)=>a*Math.sin(x/w*25.133+c)+b*Math.sin(x/w*62.83+c*2);
 const far=x=>y0+wv(x,1.5,.7,0),near=x=>y1+wv(x,2,1,1),line=(f,dy=0)=>{ q.beginPath(); for(let x=0;x<=w;x+=12)q.lineTo(x,f(x)+dy); };
 const bed=()=>{ line(far); for(let x=w;x>=0;x-=12)q.lineTo(x,near(x)); q.closePath(); };
 bed(); const g=q.createLinearGradient(0,y0,0,y1); g.addColorStop(0,'#46536c'); g.addColorStop(.25,'#6f7d98'); g.addColorStop(.7,'#66748f');
 g.addColorStop(1,'#4b5872'); q.fillStyle=g; q.fill(); q.save(); bed(); q.clip();
 for(let i=0;i<46;i++){ const x=extHash(i*3.9+2)*w,y=y0+extHash(i*6.1)*deep; // worn hollows and blown-in snow
  for(const o of [-w,0,w])oilDab(q,x+o,y,26+extHash(i)*50,1.8+extHash(i*2.7)*2.4,i%2?'214,226,244':'34,44,68',i%2?.3:.34); }
 for(let i=0,n=170;i<n;i++){ const x=(i+extHash(i*2.9)*.8)*w/n,k=.75+.45*((i*7)%5)/4,y=y0+4+(deep-8)*((i*7)%5)/4+(i%2?1.8:-1.8),d=i%3?1:-1;
  q.fillStyle='rgba(34,44,70,.55)'; q.beginPath(); q.ellipse(x,y,4*k,1.6*k,.08*d,0,6.283); q.fill();
  q.beginPath(); q.ellipse(x-5.2*k*d,y+.3,1.5*k,1.2*k,0,0,6.283); q.fill(); // the heel
  q.fillStyle='rgba(226,236,250,.36)'; q.beginPath(); q.ellipse(x+.6,y+1.2*k,3.6*k,.8*k,.08*d,0,3.14); q.fill(); }
 for(let i=0;i<14;i++){ const x=extHash(i*8.3)*w,y=y0+3+extHash(i*4.7)*(deep-7); sumStone(q,x,y,3+extHash(i)*3,1.8+extHash(i*3)*1.2,i*3); }
 q.restore(); line(far,1.6); q.strokeStyle='rgba(18,26,46,.45)'; q.lineWidth=3; q.stroke(); // the bank's shade on it
 line(far,-1); q.strokeStyle='rgba(240,246,253,.7)'; q.lineWidth=2; q.stroke();
 line(near,1); q.strokeStyle='rgba(232,241,252,.62)'; q.lineWidth=2.6; q.stroke(); // the near lip, lit
 line(near,3.4); q.strokeStyle='rgba(20,28,48,.22)'; q.lineWidth=2; q.stroke(); }
/** Drifts passing right in front of the camera, below the party's feet (none on phones: no room there). */
/** Driven snow, one picture of flakes and streaks that repeats both ways: laid behind the party and, faster, in front of it. */
function sumFlurryTile(){ return sumTile('flurry',720,520,(q,w,H)=>{ q.lineCap='round';
 for(let i=0;i<190;i++){ const x=extHash(i*2.17)*w,y=extHash(i*4.91)*H,near=extHash(i*7.7),l=5+near*near*34,r=.7+near*1.5;
  q.strokeStyle=`rgba(232,240,252,${(.22+.5*extHash(i*3.3)).toFixed(2)})`; q.lineWidth=r;
  for(const ox of [-w,0,w])for(const oy of [-H,0,H]){ q.beginPath(); q.moveTo(x+ox,y+oy); q.lineTo(x+ox+l,y+oy-l*.24); q.stroke(); } } }); }
/** It snows as hard as the wind blows (k: summitWind): nothing below a fresh breeze. sp: how fast, off: where the picture starts. */
function sumFlurry(ctx,t,k,top,sp,off){ const a=clamp((k-.5)*.85,0,.8); if(a<.02)return; const c=sumFlurryTile(),v=(260+300*k)*sp;
 const ox=extWrap(t*v+off,720),oy=extWrap(t*v*.24+off,520); ctx.save(); ctx.globalAlpha=a*(sp<1?.8:.55);
 for(let y=top-520+oy;y<VH;y+=520)for(let x=-ox;x<VW;x+=720)ctx.drawImage(c,x,y,720,520); ctx.restore(); }
function sumFrontTile(band){ return sumTile('front'+band,1900,110,(q,w,H)=>{
 for(let i=0;i<8;i++){ const x=(i+.3+extHash(i*3.1)*.4)*w/8,rw=170+extHash(i*5.7)*160,y=H*.7+extHash(i*2.3)*H*.2;
  for(const o of [-w,0,w]){ q.save(); q.translate(x+o,y); q.scale(1,.2); const g=q.createRadialGradient(rw*.25,-rw*.7,4,0,0,rw);
   g.addColorStop(0,band===2?'#8a96aa':'#7a8aa8'); g.addColorStop(.5,'#3a4864'); g.addColorStop(1,'#26324a'); q.fillStyle=g;
    q.beginPath(); q.arc(0,0,rw,0,6.283); q.fill(); const e=q.createLinearGradient(-rw,0,rw,0); // a lit rim, not an ink line
   e.addColorStop(.1,'rgba(200,216,240,0)'); e.addColorStop(.45,'rgba(200,216,240,.55)'); e.addColorStop(.9,'rgba(200,216,240,0)');
   q.strokeStyle=e; q.lineWidth=5; q.beginPath(); q.arc(0,0,rw-2,Math.PI,6.283); q.stroke(); q.restore(); } } }); }
