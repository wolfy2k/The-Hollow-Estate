/* The Hollow Estate · js/scene-interior-rooms.js
   What tells one estate room from another: the look table (INT_ROOMS: what stands on the wall and on the floor), the stone walls,
   and the furniture of the library, strongroom, servants' room, Steward's hall, empty room and cellar.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Per look: `wall` = large pieces in turn between the doors, `small` = narrow gaps in turn, `near` = pieces on the floor, `lit` = candles.
 *  @type {Record<string,{wall:string[],small:string[],near:string[],lit:boolean,guest?:number}>} */
const INT_ROOMS={
 hall:{wall:['window','portrait'],small:['sconce','portrait'],near:['coats','heap'],lit:true},
 gallery:{wall:['window','hearth','window','portrait'],small:['sconce','portrait'],near:['chair','table','heap'],lit:true},
 library:{wall:['shelf','window','shelf','shelf'],small:['sconce','portrait'],near:['books','lectern','books'],lit:true},
 vault:{wall:['rack','slit','grille'],small:['sconce','slit'],near:['sacks','crate'],lit:true},
 servants:{wall:['dresser','fire','window','pegs'],small:['pegs','sconce'],near:['stool','bucket'],lit:true},
 steward:{wall:['banner','window','clock','window'],small:['sconce','banner'],near:['candles','candles','chair'],lit:true},
 empty:{wall:['window','ghost'],small:['ghost'],near:['sheet','heap','sheet'],lit:false}};
/** Which look a room wears. */
function intLook(r){ if(prisonOn())return prisonLook(r); if(mineOn())return mineLook(r);
 return{boss:'steward',entrance:'hall',curio:'library',treasure:'vault',rest:'servants',empty:'empty'}[r.type]||'gallery'; }
const INT_PIECES=()=>({shelf:intShelf,rack:intRack,grille:intGrille,slit:intSlit,dresser:intDresser,pegs:intPegs,fire:intFire,
 banner:intBanner,clock:intClock,ghost:intGhost,casks:intCasks,wine:intWine,chains:intChains});
const INT_FLOOR_PIECES=()=>({coats:intCoats,heap:intHeap,chair:intChair,table:intTable,books:intBooks,lectern:intLectern,sacks:intSacks,
 crate:intCrate,stool:intStool,bucket:intBucket,candles:intCandles,sheet:intSheet,barrel:intBarrel});
function intMix(c,v){ return `rgb(${c.map(x=>clamp(Math.round(x*v),0,255)).join()})`; }
/** Upright box lit from the left, inked: x centre, y top. */
function intBox(q,x,y,w,h,c,lw=1.6){ intFade(q,x-w/2,y,w,h,x-w/2,0,x+w/2,0,[[0,intMix(c,1.12)],[.5,intMix(c,.86)],[1,intMix(c,.5)]]);
 q.strokeStyle=INT_INK; q.lineWidth=lw; q.strokeRect(x-w/2,y,w,h); }

/* ---- stone rooms ---- */
/** Dressed blocks in uneven courses: the vault and the cellar. */
function intStoneWall(q,W,y0,y1,col,U,seed){ const bh=clamp(U*.092,20,40); q.fillStyle='#0b0d11'; q.fillRect(0,y0,W,y1-y0);
 for(let y=y0,j=0;y<y1;j++){ const h=Math.min(y1-y,bh*(.82+.36*extHash(seed+j*3.3)));
  for(let x=-extHash(seed+j*7.1)*bh*2,i=0;x<W;i++){ const v=extHash(seed+i*5.3+j*11.9),w=bh*(1.2+1.5*extHash(i*2.7+j*4.1+seed));
   q.fillStyle=intMix(col,.66+.6*v); q.beginPath(); q.roundRect(x+1,y+1,w-2,h-2,3); q.fill();
   q.fillStyle='rgba(220,230,242,.13)'; q.fillRect(x+3,y+1.5,w-6,1.5); q.fillStyle='rgba(0,0,0,.36)'; q.fillRect(x+2,y+h-4,w-4,2.6);
   if(v>.86){ q.fillStyle='rgba(0,0,0,.45)'; intPoly(q,[[x+w,y],[x+w-9,y],[x+w-4,y+8],[x+w,y+11]]); q.fill(); } // chipped corner
   x+=w; }
  y+=h; } }
/** Low barrel vault over the stone rooms: ribs springing from corbels, dark between them. */
function intVaultTop(q,W,top,col,U){ const n=Math.max(2,Math.round(W/(U*.95))),st=W/n,h=U*.16;
 for(let i=0;i<n;i++){ const x=i*st; q.beginPath(); q.moveTo(x,-2); q.lineTo(x,top+h); q.quadraticCurveTo(x+st/2,top-h*.75,x+st,top+h);
  q.lineTo(x+st,-2); q.closePath(); q.fillStyle='#07090c'; q.fill();
  for(const [lw,c] of [[13,INT_INK],[10,intMix(col,.74)],[2,intMix(col,1.2)]]){ q.strokeStyle=String(c); q.lineWidth=Number(lw);
   q.beginPath(); q.moveTo(x,top+h); q.quadraticCurveTo(x+st/2,top-h*.75,x+st,top+h); q.stroke(); } }
 for(let i=0;i<=n;i++){ intPoly(q,[[i*st-15,top+h-5],[i*st+15,top+h-5],[i*st+8,top+h+13],[i*st-8,top+h+13]]);
  intInk(q,intMix(col,.9),1.5); }
 intFade(q,0,top+h*.2,W,h*2.2,0,top+h*.2,0,top+h*2.4,[[0,'rgba(2,3,7,.5)'],[1,'rgba(2,3,7,0)']]); }
