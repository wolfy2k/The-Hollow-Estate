/* The Hollow Estate · js/data.js
   Static game data: hero classes & skills, enemies, missions, provisions, quirks, names.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
// enough for a full roster and a full Stagecoach: the plates show the first name alone, so no two living heroes should share one (newHero)
const NAMES_F=['Anežka','Eliška','Marta','Božena','Ludmila','Růžena','Vlasta','Milada','Zdenka','Jarmila',
 'Dorota','Johana','Barbora','Libuše','Hedvika','Markéta','Kateřina','Apolena','Rozálie','Magda'];
const NAMES_M=['Oldřich','Prokop','Václav','Bedřich','Ctibor','Havel','Jaroslav','Klement','Mojmír','Radek',
 'Matěj','Ondřej','Šimon','Jakub','Tomáš','Vojtěch','Kryštof','Hynek','Vavřinec','Čeněk'];
const SURNAMES=[
 ['Dlouhý','Dlouhá'],['Novák','Nováková'],['Svoboda','Svobodová'],['Krejčí','Krejčí'],
 ['Malý','Malá'],['Pokorný','Pokorná'],['Havelka','Havelková'],['Zeman','Zemanová'],
 ['Král','Králová'],['Beneš','Benešová'],['Fiala','Fialová'],['Sedláček','Sedláčková']
];
/** @type {Named[]} */
const QUIRKS_POS=[
 {n:'Steady Hands',d:'+5 accuracy',mod:{acc:5}},{n:'Iron Stomach',d:'+25% blight resist',mod:{blightRes:25}},
 {n:'Thick Skin',d:'+8% protection',mod:{prot:8}},{n:'Keen Eye',d:'+4% crit',mod:{crit:4}},
 {n:'Unshakeable',d:'−20% stress taken',mod:{stressRes:20}},{n:'Brawler',d:'+10% damage',mod:{dmg:10}},
 {n:'Light Footed',d:'+6 dodge',mod:{dodge:6}},{n:'Early Riser',d:'+1 speed',mod:{spd:1}},
 {n:'Stout',d:'+10% max HP',mod:{hpPct:10}},{n:'Scar Tissue',d:'+25% bleed resist',mod:{bleedRes:25}},
 {n:'Light Sleeper',d:'−10% stress taken',mod:{stressRes:10}},{n:'Deadeye',d:'+8 accuracy',mod:{acc:8}}];
/** @type {Named[]} */
const QUIRKS_NEG=[
 {n:'Nervous',d:'+15% stress taken',mod:{stressRes:-15}},{n:'Bad Back',d:'−1 speed',mod:{spd:-1}},
 {n:'Glass Jaw',d:'−6% protection',mod:{prot:-6}},{n:'Shaky Aim',d:'−5 accuracy',mod:{acc:-5}},
 {n:'Thin Blood',d:'−25% bleed resist',mod:{bleedRes:-25}},{n:'Somnambulant',d:'+10% stress taken',mod:{stressRes:-10}},
 {n:'Clumsy',d:'−5 dodge',mod:{dodge:-5}},{n:'Frail',d:'−10% max HP',mod:{hpPct:-10}},
 {n:'Queasy',d:'−25% blight resist',mod:{blightRes:-25}},{n:'Weak Grip',d:'−10% damage',mod:{dmg:-10}},
 {n:'Dull Instinct',d:'−4% crit',mod:{crit:-4}}];
