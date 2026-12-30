/* The Hollow Estate · js/zoom.js
   Pinch to look closer: two fingers (or a trackpad, or Ctrl + wheel) zoom the picture under them, the village map or the stage of an
   expedition, and never the page around it: bars, buttons and windows keep their size (css/base.css: touch-action on html).
   Both pictures are only enlarged by the compositor (a CSS transform): nothing is laid out or painted anew while the fingers move.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** most: the closest look; wheel, notch: how fast a trackpad or a wheel zooms, and the most one of its steps may count; rest: ms after
 *  the last wheel step until the picture is drawn sharp again; slip: px a finger or mouse moves before a press becomes a drag. */
const ZOOM={most:2.5,wheel:.012,notch:24,rest:220,slip:8};
/** One picture that can be zoomed. z(): how close now. to(z,ax,ay,bx,by): zoom to z, and what lay at ax,ay (px of the page) comes to lie
 *  at bx,by. hold(on,touch): a zoom begins or ends. pan(dx,dy): two fingers slide on a trackpad.
 *  @typedef {{z:()=>number,to:(z:number,ax:number,ay:number,bx:number,by:number)=>void,hold:(on:boolean,touch:boolean)=>void,
 *   pan?:(dx:number,dy:number)=>void}} ZoomView
 *  @type {WeakMap<Element,ZoomView>} */
const _zooms=new WeakMap();
let _zoomHeld=false; // two fingers were down and not all are up again: what is left of them presses nothing
const zoomHeld=()=>_zoomHeld;
document.addEventListener('pointerdown',e=>{ if(e.isPrimary)_zoomHeld=false; },true);
/** Let this element be zoomed as V. */
function zoomListen(el,V){ _zooms.set(el,V); let P=/** @type {any} */(null);
 const span=t=>({d:Math.max(20,Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)),
  x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2});
 el.addEventListener('touchstart',e=>{ if(e.touches.length!==2)return; if(e.cancelable)e.preventDefault();
  P=span(e.touches); P.z=V.z(); if(!_zoomHeld){ _zoomHeld=true; V.hold(true,true); } },{passive:false});
 el.addEventListener('touchmove',e=>{ if(!P||e.touches.length<2)return; if(e.cancelable)e.preventDefault();
  const n=span(e.touches); V.to(clamp(P.z*n.d/P.d,1,ZOOM.most),P.x,P.y,n.x,n.y); P.x=n.x; P.y=n.y; },{passive:false});
 const up=e=>{ if(e.touches.length<2)P=null; if(!e.touches.length&&_zoomHeld){ _zoomHeld=false; V.hold(false,true); } };
 el.addEventListener('touchend',up); el.addEventListener('touchcancel',up); }
const zoomAt=e=>{ const el=e.target.closest&&e.target.closest('#vmap,#game'); return el&&_zooms.get(el)||null; };
let _zoomRest=0;
/** Zoom V by a factor round a point, from a trackpad or a wheel. */
function zoomStep(V,k,x,y){ if(_zoomRest)clearTimeout(_zoomRest); else V.hold(true,false);
 _zoomRest=setTimeout(()=>{ _zoomRest=0; V.hold(false,false); },ZOOM.rest); // check-ok: real-time input
 V.to(clamp(V.z()*k,1,ZOOM.most),x,y,x,y); }
// a trackpad pinch comes as a wheel with Ctrl held; the browser would zoom the whole page with it
document.addEventListener('wheel',e=>{ const V=zoomAt(e),u=e.deltaMode===1?16:1;
 if(e.ctrlKey){ e.preventDefault(); const by=clamp(e.deltaY*u,-ZOOM.notch,ZOOM.notch);
  if(V)zoomStep(V,Math.exp(-by*ZOOM.wheel),e.clientX,e.clientY); }
 else if(V&&V.pan&&V.z()>1){ e.preventDefault(); V.pan(-e.deltaX*u,-e.deltaY*u); } },{passive:false});
/* Safari has events of its own for a pinch. On a phone they come on top of the touches (nothing to do but to keep the page still); on a Mac
   they are all there is of a trackpad's pinch. */
let _zoomWas=1;
for(const t of ['gesturestart','gesturechange','gestureend'])document.addEventListener(t,ev=>{ const e=/** @type {any} */(ev);
 e.preventDefault(); if(navigator.maxTouchPoints)return; const V=zoomAt(e);
 if(t==='gesturechange'&&V)zoomStep(V,e.scale/_zoomWas,e.clientX,e.clientY); _zoomWas=t==='gesturechange'?e.scale:1; },{passive:false});

