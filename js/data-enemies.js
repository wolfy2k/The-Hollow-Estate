/* The Hollow Estate — Ještěd · js/data-enemies.js
   Enemy definitions and skill sets.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const ENEMIES={
 servant:{name:'Hollow Servant',img:'assets/e-servant.webp',hp:20,dmg:[4,8],spd:4,dodge:4,prot:0,crit:6,
  skills:[{n:'Carving Knife',from:[1,2,3],to:[1,2],acc:88,crit:8,mult:1,fx:{bleed:[2,3,60]}},
          {n:'Silver Service',from:[2,3,4],to:[2,3,4],acc:90,crit:4,mult:.5,stress:12}]},
 ghoul:{name:'Frost Ghoul',img:'assets/e-ghoul.webp',hp:26,dmg:[6,11],spd:6,dodge:8,prot:5,crit:10,
  skills:[{n:'Icicle Claws',from:[1,2],to:[1,2],acc:88,crit:12,mult:1,fx:{bleed:[3,3,65]}},
          {n:'Frozen Lunge',from:[2,3],to:[1,2,3],acc:85,crit:8,mult:.9,fx:{moveSelf:-1,push:1}}]},
 hound:{name:'Manor Hound',img:'assets/e-hound.webp',hp:22,dmg:[5,10],spd:9,dodge:16,prot:0,crit:12,small:1,
  skills:[{n:'Savage Bite',from:[1,2,3],to:[1,2],acc:92,crit:14,mult:1,fx:{bleed:[3,2,70]}},
          {n:'Baying Howl',from:[2,3,4],to:'allE',acc:85,crit:0,mult:0,stress:6}]},
 widow:{name:'Widow Wraith',img:'assets/e-widow.webp',hp:18,dmg:[4,8],spd:7,dodge:18,prot:0,crit:8,
  skills:[{n:'Mourning Wail',from:[3,4],to:[2,3,4],acc:92,crit:4,mult:.4,stress:18},
          {n:'Grave Touch',from:[1,2,3,4],to:[1,2,3],acc:88,crit:8,mult:.8,fx:{blight:[3,3,70]}}]},
 doll:{name:'Porcelain Doll',img:'assets/e-doll.webp',hp:16,dmg:[5,9],spd:8,dodge:20,prot:0,crit:16,small:1,
  skills:[{n:'Scissor Snip',from:[1,2,3],to:[1,2,3],acc:94,crit:18,mult:.9,fx:{bleed:[2,3,75]}},
          {n:'Unblinking Stare',from:[2,3,4],to:[3,4],acc:90,crit:0,mult:0,stress:16,fx:{debuff:{acc:-10},rounds:2}}]},
 revenant:{name:'Headless Revenant',img:'assets/e-revenant.webp',hp:54,dmg:[8,15],spd:3,dodge:2,prot:30,crit:10,big:1,mini:1,stunRes:30,
  skills:[{n:'Rusty Greatsword',from:[1,2],to:[1,2],acc:86,crit:10,mult:1.1},
          {n:'Helm’s Gaze',from:[1,2],to:[1,2,3,4],acc:88,crit:0,mult:0,stress:16,fx:{mark:1}},
          {n:'Grave Sweep',from:[1],to:'allE',acc:78,crit:6,mult:.55}]},
 leech:{name:'Cellar Leech',img:'assets/e-leech.webp',hp:34,dmg:[5,9],spd:3,dodge:0,prot:10,crit:5,small:1,
  skills:[{n:'Lamprey Maw',from:[1,2],to:[1,2],acc:90,crit:6,mult:.9,fx:{blight:[4,3,75],healSelf:4}},
          {n:'Bile Spit',from:[2,3],to:[2,3,4],acc:86,crit:5,mult:.6,fx:{blight:[3,3,80]}}]},
 steward:{name:'The Hollow Steward',img:'assets/e-steward.webp',hp:150,dmg:[10,18],spd:6,dodge:10,prot:25,crit:12,
  big:1,boss:1,stunRes:50,
  skills:[{n:'Key of Teeth',from:[1,2,3],to:[1,2],acc:90,crit:12,mult:1.05,fx:{bleed:[3,3,70]}},
          {n:'The Lantern Screams',from:[1,2,3,4],to:'allE',acc:88,crit:0,mult:.35,stress:10},
          {n:'Dismissal',from:[1,2],to:[1,2,3],acc:86,crit:8,mult:.8,fx:{push:2,stun:45}},
          {n:'House Rules',from:[2,3,4],to:[2,3,4],acc:90,crit:4,mult:.5,stress:12,fx:{debuff:{dmg:-20},rounds:2}}]}
};