/** A small barred opening high under the vault; the moon still finds it. */
function intSlit(q,g,it,out){ const w=it.w*.42,h=g.U*.2,x=it.x,y=g.top-g.T+g.U*.2,hw=w/2; doorArch(q,x,hw+9,y-9,y+h+7);
 intInk(q,'#4a525e',2);
 q.globalCompositeOperation='destination-out'; doorArch(q,x,hw,y,y+h); q.fillStyle='#000'; q.fill();
  q.globalCompositeOperation='source-over';
 out.wins.push({x:g.xL+x-hw,y:g.T+y,w,h}); doorArch(q,x,hw,y,y+h); q.strokeStyle=INT_INK; q.lineWidth=2.4; q.stroke();
 intBars(q,[.2,.5,.8].map(f=>[[x-hw+w*f,y+(f===.5?1:h*.14)],[x-hw+w*f,y+h]]),3,'#2b313b');
 q.fillStyle='#dfeaf5'; q.beginPath(); q.ellipse(x,y+h+1,hw,4,0,Math.PI,0); q.fill(); }

/* ---- library ---- */
const INT_BOOKS=[[84,42,44],[46,60,72],[86,72,42],[50,70,52],[98,78,54],[58,46,66],[34,34,40]];
/** Run of books standing on a board at y, from x to x+w, at most h tall; some lean, some are gone. */
function intBookRow(q,x,y,w,h,sd){ for(let a=x,i=0;a<x+w-3;i++){ const v=extHash(sd+i*3.7);
  const b=Math.max(3,h*(.1+.14*v)),bh=h*(.62+.32*extHash(sd*2+i*5.1));
  if(extHash(sd+i*9.7)>.9){ a+=b*3; continue; } // a gap in the row
  if(a+b>x+w)break; const c=INT_BOOKS[extHash(sd+i*6.1)*INT_BOOKS.length|0],lean=v>.88;
  q.save(); q.translate(a,y); if(lean)q.rotate(-.17); q.fillStyle=intMix(c,.55+.5*extHash(i+sd)); q.fillRect(0,-bh,b,bh);
  q.fillStyle='rgba(255,240,215,.14)'; q.fillRect(.6,-bh,1,bh); q.fillStyle='rgba(0,0,0,.45)'; q.fillRect(b-1,-bh,1,bh);
  if(v>.4){ q.fillStyle='rgba(206,166,92,.5)'; q.fillRect(1,-bh*.82,b-2,1.2); q.fillRect(1,-bh*.24,b-2,1.2); }
  q.restore(); a+=b+(lean?h*.16:.4); } }
/** Tall carved bookcase. */
function intShelf(q,g,it,_o,pal){ const H=g.J-g.T,w=it.w*1.1,h=g.U*.76,x=it.x,y=H-h;
 const c=[78,54,38],n=5,in0=x-w*.44,iw=w*.88,y0=y+h*.07,rh=h*.8/n;
 q.fillStyle='rgba(2,3,6,.5)'; q.fillRect(x-w/2-5,y,w+12,h); intBox(q,x,y,w,h+2,c,2); q.fillStyle='#0a0808'; q.fillRect(in0,y0,iw,rh*n);
 for(let j=0;j<n;j++){ const by=y0+rh*(j+1)-3; intBookRow(q,in0+2,by,iw-4,rh-5,it.seed+j*17.3);
  intFade(q,in0,by-rh+3,iw,rh*.5,0,by-rh+3,0,by-rh*.5,[[0,'rgba(0,0,0,.62)'],[1,'rgba(0,0,0,0)']]);
  q.fillStyle=pal.wood[2]; q.fillRect(in0,by,iw,3.4); q.fillStyle='rgba(0,0,0,.6)'; q.fillRect(in0,by+3,iw,1.4); }
 q.fillStyle=INT_INK; q.fillRect(x-1.5,y0+rh*n+4,3,h*.1); intTexture(q,x-w/2,y,w,h,.45);
 intBox(q,x,y-h*.035,w*1.1,h*.06,[96,68,46]); intBox(q,x,H-h*.04,w*1.06,h*.04+2,[70,48,33]);
 q.fillStyle='rgba(222,234,246,.5)'; q.beginPath(); q.ellipse(x-w*.1,y-h*.035,w*.34,3,0,Math.PI,0); q.fill(); // dust and snow
 q.strokeStyle='rgba(200,212,226,.2)'; q.lineWidth=.8; q.beginPath(); const cx=in0+iw,cy=y0;
 for(let i=0;i<4;i++){ q.moveTo(cx,cy); q.lineTo(cx-rh*(.25+.2*i),cy+rh*(.85-.2*i)); } q.arc(cx,cy,rh*.5,1.6,3.1); q.stroke(); }
