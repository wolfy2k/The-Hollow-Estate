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
/** off: always the best (dev fixtures and screenshots); slow, calm: how much of either was seen lately; was: how long the frames took
 *  before a step down, bad: how long when they were slow last, seen, n: the best of the windows after it; tries, best: how often a step
 *  was too heavy, the best one still allowed; vain: steps that did not help; wait: windows without a judgement. */
const QUAL={step:0,best:0,off:false,last:0,bad:0,
 buf:/** @type {number[]} */([]),slow:0,calm:0,was:0,seen:0,n:0,tries:[0,0,0],vain:0,wait:0};
/** Canvas pixels per CSS pixel of the stage now. */
function stageDpr(){ return Math.min(STAGE_PX[QUAL.step],devicePixelRatio||1); }
/** Call once per drawn frame, with the clock. Judged in windows of 30 frames by their mean without the three longest: single hitches
 *  say nothing about sharpness, but every third frame late is a slow phone (a median would call that smooth). */
function stagePace(now){ const ms=now-QUAL.last; QUAL.last=now; if(QUAL.off||ms<=0||ms>250)return; // back from a pause
 const b=QUAL.buf; b.push(ms); if(b.length<30)return;
 b.sort((x,y)=>x-y); let sum=0; for(let i=0;i<27;i++)sum+=b[i]; b.length=0; stageJudge(sum/27); }
/** 30 frames are over, one took `mid` ms: 21 ms is under 48 a second, 18.5 ms is as good as 60. The road is slow while the party
 *  walks and calm at the crossroads, so slowness is added up and only fades in the pauses. */
function stageJudge(mid){ const q=QUAL,going=UI.screen==='expedition'&&scene().walking>.05;
 if(q.was){ q.seen=q.n++?Math.min(q.seen,mid):mid; if(q.n<4||going)return;
  const vain=q.seen>=q.was*.93; q.was=0; if(vain){ q.off=++q.vain>=2; q.wait=120; stageStep(q.step-1); return; } }
 if(q.wait>0){ q.wait--; return; }
 q.slow=mid>21?q.slow+1:Math.max(0,q.slow-.5); q.calm=mid<18.5?q.calm+1:0;
 if(mid>21)q.bad=mid; if(going)return; // another sharpness means painting all that is kept anew: not in the middle of a walk
 if(q.slow>=4&&q.step<STAGE_PX.length-1){ if(++q.tries[q.step]>=2)q.best=q.step+1; q.was=mid>21?mid:q.bad; q.n=0; stageStep(q.step+1); }
 else if(q.calm>=60&&q.step>q.best)stageStep(q.step-1); }
/** The small pictures of the old sharpness would only fill the sheet. */
function stageStep(n){ QUAL.step=n; SHEET.pics.clear(); QUAL.slow=QUAL.calm=0; QUAL.buf.length=0; }
/** An even pace on a fast screen. One of 120 beats a second shows every picture for one beat or for two when the phone cannot keep up, and
 *  a world that scrolls by jerks, though 80 pictures a second sound like plenty. So the stage draws on every second beat there, a steady
 *  60: on phones and tablets always (it also keeps them cool), on a computer once its walks were uneven. last, drawn: when the last
 *  beat and the last picture were; beat: how long one is; gaps: the beats of this window; bad: how many windows were uneven. */
const EVEN={half:matchMedia('(pointer:coarse)').matches,last:0,drawn:0,beat:16.7,gaps:/** @type {number[]} */([]),bad:0};
const EVEN_FAST=10.5; // ms: a beat shorter than this is one of a screen of 100 a second or more (half of 90 is too few)
/** Call on every beat of the screen: is this one to be drawn? */
function stageBeat(now){ const E=EVEN,ms=now-E.last; E.last=now; if(QUAL.off)return true;
 if(ms>0&&ms<100&&E.gaps.push(ms)>=30){ const g=E.gaps.sort((a,b)=>a-b),mean=g.reduce((s,v)=>s+v,0)/g.length; E.beat=g[6]; E.gaps=[];
  if(!E.half&&scene().walking>.05){ E.bad=E.beat<EVEN_FAST&&mean>E.beat*1.2?E.bad+1:Math.max(0,E.bad-.5); E.half=E.bad>=4; } }
 if(E.half&&E.beat<EVEN_FAST&&now-E.drawn<EVEN_FAST)return false;
 E.drawn=now; return true; }
