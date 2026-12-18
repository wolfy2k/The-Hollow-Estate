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
    fx:{buff:{prot:25,dodge:12},rounds:2,stressHeal:10},desc:'Guarded by song. +PROT/dodge.'}]},
 reaver:{name:'Antler Reaver',img:'assets/h-reaver.webp',hp:36,dmg:[8,14],spd:5,dodge:4,prot:15,crit:9,
  desc:'He wears the stag’s skull so the forest will not know him. It knows him anyway, and lets him pass.',
  skills:[
   {n:'Splitting Chop',from:[1,2],to:[1,2],acc:85,crit:10,mult:1.15,desc:'Heavy, honest, and a little late.'},
   {n:'Antler Gore',from:[1],to:[1],acc:85,crit:6,mult:.7,fx:{stun:55,push:1},desc:'Front rank only. Stun chance, shove back 1.'},
   {n:'Bearded Hook',from:[1,2],to:[1,2,3],acc:88,crit:8,mult:.6,fx:{bleed:[3,3,85]},desc:'The axe’s beard bites. Bleed 3×3.'},
   {n:'Rut Call',from:[1,2,3],to:'self',acc:100,fx:{buff:{dmg:25,crit:8},rounds:3,moveSelf:-1},
    desc:'Advance 1, +25% damage & crit, 3 rounds.'},
   {n:'Hart’s Hunger',from:[1,2],to:[1,2],acc:88,crit:8,mult:.85,fx:{healSelf:4},desc:'Feeds on the blow. Heal self 4 on a hit.'}]},
 hussite:{name:'Hussite Flailman',img:'assets/h-hussite.webp',hp:40,dmg:[5,10],spd:3,dodge:3,prot:30,crit:5,
  desc:'He held a wagon-fort against horsemen once. The manor’s dead are slower, and he is not impressed.',
  skills:[
   {n:'Flail Blow',from:[1,2],to:[1,2],acc:88,crit:6,mult:.95,desc:'Chain and iron. The shield never moves.'},
   {n:'Ringing Skull',from:[1,2],to:[1],acc:85,crit:4,mult:.5,fx:{stun:75},desc:'High stun chance on the front foe.'},
   {n:'Over the Shield',from:[1,2],to:[1,2,3],acc:82,crit:8,mult:.75,fx:{debuff:{prot:-15},rounds:2},
    desc:'The flail reaches past guards. −15 PROT.'},
   {n:'Pavise Wall',from:[1,2],to:'allA',acc:100,fx:{buff:{prot:10},rounds:2},desc:'All allies +10 PROT, 2 rounds.'},
   {n:'Chalice Oath',from:[1,2,3],to:'allA',acc:100,fx:{stressHeal:5},desc:'A war hymn under the chalice. All allies −5 stress.'}]},
 pilgrim:{name:'Censer Pilgrim',img:'assets/h-pilgrim.webp',hp:26,dmg:[4,9],spd:5,dodge:8,prot:5,crit:5,
  desc:'She walked to every shrine on the Ještěd road. The censer has not gone out since, and neither has her patience.',
  skills:[
   {n:'Censer Smoke',from:[2,3,4],to:'allA',acc:100,fx:{heal:[2,4]},desc:'Sweet smoke for everyone. All allies heal 2–4.'},
   {n:'Wayside Blessing',from:[3,4],to:'ally',acc:100,fx:{heal:[5,8],stressHeal:4},desc:'Heal 5–8 and −4 stress.'},
   {n:'Cross-Staff',from:[1,2,3],to:[1,2],acc:88,crit:5,mult:.7,fx:{stun:40},desc:'Blessed and blunt. Stun chance.'},
   {n:'Relic Ward',from:[2,3,4],to:'ally',acc:100,fx:{buff:{dodge:10,prot:8},rounds:3},desc:'+10 dodge, +8 PROT to an ally.'},
   {n:'Incense in the Eyes',from:[2,3,4],to:[1,2,3],acc:92,crit:3,mult:.45,fx:{debuff:{dodge:-10,acc:-6},rounds:2},
    desc:'Stinging smoke: −dodge, −ACC.'}]},
 nun:{name:'Hourglass Nun',img:'assets/h-nun.webp',hp:27,dmg:[5,10],spd:6,dodge:8,prot:5,crit:9,
  desc:'Her hourglass runs with something redder than sand. She turns it for the living, mostly.',
  skills:[
   {n:'Bloodglass',from:[3,4],to:[2,3,4],acc:90,crit:8,mult:.6,fx:{bleed:[3,3,85]},desc:'The red sand runs. Bleed 3×3.'},
   {n:'Stolen Minute',from:[2,3],to:[1,2,3],acc:88,crit:8,mult:.7,fx:{healSelf:5},desc:'Takes time from a foe. Heal self 5.'},
   {n:'Turn the Glass',from:[2,3,4],to:'ally',acc:100,fx:{heal:[6,10]},desc:'Heal an ally 6–10.'},
   {n:'Stopped Clock',from:[2,3,4],to:[1,2,3],acc:85,crit:3,mult:.3,fx:{stun:60,debuff:{spd:-3},rounds:2},
    desc:'Stun chance, slows the target.'},
   {n:'The Last Hour',from:[3,4],to:'allE',acc:80,crit:4,mult:.35,fx:{bleed:[2,2,70]},desc:'All enemies bleed 2×2.'}]},
 zealot:{name:'Ember Zealot',img:'assets/h-zealot.webp',hp:25,dmg:[7,13],spd:5,dodge:6,prot:0,crit:10,
  desc:'He bound his eyes so the fire would be the only thing he sees. It is enough, he says.',
  skills:[
   {n:'Blind Fire',from:[3,4],to:[1,2,3],acc:90,crit:10,mult:.9,desc:'He does not need to see it burn.'},
   {n:'Pyre Psalm',from:[3,4],to:'allE',acc:82,crit:4,mult:.45,fx:{debuff:{prot:-10},rounds:2},
    desc:'Fire on every foe. −10 PROT, 2 rounds.'},
   {n:'Brand of Thorns',from:[2,3,4],to:[1,2,3,4],acc:95,crit:4,mult:.4,fx:{mark:1},desc:'A burning brand. Marks the target.'},
   {n:'Crown of Thorns',from:[2,3,4],to:'self',acc:100,fx:{buff:{dmg:30,crit:8},rounds:2},
    desc:'Pain sharpens faith. +30% damage & crit.'},
   {n:'Cinder Rain',from:[4],to:[3,4],acc:88,crit:10,mult:.85,fx:{bleed:[3,2,75]},desc:'Back rank only. Burns the rear: bleed 3×2.'}]},
 harpooner:{name:'Chain Harpooner',img:'assets/h-harpooner.webp',hp:30,dmg:[6,12],spd:5,dodge:9,prot:10,crit:9,
  desc:'He fished the black ponds below the manor until the ponds began fishing back. He kept the chain.',
  skills:[
   {n:'Harpoon Throw',from:[2,3,4],to:[2,3,4],acc:88,crit:8,mult:.8,fx:{bleed:[3,2,80]},desc:'Barbed iron. Bleed 3×2.'},
   {n:'Reel In',from:[2,3],to:[3,4],acc:85,crit:4,mult:.45,fx:{pull:2},desc:'Drag a back-rank foe 2 ranks forward.'},
   {n:'Lantern Glare',from:[2,3,4],to:[1,2,3,4],acc:100,crit:0,mult:0,fx:{debuff:{acc:-15,dodge:-8},rounds:2},
    desc:'Light in the eyes: −15 ACC, −8 dodge.'},
   {n:'Chain Bind',from:[2,3],to:[1,2],acc:85,crit:3,mult:.4,fx:{stun:55},desc:'Wrapped in chain. Stun chance.'},
   {n:'Gaff Spike',from:[1,2],to:[1,2],acc:90,crit:12,mult:.9,desc:'The butt-spike, for when they come close.'}]}
};
/* Hero walk animation (assets/h-<cls>-w0..wN.webp, cut from dev/walk/<cls>.webp, a 4 x 5 grid, by
   dev/make_walk_frames.py, which also writes these lines; see docs/WALK-ANIMATION.md): `start` frames
   from the standing pose into the first stride, a `loop` of one gait cycle (two steps; loop frame 0 and the frame
   near .5 are footfalls), `stop` frames from a stride back to standing. loop: where each loop frame starts in the
   cycle, in proportion to how much the legs change before the next one (the AI sheets come in near-duplicate pairs:
   even timing reads as jump-hold-jump); rewritten by `python dev/make_walk_frames.py --timing`. step: one step as a
   share of the standing sprite height, set in HEROES in the script (how fast the legs turn over for the party's pace).
   steps: steps in one loop (default 2). */