/** Books fallen in a heap, one lying open. */
function intBooks(q,x,y,k,sd){ intShadow(q,x,y,56*k); let Y=y;
 for(let i=0;i<5;i++){ const c=INT_BOOKS[extHash(sd+i*2.3)*INT_BOOKS.length|0];
  const w=(40-i*2+8*extHash(sd+i))*k,h=7*k,dx=(extHash(sd*3+i)-.5)*14*k;
  q.beginPath(); q.rect(x-w/2+dx,Y-h,w,h); intInk(q,intMix(c,.85),1.4); q.fillStyle='#a89b7f';
  q.fillRect(x-w/2+dx+w*.9,Y-h+1.6*k,w*.08,h-3*k); Y-=h; }
 q.beginPath(); q.moveTo(x+36*k,y-2*k); q.quadraticCurveTo(x+48*k,y-13*k,x+60*k,y-4*k); q.quadraticCurveTo(x+72*k,y-13*k,x+86*k,y-2*k);
  q.closePath();
 intInk(q,'#a99c80',1.4); }
function intLectern(q,x,y,k){ intShadow(q,x,y,46*k); q.save(); q.translate(x,y); q.scale(k,k);
 intBars(q,[[[0,0],[0,-78]],[[-20,0],[0,-12],[20,0]]],7,'#4a3425'); intPoly(q,[[-34,-76],[26,-100],[34,-90],[-28,-64]]);
  intInk(q,'#5b402b',1.8);
 intPoly(q,[[-26,-80],[-2,-91],[0,-86],[-24,-75]]); intInk(q,'#b3a587',1.3); intPoly(q,[[-2,-91],[20,-100],[24,-95],[0,-86]]);
  intInk(q,'#9c8f74',1.3);
 q.restore(); }

/* ---- strongroom ---- */
/** What of a room is painted in ink, and on which sheet (assets/ink-hall.webp, ink-kit.webp, the mine's ink-pit.webp,
 *  and ink-fall.webp, what came down in any of them:
 *  dev/make_ink_kit.py); the code draws it until the picture is here. */
const INT_KIT={dresser:'hall',pegs:'hall',banner:'hall',clock:'hall',ghost:'hall',chair:'hall',table:'hall',sheet:'hall',
 rack:'kit',sacks:'kit',crate:'kit',coats:'kit',altar:'pit',votives:'pit',
 guildbanner:'pit',memorial:'pit',tools:'pit',
 bullion:'pit',ingots:'pit',cartnear:'pit',timbers:'pit',barrel:'pit'};
/** Does a room of this look hold any of them, and are their pictures here (all of them, so it is painted again only once)? */
function intKit(look){ const Q=INT_ROOMS[look]; if(!Q||!INK_ON)return false;
 const on=new Set([...Q.wall,...Q.small,...Q.near].map(k=>INT_KIT[k]).filter(Boolean)); on.add('fall'); // any room may be a dead end
 return [...on].every(s=>!!inkPic(s)); }
/** The line of a thing in INK_PROPS; the sheets share no name. */
function intKitKey(name){ return (['pit-','hall-','fall-'].find(s=>INK_PROPS[s+name])||'kit-')+name; }
/** One of them, standing with the middle of its foot on (x,y). */
function intKitPut(q,name,x,y,k){ return inkPut(q,intKitKey(name),x,y,k); }
/** The same, h high. */
function intKitHigh(q,name,x,y,h){ return intKitPut(q,name,x,y,h/INK_PROPS[intKitKey(name)][8]); }
/** Hanging from y, its middle at x, w wide. */
function intKitHang(q,name,x,y,w){ const p=INK_PROPS[intKitKey(name)]; if(!p)return false; const k=w/p[7];
 return intKitPut(q,name,x-(p[5]+p[7]/2)*k,y+p[8]*k,k); }
/** In a place w wide (on a shelf, between two hearths): h high, or less where it would be wider than its place. */
function intKitShelf(q,name,x,y,w,h){ const p=INK_PROPS[intKitKey(name)];
 return intKitPut(q,name,x,y,Math.min(h/p[8],w/p[7])); }
/** Iron shelving: coffers, sacks, plate, and bare boards where someone got here first. */
function intRack(q,g,it){ const H=g.J-g.T,w=it.w*1.08,h=g.U*.6,x=it.x,y=H-h,n=3,rh=h/n; q.fillStyle='rgba(2,3,6,.58)';
 q.fillRect(x-w/2,y,w,h);
 for(let j=0;j<n;j++){ const by=y+rh*(j+1)-5;
  for(let i=0;i<3;i++){ const v=extHash(it.seed+i*4.3+j*9.1),cx=x+(i-1)*w*.3,b=w*.25,bh=rh*(.36+.22*extHash(i+j*3+it.seed));
   if(v<.58&&intKitShelf(q,v<.3?'coffer':bh>rh*.47?'sack':'sack2',cx,by,w*.29,bh*(v<.3?1:1.16)))continue;
   if(v>=.58&&v<.66&&intKitShelf(q,'books',cx,by,w*.29,rh*.25))continue;
   if(v<.3){ intBox(q,cx,by-bh,b,bh,[92,64,42]); q.fillStyle='#394250'; q.fillRect(cx-b*.36,by-bh,3,bh); q.fillRect(cx+b*.28,by-bh,3,bh);
    q.fillStyle='#c19a4e'; q.fillRect(cx-3,by-bh*.6,6,6); }
   else if(v<.58){ q.beginPath(); q.moveTo(cx-b*.5,by); q.quadraticCurveTo(cx-b*.5,by-bh*.8,cx-3,by-bh); q.lineTo(cx+4,by-bh);
   // a tied sack
    q.quadraticCurveTo(cx+b*.5,by-bh*.8,cx+b*.5,by); q.closePath(); intInk(q,'#6b5b45',1.5); q.fillStyle='#c9a65a';
    q.fillRect(cx-4,by-bh*.94,9,2.6); }
   else if(v<.74){ for(let c=0;c<9;c++){ q.beginPath(); q.ellipse(cx+(extHash(c*3+v)-.5)*b,by-2-(c%3)*3.4,5,2.2,0,0,6.283);
     intInk(q,c%2?'#b8924a':'#8f6d33',.9); } } }
  q.fillStyle='#1b2028'; q.fillRect(x-w/2,by,w,5); q.fillStyle='rgba(190,205,225,.28)'; q.fillRect(x-w/2,by,w,1.3); }
 intBars(q,[[[x-w/2,y-6],[x-w/2,H]],[[x+w/2,y-6],[x+w/2,H]]],5,'#333b48'); }
