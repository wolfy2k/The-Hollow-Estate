/* The Hollow Estate — Ještěd · js/data.js
   Static game data: hero classes & skills, enemies, missions, provisions, quirks, names.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* ============================== DATA ============================== */
const CLASSES={
 knight:{name:'Lantern Knight',img:'assets/h-knight.webp',hp:38,dmg:[6,11],spd:4,dodge:5,prot:25,crit:6,desc:'A sworn shield of the estate roads. Where his lantern stands, the dark must knock first.',
  skills:[
   {n:'Oathblade',from:[1,2],to:[1,2],acc:90,crit:6,mult:1,desc:'A sworn cut. Reliable, honest steel.'},
   {n:'Lantern Bash',from:[1,2],to:[1,2],acc:85,crit:4,mult:.6,fx:{stun:65},desc:'Stun chance. The light, weaponised.'},
   {n:'Hold the Line',from:[1,2,3],to:'self',acc:100,fx:{buff:{prot:20,dodge:8},rounds:3,moveSelf:-1},desc:'Advance 1, +PROT & dodge, 3 rounds.'},
   {n:'Radiant Ward',from:[2,3,4],to:'ally',acc:100,fx:{heal:[4,8],stressHeal:6},desc:'Heal 4–8, steady their nerve.'},
   {n:'Executioner’s Arc',from:[1],to:[1,2],acc:80,crit:14,mult:1.45,desc:'Front rank only. A finishing swing.'}]},
 warden:{name:'Grave Warden',img:'assets/h-warden.webp',hp:32,dmg:[7,13],spd:5,dodge:8,prot:10,crit:8,desc:'She buries what the manor refuses to keep dead. The halberd is a shovel, after a fashion.',
  skills:[
   {n:'Halberd Sweep',from:[1,2],to:[1,2],acc:88,crit:8,mult:1.05,desc:'Long reach, longer grudges.'},
   {n:'Hook & Drag',from:[2,3],to:[2,3,4],acc:85,crit:5,mult:.55,fx:{pull:2},desc:'Pull a foe 2 ranks forward.'},
   {n:'Grave Chill',from:[2,3,4],to:[1,2,3],acc:90,crit:5,mult:.5,fx:{blight:[3,3,85]},desc:'Blight 3 dmg × 3 rounds.'},
   {n:'Reaping Arc',from:[1,2],to:'allE',acc:78,crit:5,mult:.55,desc:'Strike every enemy. Wide and weary.'},
   {n:'Last Rites',from:[3,4],to:'ally',acc:100,fx:{stressHeal:14},desc:'Words for the living. −14 stress.'}]},
 witch:{name:'Frost Witch',img:'assets/h-witch.webp',hp:24,dmg:[6,12],spd:6,dodge:10,prot:0,crit:10,desc:'Winter lent her its voice, and expects it back with interest.',
  skills:[
   {n:'Ice Shard',from:[3,4],to:[2,3,4],acc:92,crit:12,mult:.95,desc:'A thrown winter, point first.'},
   {n:'Winter’s Grasp',from:[2,3,4],to:[1,2],acc:85,crit:4,mult:.45,fx:{stun:60,debuff:{spd:-3},rounds:2},desc:'Stun chance, slows the target.'},
   {n:'Whiteout',from:[3,4],to:'allE',acc:80,crit:5,mult:.45,fx:{debuff:{acc:-12},rounds:2},desc:'All enemies: −ACC for 2 rounds.'},
   {n:'Rime Armour',from:[2,3,4],to:'ally',acc:100,fx:{buff:{prot:18},rounds:3},desc:'+18 PROT to an ally.'},
   {n:'Heartfreeze',from:[4],to:[3,4],acc:88,crit:10,mult:.7,fx:{blight:[4,3,80]},desc:'Back rank only. Blight 4×3.'}]},
 alchemist:{name:'Plague Alchemist',img:'assets/h-alchemist.webp',hp:26,dmg:[5,10],spd:6,dodge:9,prot:5,crit:7,desc:'He catalogues the manor’s rot by smell. It has begun cataloguing him back.',
  skills:[
   {n:'Acid Flask',from:[2,3,4],to:[1,2,3],acc:90,crit:6,mult:.55,fx:{blight:[4,3,90]},desc:'Blight 4×3. It hisses, then it eats.'},
   {n:'Incendiary',from:[3,4],to:[2,3],acc:85,crit:8,mult:.8,fx:{bleed:[2,3,70]},desc:'Fire and shrapnel. Bleed 2×3.'},
   {n:'Stimulant',from:[2,3,4],to:'ally',acc:100,fx:{heal:[3,6],buff:{spd:3,dmg:15},rounds:3},desc:'Heal + speed & damage buff.'},
   {n:'Noxious Cloud',from:[2,3,4],to:'allE',acc:82,crit:3,mult:.3,fx:{blight:[2,3,75]},desc:'All enemies blighted.'},
   {n:'Dissection',from:[1,2],to:[1],acc:88,crit:12,mult:1,fx:{bleed:[3,3,80]},desc:'Front-rank surgery. Bleed 3×3.'}]},
 hunter:{name:'Wolf Hunter',img:'assets/h-hunter.webp',hp:28,dmg:[7,14],spd:7,dodge:14,prot:5,crit:12,desc:'He tracked the manor’s hounds for years. Now something tracks him, politely, at a distance.',
  skills:[
   {n:'Crossbow Bolt',from:[3,4],to:[2,3,4],acc:94,crit:14,mult:1,desc:'One bolt, one argument ended.'},
   {n:'Mark Prey',from:[2,3,4],to:[1,2,3,4],acc:100,crit:0,mult:0,fx:{mark:1,debuff:{dodge:-12},rounds:3},desc:'Mark: +damage taken, −dodge.'},
   {n:'Snare Shot',from:[2,3],to:[1,2],acc:88,crit:6,mult:.6,fx:{push:2},desc:'Push a foe back 2 ranks.'},
   {n:'Field Dressing',from:[2,3,4],to:'self',acc:100,fx:{heal:[5,9]},desc:'Heal self. Teeth, thread, silence.'},
   {n:'Knife Work',from:[1,2],to:[1,2],acc:90,crit:16,mult:.9,fx:{bleed:[3,2,75]},desc:'Close and personal. Bleed.'}]},
 cantor:{name:'Cantor',img:'assets/h-cantor.webp',hp:25,dmg:[4,9],spd:5,dodge:8,prot:5,crit:6,desc:'His hymns keep the candles lit and the congregation — mostly — seated.',
  skills:[
   {n:'Mending Hymn',from:[3,4],to:'ally',acc:100,fx:{heal:[5,9]},desc:'Heal an ally 5–9.'},
   {n:'Bell of Dawn',from:[2,3,4],to:'allA',acc:100,fx:{stressHeal:7},desc:'All allies −7 stress.'},
   {n:'Chastise',from:[2,3],to:[1,2,3],acc:90,crit:8,mult:.85,fx:{mark:1},desc:'A rebuke that marks its target.'},
   {n:'Dirge of Frost',from:[3,4],to:[2,3,4],acc:88,crit:5,mult:.6,fx:{debuff:{dmg:-25},rounds:2},desc:'−25% damage to a foe.'},
   {n:'Sanctuary',from:[3,4],to:'self',acc:100,fx:{buff:{prot:25,dodge:12},rounds:2,stressHeal:10},desc:'Guarded by song. +PROT/dodge.'}]}
};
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
 steward:{name:'The Hollow Steward',img:'assets/e-steward.webp',hp:150,dmg:[10,18],spd:6,dodge:10,prot:25,crit:12,big:1,boss:1,stunRes:50,
  skills:[{n:'Key of Teeth',from:[1,2,3],to:[1,2],acc:90,crit:12,mult:1.05,fx:{bleed:[3,3,70]}},
          {n:'The Lantern Screams',from:[1,2,3,4],to:'allE',acc:88,crit:0,mult:.35,stress:10},
          {n:'Dismissal',from:[1,2],to:[1,2,3],acc:86,crit:8,mult:.8,fx:{push:2,stun:45}},
          {n:'House Rules',from:[2,3,4],to:[2,3,4],acc:90,crit:4,mult:.5,stress:12,fx:{debuff:{dmg:-20},rounds:2}}]}
};
const NAMES_F=['Anežka','Eliška','Marta','Božena','Ludmila','Růžena','Vlasta','Milada','Zdenka','Jarmila'];
const NAMES_M=['Oldřich','Prokop','Václav','Bedřich','Ctibor','Havel','Jaroslav','Klement','Mojmír','Radek'];
const SURNAMES=[['Dlouhý','Dlouhá'],['Novák','Nováková'],['Svoboda','Svobodová'],['Krejčí','Krejčí'],['Malý','Malá'],['Pokorný','Pokorná'],['Havelka','Havelková'],['Zeman','Zemanová'],['Král','Králová'],['Beneš','Benešová'],['Fiala','Fialová'],['Sedláček','Sedláčková']];
const QUIRKS_POS=[
 {n:'Steady Hands',d:'+5 ACC',mod:{acc:5}},{n:'Iron Stomach',d:'+25% blight resist',mod:{blightRes:25}},
 {n:'Thick Skin',d:'+8 PROT',mod:{prot:8}},{n:'Keen Eye',d:'+4% crit',mod:{crit:4}},
 {n:'Unshakeable',d:'−20% stress taken',mod:{stressRes:20}},{n:'Brawler',d:'+10% damage',mod:{dmg:10}},
 {n:'Light Footed',d:'+6 dodge',mod:{dodge:6}},{n:'Early Riser',d:'+1 SPD',mod:{spd:1}}];
