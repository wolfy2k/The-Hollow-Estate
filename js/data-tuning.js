/* The Hollow Estate — Ještěd · js/data-tuning.js
   Central balance, threshold, chance and combat-timing constants.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const TUNE={
 torch:{
  radiant:75, bright:50, dim:25,
  darkLootMult:1.5, enemyAccDark:5, heroCritDark:4,
  enemyDmgDark:1.2, enemyDmgRadiant:.9,
  roundStressDark:4, roundStressDim:2,
  walkStep:[6,9], walkDarkStress:4, oilGain:25
 },
 combat:{
  hitMin:5, hitMax:97, markMult:1.25, markRounds:3, critMult:1.5, protMax:85,
  dotBaseChance:30, initRollMax:6, enemyFocusChance:.65,
  fleeChance:.72, fleeStressOk:6, fleeStressFail:5, passStressHeal:3,
  critHeroStress:7, critPartyStress:2, critKillStressHeal:2,
  dodgeThreshold:12, heavyDmgAbs:14, heavyDmgFrac:.28,
  kitSize:4                // skills a hero takes into combat, chosen from the class's five in the roster
 },
 stress:{
  max:200, resolve:100, heartDrop:170,
  virtueChance:.22, virtueReset:45, abusiveBark:5, abusiveRefuse:4,
  ddEntry:12, ddDeathDot:25, ddDeathHit:34, heroDeathParty:14
 },
 expedition:{
  victoryStressHeal:2, victoryHeirloomChance:.4, victoryTrinketChance:.3, victoryRelicChance:.5,
  treasureTrinketChance:.55, trinketCarryCap:8,
  restHp:[4,8], restStressHeal:12, restTorchGain:15,
  walkDist:1860, walkDur:5100, returnWalkDur:850, walkInDur:780,
  trapChance:.15, hungerMax:.25, scoutMax:.44, roomScoutChance:.4,
  xpWin:3, xpLoss:2, returnQuirkChance:.4, returnPosQuirkChance:.55,
  returnAfflictShakeChance:.3, retreatStress:10
 },
 ms:{
  windup:300, lunge:270, aoeLunge:250, lungeReturn:380, proj:430,
  hitStopCrit:620, hitStopHit:470, dotTick:680, stunSkip:780,
  roundBanner:450, turnEnd:240, fleeRun:900, fleeFail:950
 },
 quests:{
  initial:2,               // manor quests posted the moment the manor is discovered
  perReveal:2,             // finished expeditions (any kind) per newly posted quest
  bossManorDone:3          // completed manor missions needed (besides all quests posted) to open the Steward
 },
 exterior:{
  unchartedChance:.25, roadCurioChance:.28,
  // fight difficulty 1/2/3 (Light/Fight/Hard): enemy HP multiplier, enemy count adjustment, extra small loot drops
  threat:{hp:[.8,1,1.3],foesAdj:[-1,0,1],bonusLoot:[1,2,4]},   // extra 25–60g purses for a win (board shows the gold range); a dodged fight forfeits it
  // endless scaling by ABSOLUTE depth (smooth, no cap): enemy HP x, enemy damage x, gold from finds x
  // knee: beyond this depth hp/dmg grow at kneeRate of their per-depth rate (loot keeps its full rate)
  scale:{hpBase:1,hpPerDepth:.04,dmgBase:.95,dmgPerDepth:.022,lootPerDepth:.035,knee:60,kneeRate:.8},
  torchStep:[12,16],       // road torch drain per crossroads: a full lantern ends a 5-step stretch around Dim
  // composition by depth: the last row with from <= depth applies. size = foes per fight (before the Light/Hard adjustment,
  // result clamped to foeMin..foeMax = what the four ranks hold); revenant = chance of a Headless Revenant + 2 escorts
  foeMin:2, foeMax:4,
  comp:[
   {from:0, size:[2,3], revenant:0,   pool:['servant','ghoul','hound','doll','servant','leech']},
   {from:5, size:[3,3], revenant:.15, pool:['servant','ghoul','hound','widow','doll','leech','ghoul','footman','cook','gnawer','marionette','herbwife','miner','vodnik','ratcatcher']},
   {from:14,size:[3,4], revenant:.25, pool:['ghoul','hound','widow','doll','leech','servant','widow','wolf','bride','shade','gnawer','mold','footman','peddler','polednice','cert','spinner','hulk']},
   {from:28,size:[4,4], revenant:.3,  pool:['ghoul','hound','widow','ghoul','leech','widow','doll','wolf','bride','shade','dancer','mold','gnawer','warden','polednice','spinner','hulk','cert']}
  ],
  newBestCrests:1,         // crests for reaching a camp beyond your best
  manorCamp:3,             // the Frozen Manor's board appears on the signpost of the first camp >= this that is a new best
  campInterval:5,          // a camp every N junctions (camp 1 = depth N); camps never hold enemies
  fightSecondChance:.5,    // per stretch: 1 guaranteed fight + this chance of a 2nd (never adjacent, never right before a camp)
  fleeGoldDrop:.15, fleeTorch:15, // a successful flee on the road drops this share of carried gold and this much light
  retreatGoldKeep:.6, depthBonusGold:45, depthBonusHeirloomAt:5,
  depthBonusTrinketAt:8, depthBonusTrinketChance:.45,
  walkDur:3600, legSplit:[.46,.58]
 }
};