/** Locked cage let into the wall. */
function intGrille(q,g,it){ const H=g.J-g.T,w=it.w*.9,h=g.U*.6,x=it.x,y=H-h; doorArch(q,x,w/2+10,y-10,H); intInk(q,'#434b57',2);
 doorArch(q,x,w/2,y,H); q.fillStyle='#05070a'; q.fill(); intBox(q,x-w*.12,H-h*.2,w*.5,h*.2,[70,50,36]);
  intBox(q,x+w*.16,H-h*.13,w*.3,h*.13,[58,52,46]);
 q.fillStyle='rgba(206,164,82,.65)'; q.fillRect(x-w*.15,H-h*.13,w*.06,h*.05); q.save(); doorArch(q,x,w/2,y,H); q.clip(); const bars=[];
 for(let i=1;i<6;i++)bars.push([[x-w/2+w*i/6,y],[x-w/2+w*i/6,H]]);
 for(const f of [.3,.62,.94])bars.push([[x-w/2,y+h*f],[x+w/2,y+h*f]]); intBars(q,bars,4,'#39424f');
 q.restore(); q.beginPath(); q.rect(x+w*.1,y+h*.54,w*.2,h*.12); intInk(q,'#5a6474',1.6); q.fillStyle='#05070a';
  q.fillRect(x+w*.18,y+h*.57,4,h*.05); }
function intSacks(q,x,y,k,sd){ intShadow(q,x,y,64*k); if(intKitPut(q,'sacks',x,y,k))return;
 for(const [dx,s] of [[-26,1],[22,.86],[-2,1.14]]){ const X=x+dx*k,b=23*k*s,h=42*k*s; q.beginPath(); q.moveTo(X-b,y);
  q.bezierCurveTo(X-b*1.2,y-h*.7,X-b*.3,y-h*.8,X-b*.2,y-h);
  q.lineTo(X+b*.3,y-h*1.04); q.bezierCurveTo(X+b*.3,y-h*.8,X+b*1.2,y-h*.7,X+b,y); q.closePath(); intInk(q,s>1?'#6d5c46':'#574938',1.6);
  q.strokeStyle='rgba(20,14,8,.5)'; q.lineWidth=1; q.beginPath(); q.moveTo(X,y-h*.8); q.quadraticCurveTo(X-b*.4,y-h*.4,X-b*.2,y-3);
  q.stroke(); }
 for(let i=0;i<9;i++){ q.beginPath(); q.ellipse(x+(34+extHash(sd+i)*40)*k,y-extHash(i*3+sd)*5*k,4.4*k,1.9*k,0,0,6.283);
  intInk(q,'#b8924a',.9); } }
function intCrate(q,x,y,k){ intShadow(q,x,y,58*k); if(intKitPut(q,'crate',x,y,k))return;
 const w=74*k,h=46*k; intBox(q,x,y-h,w,h,[84,60,40]);
 for(let i=1;i<4;i++){ q.fillStyle='rgba(0,0,0,.5)'; q.fillRect(x-w/2,y-h+h*i/4,w,1.6); }
 for(const s of [-1,1]){ q.beginPath(); q.rect(x+s*w*.36-5*k,y-h-2,10*k,h+2); intInk(q,'#39424f',1.4); } }

/* ---- servants' room ---- */
/** The one fire still burning in the house: the camp fire's flames (intFlames); till their picture is here three small ones. */
function intFire(q,g,it,out){ intHearth(q,g,{...it,lit:true}); const H=g.J-g.T,h=g.U*.37,k=clamp(g.U/390,.6,1.15);
 for(const [dx,dy,s] of [[-.1,.16,1.7],[.08,.15,1.9],[0,.2,2.4]])out.flames.push({x:g.xL+it.x+it.w*dx,y:g.T+H-h*dy,k:k*s,r:s>2?95:34,
  hearth:s>2?{w:it.w*.74,y:g.T+H-h*.04}:{w:0,y:0}}); }