/** @type {Named[]} */
const AFFLICTIONS=[
 {n:'Fearful',d:'−8 accuracy, may refuse to act',mod:{acc:-8},refuse:.2,
  barks:['No — no, not again!','It knows my name…','I can’t. I can’t!']},
 {n:'Hopeless',d:'−20% damage, may refuse to act',mod:{dmg:-20},refuse:.15,barks:['We are already buried.','Why swing at winter?']},
 {n:'Paranoid',d:'−2 speed, healing unsettles them, may refuse to act',mod:{spd:-2},refuse:.15,
  barks:['Don’t touch me!','You’re one of them, aren’t you?']},
 {n:'Abusive',d:'+2% crit, barks stress the party, may refuse to act',mod:{crit:2},refuse:.15,
  barks:['Cowards, all of you!','Move, or I’ll move you!']},
 {n:'Irrational',d:'−10 dodge, −4% crit, may refuse to act',mod:{dodge:-10,crit:-4},refuse:.2,
  barks:['The snow is whispering again.','Left is right. Up is down.','Why does nobody else hear it?']},
 {n:'Masochistic',d:'−10% protection, +10% damage, may refuse to act',mod:{prot:-10,dmg:10},refuse:.2,
  barks:['Harder. Do it harder.','Let it hurt — it is proof.','Come, bite me.']},
 {n:'Selfish',d:'−10% damage, −1 speed, may refuse to act',mod:{dmg:-10,spd:-1},refuse:.15,
  barks:['Every man for himself.','Why should I bleed for you?','Take the lantern, I am leaving.']}];
/** @type {Named[]} */
const VIRTUES=[
 {n:'Courageous',d:'+15% damage, +4% crit',mod:{dmg:15,crit:4},barks:['Then let winter come!','Stand with me!']},
 {n:'Focused',d:'+10 accuracy, +2 speed',mod:{acc:10,spd:2},barks:['I see the pattern now.','One breath. One strike.']},
 {n:'Stalwart',d:'+15% protection, −30% stress taken',mod:{prot:15,stressRes:30},barks:['Not one step back.','The lantern holds.']},
 {n:'Vigorous',d:'+15% max HP, +15% bleed & blight resist',mod:{hpPct:15,bleedRes:15,blightRes:15},
  barks:['Cold? I hardly feel it.','Is that all it has?']},
 {n:'Nimble',d:'+12 dodge, +1 speed',mod:{dodge:12,spd:1},barks:['Too slow!','Catch me, then.']},
 {n:'Lucid',d:'+6% crit, +8 accuracy',mod:{crit:6,acc:8},barks:['Everything is quiet now.','There — the gap in its guard.']}];
/** @type {{id:string,key?:string,n:string,d:string,mod:Record<string,number>,unique?:boolean}[]} */
const TRINKETS=[
 {id:'t1',n:'Lantern of the First Keeper',d:'+10% damage, −4 dodge',mod:{dmg:10,dodge:-4}},
 {id:'t2',n:'Widow’s Locket',d:'−25% stress taken, −8% damage',mod:{stressRes:25,dmg:-8}},
 {id:'t3',n:'Wolf Fang Charm',d:'+6% crit, +5 accuracy',mod:{crit:6,acc:5}},
 {id:'t4',n:'Porcelain Eye',d:'+8 dodge, +10% stress taken',mod:{dodge:8,stressRes:-10}},
 {id:'t5',n:'Steward’s Spare Key',d:'+12% protection, −2 speed',mod:{prot:12,spd:-2}},
 {id:'t6',n:'Frostbitten Rosary',d:'+15% blight & bleed resist',mod:{blightRes:15,bleedRes:15}},
 {id:'t7',n:'Cracked Hunting Horn',d:'+2 speed, −6 accuracy',mod:{spd:2,acc:-6}},
 {id:'t8',n:'Ancestor’s Signet',d:'+15% damage, +15% stress taken',mod:{dmg:15,stressRes:-15}},
 {id:'t9',n:'Silver Bell',d:'+12% healing done',mod:{healPct:12}},
 {id:'t10',n:'Estate Wine, Unopened',d:'+12% max HP, −1 speed',mod:{hpPct:12,spd:-1}},
 {id:'t12',n:'Hare’s Foot',d:'+10 dodge, −10% max HP',mod:{dodge:10,hpPct:-10}},
 {id:'t13',n:'Bone Dice',d:'+8% crit, −8% protection',mod:{crit:8,prot:-8}},
 {id:'t14',n:'Apothecary’s Sigil',d:'+15% healing done, −1 speed',mod:{healPct:15,spd:-1}},
 {id:'t15',n:'Bear Pelt Clasp',d:'+15% max HP, −5 dodge',mod:{hpPct:15,dodge:-5}},
 {id:'t16',n:'Hound’s Collar',d:'+20% bleed resist, −4% crit',mod:{bleedRes:20,crit:-4}},
 // unique: never a random drop or shop item; a location boss's first clear grants it (LOCATIONS[].bossTrinket)
 {id:'t11',n:'The Steward’s Dismissal Letter',d:'+8% protection, −20% stress taken',mod:{prot:8,stressRes:20},unique:true},
 {id:'t17',n:'The Perkmistr’s Lamp',d:'+10% damage, +6 dodge, −10% stress taken',mod:{dmg:10,dodge:6,stressRes:10},unique:true}];