const QUIRKS_NEG=[
 {n:'Fear of Dolls',d:'+15% stress taken',mod:{stressRes:-15}},{n:'Bad Back',d:'−1 SPD',mod:{spd:-1}},
 {n:'Glass Jaw',d:'−6 PROT',mod:{prot:-6}},{n:'Shaky Aim',d:'−5 ACC',mod:{acc:-5}},
 {n:'Thin Blood',d:'−25% bleed resist',mod:{bleedRes:-25}},{n:'Somnambulant',d:'+10% stress taken',mod:{stressRes:-10}},
 {n:'Clumsy',d:'−5 dodge',mod:{dodge:-5}},{n:'Frail',d:'−10% max HP',mod:{hpPct:-10}}];
const AFFLICTIONS=[
 {n:'Fearful',d:'−8 ACC, may refuse to act',mod:{acc:-8},refuse:.12,barks:['No — no, not again!','It knows my name…','I can’t. I can’t!']},
 {n:'Hopeless',d:'−20% damage',mod:{dmg:-20},refuse:.08,barks:['We are already buried.','Why swing at winter?']},
 {n:'Paranoid',d:'−2 SPD, healing unsettles them',mod:{spd:-2},refuse:.08,barks:['Don’t touch me!','You’re one of them, aren’t you?']},
 {n:'Abusive',d:'+4 crit, barks stress the party',mod:{crit:4},refuse:.06,barks:['Cowards, all of you!','Move, or I’ll move you!']}];