/** Kitchen dresser: plates on edge, jugs, a cupboard below. */
function intDresser(q,g,it){ const H=g.J-g.T; if(intKitShelf(q,'dresser',it.x,H+2,it.w*1.2,g.U*.64))return;
 const w=it.w*1.04,h=g.U*.64,x=it.x,y=H-h,lo=h*.4,c=[92,66,45]; q.fillStyle='rgba(2,3,6,.45)';
 q.fillRect(x-w/2-4,y,w+10,h);
 intBox(q,x,y,w,h-lo,[62,44,31]);
 for(let j=0;j<2;j++){ const by=y+(h-lo)*(j?.94:.47),r=h*.085;
  for(let i=0;i<5;i++){ const v=extHash(it.seed+i*3.1+j*7),px=x+(i-2)*w*.185; if(v<.18)continue;
   q.beginPath(); if(v>.72){ q.rect(px-r*.5,by-r*1.3,r,r*1.3); intInk(q,'#6d5a4a',1.3); continue; }
   q.ellipse(px,by-r,r*.86,r,0,0,6.283); intInk(q,v>.45?'#8f97a0':'#7a7468',1.3);
   q.beginPath(); q.ellipse(px,by-r,r*.5,r*.6,0,0,6.283); q.strokeStyle='rgba(30,40,56,.6)'; q.stroke(); }
  q.fillStyle='#6d4e35'; q.fillRect(x-w/2,by,w,4); q.fillStyle='rgba(0,0,0,.55)'; q.fillRect(x-w/2,by+4,w,2); }
 intBox(q,x,H-lo,w*1.06,lo+2,c); intTexture(q,x-w*.53,y,w*1.06,h,.45); intBox(q,x,H-lo-4,w*1.12,7,[112,80,54]);
 for(const s of [-1,1]){ q.strokeStyle='rgba(8,6,5,.8)'; q.lineWidth=1.4; q.strokeRect(x+s*w*.25-w*.2,H-lo*.8,w*.4,lo*.66);
  q.fillStyle='#b4975c'; q.fillRect(x+s*w*.07-2,H-lo*.5,4,4); } }
/** Peg rail: aprons, a ladle, bundles of dry herbs. */
function intPegs(q,g,it){ const H=g.J-g.T,rail=Math.floor((it.n+1)/4)%2?'pegs2':'pegs'; // in turn
 if(intKitHang(q,rail,it.x,H-g.U*.64,it.w))return; const w=it.w,x=it.x,y=H-g.U*.64,n=Math.max(2,Math.round(w/34)),st=w/n; q.beginPath();
 q.rect(x-w/2,y,w,7); intInk(q,'#5c412c',1.5);
 for(let i=0;i<n;i++){ const px=x-w/2+st*(i+.5),v=extHash(it.seed+i*4.7),l=g.U*(.13+.1*extHash(i+it.seed)); q.fillStyle='#2a1c12';
  q.fillRect(px-2,y+3,4,9);
  if(v<.4){ q.beginPath(); q.moveTo(px-3,y+8); q.lineTo(px+3,y+8); q.quadraticCurveTo(px+st*.42,y+l*.5,px+st*.34,y+l*1.4);
  q.lineTo(px-st*.34,y+l*1.36);
   q.quadraticCurveTo(px-st*.42,y+l*.5,px-3,y+8); intInk(q,v<.2?'#6f6a60':'#4a4038',1.5); q.strokeStyle='rgba(0,0,0,.3)'; q.beginPath();
   q.moveTo(px,y+16);
   q.lineTo(px-4,y+l*1.3); q.stroke(); }
  else if(v<.75){ for(let j=-3;j<=3;j++){ q.strokeStyle=j%2?'#5a6040':'#424a30'; q.lineWidth=2.6; q.beginPath(); q.moveTo(px,y+10);
    q.quadraticCurveTo(px+j*1.6,y+l*.5,px+j*3.4,y+l*.9); q.stroke(); } q.fillStyle='#9c835a'; q.fillRect(px-4,y+16,8,3); }
  else{ q.strokeStyle='#707987'; q.lineWidth=2.6; q.beginPath(); q.moveTo(px,y+10); q.lineTo(px,y+l); q.stroke(); q.beginPath();
  q.arc(px,y+l+5,7,0,Math.PI);
   intInk(q,'#545c69',1.4); } } }
function intStool(q,x,y,k){ const oak=[112,80,54]; intShadow(q,x,y,40*k); q.save(); q.translate(x,y); q.scale(k,k);
 // a milking stool, a candle end and a mug on it
 intBars(q,[[[-18,0],[-11,-36]],[[18,0],[11,-36]],[[2,3],[1,-36]],[[-15,-14],[15,-14]]],5,'#6a4b32'); q.beginPath();
  q.ellipse(0,-36,25,6.5,0,0,6.283); intInk(q,intMix(oak,.5),1.7);
 q.beginPath(); q.ellipse(0,-40,25,6.5,0,0,6.283); q.save(); q.clip(); for(let i=0;i<3;i++)pWood(q,-26,-47+i*4.8,52,4.9,intShade(oak,
  1.1),i+3); q.restore(); q.strokeStyle=INT_INK; q.lineWidth=1.7; q.stroke();
 q.beginPath(); q.rect(-12,-55,13,14); const f=q.createLinearGradient(-12,0,1,0); f.addColorStop(0,'#b7a78c');
  f.addColorStop(1,'#52463a'); intInk(q,f,1.4); q.beginPath(); q.arc(3,-48,4,-1.5,1.5); q.strokeStyle='#7a6a58'; q.lineWidth=2; q.stroke();
 q.beginPath(); q.ellipse(-5.5,-55,6.5,1.8,0,0,6.283); intInk(q,'#1d1712',1.1); pCandle(q,12,-40,6,8,5); q.restore(); }
