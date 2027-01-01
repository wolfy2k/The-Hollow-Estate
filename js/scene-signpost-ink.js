/* The Hollow Estate · js/scene-signpost-ink.js
   The signposts in ink, laid from their painted parts (made by dev/make_ink_sign.py): the road's oak one, bare (assets/ink-sign.webp), and
   the Summit's, grey and under snow (assets/ink-trail.webp: the same pieces under the same names), and the lantern on them, which swings
   with the party's own flame in it. The boards with their words, and what the code draws until the pictures are here:
   scene-exterior-props.js, scene-interior-summit-land.js.
   Classic script (not a module): all js/ files share one global scope and load in index.html order. */
'use strict';
/** In px of the painted sheet, as in dev/make_ink_sign.py: f how much of them the picture keeps; pad round a board, its snow above the
 *  wood, the height of the wood; fade: how much of the second piece comes in softly. post, iron: virtual px per painted px. */
const SIGN_INK={f:.43,pad:10,top:34,wood:200,fade:60,post:.16};
/** Where the iron hangs in the lantern's own px (drawSignpostLantern): the hook and the ring meet at the point it swings from. */
const SIGN_IRON={bracket:[-3.4,4,26.4,20.9],lamp:[-10.8,-18.2,21.5,35.9],flag:[1.6,-4,57.4,27.5]}; // the flag's: extCampSignDressing
function signPart(key){ return (summitOn()?'trail-':'sign-')+key; }
function signInk(){ return inkHas(signPart('a')); }
/** A piece of the picture: its first `w` of the width and `h` of the height (in px of the picture), laid over a box. */
function signPiece(g,key,x,y,W,H,w=0,h=0){ const [gr,sx,sy,sw,sh]=INK_PROPS[signPart(key)];
 g.drawImage(inkPic(gr),sx,sy,w||sw,h||sh,x,y,W,H); }
/** A board of any length: its left part as long as needed, the tip over its end. */
function signWood(g,key,x0,y0,bw,bh){ const S=SIGN_INK,s=bh/S.wood,k=s/S.f;
 const A=INK_PROPS[signPart(key)],B=INK_PROPS[signPart(key+'-tip')];
 const y=y0-(S.pad+S.top)*s,left=x0-S.pad*s,tip=x0+bw+S.pad*s-B[3]*k,len=tip+S.fade*s-left;
 signPiece(g,key,left,y,len,A[4]*k,Math.min(A[3],len/k)); signPiece(g,key+'-tip',tip,y,B[3]*k,B[4]*k); }
/** The wood of a board in the colour of its road, its shadow, strap and the dark of a failing lamp. O: see drawSignBoard. */
function inkSignBoard(g,O){ const {x0,x1,y0,bw,bh,postX,hover,k,isLoc,isMs,hard}=O; g.imageSmoothingQuality='high';
 const art=isMs?'a':O.art,kind=hover?'-hot':isLoc?'-loc':isMs?'-ms':hard?'-hard':'',o=g.globalAlpha;
 g.globalAlpha=o*.6; signWood(g,art+'-shade',x0,y0+4,bw,bh); g.globalAlpha=o; signWood(g,art+kind,x0,y0,bw,bh);
 signMark(g,O); signPiece(g,'strap',clamp(postX,x0+11,x1-24)-4.5,y0-.5,9,bh+1);
 if(k<1){ g.globalAlpha=o*.5*(1-k); signWood(g,art+'-shade',x0,y0,bw,bh); g.globalAlpha=o; } } // dark wood, clear lettering
/** The post from its snow cap down, the foot laid over its lower end; a very tall one is drawn out a little. */
function inkSignPost(g,postX,topY,baseY){ const S=SIGN_INK,k=S.post/S.f,U=INK_PROPS[signPart('post')],F=INK_PROPS[signPart('post-foot')];
 const fade=S.fade*S.post,H=baseY-topY+9,v=Math.max(1,H/((U[4]+F[4])*k-fade)),foot=F[4]*k*v,up=H-foot+fade*v,x=postX-U[3]*k/2;
 g.save(); g.imageSmoothingQuality='high'; signPiece(g,'post',x,topY-5,U[3]*k,up,0,Math.min(U[4],up/(k*v)));
 signPiece(g,'post-foot',x,topY-5+H-foot,F[3]*k,foot); g.restore(); }
