/* The Hollow Estate · js/scene-puppet.js
   Living figures. When a hero or a foe joins the scene his parts are drawn ONCE from their traced outlines (scene-paint.js), with
   the ink outline and the light of the lantern and the moon on them, into one small canvas (`art`). Every frame after that he is
   only moved: the skeleton (scene-paint-rig.js) says where each part is (figOps), and the parts are laid straight onto the stage
   there (figLay); skirts and cloaks bend in a few strips. So a pose costs a few dozen tiny copies, any pose at any moment, and no
   picture is made while he moves: a canvas that changes and is shown in the same frame makes a phone wait for it.
   Joining is done in slices of a few ms in idle moments (figPump), ahead of need: the party while it packs (figPrepare), its foes
   as a fight begins; until then the painting stands in (drawPainting). Foes hold one pose, so theirs is one finished picture.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** @typedef {{c:HTMLCanvasElement,x:number,y:number,H:number,at?:number[]}} FigPic  x, y: the feet; H: the figure's height; at: its
 *   place [x,y,w,h] on c, if it is not the whole of it (all canvas px)
 *  @typedef {{halo:FigPic,cast:FigPic}} FigSoft
 *  @typedef {{x:number,y:number,w:number,h:number,bx:number,by:number}} FigCell  on the art canvas; bx, by: its place on the figure
 *  @typedef {{name:string,S:any,F:any,asp:number,kind:string,want:string,again:number,H:number,k:number,ink:number,m:number,
 *   cells:Record<string,FigCell>,art:HTMLCanvasElement|null,pic:FigPic|null,halo:FigPic|null,cast:FigPic|null,
 *   tones:Record<string,HTMLCanvasElement|null>,
 *   glow:Record<string,FigPic>,softs:FigSoft[]|null}} Puppet */
const PUPPETS=/** @type {Record<string,Puppet>} */({}); // by name: h-knight, e-ghoul
for(const [t,D] of Object.entries(PK_SIZE))for(const [key,[w,h]] of Object.entries(D)){ const S=t==='h'?PK_HEROES[key]:null;
 PUPPETS[`${t}-${key}`]={name:`${t}-${key}`,S,F:null,asp:S?(w+2*S.pad)/h:w/h,kind:'',want:'',again:0,H:0,k:1,ink:0,m:0,cells:{},
  art:null,pic:null,halo:null,cast:null,tones:{},glow:{},softs:null}; }
const FIG_DOWN='saturate(.3) brightness(.78)',FIG_DIM='brightness(.42) saturate(.35)'; // Death's Door; who cannot be chosen
/** Class key of a hero without his painted lantern, for the road (there the party's one lantern is the game's), else his own. */
const figRoad=cls=>PK_HEROES[cls].lantern?cls+'_nl':cls;
const figOf=src=>PUPPETS[src.slice(7,-5).replace('_nl','')]; // of an asset key: assets/h-knight_nl.webp
/** Width of a figure as a share of its height (a hero's with room for his stride). */
const figAsp=src=>{ const p=figOf(src); return p?p.asp:.7; };
/** What the figures are drawn for: which way the lantern stands (p: upright, between the rows; w: beside), and how tall in px. */
function figKind(w=innerWidth,h=innerHeight){ return (w<h?'p':'w')+(Math.min(screen.width,screen.height)<600?288:480); }

/* ---- who is ready ---- */
/** Get these heroes and foes ready (names, the most urgent first); heroes not among them are let go. */
function figKeep(names,k=figKind()){ const keep=new Set(names);
 for(const p of Object.values(PUPPETS))if(p.S&&p.want&&!keep.has(p.name))figDrop(p);
 names.forEach(n=>figWant(PUPPETS[n],k)); }
/** Load figure p and queue its drawing, for a stage of kind k (figKind). Resolves when its files are here. */
function figWant(p,k){ if(p.want===k)return Promise.resolve(); p.want=k;
 return figSource(p).then(d=>{ if(p.want===k){ figQ.push({p,job:p.S?figBuildHero(p,d,k):figBuildStill(p,d,k)}); figPump(); } },
  ()=>{ if(p.want===k){ p.want=''; p.again=performance.now()+2500; } }); } // a lost connection: ask again