/** @type {Record<string, Provision>} */
const PROVISIONS={ // the numbers in the words: eatFood (expedition-walk.js), TUNE.combat.cureHeal, TUNE.torch.oilGain
 food:{n:'Rations',price:32,max:4,d:'One meal: every hero gets +3–6 HP and −5 stress. On the road only at a camp',
  p:'M4 14c0-4 4-7 8-7s8 3 8 7c0 2-1 3-3 3H7c-2 0-3-1-3-3zM8 10l2 3M13 10l2 3'},
 oil:{n:'Lantern Oil',price:12,max:8,d:'+25 light for the lantern. Can be burned anywhere, also in a fight',
  p:'M9 3h6M10 3v3h4V3M8 21l1-12h6l1 12zM12 11c1.6 2.2 1.6 4.4 0 5.6-1.6-1.2-1.6-3.4 0-5.6'},
 bandage:{n:'Bandages',price:15,max:4,d:'Stops bleeding and heals 10% of max HP. Used in a fight',p:'M4 9l11-5 5 11-11 5zM12 8v6M9 11h6'},
 antivenom:{n:'Antivenom',price:15,max:4,d:'Stops blight and heals 10% of max HP. Used in a fight',
  p:'M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3M8 15h8'},
 key:{n:'Skeleton Key',price:25,max:2,d:'Opens locked curios safely',
  p:'M7 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M10 11L20 4M17 7l3 3M14 9l2 2'},
 shovel:{n:'Shovel',price:20,max:3,d:'Clears rubble and digs out what is buried at curios',
  p:'M13 4l7 7-3 3-7-7zM10 10L4 16c-1 3 0 5 0 5s2 1 5 0l6-6'},
 flare:{n:'Signal Flare',price:160,max:1,d:'Calls the carriage from a quiet crossroads: you go home with all you carry. Mountain Road only',
  p:'M12 3l1.4 3.6L17 8l-3.6 1.4L12 13l-1.4-3.6L7 8l3.6-1.4zM12 13v8M9 21h6'}};
stableKeys(QUIRKS_POS,QUIRKS_NEG,AFFLICTIONS,VIRTUES,TRINKETS);
/** One modifier in words ({acc:5} = "+5 accuracy"), the same everywhere: quirks, trinkets, skills, the fight card, floaters.
 *  Stress resistance reads as stress taken. */
function modWords(k,n){ const v=(k==='stressRes'?-n:n),s=`${v>0?'+':'−'}${Math.abs(v)}`;
 return {stressRes:Tx('{v}% stress taken',{v:s}),bleedRes:Tx('{v}% bleed resist',{v:s}),blightRes:Tx('{v}% blight resist',{v:s}),
  hpPct:Tx('{v}% max HP',{v:s}),healPct:Tx('{v}% healing done',{v:s}),dmg:Tx('{v}% damage',{v:s}),crit:Tx('{v}% crit',{v:s}),
  acc:Tx('{v} accuracy',{v:s}),dodge:Tx('{v} dodge',{v:s}),prot:Tx('{v}% protection',{v:s}),spd:Tx('{v} speed',{v:s})}[k]||`${s} ${k}`; }
/** Several modifiers in words, joined by commas. */
const modsText=m=>Object.entries(m).map(([k,v])=>modWords(k,v)).join(', ');
