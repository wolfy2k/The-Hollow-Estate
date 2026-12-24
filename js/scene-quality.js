/* The Hollow Estate · js/scene-quality.js
   How sharp the stage is painted. A phone's cost of a frame is mostly the number of pixels it fills, so when frames stay slow the
   stage gives up a little sharpness (the buttons and bars around it are HTML and stay as they are), and takes it back when all
   has been smooth for a while. It learns: a step that did not make the frames faster is taken back, the second time for good
   (the device limits the frame rate itself, like a phone saving its battery), and one that turned out too heavy twice is not tried again.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Canvas pixels per CSS pixel, best first. 1.5 at most: at 2 the full-screen passes made phone GPUs drop raster tiles. */
const STAGE_PX=[1.5,1.25,1.05];
const QUAL={step:0,best:0,off:false, // off: always the best (dev fixtures and screenshots)
 last:0,buf:/** @type {number[]} */([]),slow:0,calm:0,was:0,tries:[0,0,0],vain:0,wait:0};
/** Canvas pixels per CSS pixel of the stage now. */
function stageDpr(){ return Math.min(STAGE_PX[QUAL.step],devicePixelRatio||1); }
/** Call once per drawn frame, with the clock. */
function stagePace(now){ const ms=now-QUAL.last; QUAL.last=now; if(QUAL.off||ms<=0||ms>250)return; // back from a pause
 const b=QUAL.buf; b.push(ms); if(b.length<60)return;
 b.sort((x,y)=>x-y); const mid=b[30]; b.length=0; stageJudge(mid); }
/** One second of frames is over, the middle one took `mid` ms: 21 ms is under 48 a second, 18.5 ms is as good as 60. */
function stageJudge(mid){ const q=QUAL;
 if(q.was){ const vain=mid>=q.was*.93; q.was=0; if(vain){ q.off=++q.vain>=2; q.wait=60; stageStep(q.step-1); return; } }
 if(q.wait>0){ q.wait--; return; }
 q.slow=mid>21?q.slow+1:0; q.calm=mid<18.5?q.calm+1:0;
 if(q.slow>=2&&q.step<STAGE_PX.length-1){ if(++q.tries[q.step]>=2)q.best=q.step+1; q.was=mid; stageStep(q.step+1); }
 else if(q.calm>=30&&q.step>q.best)stageStep(q.step-1); }
function stageStep(n){ QUAL.step=n; QUAL.slow=QUAL.calm=0; QUAL.buf.length=0; }