/** A figure's traced outlines, or its painting (decoded). */
function figSource(p){ const key=p.name.slice(2); if(p.S)return pkLoad(key); if(PK_TRACED.has(key))return pkLoad(p.name);
 const src=`assets/${p.name}.webp`,im=IMG[src]||(IMG[src]=Object.assign(new Image(),{src})); return im.decode().then(()=>im); }
/** The party about to leave: drawn while it still packs. */
function figPrepare(classes){ figKeep(classes.map(c=>'h-'+c)); }
let figSig='',figStage=new Set(),figRound=0; // who is on stage; the round of figFoes under way
/** Get every foe ready while the party walks, one after another, so a fight waits neither for the network nor for a drawing. */
async function figFoes(){ const me=++figRound,k=figKind(VW,VH);
 for(const p of Object.values(PUPPETS)){ if(p.S)continue; if(me!==figRound)return; await figWant(p,k); const src=`assets/${p.name}.webp`;
  if(!IMG[src])IMG[src]=Object.assign(new Image(),{src}); } } // its painting, for the turn order
/** Once per drawn frame: keep ready who is on stage. */
function figFrame(){ const C=EXP.combat,names=partyHeroes().map(h=>'h-'+h.cls),k=figKind(VW,VH),now=performance.now();
 if(C)for(const u of C.enemies)names.push(figOf(u.img).name);
 const sig=k+names.join(); if(sig!==figSig){ if(!figSig.startsWith(k))setTimeout(figFoes,1500); figSig=sig; // check-ok
  figStage=new Set(names); figKeep(names,k); }
 else for(const n of names){ const p=PUPPETS[n]; if(p.again&&now>p.again){ p.again=0; figWant(p,k); } } }
const figFree=(...cs)=>{ for(const c of cs)if(c)c.width=c.height=0; };
/** Free a figure's pictures. */
function figDrop(p){ figFree(p.art,...[p.pic,p.halo,p.cast,p.softs&&p.softs[0].halo,...Object.values(p.glow)].map(q=>q&&q.c),
  ...Object.values(p.tones));
 Object.assign(p,{kind:'',want:'',again:0,art:null,pic:null,halo:null,cast:null,tones:{},glow:{},softs:null}); }
/** The party is home: the foes and the poses go, the heroes stay ready (about 1 MB each). */
function figRelease(){ figSig=''; figRound++; figStage.clear();
 for(const s of Object.keys(POSED)){ figUnpose(s); }
 Object.values(PUPPETS).forEach(p=>{ if(!p.S)figDrop(p); }); }
/** Slices of work waiting for idle moments. @type {{p:Puppet,job:Iterator<any>}[]} */
const figQ=[]; let figPumping=false;
/** Do the waiting work, a few ms at a time, whenever the browser has nothing better to do: whoever is on stage first. */
function figPump(){ if(figPumping||!figQ.length)return; figPumping=true; const w=/** @type {any} */(window);
 const waited=q=>figStage.has(q.p.name)&&!q.p.kind; // he is on stage: his painting stands in for him
 const near=q=>figStage.has(q.p.name); // his softer shadows are still to come
 const by=()=>figQ.some(waited)?60:figQ.some(near)?120:300; // ms, at the latest
 const later=()=>w.requestIdleCallback?w.requestIdleCallback(run,{timeout:by()}):setTimeout(run,20); // check-ok
 const run=d=>{ if(!figQ.length){ figPumping=false; return; } const q=figQ.find(waited)||figQ.find(near)||figQ[0];
  const end=performance.now()+clamp(d&&d.timeRemaining?d.timeRemaining()-1:0,waited(q)?10:near(q)?5:3,12);
  do{ if(q.job.next().done){ figQ.splice(figQ.indexOf(q),1); break; } }while(performance.now()<end);
  if(figQ.length)later(); else figPumping=false; };
 later(); }

/* ---- a figure is drawn, once ---- */
const figCanvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=Math.max(1,Math.ceil(w)); c.height=Math.max(1,Math.ceil(h));
 return c; };
/** A colour a little brighter and more saturated than traced: brightness(1.08) saturate(1.1) contrast(1.05). */
function figBright(hex){ const v=parseInt(hex.slice(1),16),c=[v>>16,v>>8&255,v&255].map(x=>Math.min(1,x/255*1.08)),l=[.213,.715,.072];
 const grey=c[0]*l[0]+c[1]*l[1]+c[2]*l[2];
 return `rgb(${c.map(x=>Math.round(clamp((clamp(grey+(x-grey)*1.1,0,1)-.5)*1.05+.5,0,1)*255)).join()})`; }