const VIRTUES=[
 {n:'Courageous',d:'+15% damage, +4 crit',mod:{dmg:15,crit:4},barks:['Then let winter come!','Stand with me!']},
 {n:'Focused',d:'+10 ACC, +2 SPD',mod:{acc:10,spd:2},barks:['I see the pattern now.','One breath. One strike.']},
 {n:'Stalwart',d:'+15 PROT, −30% stress',mod:{prot:15,stressRes:30},barks:['Not one step back.','The lantern holds.']}];
const TRINKETS=[
 {id:'t1',n:'Lantern of the First Keeper',d:'+10% dmg, −4 dodge',mod:{dmg:10,dodge:-4}},
 {id:'t2',n:'Widow’s Locket',d:'−25% stress taken, −8% dmg',mod:{stressRes:25,dmg:-8}},
 {id:'t3',n:'Wolf Fang Charm',d:'+6% crit, +5 ACC',mod:{crit:6,acc:5}},
 {id:'t4',n:'Porcelain Eye',d:'+8 dodge, +10% stress taken',mod:{dodge:8,stressRes:-10}},
 {id:'t5',n:'Steward’s Spare Key',d:'+12 PROT, −2 SPD',mod:{prot:12,spd:-2}},
 {id:'t6',n:'Frostbitten Rosary',d:'+15% blight & bleed resist',mod:{blightRes:15,bleedRes:15}},
 {id:'t7',n:'Cracked Hunting Horn',d:'+2 SPD, −6 ACC',mod:{spd:2,acc:-6}},
 {id:'t8',n:'Ancestor’s Signet',d:'+15% dmg, +15% stress taken',mod:{dmg:15,stressRes:-15}},
 {id:'t9',n:'Silver Bell',d:'healing done +25%',mod:{healPct:25}},
 {id:'t10',n:'Manor Wine, Unopened',d:'+12% max HP, −1 SPD',mod:{hpPct:12,spd:-1}}];
