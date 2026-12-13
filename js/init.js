/* The Hollow Estate — Ještěd · js/init.js
   Boot: clear stale view state and render the title screen. Must load last.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== INIT ============================== */
/* Never boot into a black stage: fullscreen/maximize are view state
   only, never persisted, and any stale maximized class or lingering
   fullscreen element from a previous session is cleared on load. */
fsMaximized=false; document.body.classList.remove('maximized');
if(fsElement())exitFs();
render();
maybeAskMotion();