/** Draw a part's layers on g (scaled k px per figure px), giving way every few thousand points. */
function* figPart(g,F,name,k){ let n=0; for(const L of pkPart(F,name)){ pkFill(g,L,figBright(L.c),.5/k);
  n+=L.subs.reduce((a,p)=>a+p.length,0); if(n>9000){ n=0; yield; } } }
/** Stamp the ink outline of a picture (its shape grown by r px) on g at (x, y); its alpha to the 4th if it is painted (smoke).
 *  Gives way in the middle of a big one. */
function* figInk(g,c,x,y,r,painted){ const s=figCanvas(c.width,c.height),q=s.getContext('2d'); q.drawImage(c,0,0);
 q.globalCompositeOperation='source-in'; q.fillStyle='#02040a'; q.fillRect(0,0,s.width,s.height);
 if(painted){ q.globalCompositeOperation='destination-in'; for(let i=0;i<3;i++)q.drawImage(c,0,0); }
 for(let i=0;i<8;i++){ if(i%3===0&&c.height>300)yield;
  const a=i*Math.PI/4; g.globalAlpha=.6; g.drawImage(s,x+Math.cos(a)*r,y+Math.sin(a)*r); g.globalAlpha=1; }
 figFree(s); }
/** Lay part canvases onto one art canvas: the coloured parts above, their ink below (same places, `ink` px down). */
function* figPack(cut,ink){ const names=Object.keys(cut).sort((a,b)=>cut[b].h-cut[a].h);
 const cells=/** @type {Record<string,FigCell>} */({});
 const W=Math.max(...names.map(n=>cut[n].w),Math.sqrt(names.reduce((a,n)=>a+cut[n].w*cut[n].h,0))*1.15)+1;
 let x=0,y=0,row=0; for(const n of names){ const q=cut[n]; if(x+q.w>W){ x=0; y+=row+1; row=0; }
  cells[n]={x,y,w:q.w,h:q.h,bx:q.x,by:q.y}; x+=q.w+1; row=Math.max(row,q.h); }
 const H=y+row+1,art=figCanvas(W,H*2),g=art.getContext('2d');
 for(const n of names){ yield; g.drawImage(cut[n].c,cells[n].x,cells[n].y);
  yield* figInk(g,cut[n].c,cells[n].x,cells[n].y+H,ink,false); figFree(cut[n].c); }
 return {cells,art,ink:H}; }
/** Build a hero: his parts from their outlines, the light of the whole standing figure laid onto each of them, his soft shapes. */
function* figBuildHero(p,F,kind){ const S=p.S,H=+kind.slice(1),k=H/F.h,u=H/480,m=Math.ceil(2.8*u)+2,cut={};
 for(const n of new Set(S.parts.map(q=>q.n))){ const b=pkBox(F,n),x=Math.floor(b[0]*k)-m,y=Math.floor(b[1]*k)-m; yield;
  const w=Math.ceil(b[2]*k)+m-x,h=Math.ceil(b[3]*k)+m-y,c=figCanvas(w,h),g=c.getContext('2d'); g.setTransform(k,0,0,k,-x,-y);
  yield* figPart(g,F,n,k); if(p.want!==kind)return; cut[n]={c,x,y,w,h}; }
 F._dec=null; // the outlines have done their work
 const FW=p.asp*H,all=figCanvas(FW,H),g=all.getContext('2d'),at=q=>cut[q.n].x+(S.pad+(q.dx||0))*k;
 for(const q of S.parts)g.drawImage(cut[q.n].c,at(q),cut[q.n].y); yield;
 const t=figCanvas(1,1),tg=t.getContext('2d'); // each layer of light, cut to each part's own shape
 for(const [mode,alpha,L] of lightLayers(all,FW,H,figRim(false,kind[0]==='p'))){ const done=new Set();
  for(const q of S.parts){ if(done.has(q.n))continue; done.add(q.n); yield; const o=cut[q.n]; t.width=o.w; t.height=o.h;
   tg.drawImage(L,-at(q),-o.y); tg.globalCompositeOperation='destination-in'; tg.drawImage(o.c,0,0);
   const og=o.c.getContext('2d'); og.setTransform(1,0,0,1,0,0); og.globalCompositeOperation=mode; og.globalAlpha=alpha; og.drawImage(t,0,0);
   og.globalAlpha=1; og.globalCompositeOperation='source-over'; }
  figFree(L); }
 const pk=yield* figPack(cut,2.8*u); yield; if(p.want!==kind)return;
 const soft=figSoft(all,FW,H,u); figFree(all,t); figSwap(p,{F,H,k,m,...pk,...soft},kind);
 figQ.push({p,job:figStrideSofts(p,pk.art)}); }