const PROVISIONS={
 food:{n:'Food',price:8,d:'Hunger checks & resting',p:'M4 14c0-4 4-7 8-7s8 3 8 7c0 2-1 3-3 3H7c-2 0-3-1-3-3zM8 10l2 3M13 10l2 3'},
 oil:{n:'Lantern Oil',price:12,d:'+25 torchlight',p:'M9 3h6M10 3v3h4V3M8 21l1-12h6l1 12zM12 11c1.6 2.2 1.6 4.4 0 5.6-1.6-1.2-1.6-3.4 0-5.6'},
 bandage:{n:'Bandages',price:10,d:'Cure bleed',p:'M4 9l11-5 5 11-11 5zM12 8v6M9 11h6'},
 antivenom:{n:'Antivenom',price:10,d:'Cure blight',p:'M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3M8 15h8'},
 key:{n:'Skeleton Key',price:15,d:'Open locked curios safely',p:'M7 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M10 11L20 4M17 7l3 3M14 9l2 2'},
 shovel:{n:'Shovel',price:12,d:'Clear rubble, dig graves',p:'M13 4l7 7-3 3-7-7zM10 10L4 16c-1 3 0 5 0 5s2 1 5 0l6-6'}};
const NARR={
 start:['The manor has kept its table set for thirty winters. Tonight, you are expected.','Snow, silence, and a house that remembers every footstep.','Bring light. Bring nerve. Leave neither behind.','Ještěd’s tower light turns above the ridge. Below it, another house keeps its own counsel.','The gate closes with the soft finality of a ledger shutting.','Four lanterns’ worth of courage, spent carefully, may yet buy the morning.'],
 crit:['A telling blow!','The dark recoils — briefly.','Precision, in a place that despises it.','Steel finds the seam in the story.','Even the portraits approve. Probably.','A blow the house will remember, and resent.'],
 heroCritTaken:['A grievous wound, and the mind frays with the flesh.','Pain writes its own ledger.','The manor’s hospitality, in full.','Blood on the frost. The house takes note.'],
 death:['Another name for the churchyard ledger.','The lantern dims. The house does not.','Gone, as so many before. The snow keeps the secret.','The village will ring the bell once, and mean it.','What the manor takes, it keeps in good order.'],
 afflict:['The mind, that frail lantern, gutters.','Reason abandons its post.','Something in them now answers to the house.','The frost gets in through the eyes first.'],
 virtue:['And yet — a spark refuses the dark.','Resolve, kindled against all evidence.','Some spines are made of sterner timber.','The lantern flares. The dark blinks first.'],
 victory:['The house withdraws, for now. It is patient.','Spoils in hand, souls mostly intact. Mostly.','A room reclaimed. The manor files the insult away.','Quiet, of the kind that is merely reloading.'],
 retreat:['Discretion, too, is a kind of courage. The house disagrees.','You leave by the door you entered. It watches you go.','Alive, laden, and unbowed enough. That will do.','The manor keeps the objective. You keep everything else.'],
 boss:['The Steward has kept this house for a century. He does not intend to retire.','Every key in the manor turns at once.','He has polished the silver for your arrival. All of it.','Somewhere below, a bell counts the household. It counts you, too.'],
 dd:['Death’s door — that thin, rattling threshold.','One more blow may settle the account.','The churchyard sexton looks up from his work.'],
 room:['The portraits have been rearranged. By whom?','Frost on the inside of the glass. Breathing, somewhere.','A place where warmth was once a habit.','Dust, undisturbed for decades, in the shape of a recent argument.','A child’s shoe by the skirting board. One shoe.','The wallpaper pattern repeats. So does something else.']};