/* ---- The stage of an expedition ---- */
/** How the stage is looked at: its canvas, how close, where its top left corner lies (px), and the press that may become a drag. */
const LOOK={el:/** @type {HTMLElement|null} */(null),z:1,x:0,y:0,press:/** @type {{x:number,y:number,on:boolean}|null} */(null)};
/** The stage at zoom z with its corner at x,y; it always fills its frame. soft: glide there. */
function lookTo(z,x,y,soft=false){ const el=LOOK.el; if(!el)return; const w=el.clientWidth,h=el.clientHeight;
 LOOK.z=z; LOOK.x=clamp(x,w*(1-z),0); LOOK.y=clamp(y,h*(1-z),0);
 el.classList.toggle('look-soft',soft&&!reducedMotion());
 el.style.transform=z>1?`translate(${LOOK.x}px,${LOOK.y}px) scale(${z})`:''; }
/** Back to the whole stage: the party walks on, a fight begins, or the phone is turned (below). */
function lookWhole(){ LOOK.press=null; if(LOOK.z>1)lookTo(1,0,0,true); }
/** The stage was built anew. */
function lookListen(cv){ Object.assign(LOOK,{el:cv,z:1,x:0,y:0,press:null}); zoomListen(cv,{z:()=>LOOK.z,
 to:(z,ax,ay,bx,by)=>{ const r=cv.parentElement.getBoundingClientRect(),k=z/LOOK.z;
  lookTo(z,bx-r.left-(ax-r.left-LOOK.x)*k,by-r.top-(ay-r.top-LOOK.y)*k); },
 hold:(on,touch)=>{ if(on&&touch){ LOOK.press=null; onCanvasCancel({pointerType:'touch'}); } },
 pan:(dx,dy)=>lookTo(LOOK.z,LOOK.x+dx,LOOK.y+dy)}); }
function lookPress(e){ LOOK.press=LOOK.z>1&&!zoomHeld()?{x:e.clientX,y:e.clientY,on:false}:null; }
/** A press that slides over the enlarged stage moves it and presses nothing. True while the stage is being moved or zoomed. */
function lookDrag(e){ if(zoomHeld())return true; const p=LOOK.press; if(!p)return false; const dx=e.clientX-p.x,dy=e.clientY-p.y;
 if(!p.on){ if(Math.hypot(dx,dy)<ZOOM.slip)return false; p.on=true; onCanvasCancel(e); }
 lookTo(LOOK.z,LOOK.x+dx,LOOK.y+dy); p.x=e.clientX; p.y=e.clientY; return true; }
// an address bar that comes or goes keeps what is looked at; a turned phone shows the whole stage: the old corner would show bare ground
let _lookW=innerWidth;
window.addEventListener('resize',()=>{ const turned=innerWidth!==_lookW; _lookW=innerWidth;
 if(LOOK.z>1)turned?lookTo(1,0,0):lookTo(LOOK.z,LOOK.x,LOOK.y); });

/* ---- The village map ---- */
/** What the map shows, in its own px (as if nothing were zoomed): the corner in view and how much of it. */
function vMapView(){ const m=$('#vmap'),z=UI.vZoom||1;
 _vSeen={m,at:performance.now(),V:m?{l:m.scrollLeft/z,t:m.scrollTop/z,w:m.clientWidth/z,h:m.clientHeight/z}:null}; return _vSeen.V; }
let _vSeen=/** @type {{m:Element|null,at:number,V:{l:number,t:number,w:number,h:number}|null}} */({m:null,at:0,V:null});
/** The same for work done in slices: a third of a second old at most (scrolling renews it), for asking lays the page out. */
function vMapSeen(){ return _vSeen.m===$('#vmap')&&performance.now()-_vSeen.at<330?_vSeen.V:vMapView(); }
/** Lay the zoom on the map. Whole, it moves along the road only (css: overflow); closer, every way. */
function vZoomLay(m){ const z=UI.vZoom||1,w=$('#vworld'),v=m.closest('.village');
 w.style.transform=z>1?`scale(${z})`:''; v.classList.toggle('vzoom',z>1);
 if(z===1&&!v.classList.contains('vlow')){ if(v.classList.contains('vport'))m.scrollLeft=0; else m.scrollTop=0; } }
function vZoomListen(m){ zoomListen(m,{z:()=>UI.vZoom||1,
 to:(z,ax,ay,bx,by)=>{ const r=m.getBoundingClientRect(),k=z/(UI.vZoom||1),l=(m.scrollLeft+ax-r.left)*k-bx+r.left,
   t=(m.scrollTop+ay-r.top)*k-by+r.top;
  UI.vZoom=z; vZoomLay(m); m.scrollLeft=l; m.scrollTop=t; vZoomLay(m);
  m.dispatchEvent(new Event('scroll')); },
 hold:(on,touch)=>{ m.classList.toggle('zooming',on); if(touch)m.classList.toggle('pinched',on); if(on&&touch)vPressOff(); }}); }
