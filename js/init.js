/* The Hollow Estate — Ještěd · js/init.js
   Boot: clear stale view state and render the title screen. Must load last.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== INIT ============================== */
/* Never boot into a black stage: fullscreen is view state only, never
   persisted, and a lingering fullscreen element is cleared on load. */
if(fsElement())exitFs();
render();
maybeAskMotion();
