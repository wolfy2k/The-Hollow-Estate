/* The Hollow Estate · js/scene-pace.js
   The safety net for a phone that cannot keep up. The stage is drawn 60 times a second; on a screen that refreshes 120 times, every
   second refresh, for twice as often costs twice the battery and nobody sees it. When almost a third of the pictures keep coming late, the
   stage is drawn a little softer (PACE_RES), and if that is not enough, at a steady 30 a second, which looks calmer than an uneven 45.
   Only the canvas softens: texts and buttons are the page's own. Each expedition starts at full quality again, twice at most.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Canvas pixels per page pixel, step by step. 1.5 is the most: at 2 the many full-screen layers made phone GPUs drop raster tiles. */
const PACE_RES=[1.5,1.25,1];
/** res: the step in use · every: 1 = 60 a second, 2 = 30 · last: when the stage was last drawn · wait: frames not judged yet ·
 *  n, late, ms, js: the two seconds being judged (frames, late ones, time between them, our own code's time) · bad: slow ones in a
 *  row · full: ms per frame at full sharpness · tries: how often full quality was given another chance */
const PACE={on:!window.DEV,res:0,every:1,last:0,wait:90,n:0,late:0,ms:0,js:0,bad:0,full:0,tries:0};
function paceDpr(){ return Math.min(PACE_RES[PACE.res],devicePixelRatio||1); }
/** Is it time for the next picture? */
function paceDue(now){ const d=now-PACE.last; return d<0||d>=(PACE.every>1?28:10.5); }
/** Judge the picture just drawn: d ms after the one before, js ms of our own code. */
function paceNote(now,js){ const d=now-PACE.last; PACE.last=now; if(!PACE.on||PACE.every>1)return;
 if(d>800||[...figStage].some(n=>!PUPPETS[n].kind)){ PACE.wait=Math.max(PACE.wait,30);
  PACE.n=PACE.late=PACE.ms=PACE.js=0; return; } // from another tab, or loading
 if(PACE.wait>0){ PACE.wait--; return; }
 PACE.n++; PACE.ms+=d; PACE.js+=js; if(d>25)PACE.late++; if(PACE.ms<2000)return;
 const late=PACE.late/PACE.n,ms=PACE.ms/PACE.n,own=PACE.js/PACE.n; PACE.n=PACE.late=PACE.ms=PACE.js=0;
 if(late<.3)PACE.bad=0; else if(++PACE.bad>1)paceDown(ms,own); } // one rough moment is no slow phone
/** One step down: softer while that can help, else 30 a second (sharp again if softness brought nothing). */
function paceDown(ms,own){ const dpr=paceDpr(); PACE.bad=1; PACE.wait=40; if(!PACE.res)PACE.full=ms;
 if(own<12)while(PACE.res<PACE_RES.length-1){ PACE.res++; if(paceDpr()<dpr)return; }
 if(ms>PACE.full*.85)PACE.res=0; PACE.every=2; }
/** A new expedition: full quality gets another chance, the slow moment may have been the phone's own. */
function paceStart(){ PACE.wait=90; PACE.n=PACE.late=PACE.ms=PACE.js=PACE.bad=0;
 if((PACE.res||PACE.every>1)&&PACE.tries<2){ PACE.tries++; PACE.res=0; PACE.every=1; } }