/** Build a foe: one finished picture, from his outlines or his painting. */
function* figBuildStill(p,d,kind){ const H=+kind.slice(1)*1.25,u=H/600,W=Math.round(p.asp*H),m=Math.ceil(2.8*u)+2;
 const c=figCanvas(W,H),g=c.getContext('2d');
 if(d.parts){ g.scale(H/d.h,H/d.h); for(const n of d.draw||Object.keys(d.parts))yield* figPart(g,d,n,H/d.h); d._dec=null; }
 else{ g.filter='brightness(1.08) saturate(1.1) contrast(1.05)'; g.imageSmoothingQuality='high'; g.drawImage(d,0,0,W,H); }
 yield; if(p.want!==kind)return; const art=figCanvas(W+2*m,H+2*m),a=art.getContext('2d');
 yield* figInk(a,c,m,m,2.8*u,!d.parts); a.drawImage(c,m,m); yield* bakeLight(a,c,m,m,W,H,figRim(true,kind[0]==='p')); yield;
 if(p.want!==kind)return;
 const soft=figSoft(c,W,H,u); figFree(c); figSwap(p,{H,m,art,pic:{c:art,x:m+W/2,y:m+H,H},...soft},kind); }
/** The new pictures take the place of the old (a turned screen), all at once. */
function figSwap(p,q,kind){ figDrop(p); Object.assign(p,q,{kind,want:kind});
 if(EXP&&EXP.combat)figFight(EXP.combat); }
/** The light by side and orientation. Upright the lantern hangs between the rows: below or above, never beside; in landscape the
 *  heroes stand left of it, the foes right. */
const figRim=(foe,upright)=>({rimWarm:foe?'rgba(255,172,88,.3)':'rgba(255,184,92,.7)',
 rimCool:foe?'rgba(150,215,255,.7)':'rgba(140,200,255,.62)',rimDX:upright?0:foe?-7:7,rimDY:upright?7:0});
/** The soft shapes of a figure (c: W x H px): the dark halo that lifts it off the background, and its shadow on the snow. */
function figSoft(c,W,H,u){ const q=58/H,P=56*u,s=figCanvas(W*q*2,H*q*2),sg=s.getContext('2d'); // s: its black shape
 sg.imageSmoothingQuality='high'; sg.drawImage(c,0,0,s.width,s.height); sg.globalCompositeOperation='source-in';
 sg.fillRect(0,0,s.width,s.height); sg.globalCompositeOperation='destination-in'; for(let i=0;i<3;i++)sg.drawImage(c,0,0,s.width,s.height);
 const h=figCanvas((W+2*P)*q,(H+2*P)*q),g=h.getContext('2d'); g.beginPath(); g.rect(0,0,h.width,(P+H+6*u)*q); g.clip();
 g.globalAlpha=.42; g.shadowColor='rgba(0,0,0,.9)'; g.shadowBlur=34*u*q; g.shadowOffsetY=10*u*q;
 g.drawImage(s,(P-W*.035)*q,(P-H*.02+4*u)*q,W*1.07*q,H*1.04*q);
 const cast=figCanvas(FIG_CAST*W/H+12,FIG_CAST+12); figShadow(cast,s,W/H); figFree(s);
 return {halo:{c:h,x:(P+W/2)*q,y:(P+H)*q,H:H*q},cast:{c:cast,x:FIG_CAST*W/H/2+6,y:FIG_CAST+6,H:FIG_CAST}}; }