const BARKS={
 crit:['“There!”','“For the village!”','“Stay down.”','“The light provides.”'],
 dd:['“Not… yet…”','“Hold the lantern… hold it…”','“I can hear the bell…”'],
 saved:['“I’m here. I’m still here.”','“Thank you. Thank you.”','“Not today, then.”'],
 flee:['“Run! Now!”','“The door — the door!”']};
/* Narrator lines never repeat within one expedition until the pool runs dry. */
function pickNarr(key){ const pool=NARR[key]||NARR.room,sc=scene();
 sc.narrSeen=sc.narrSeen||{}; const seen=sc.narrSeen[key]=sc.narrSeen[key]||new Set();
 let fresh=pool.filter(l=>!seen.has(l));
 if(!fresh.length){seen.clear();fresh=pool;}
 const line=pick(fresh); seen.add(line); return line; }
const MISSIONS=[
 {id:'short',n:'A Short Foray',tier:1,rooms:7,objective:'explore',need:5,reward:350,d:'Explore 5 rooms of the Frozen Manor. A first taste of the cold.'},
 {id:'gather',n:'Relics of the House',tier:1,rooms:8,objective:'gather',need:3,reward:450,d:'Recover 3 family relics from curios and strongboxes.'},
 {id:'medium',n:'The Servants’ Wing',tier:2,rooms:10,objective:'explore',need:8,reward:650,d:'Explore 8 rooms. The staff still work here. After a fashion.'},
 {id:'long',n:'The Deep Winter',tier:3,rooms:13,objective:'explore',need:11,reward:1000,d:'Explore 11 rooms. Bring oil. Bring food. Bring spares of both.'},
 {id:'boss',n:'Dismiss the Steward',tier:3,rooms:9,objective:'boss',need:1,reward:2000,d:'Find the Hollow Steward in his hall and end his employment. Forever.'}];
const CURIOS=[
 {n:'Locked Strongbox',d:'Iron-bound, frost-sealed. Something shifts inside when tilted.',item:'key',itemLabel:'Use a skeleton key',
  bare:[['loot',.55,'The lock yields. Inside, the family silver — and a smell of old pennies.'],['trap',.45,'A needle trap, still eager after thirty years.']],
  withItem:[['loot',1,'The key turns like it was oiled yesterday. Rich pickings.']]},
 {n:'Ancestor’s Portrait',d:'The eyes have been scratched out. From the inside of the canvas.',
  bare:[['stress',.5,'You look too long. It looks back, longer.'],['quirk',.5,'Something in the brushwork steadies — or unsteadies — the mind.']]},
 {n:'Snowdrift Grave',d:'A shallow mound by the wall, a glove frozen upright like a hand raised in class.',item:'shovel',itemLabel:'Dig with a shovel',
  bare:[['lootSmall',.5,'Frozen fingers, a coin purse, an apology whispered to no one.'],['disease',.5,'The cold gets into the blood and stays there.']],
  withItem:[['loot',.8,'Buried with his best cutlery and a very full purse.'],['heirloom',.2,'A crest, torn from a coffin lid. The family would want it back.']]},
 {n:'Dining Table, Set for Twelve',d:'Twelve places. Twelve full glasses. The wine has not frozen. That is the worst part.',
  bare:[['heal',.45,'You eat standing, quickly, like thieves. It helps. Probably.'],['stress',.55,'A chair scrapes. No one is sitting in it. No one you can see.']]},
 {n:'Confessional',d:'The curtain breathes, slowly, in and out.',item:'key',itemLabel:'Lock it shut with a key',
  bare:[['stressHeal',.55,'Whispered sins, absolved by silence. Lighter, somehow.'],['stress',.45,'Something whispers back. It knows the old sins by name.']],
  withItem:[['stressHeal',1,'Locked. Whatever confesses in there can keep its counsel.']]},
 {n:'Rubble-Choked Doorway',d:'A collapsed lintel blocks a side passage.',item:'shovel',itemLabel:'Clear with a shovel',
  bare:[['hurt',.6,'Bare hands, sharp stone, a lesson in masonry.'],['lootSmall',.4,'Behind the rubble: a servant’s stash.']],
  withItem:[['loot',.7,'Cleared in minutes. The passage beyond kept its secrets in gold.'],['heirloom',.3,'A bust of the old lord, grinning through the dust.']]}];