/** The Summit's way back, painted pointing right like every board (paintBackBoard turns it). */
function inkBackBoard(g,x0,y0,w,h,hover,k){ const o=g.globalAlpha; g.imageSmoothingQuality='high';
 g.globalAlpha=o*.6; signWood(g,'back-shade',x0,y0+4,w,h); g.globalAlpha=o; signWood(g,hover?'back-hot':'back',x0,y0,w,h);
 if(k<1){ g.globalAlpha=o*.5*(1-k); signWood(g,'back-shade',x0,y0,w,h); g.globalAlpha=o; } }
function inkSignIron(ctx,key){ const [x,y,w,h]=SIGN_IRON[key];
 sheetLay(ctx,'post.ink.'+signPart(key),x,y,w,h,g=>{ g.imageSmoothingQuality='high'; signPiece(g,key,x,y,w,h); }); }
/* Scrolled wrought-iron bracket and peaked gothic crossroads lantern in black iron, with the party's own glass and flame in it
   (lanternGlass: `left` 0..1 = how full). `lit` 0 (out) … 1 is its glow on the night around; a weak flame gutters. */
function drawSignpostLantern(ctx,t,postX,topY,pw,lit=1,left=1){
 const ink=signInk(),lx=postX-28,cy=topY+(ink?32:28),rm=reducedMotion();
 const gutter=rm||lit>=.6?1:1+(.6-lit)*Math.sin(t*9.7)*Math.sin(t*4.3);
 const glow=lit>0?(.76+.18*(rm?0:Math.sin(t*2.1))+.1*(flameFlicker(t,postX*.01)-.9))*gutter*(.8+.2*lit):0,R=22+52*lit;
 ctx.save(); ctx.translate(lx,topY); if(ink)inkSignIron(ctx,'bracket');
 else sheetLay(ctx,'post.bracket|'+pw,-3,2,33,29,g=>{ // its middle at 0, the post 28 to the right
  g.strokeStyle='#0d121a'; g.lineWidth=3; g.lineCap='round'; g.beginPath();
  g.moveTo(28-pw*.5,10); g.quadraticCurveTo(10,5,0,11); g.lineTo(0,13);
  g.moveTo(28-pw*.5,27); g.quadraticCurveTo(9,14,7,10); g.stroke(); }); ctx.restore();
 sceneLight(lx,cy,8+96*lit,10+90*lit,ctx.globalAlpha*(.3+.7*lit)); // a dying lamp clears little of the dark
 const q=Math.round(lit*8)/8; ctx.save(); ctx.globalCompositeOperation='screen'; // its colour in 9 steps, so 9 pictures at most
 softGlow(ctx,`0:255,${Math.round(190+22*q)},${Math.round(90+32*q)}:1 .55:255,168,72:.345 1:255,156,60:0`,lx,cy,R,R,.58*glow);
 ctx.restore();
 ctx.save(); ctx.translate(lx,topY+11); ctx.rotate(extSway(t,postX*.01)*.05); ctx.translate(0,17); // it swings from the bracket
 if(ink){ inkSignIron(ctx,'lamp'); ctx.translate(0,5.2); ctx.scale(.88,.75); } // the painted window is wider
 else{ sheetLay(ctx,'post.lamp'+(summitOn()?'|snow':''),-14,-20,28,35,postLampArt); ctx.translate(0,1.6); ctx.scale(.8,.8); }
 lanternGlass(ctx,0,0,left,t,rm); ctx.restore(); }
/** The lamp's black iron (up the summit with snow on its roof), round the middle of the glass's place. */
function postLampArt(g){ g.lineCap='round'; g.fillStyle='#171e28'; g.strokeStyle='#04070d'; g.lineWidth=1.8;
 g.beginPath(); g.moveTo(-10.5,-8); g.lineTo(0,-17); g.lineTo(10.5,-8); g.closePath(); g.fill(); g.stroke(); // roof
 if(summitOn()){ g.fillStyle='rgba(224,240,255,.85)'; // snow on it
  g.beginPath(); g.moveTo(-8.5,-8.5); g.lineTo(0,-16.5); g.lineTo(5,-11.5); g.closePath(); g.fill(); }
 g.fillStyle='#141a23'; g.beginPath(); g.rect(-7.6,-8,15.2,19.5); g.fill(); g.stroke(); // frame and foot
 g.fillRect(-9,11,18,2.4); }