function intBucket(q,x,y,k){ intShadow(q,x,y,38*k); q.save(); q.translate(x,y); q.scale(k,k);
 intPoly(q,[[-21,-34],[21,-34],[16,0],[-16,0]]); intInk(q,'#59402c',1.8); q.save(); q.clip();
 for(let i=0;i<6;i++)pWood(q,-21+i*7,-34,7.2,35,[118-i*9,84-i*7,56-i*5],i+2,true); q.restore();
 q.fillStyle='#39424f'; q.fillRect(-20,-27,40,4); q.fillRect(-17,-9,34,4); q.beginPath(); q.ellipse(0,-34,21,5,0,0,6.283);
  intInk(q,'#8fa5bb',1.6);
 q.strokeStyle='#4b5462'; q.lineWidth=2.2; q.beginPath(); q.arc(0,-34,20,Math.PI*1.05,Math.PI*1.95); q.stroke(); q.restore(); }

/* ---- the Steward's hall ---- */
/** Household banner: black cloth, the Steward's key, a rotten hem. */
function intBanner(q,g,it){ if(intKitHang(q,'keybanner',it.x,g.top-g.T+g.U*.1,
  Math.min(it.w*1.04,g.U*.35)))return;
 const w=Math.min(it.w*.6,g.U*.2),h=g.U*.6,x=it.x,y=g.top-g.T+g.U*.12,hw=w/2,n=7;
 q.strokeStyle=INT_INK; q.lineWidth=7; q.beginPath(); q.moveTo(x-hw-8,y); q.lineTo(x+hw+8,y); q.stroke(); q.strokeStyle='#8a6c38';
  q.lineWidth=4; q.stroke();
 const hem=()=>{ q.beginPath(); q.moveTo(x-hw,y); q.lineTo(x+hw,y);
  for(let i=0;i<=n;i++)q.lineTo(x+hw-w*i/n,y+h*(.8+.2*Math.sin(i/n*Math.PI)-(i%2?.07*extHash(it.seed+i):0))); q.closePath(); };
 q.save(); q.translate(5,6); hem(); q.fillStyle='rgba(0,0,0,.45)'; q.fill(); q.restore();
 const c=q.createLinearGradient(x-hw,0,x+hw,0); for(let i=0;i<=6;i++)c.addColorStop(i/6,i%2?'#4a121d':'#260a11'); hem(); q.fillStyle=c;
  q.fill();
 q.strokeStyle=INT_INK; q.lineWidth=1.7; q.stroke(); q.strokeStyle='rgba(204,164,88,.6)'; q.lineWidth=1.8; q.beginPath();
 q.moveTo(x-hw+6,y+3); q.lineTo(x-hw+6,y+h*.78); q.moveTo(x+hw-6,y+3); q.lineTo(x+hw-6,y+h*.78); q.stroke();
 const r=w*.17,ky=y+h*.27; q.strokeStyle='#c19a52'; q.lineWidth=r*.36; q.beginPath(); q.arc(x,ky,r,0,6.283); q.moveTo(x,ky+r);
  q.lineTo(x,ky+r*4.2);
 q.moveTo(x,ky+r*3.3); q.lineTo(x+r*1.1,ky+r*3.3); q.moveTo(x,ky+r*4.1); q.lineTo(x+r*1.1,ky+r*4.1); q.stroke(); }
/** Tall-case clock, stopped. */
function intClock(q,g,it){ const H=g.J-g.T; if(intKitHigh(q,'clock',it.x,H+2,g.U*.75))return;
 const w=Math.min(it.w*.46,g.U*.17),h=g.U*.72,x=it.x,y=H-h,r=w*.36; q.fillStyle='rgba(2,3,6,.5)';
 q.fillRect(x-w/2-4,y,w+12,h);
 const c=[70,42,30]; intBox(q,x,y+h*.26,w*.74,h*.52,c,1.8); intBox(q,x,H-h*.24,w,h*.24+2,c,1.8); intBox(q,x,y,w,h*.28,[86,54,38],1.8);
 intPoly(q,[[x-w*.58,y],[x-w*.36,y-h*.06],[x,y-h*.1],[x+w*.36,y-h*.06],[x+w*.58,y]]); intInk(q,'#5c3a28',1.8);
  intTexture(q,x-w/2,y,w,h,.45);
 const cy=y+h*.14; q.beginPath(); q.arc(x,cy,r,0,6.283); intInk(q,'#b9ab88',2); q.strokeStyle='#15110d'; q.lineWidth=1.1; q.beginPath();
 for(let i=0;i<12;i++){ const a=i*.5236; q.moveTo(x+Math.cos(a)*r*.8,cy+Math.sin(a)*r*.8);
  q.lineTo(x+Math.cos(a)*r*.94,cy+Math.sin(a)*r*.94); } q.stroke();
 q.lineWidth=1.9; q.beginPath(); q.moveTo(x,cy-r*.7); q.lineTo(x,cy); q.lineTo(x-r*.16,cy-r*.5); q.stroke(); // two minutes to midnight
 q.beginPath(); q.rect(x-w*.22,y+h*.33,w*.44,h*.38); intInk(q,'#0a0908',1.4); intBars(q,[[[x,y+h*.33],[x+w*.07,y+h*.6]]],1.8,'#8f7440');
 q.beginPath(); q.arc(x+w*.07,y+h*.62,w*.11,0,6.283); intInk(q,'#b08d48',1.4); }
