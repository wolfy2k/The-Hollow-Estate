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
  dodgeThreshold:12, heavyDmgAbs:14, heavyDmgFrac:.28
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
 exterior:{
  unchartedChance:.25, roadCurioChance:.28,
  // fight difficulty 1/2/3 (Light/Fight/Hard): enemy HP multiplier, enemy count (0 = tier default), extra small loot drops
  threat:{hp:[.85,1,1.2],foes:[3,0,4],bonusLoot:[0,1,2]},
  newBestCrests:1,         // crests for reaching a camp beyond your best
  campInterval:5,          // a camp every N junctions (camp 1 = depth N); camps never hold enemies
  fightSecondChance:.5,    // per stretch: 1 guaranteed fight + this chance of a 2nd (never adjacent, never right before a camp)
  retreatGoldKeep:.6, depthBonusGold:45, depthBonusHeirloomAt:5,
  depthBonusTrinketAt:8, depthBonusTrinketChance:.45,
  walkDur:3600, legSplit:[.46,.58]
 }
};