const WALK_ANIM={
 alchemist:{start:4,stop:4,step:.42,loop:[0,.077,.162,.252,.315,.389,.496,.572,.673,.763,.836,.935]},
 cantor:{start:4,stop:4,step:.38,loop:[0,.078,.161,.24,.313,.394,.504,.588,.681,.759,.822,.891]},
 hunter:{start:4,stop:4,step:.43,loop:[0,.079,.149,.245,.303,.393,.486,.571,.632,.739,.815,.917]},
 knight:{start:4,stop:4,step:.40,loop:[0,.069,.154,.238,.325,.409,.506,.566,.672,.781,.845,.902]},
 warden:{start:4,stop:4,step:.44,loop:[0,.069,.155,.244,.316,.397,.499,.569,.65,.746,.821,.906]},
 witch:{start:4,stop:4,step:.40,loop:[0,.088,.175,.255,.347,.426,.485,.559,.651,.748,.84,.942]},
 reaver:{start:4,stop:4,step:.42,loop:[0,.083,.17,.273,.336,.406,.517,.596,.673,.764,.83,.933]},
 hussite:{start:4,stop:4,step:.42,loop:[0,.076,.165,.253,.318,.409,.518,.592,.675,.76,.82,.891]},
 pilgrim:{start:4,stop:4,step:.40,loop:[0,.064,.143,.243,.312,.396,.507,.575,.661,.746,.811,.888]},
 nun:{start:4,stop:4,step:.40,loop:[0,.079,.162,.237,.298,.385,.488,.552,.647,.748,.807,.873]},
 zealot:{start:4,stop:4,step:.41,loop:[0,.088,.156,.249,.306,.386,.501,.569,.646,.738,.801,.916]},
 harpooner:{start:4,stop:4,step:.43,loop:[0,.063,.153,.245,.3,.366,.481,.555,.641,.732,.806,.894]}
};