/** Standing candelabrum; returns its flames in the piece's own px. */
function intCandles(q,x,y,k){ intShadow(q,x,y,40*k); q.save(); q.translate(x,y); q.scale(k,k); const A=[[-25,-134],[0,-150],[25,-134]];
 intBars(q,[[[0,-4],[0,-146]],[[-17,0],[0,-12],[17,0]],[[-25,-130],[-21,-112],[0,-106],[21,-112],[25,-130]]],3.6,'#6b5630');
 for(const [a,b] of A){ q.beginPath(); q.ellipse(a,b+5,8,2.6,0,0,6.283); intInk(q,'#a07c3c',1.3); pCandle(q,a,b+5,6.6,15,a+30);
  } q.restore();
 return A.map(([a,b])=>({x:x+a*k,y:y+(b-13)*k,k:k*.95,r:a?40:125})); }

/* ---- the empty room ---- */
/** Where a picture hung for a hundred years: clean paper, a nail, sometimes its frame on the floor. */
function intGhost(q,g,it){ const w=it.w*.6,h=w*1.35,x=it.x,y=g.top-g.T+g.U*.17; q.fillStyle='rgba(190,205,222,.13)';
 q.fillRect(x-w/2,y,w,h);
 q.strokeStyle='rgba(6,8,12,.4)'; q.lineWidth=2; q.strokeRect(x-w/2,y,w,h); q.fillStyle='#0b0d11'; q.beginPath();
  q.arc(x,y-5,2.4,0,6.283); q.fill();
 if(extHash(it.seed*3)<.4)return; const H=g.J-g.T; if(intKitHigh(q,'frame',x+w*.1,H+1,h*.8))return;
 q.translate(x+w*.1,H-3); q.rotate(-.13); q.strokeStyle=INT_INK; q.lineWidth=10;
  q.strokeRect(-w*.45,-h*.72,w*.9,h*.7);
 q.strokeStyle='#5e4a28'; q.lineWidth=7; q.strokeRect(-w*.45,-h*.72,w*.9,h*.7); q.fillStyle='rgba(8,8,10,.72)';
  q.fillRect(-w*.41,-h*.69,w*.82,h*.64); }
/** Furniture under a dust sheet. */
function intSheet(q,x,y,k,sd){ intShadow(q,x,y,72*k);
 if(intKitPut(q,Math.floor(sd/26)%2?'sheet2':'sheet',x,y,k))return;
 q.save(); q.translate(x,y); q.scale(extHash(sd)>.5?k:-k,k); q.beginPath();
 q.moveTo(-50,0);
 q.bezierCurveTo(-46,-30,-46,-80,-34,-94); q.quadraticCurveTo(-12,-104,0,-92); q.bezierCurveTo(6,-66,12,-56,36,-54);
  q.quadraticCurveTo(48,-50,54,0);
 for(let i=1;i<9;i++)q.quadraticCurveTo(54-i*13+6.5,i%2?5:-4,54-i*13,i%2?-1:1); q.closePath();
 const c=q.createLinearGradient(-50,0,54,0); c.addColorStop(0,'#8b93a0'); c.addColorStop(.45,'#666e7c'); c.addColorStop(1,'#3a414d');
  intInk(q,'#666e7c',1.8); q.fillStyle=c; q.fill();
 q.strokeStyle='rgba(18,24,34,.45)'; q.lineWidth=1.7; q.beginPath();
  for(const [a,b,e,f] of [[-34,-84,-40,-6],[-20,-92,-22,-8],[-2,-84,-6,-6],[14,-54,12,-4],[32,-50,36,-6]]){
  q.moveTo(a,b); q.quadraticCurveTo((a+e)/2+4,(b+f)/2,e,f); } q.stroke(); q.restore(); }

/* ---- the cellar ---- */
/** Head of a cask lying on its side: hoops, staves, a tap. */
function intCaskHead(q,x,y,r,tap){ q.beginPath(); q.arc(x,y,r,0,6.283); intInk(q,'#343b46',2); q.beginPath(); q.arc(x,y,r*.87,0,6.283);
 const c=q.createRadialGradient(x-r*.3,y-r*.3,2,x,y,r);
 c.addColorStop(0,'#80593b'); c.addColorStop(1,'#39271a'); q.fillStyle=c; q.fill(); q.save(); q.clip(); q.strokeStyle='rgba(8,5,3,.6)';
  q.lineWidth=1.3; q.beginPath();
 for(let i=-3;i<=3;i++){ q.moveTo(x+i*r*.26,y-r); q.lineTo(x+i*r*.26,y+r); } q.stroke(); q.restore();
 q.beginPath(); q.rect(x-r*.86,y-r*.1,r*1.72,r*.2); intInk(q,'#5d412b',1.3);
 if(tap){ q.fillStyle='#8f7440'; q.fillRect(x-2.5,y+r*.4,5,r*.22); q.fillRect(x-6,y+r*.36,12,3); } }
