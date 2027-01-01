/* The Hollow Estate · js/village-hero.js
   The hero of the hero page (js/village-roster.js, js/village-coach.js), whole and breathing: one small canvas beside the words.
   The figure press (scene-press.js) poses the figure as it does on the road and in a fight;
   this file only asks for it about 20 times a second.
   The loop runs while the canvas can be seen, and only then: an IntersectionObserver starts it, and ends it when the window is
   closed, the list is shown instead or the figure is scrolled away. With reduced motion, or without WebGL2, the hero is drawn
   once and stands still. Until his parts are ready (they are lined up when the Roster opens) his painting stands there.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** The figure on the page: its canvas, its hero, whether it can be seen, its breath (an: heroPose) and what is due next (t: a
 *  timer, raf: a frame). */
const HFIG={cv:/** @type {HTMLCanvasElement|null} */(null),id:'',seen:false,an:/** @type {any} */({}),t:0,raf:0};
const HERO_BREATH=1.7; // times the breath of the stage: the figure is small here and nothing else moves
/** Its size in css px: the canvas w x h, the figure's height fig, its feet at y; px: canvas px per css px. over: how far the canvas
 *  reaches past its column on both sides. The column is as wide as most heroes are (122 of 156 high); only the harpoon needs more. */
function heroFigBox(){ const big=PAGE.w>760&&PAGE.h>540,w=big?218:166,fig=big?204:156;
 return {w,over:big?29:22,h:fig+16,fig,y:fig+8,px:clamp(devicePixelRatio||1,1,2)}; }
/** Everything about the canvas is said here: an open window is patched (domPatch), and what the HTML does not say is taken away. */
function heroFigHTML(h){ const B=heroFigBox(),long=h.cls==='harpooner'?12:0; // his harpoon would touch the name
 return `<canvas class="hp-fig" width="${Math.round(B.w*B.px)}" height="${Math.round(B.h*B.px)}" style="width:${B.w}px;height:${B.h}px;
  margin:0 ${long-B.over}px 0 -${B.over}px"
  role="img" aria-label="${CLASSES[h.cls].name}"></canvas>`; }
/** The height to ask the press for, so it presses the canvas's own pixels whatever the stage's sharpness is just now (pressFH). */
const heroFigAsk=()=>{ const B=heroFigBox(); return B.fig*B.px/(stageDpr()*1.2); };
const heroFigAhead=h=>pressAhead(CLASSES[h.cls].img,()=>pressFH(heroFigAsk(),true));
/** Can the press draw this hero at once, at this size? */
function heroFigReady(src){ const P=PAINTERS[src]; if(!P||!PGL.gl)return false; const J=PATLAS.get(pressName(src));
 return !!J&&!!J.t&&J.k>=Math.min(1,pressFH(heroFigAsk(),true)*1.1/P.F.h)*.85; }
/** Draw the hero as he stands now. False: this is how he stays (nothing moves here, or he is gone). */
function heroFigDraw(){ const {cv,id,an}=HFIG,h=anyHero(id);
 if(!cv||!cv.isConnected||!h||(UI.screen!=='hub'&&UI.screen!=='expedition'))return false;
 const B=heroFigBox(),k=cv.width/B.w,src=CLASSES[h.cls].img,ready=heroFigReady(src),g=cv.getContext('2d'); let more=true;
 const o=/** @type {any} */({slot:'page:'+src,rimDX:7,rimDY:0,grounded:true,own:true});
 if(ready){ o.pose=heroPose(an,h.cls,performance.now()/1000,{dd:h.hp<=maxHp(h)*.18,afflicted:!!h.affliction}); more=!!o.pose;
  if(more)o.pose.deep=HERO_BREATH;
  for(let i=0;i<2&&!o.fig;i++){ o.fig=pressFigure(src,o,heroFigAsk()); pressRun(); } } // wished, pressed, and here at once
 g.setTransform(k,0,0,k,0,0); g.clearRect(0,0,B.w,B.h); g.imageSmoothingQuality='high';
 if(o.fig||PGL.off){ drawSprite(g,src,B.w/2,B.y,B.fig,o); return more&&!PGL.off; }
 heroFigAhead(h); const pic=picOf(src);
 if(pic){ const w=B.fig*pic.width/pic.height; g.drawImage(pic,(B.w-w)/2,B.y-B.fig,w,B.fig); }
 return true; }
function heroFigStop(){ clearTimeout(HFIG.t); cancelAnimationFrame(HFIG.raf); HFIG.t=HFIG.raf=0; }
/** Draw, and again a breath's step later while it can be seen. In a hidden tab the frame does not come, so nothing runs there. */
function heroFigGo(){ heroFigStop(); if(!heroFigDraw()||!HFIG.seen)return;
 HFIG.t=setTimeout(()=>{ HFIG.t=0; HFIG.raf=requestAnimationFrame(heroFigGo); },PRESS_BREATH); } // check-ok: a picture, not game flow
const _heroEye=new IntersectionObserver(l=>{ HFIG.seen=l[l.length-1].isIntersecting; if(HFIG.seen)heroFigGo(); else heroFigStop(); });
/** The Roster or the Stagecoach was drawn: see to the figure on it. near: the heroes one step away, whose parts are lined up too. */
function heroFigure(h,near=[]){ const cv=/** @type {HTMLCanvasElement|null} */($('#modal-root .hp-fig')); if(!cv||!h)return;
 if(HFIG.id!==h.id)HFIG.an={}; HFIG.id=h.id;
 if(!_layoutKey)setLayout(innerWidth,innerHeight); // before the first expedition: the press's canvas is made for the stage (pressRoom)
 if(!PGL.gl)aheadJob('press',pressWarm); [h,...near].forEach(heroFigAhead);
 if(cv!==HFIG.cv){ _heroEye.disconnect(); HFIG.cv=cv; HFIG.seen=false; _heroEye.observe(cv); } heroFigGo(); }
onCanvasesLost(()=>{ if(HFIG.seen)heroFigGo(); });