const FIG_CAST=72; // a cast shadow is this tall: so small that stretching it back up is the blur
/** A figure's shape as a soft black smudge, fading toward the head. */
function figShadow(c,src,asp){ const g=c.getContext('2d'),h=FIG_CAST,w=h*asp,n=12; g.globalAlpha=1-Math.pow(.07,1/n);
 for(let i=0;i<n;i++){ const a=i*6.283/n,r=i%2?1.2:2.6; g.drawImage(src,6+Math.cos(a)*r,6+Math.sin(a)*r,w,h); }
 g.globalAlpha=1; g.globalCompositeOperation='source-in'; const l=g.createLinearGradient(0,6,0,6+h);
 l.addColorStop(0,'rgba(0,0,0,.12)'); l.addColorStop(.6,'rgba(0,0,0,.55)'); l.addColorStop(1,'#000');
 g.fillStyle=l; g.fillRect(0,0,c.width,c.height); }
const FIG_LOOP=16,FIG_RUN=8; // the soft shapes of a stride: this many through a walk's cycle, through a run's
/** The halo and the shadow of a hero at every point of his stride, all on one small sheet; until it is there, his standing ones. */
function* figStrideSofts(p,art){ const H=116,q=H/p.H,W=Math.round(p.asp*H),n=FIG_LOOP+FIG_RUN,ops=[],c=figCanvas(W,H),g=c.getContext('2d');
 let sheet=null,sg=null,w=0,h1=0,h2=0; const out=[];
 for(let i=0;i<n;i++){ yield; if(p.art!==art){ figFree(c,sheet); return; }
  const m=figOps(p,i<FIG_LOOP?{loop:i/FIG_LOOP}:{run:(i-FIG_LOOP)/FIG_RUN},true,ops); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,W,H);
  figLay(g,ops,m,art,p.ink,q,0,0,q,-p.m*q,-p.m*q); const {halo,cast}=figSoft(c,W,H,H/480);
  if(!sheet){ w=Math.max(halo.c.width,cast.c.width)+1; h1=halo.c.height+1; h2=cast.c.height+1; sheet=figCanvas(w*n,h1+h2);
   sg=sheet.getContext('2d'); }
  out.push({halo:{...halo,c:sheet,at:[w*i,0,halo.c.width,halo.c.height]},cast:{...cast,c:sheet,at:[w*i,h1,cast.c.width,cast.c.height]}});
  sg.drawImage(halo.c,w*i,0); sg.drawImage(cast.c,w*i,h1); figFree(halo.c,cast.c); }
 figFree(c); p.softs=out; }

/* ---- and from then on only moved ---- */
let FIG_OPS=/** @type {number[]} */([]),figOpN=0; // the copies a pose is made of: 6 numbers of a transform, 6 of a rectangle
const figOp=(...v)=>{ for(let i=0;i<12;i++)FIG_OPS[figOpN++]=v[i]; };
/** The copies of hero p in pose a, written into `ops`; bare: without his painted lantern. Returns how many numbers they take. */
function figOps(p,a,bare,ops){ const {S,F,k,m,cells}=p,ox=S.pad*k+m; figOpN=0; FIG_OPS=ops;
 pkHeroParts(F,S,a,(part,T)=>{ if(bare&&part.n==='lantern')return; const q=cells[part.n];
  if(typeof T==='function')figBend(T,q,k,ox,m);
  else figOp(T.c,T.s,-T.s,T.c,k*(T.tx-T.ox*T.c+T.oy*T.s)+ox,k*(T.ty-T.ox*T.s-T.oy*T.c)+m,q.x,q.y,q.w,q.h,q.bx,q.by); });
 return figOpN; }
