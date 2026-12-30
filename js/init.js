/* The Hollow Estate · js/init.js
   Boot: clear stale view state and render the title screen. Must load last.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== INIT ============================== */
/* Never boot into a black stage: fullscreen is view state only, never
   persisted, and a lingering fullscreen element is cleared on load. */
if(fsElement())exitFs();
muted=!!settings().muted; // the Sound choice survives the title screen (no save is loaded yet)
render();
maybeAskMotion();
updateNote();
offlineCopy();
savedAhead();
// the title first: which pictures come next is reckoned behind it
if(VREADY_DEV)picturesAhead(); else requestAnimationFrame(()=>setTimeout(picturesAhead)); // check-ok
/* Back button / swipe: close what is open first (a window, the board, Build mode step by step, a road panel or question);
   only then ask before leaving the page. */
try{ history.pushState({he:1},''); }catch(e){}
function onBackButton(){
 const s=UI.screen==='expedition'?scene():null;
 try{ history.pushState({he:1},''); }catch(e){}
 if($('#modal-root').innerHTML){ closeWindow(); return; }
 if(s&&(s.mapOpen||s.lightOpen||s.lootOpen)){ s.mapOpen=false; s.lightOpen=false; s.lootOpen=false; updateHUD(); return; }
 if(s&&s.retreatConfirm){ cancelRetreat(); return; }
 if(replaying())return replayClose();
 if(UI.screen==='hub'&&villageBack())return;
 confirmModal(Tx('Leave the game? Progress is saved at every step; you can continue from the title screen.'),
  ()=>{ window.removeEventListener('popstate',onBackButton); history.go(-2); },Tx('Leave the game')); }
window.addEventListener('popstate',onBackButton);
