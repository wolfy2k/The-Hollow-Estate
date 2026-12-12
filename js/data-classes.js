/* The Hollow Estate — Ještěd · js/data-classes.js
   Hero classes and their combat skills.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== DATA ============================== */
const CLASSES={
 knight:{name:'Lantern Knight',img:'assets/h-knight.webp',hp:38,dmg:[6,11],spd:4,dodge:5,prot:25,crit:6,
  desc:'A sworn shield of the estate roads. Where his lantern stands, the dark must knock first.',
  skills:[
   {n:'Oathblade',from:[1,2],to:[1,2],acc:90,crit:6,mult:1,desc:'A sworn cut. Reliable, honest steel.'},
   {n:'Lantern Bash',from:[1,2],to:[1,2],acc:85,crit:4,mult:.6,fx:{stun:65},desc:'Stun chance. The light, weaponised.'},
   {n:'Hold the Line',from:[1,2,3],to:'self',acc:100,fx:{buff:{prot:20,dodge:8},rounds:3,moveSelf:-1},
    desc:'Advance 1, +PROT & dodge, 3 rounds.'},
   {n:'Radiant Ward',from:[2,3,4],to:'ally',acc:100,fx:{heal:[4,8],stressHeal:6},desc:'Heal 4–8, steady their nerve.'},
   {n:'Executioner’s Arc',from:[1],to:[1,2],acc:80,crit:14,mult:1.45,desc:'Front rank only. A finishing swing.'}]},
 warden:{name:'Grave Warden',img:'assets/h-warden.webp',hp:32,dmg:[7,13],spd:5,dodge:8,prot:10,crit:8,
  desc:'She buries what the manor refuses to keep dead. The halberd is a shovel, after a fashion.',
  skills:[
   {n:'Halberd Sweep',from:[1,2],to:[1,2],acc:88,crit:8,mult:1.05,desc:'Long reach, longer grudges.'},
   {n:'Hook & Drag',from:[2,3],to:[2,3,4],acc:85,crit:5,mult:.55,fx:{pull:2},desc:'Pull a foe 2 ranks forward.'},
   {n:'Grave Chill',from:[2,3,4],to:[1,2,3],acc:90,crit:5,mult:.5,fx:{blight:[3,3,85]},desc:'Blight 3 dmg × 3 rounds.'},
   {n:'Reaping Arc',from:[1,2],to:'allE',acc:78,crit:5,mult:.55,desc:'Strike every enemy. Wide and weary.'},
   {n:'Last Rites',from:[3,4],to:'ally',acc:100,fx:{stressHeal:14},desc:'Words for the living. −14 stress.'}]},
 witch:{name:'Frost Witch',img:'assets/h-witch.webp',hp:24,dmg:[6,12],spd:6,dodge:10,prot:0,crit:10,
  desc:'Winter lent her its voice, and expects it back with interest.',
  skills:[
   {n:'Ice Shard',from:[3,4],to:[2,3,4],acc:92,crit:12,mult:.95,desc:'A thrown winter, point first.'},
   {n:'Winter’s Grasp',from:[2,3,4],to:[1,2],acc:85,crit:4,mult:.45,
    fx:{stun:60,debuff:{spd:-3},rounds:2},desc:'Stun chance, slows the target.'},
   {n:'Whiteout',from:[3,4],to:'allE',acc:80,crit:5,mult:.45,fx:{debuff:{acc:-12},rounds:2},desc:'All enemies: −ACC for 2 rounds.'},
   {n:'Rime Armour',from:[2,3,4],to:'ally',acc:100,fx:{buff:{prot:18},rounds:3},desc:'+18 PROT to an ally.'},
   {n:'Heartfreeze',from:[4],to:[3,4],acc:88,crit:10,mult:.7,fx:{blight:[4,3,80]},desc:'Back rank only. Blight 4×3.'}]},
 alchemist:{name:'Plague Alchemist',img:'assets/h-alchemist.webp',hp:26,dmg:[5,10],spd:6,dodge:9,prot:5,crit:7,
  desc:'He catalogues the manor’s rot by smell. It has begun cataloguing him back.',
  skills:[
   {n:'Acid Flask',from:[2,3,4],to:[1,2,3],acc:90,crit:6,mult:.55,fx:{blight:[4,3,90]},desc:'Blight 4×3. It hisses, then it eats.'},
   {n:'Incendiary',from:[3,4],to:[2,3],acc:85,crit:8,mult:.8,fx:{bleed:[2,3,70]},desc:'Fire and shrapnel. Bleed 2×3.'},
   {n:'Stimulant',from:[2,3,4],to:'ally',acc:100,fx:{heal:[3,6],buff:{spd:3,dmg:15},rounds:3},desc:'Heal + speed & damage buff.'},
   {n:'Noxious Cloud',from:[2,3,4],to:'allE',acc:82,crit:3,mult:.3,fx:{blight:[2,3,75]},desc:'All enemies blighted.'},
   {n:'Dissection',from:[1,2],to:[1],acc:88,crit:12,mult:1,fx:{bleed:[3,3,80]},desc:'Front-rank surgery. Bleed 3×3.'}]},
 hunter:{name:'Wolf Hunter',img:'assets/h-hunter.webp',hp:28,dmg:[7,14],spd:7,dodge:14,prot:5,crit:12,
  desc:'He tracked the manor’s hounds for years. Now something tracks him, politely, at a distance.',
  skills:[
   {n:'Crossbow Bolt',from:[3,4],to:[2,3,4],acc:94,crit:14,mult:1,desc:'One bolt, one argument ended.'},
   {n:'Mark Prey',from:[2,3,4],to:[1,2,3,4],acc:100,crit:0,mult:0,
    fx:{mark:1,debuff:{dodge:-12},rounds:3},desc:'Mark: +damage taken, −dodge.'},
   {n:'Snare Shot',from:[2,3],to:[1,2],acc:88,crit:6,mult:.6,fx:{push:2},desc:'Push a foe back 2 ranks.'},
   {n:'Field Dressing',from:[2,3,4],to:'self',acc:100,fx:{heal:[5,9]},desc:'Heal self. Teeth, thread, silence.'},
   {n:'Knife Work',from:[1,2],to:[1,2],acc:90,crit:16,mult:.9,fx:{bleed:[3,2,75]},desc:'Close and personal. Bleed.'}]},
 cantor:{name:'Cantor',img:'assets/h-cantor.webp',hp:25,dmg:[4,9],spd:5,dodge:8,prot:5,crit:6,
  desc:'His hymns keep the candles lit and the congregation — mostly — seated.',
  skills:[
   {n:'Mending Hymn',from:[3,4],to:'ally',acc:100,fx:{heal:[5,9]},desc:'Heal an ally 5–9.'},
   {n:'Bell of Dawn',from:[2,3,4],to:'allA',acc:100,fx:{stressHeal:7},desc:'All allies −7 stress.'},
   {n:'Chastise',from:[2,3],to:[1,2,3],acc:90,crit:8,mult:.85,fx:{mark:1},desc:'A rebuke that marks its target.'},
   {n:'Dirge of Frost',from:[3,4],to:[2,3,4],acc:88,crit:5,mult:.6,fx:{debuff:{dmg:-25},rounds:2},desc:'−25% damage to a foe.'},
   {n:'Sanctuary',from:[3,4],to:'self',acc:100,
    fx:{buff:{prot:25,dodge:12},rounds:2,stressHeal:10},desc:'Guarded by song. +PROT/dodge.'}]}
};