const BEND={nx:3,ny:9,tol:1,X:new Float64Array(40),Y:new Float64Array(40),fit:[0,0,0,0,0,0]}; // the finest strips of a cloth, and how
// far (px) a strip may be from where the cloth really is before it is cut finer
/** Best affine map of nodes (i0..i1, j0..j1) of the bent cloth, cell size cw x ch px at (bx, by): in BEND.fit. Returns its error. */
function figFit(i0,i1,j0,j1,bx,by,cw,ch){ const {X,Y,nx,fit}=BEND,n=nx+1,a=j0*n+i0,b=j0*n+i1,c=j1*n+i0,d=j1*n+i1,w=(i1-i0)*cw,h=(j1-j0)*ch;
 const A=(X[b]-X[a]+X[d]-X[c])/2/w,B=(Y[b]-Y[a]+Y[d]-Y[c])/2/w,C=(X[c]-X[a]+X[d]-X[b])/2/h,D=(Y[c]-Y[a]+Y[d]-Y[b])/2/h;
 const mx=bx+(i0+i1)/2*cw,my=by+(j0+j1)/2*ch,E=(X[a]+X[b]+X[c]+X[d])/4-A*mx-C*my,G=(Y[a]+Y[b]+Y[c]+Y[d])/4-B*mx-D*my; let e=0;
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){ const x=bx+i*cw,y=by+j*ch,q=j*n+i;
  e=Math.max(e,Math.abs(A*x+C*y+E-X[q]),Math.abs(B*x+D*y+G-Y[q])); }
 fit[0]=A; fit[1]=B; fit[2]=C; fit[3]=D; fit[4]=E; fit[5]=G; return e; }
/** A skirt or cloak (cell q) bent by the point map xf: as few straight strips as show no difference, overlapping by a pixel. */
function figBend(xf,q,k,ox,oy){ const {nx,ny,X,Y,tol,fit}=BEND,cw=q.w/nx,ch=q.h/ny,o=[0,0];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){ xf((q.bx+i*cw)/k,(q.by+j*ch)/k,o); X[j*(nx+1)+i]=o[0]*k+ox; Y[j*(nx+1)+i]=o[1]*k+oy; }
 const put=(i0,i1,j0,j1)=>{ const x0=i0?i0*cw-1:0,x1=i1<nx?i1*cw+1:q.w,y0=j0?j0*ch-1:0,y1=j1<ny?j1*ch+1:q.h;
  figOp(...fit,q.x+x0,q.y+y0,x1-x0,y1-y0,q.bx+x0,q.by+y0); };
 for(let j=0;j<ny;){ let e=ny; while(e>j+1&&figFit(0,nx,j,e,q.bx,q.by,cw,ch)>tol)e--;
  if(figFit(0,nx,j,e,q.bx,q.by,cw,ch)<=tol)put(0,nx,j,e);
  else for(let i=0;i<nx;i++){ figFit(i,i+1,j,e,q.bx,q.by,cw,ch); put(i,i+1,j,e); }
  j=e; } }
/** Lay down the copies `ops` (n numbers) on g, seen through the transform A..F: first everyone's ink, then the parts, so the outline
 *  runs around the whole figure only. */
function figLay(g,ops,n,art,ink,A=1,B=0,C=0,D=1,E=0,F=0){ for(const down of [ink,0])for(let i=0;i<n;i+=12){
  const a=ops[i],b=ops[i+1],c=ops[i+2],d=ops[i+3],e=ops[i+4],f=ops[i+5],x=ops[i+10],y=ops[i+11],w=ops[i+8],h=ops[i+9];
  g.setTransform(A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F); g.drawImage(art,ops[i+6],ops[i+7]+down,w,h,x,y,w,h); } }
/** The pose each hero is in now, by unit (o.slot); c: that pose as one picture, made only when he fades, flashes or falls. */
const POSED=/** @type {Record<string,{sig:string,ops:number[],n:number,c:HTMLCanvasElement|null,cSig:string}>} */({});
const figUnpose=slot=>{ figFree(POSED[slot].c); delete POSED[slot]; };
const figPoseKey=a=>a?Object.keys(a)[0]+Object.values(a).join():''; // {idle:.25} -> idle0.25
/** Hero p in pose a, worked out again only when the pose changed. */
function figPosed(p,a,slot,bare){ let s=POSED[slot]; const sig=p.name+p.kind+bare+figPoseKey(a);
 if(!s){ const ks=Object.keys(POSED); if(ks.length>11)figUnpose(ks[0]); s=POSED[slot]={sig:'',ops:[],n:0,c:null,cSig:''}; }
 if(s.sig!==sig){ s.sig=sig; s.n=figOps(p,a,bare,s.ops); }
 return s; }
/** That pose as one picture. */
function figPicture(p,s,art,tone){ const w=Math.ceil(p.asp*p.H)+2*p.m,h=p.H+2*p.m,sig=s.sig+tone;
 if(s.cSig!==sig){ s.cSig=sig; const c=s.c||(s.c=figCanvas(1,1)); c.width=w; c.height=h; figLay(c.getContext('2d'),s.ops,s.n,art,p.ink); }
 return {c:s.c,x:p.m+p.asp*p.H/2,y:p.m+p.H,H:p.H}; }