function intCasks(q,g,it){ const H=g.J-g.T,r=Math.min(it.w*.29,g.U*.14),x=it.x; q.fillStyle='rgba(2,3,6,.5)';
 q.fillRect(x-r*2.1,H-r*2.2,r*4.3,r*2.2);
 intCaskHead(q,x,H-r*2.86,r*.98,true); for(const s of [-1,1])intCaskHead(q,x+s*r*1.04,H-r*1.14,r,s>0);
 intBars(q,[[[x-r*2.2,H-3],[x+r*2.2,H-3]]],7,'#3d2b1e');
  for(const s of [-1,0,1]){ intPoly(q,[[x+s*r*1.95-8,H-6],[x+s*r*1.95+8,H-6],[x+s*r*1.95,H-r*.5]]); intInk(q,'#4a3425',1.4); } }
/** Arched niche racked with bottles. */
function intWine(q,g,it){ const H=g.J-g.T,w=it.w*.92,h=g.U*.54,x=it.x,y=H-h,st=w/6; doorArch(q,x,w/2+11,y-11,H); intInk(q,'#4b4a47',2);
 doorArch(q,x,w/2,y,H); q.fillStyle='#060708'; q.fill();
 q.save(); q.clip(); for(let j=0;j*st*.9<h;j++)for(let i=0;i<7;i++){ const px=x-w/2+(i+(j%2)*.5)*st,py=H-st*.55-j*st*.9;
  const v=extHash(it.seed+i*3.3+j*8.1); if(v<.24)continue;
  q.beginPath(); q.arc(px,py,st*.38,0,6.283); intInk(q,v>.6?'#24382f':'#33241f',1.3); q.beginPath(); q.arc(px,py,st*.14,0,6.283);
  q.fillStyle=v>.8?'#7c2b2b':'#857658'; q.fill(); }
 q.strokeStyle='#3d2b1e'; q.lineWidth=2.6; q.beginPath(); for(let d=-h;d<w+h;d+=st*2){ q.moveTo(x-w/2+d,y); q.lineTo(x-w/2+d+h,H);
  q.moveTo(x-w/2+d+h,y); q.lineTo(x-w/2+d,H); }
 q.globalAlpha=.55; q.stroke(); q.restore(); }
/** Iron rings and manacles: someone was kept here. */
function intChains(q,g,it){ const H=g.J-g.T,x=it.x,y=H-g.U*.62,d=Math.min(it.w*.3,g.U*.1),r=Math.max(3,g.U*.011);
 for(const s of [-1,1]){ const X=x+s*d,n=Math.round(g.U*(s<0?.26:.2)/(r*2.2)); q.beginPath(); q.arc(X,y-r*2,r*1.9,0,6.283);
  q.strokeStyle=INT_INK; q.lineWidth=r*1.5; q.stroke();
  q.strokeStyle='#5d6675'; q.lineWidth=r*.8; q.stroke();
  for(let i=0;i<n;i++){ q.beginPath(); q.ellipse(X+Math.sin(i*.4+s)*1.6,y+i*r*2.2,i%2?r*.35:r*.8,r*1.5,0,0,6.283);
  q.strokeStyle=INT_INK; q.lineWidth=r*.95; q.stroke();
   q.strokeStyle='#707a8a'; q.lineWidth=r*.45; q.stroke(); }
  q.beginPath(); q.arc(X,y+n*r*2.2+r*2,r*2.7,0,6.283); q.strokeStyle=INT_INK; q.lineWidth=r*1.7; q.stroke(); q.strokeStyle='#626b7a';
  q.lineWidth=r; q.stroke(); }
 q.strokeStyle='rgba(185,195,208,.3)'; q.lineWidth=1.5; q.beginPath(); for(let i=0;i<11;i++){ if(i%5===4)continue;
  q.moveTo(x-d*.6+i*5,y+g.U*.34); q.lineTo(x-d*.6+i*5-2,y+g.U*.38); }
 q.stroke(); } // days scratched into the stone
function intBarrel(q,x,y,k){ intShadow(q,x,y,46*k); if(intKitPut(q,'barrel',x,y,k))return;
 q.save(); q.translate(x,y); q.scale(k,k); q.beginPath(); q.moveTo(-23,0);
 q.quadraticCurveTo(-34,-35,-23,-70); q.lineTo(23,-70);
 q.quadraticCurveTo(34,-35,23,0); q.closePath(); const c=q.createLinearGradient(-30,0,30,0); c.addColorStop(0,'#7a5538');
  c.addColorStop(.5,'#573b27'); c.addColorStop(1,'#2a1c13');
 q.fillStyle=c; q.fill(); q.save(); q.clip(); q.strokeStyle='rgba(8,5,3,.5)'; q.lineWidth=1.3; q.beginPath();
  for(let i=-3;i<=3;i++){ q.moveTo(i*7,-70); q.quadraticCurveTo(i*9.6,-35,i*7,0); }
 q.stroke(); for(const b of [-60,-48,-24,-12]){ q.fillStyle='#39424f'; q.fillRect(-36,b,72,5); } q.restore(); q.strokeStyle=INT_INK;
  q.lineWidth=1.8; q.stroke();
 q.beginPath(); q.ellipse(0,-70,23,5.5,0,0,6.283); intInk(q,'#6b4c34',1.7); q.restore(); }