/** The halo and the shadow that go with pose a: of the nearest point of the stride, or of the standing figure. */
function figSoftOf(p,a){ if(!p.softs||!a)return p; const at=(v,n)=>Math.round(v*n)%n;
 return a.run!=null?p.softs[FIG_LOOP+at(a.run,FIG_RUN)]:a.loop!=null?p.softs[at(a.loop,FIG_LOOP)]:a.start>.5?p.softs[0]
  :a.stop<.5?p.softs[at(a.from||0,FIG_LOOP)]:p; }
/** The figure drawSprite shows for an asset key and its options, or null while it is not ready: his soft shapes, pic() (one picture
 *  of him) and lay(ctx,h) (him h px tall, his feet at 0, 0). */
function figShown(src,o){ const p=figOf(src); if(!p||!p.kind)return null;
 const tone=figUnitTone(o),t=tone?figTone(p,tone):null,a=o.pose||0,{halo,cast}=figSoftOf(p,a);
 if(!p.S){ const q=t?{...p.pic,c:t}:p.pic; return {p,halo,cast,pic:()=>q,lay:(ctx,h)=>drawFig(ctx,q,h)}; }
 const s=figPosed(p,a,o.slot||src,src.includes('_nl.')),art=t||p.art;
 return {p,halo,cast,pic:()=>figPicture(p,s,art,t?tone:''),lay:(ctx,h)=>{ const T=ctx.getTransform(),k=h/p.H,x=p.m+p.asp*p.H/2,y=p.m+p.H;
  const A=T.a*k,B=T.b*k,C=T.c*k,D=T.d*k; figLay(ctx,s.ops,s.n,art,p.ink,A,B,C,D,T.e-A*x-C*y,T.f-B*x-D*y); ctx.setTransform(T); }}; }

/* ---- tones and glows ---- */
/** A figure's art in another tone (a css filter: dimmed, drained, another hue), made once; until then null. */
function figTone(p,tone){ const t=p.tones[tone]; if(t===undefined){ p.tones[tone]=null; const art=p.art;
  figQ.push({p,job:(function*(){ if(p.art!==art)return; const c=figCanvas(art.width,art.height),g=c.getContext('2d');
   g.filter=tone; g.drawImage(art,0,0); p.tones[tone]=c; })()}); figPump(); }
 return t||null; }
const figHue=t=>{ const q=Math.round((t||0)/7)*7; return q?`hue-rotate(${q}deg)`:''; };
/** The tone a fighter is drawn in ('' = as painted). */
const figUnitTone=o=>[figHue(o.tint),o.dim?FIG_DIM:o.down?FIG_DOWN:''].filter(Boolean).join(' ');
/** Make the tones of a fight ahead of the moment they show: the hue of each foe, everyone's dimmed figure. */
function figFight(C){ for(const u of [...C.heroes,...C.enemies]){ const p=figOf(u.img); if(!p||!p.kind)continue;
  figTone(p,figUnitTone({tint:u.tint,dim:true})); if(figHue(u.tint))figTone(p,figHue(u.tint)); if(u.dd)figTone(p,FIG_DOWN); } }
/** Light around a figure that acts or can be chosen: its shape blurred wide in colour `col`, made once per colour. */
function figGlow(p,shown,col){ if(p.glow[col])return p.glow[col]; const pic=shown(),q=58/pic.H,u=pic.H/(p.S?480:600),P=104*u;
 const W=(pic.c.width+2*P)*q,c=figCanvas(W,(pic.c.height+2*P)*q),g=c.getContext('2d');
 g.shadowColor=col; g.shadowBlur=46*u*q; g.shadowOffsetX=W+4; g.drawImage(pic.c,P*q-W-4,P*q,pic.c.width*q,pic.c.height*q);
 return p.glow[col]={c,x:(pic.x+P)*q,y:(pic.y+P)*q,H:pic.H*q}; }
onCanvasesLost(()=>{ figSig=''; figQ.length=0; for(const s of Object.keys(POSED))delete POSED[s];
 Object.values(PUPPETS).forEach(p=>{ if(p.want)figDrop(p); }); });
