/* The Hollow Estate · js/data-enemies.js
   Enemy definitions and skill sets.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
const ENEMIES={
 servant:{name:'Hollow Servant',img:'assets/e-servant.webp',hp:20,dmg:[4,8],spd:4,dodge:4,prot:0,crit:6,
  skills:[{n:'Carving Knife',from:[1,2,3],to:[1,2],acc:88,crit:8,mult:1,fx:{bleed:[2,3,60]}},
          {n:'Silver Service',look:'orb',from:[2,3,4],to:[2,3,4],acc:90,crit:4,mult:.5,stress:12}]},
 ghoul:{name:'Frost Ghoul',img:'assets/e-ghoul.webp',hp:26,dmg:[6,11],spd:6,dodge:8,prot:5,crit:10,
  skills:[{n:'Icicle Claws',from:[1,2],to:[1,2],acc:88,crit:12,mult:1,fx:{bleed:[3,3,65]}},
          {n:'Frozen Lunge',from:[2,3],to:[1,2,3],acc:85,crit:8,mult:.9,fx:{moveSelf:-1,push:1}}]},
 hound:{name:'Estate Hound',img:'assets/e-hound.webp',maxW:1.05,hp:22,dmg:[5,10],spd:9,dodge:16,prot:0,crit:12,small:1,
  skills:[{n:'Savage Bite',from:[1,2,3],to:[1,2],acc:92,crit:14,mult:1,fx:{bleed:[3,2,70]}},
          {n:'Baying Howl',look:'wave',from:[2,3,4],to:'allE',acc:85,crit:0,mult:0,stress:6}]},
 widow:{name:'Widow Wraith',img:'assets/e-widow.webp',hp:21,dmg:[4.6,9.2],spd:7,dodge:18,prot:0,crit:8,
  skills:[{n:'Mourning Wail',look:'wave',from:[3,4],to:[2,3,4],acc:92,crit:4,mult:.4,stress:18},
          {n:'Grave Touch',from:[1,2,3,4],to:[1,2,3],acc:88,crit:8,mult:.8,fx:{blight:[3,3,70]}}]},
 doll:{name:'Porcelain Doll',img:'assets/e-doll.webp',hp:16,dmg:[5,9],spd:8,dodge:20,prot:0,crit:16,small:1,
  skills:[{n:'Scissor Snip',from:[1,2,3],to:[1,2,3],acc:94,crit:18,mult:.9,fx:{bleed:[2,3,75]}},
          {n:'Unblinking Stare',look:'orb',from:[2,3,4],to:[3,4],acc:90,crit:0,mult:0,stress:16,fx:{debuff:{acc:-10},rounds:2}}]},
 revenant:{name:'Headless Revenant',img:'assets/e-revenant.webp',maxW:.74,hp:54,
  dmg:[8,15],spd:3,dodge:2,prot:30,crit:10,big:1,mini:1,stunRes:30,
  skills:[{n:'Rusty Greatsword',from:[1,2],to:[1,2],acc:86,crit:10,mult:1.1},
          {n:'Helm’s Gaze',look:'orb',from:[1,2],to:[1,2,3,4],acc:88,crit:0,mult:0,stress:16,fx:{mark:1}},
          {n:'Grave Sweep',from:[1],to:'allE',acc:78,crit:6,mult:.55}]},
 leech:{name:'Cellar Leech',img:'assets/e-leech.webp',hp:34,dmg:[5,9],spd:3,dodge:0,prot:10,crit:5,small:1,
  skills:[{n:'Lamprey Maw',from:[1,2],to:[1,2],acc:90,crit:6,mult:.9,fx:{blight:[4,3,75],healSelf:4}},
          {n:'Bile Spit',look:'glob',from:[2,3],to:[2,3,4],acc:86,crit:5,mult:.6,fx:{blight:[3,3,80]}}]},
 steward:{name:'The Hollow Steward',img:'assets/e-steward.webp',maxW:.72,tall:1.36,hp:106,dmg:[8.1,14.6],spd:6,dodge:10,prot:25,crit:12,
  big:1,boss:1,stunRes:50,
  skills:[{n:'Key of Teeth',from:[1,2,3],to:[1,2],acc:90,crit:12,mult:1.05,fx:{bleed:[3,3,70]}},
          {n:'The Lantern Screams',look:'wave',from:[1,2,3,4],to:'allE',acc:88,crit:0,mult:.35,stress:10},
          {n:'Dismissal',from:[1,2],to:[1,2,3],acc:86,crit:8,mult:.8,fx:{push:2,stun:45}},
          {n:'House Rules',look:'orb',from:[2,3,4],to:[2,3,4],acc:90,crit:4,mult:.5,stress:12,fx:{debuff:{dmg:-20},rounds:2}}]},
 perkmistr:{name:'The Perkmistr',gloss:'master of the drowned mine',img:'assets/e-perkmistr.webp',maxW:1.1,tall:1.36,back:1,hp:205,
  dmg:[16.1,27.9],spd:4,dodge:4,prot:30,crit:8,big:1,boss:1,stunRes:60,
  skills:[{n:'The Great Pick',from:[1,2,3],to:[1,2],acc:88,crit:14,mult:1.1,fx:{debuff:{prot:-15},rounds:2}},
          {n:'The Mountain Settles',from:[1,2,3,4],to:'allE',acc:82,crit:4,mult:.5,fx:{stun:12}},
          {n:'Cloud of Firedamp',look:'cloud',from:[1,2,3,4],to:[2,3,4],acc:88,crit:0,mult:.3,stress:8,fx:{blight:[4,3,75]}},
          {n:'Your Name on the Shift List',look:'wave',from:[1,2,3,4],to:[3,4],acc:90,crit:4,mult:.5,stress:14,fx:{pull:2}}]},
 /* Newer enemies; `back` = sort rank (0 = front line). */
 wolf:{name:'Snowdrift Stalker',img:'assets/e-wolf.webp',maxW:1,back:0,hp:24,dmg:[6,11],spd:10,dodge:14,prot:0,crit:14,small:1,
  skills:[{n:'Drift Fang',from:[1,2,3],to:[1,2],acc:92,crit:16,mult:1,fx:{bleed:[3,3,72]}},
          {n:'Whiteout Lunge',from:[1,2],to:[1,2],acc:84,crit:22,mult:1.2}]},
 footman:{name:'Rime Sentinel',img:'assets/e-footman.webp',maxW:.8,back:0,hp:32,dmg:[5,9],spd:2,dodge:0,prot:20,crit:6,stunRes:20,
  skills:[{n:'Icebound Halberd',from:[1,2],to:[1,2,3],acc:88,crit:8,mult:1.1},
          {n:'Frozen Shield Slam',from:[1,2],to:[1,2],acc:82,crit:0,mult:.5,fx:{push:1,stun:30}}]},
 cook:{name:'Hearth Hag',img:'assets/e-cook.webp',back:1,hp:22,dmg:[4,8],spd:5,dodge:6,prot:0,crit:8,
  skills:[{n:'Kindling Hook',from:[1,2,3],to:[1,2],acc:88,crit:12,mult:1,fx:{bleed:[4,3,70]}},
          {n:'Bitter Hearth-Stew',look:'glob',from:[2,3,4],to:[2,3,4],acc:90,crit:0,mult:.4,stress:8,fx:{blight:[3,3,75]}}]},
 gnawer:{name:'Rampouch',gloss:'the icicle gnawer',img:'assets/e-gnawer.webp',back:0,hp:28,dmg:[6,12],spd:7,dodge:10,prot:0,crit:14,
  skills:[{n:'Icicle Impale',from:[1,2],to:[1,2],acc:86,crit:14,mult:1.2},
          {n:'Creeping Frostbite',from:[1,2,3],to:[1,2,3],acc:88,crit:8,mult:.7,fx:{blight:[4,3,70]}}]},
 bride:{name:'Bludička',gloss:'the will-o’-the-wisp bride',img:'assets/e-bride.webp',back:3,
  hp:23,dmg:[4.6,9.2],spd:6,dodge:16,prot:0,crit:8,
  skills:[{n:'Marsh-Light Lure',look:'orb',from:[3,4],to:[1,2,3,4],acc:92,crit:0,mult:0,stress:10,fx:{mark:1}},
          {n:'Whisper of the Mire',look:'wave',from:[3,4],to:'allE',acc:85,crit:0,mult:.2,stress:8},
          {n:'Drowning Reeds',from:[2,3],to:[1,2],acc:88,crit:10,mult:.8,fx:{bleed:[2,3,70]}}]},
 shade:{name:'Mora',gloss:'the nightmare shade',img:'assets/e-shade.webp',back:3,hp:18,dmg:[4.6,8.1],spd:8,dodge:24,prot:0,crit:8,
  skills:[{n:'Chest-Pressing Dream',look:'orb',from:[3,4],to:[2,3,4],acc:92,crit:0,mult:.3,stress:12,fx:{debuff:{acc:-15},rounds:2}},
          {n:'Night Sweat',from:[2,3,4],to:[1,2,3],acc:88,crit:6,mult:.8,fx:{blight:[3,3,70]}}]},
 marionette:{name:'Carnival Puppet',img:'assets/e-marionette.webp',back:2,hp:20,dmg:[5,9],spd:6,dodge:12,prot:0,crit:10,
  skills:[{n:'Tugged Strings',look:'thread',from:[2,3],to:[2,3,4],acc:90,crit:0,mult:.5,fx:{pull:1}},
          {n:'Painted Fist',from:[1,2,3],to:[1,2],acc:88,crit:10,mult:1}]},
 dancer:{name:'Orloj Dancer',img:'assets/e-dancer.webp',tall:.96,back:2,hp:21,dmg:[4.6,9.2],spd:9,dodge:22,prot:0,crit:12,small:1,
  skills:[{n:'Striking Hour',from:[2,3,4],to:'allE',acc:84,crit:0,mult:.35},
          {n:'Midnight Chime',look:'wave',from:[3,4],to:[2,3,4],acc:90,crit:0,mult:0,stress:20,fx:{debuff:{dmg:-15},rounds:2}}]},
 knight:{name:'Blaník Knight',img:'assets/e-knight.webp',maxW:.8,back:0,hp:60,dmg:[9,16],spd:4,dodge:4,prot:35,crit:10,big:1,mini:1,stunRes:40,
  skills:[{n:'Sleeper’s Cleave',from:[1,2],to:[1,2],acc:86,crit:12,mult:1.15,fx:{bleed:[3,2,60]}},
          {n:'Vow of Waking',look:'wave',from:[1,2],to:[1,2,3,4],acc:88,crit:0,mult:0,stress:14,fx:{mark:1}},
          {n:'Banner Sweep',from:[1],to:'allE',acc:78,crit:6,mult:.5}]},
 mold:{name:'Moss Matron',img:'assets/e-mold.webp',back:1,hp:40,dmg:[4,8],spd:2,dodge:0,prot:8,crit:4,small:1,
  skills:[{n:'Spore Cloud',look:'cloud',from:[1,2,3],to:'allE',acc:80,crit:0,mult:.3,fx:{blight:[2,3,60]}},
          {n:'Bog Embrace',from:[1,2],to:[1,2],acc:88,crit:4,mult:.8,fx:{blight:[4,3,75],healSelf:5}}]},
 /* Wave 2 (folk horror of the mountain road) */
 herbwife:{name:'Herbwife',img:'assets/e-herbwife.webp',back:1,hp:24,dmg:[4,8],spd:4,dodge:4,prot:0,crit:6,
  skills:[{n:'Poison Root Lash',from:[1,2,3],to:[1,2],acc:88,crit:6,mult:.8,fx:{blight:[3,3,70]}},
          {n:'Tonic Splash',look:'flask',from:[2,3,4],to:[2,3,4],acc:86,crit:4,mult:.5,fx:{blight:[2,3,80],healSelf:3}}]},
 polednice:{name:'Polednice',gloss:'the noon witch',img:'assets/e-polednice.webp',back:1,hp:30,dmg:[6,11],spd:7,dodge:8,prot:0,crit:14,
  skills:[{n:'Harvest Scythe',from:[1,2],to:[1,2,3],acc:88,crit:16,mult:1.1,fx:{bleed:[3,3,70]}},
          {n:'Noon Dread',look:'orb',from:[2,3,4],to:[1,2,3,4],acc:90,crit:0,mult:0,stress:16,fx:{debuff:{acc:-10},rounds:2}},
          {n:'Reaping Sweep',from:[1,2],to:'allE',acc:78,crit:6,mult:.5}]},
 peddler:{name:'Bone Peddler',img:'assets/e-peddler.webp',back:1,hp:28,dmg:[5,9],spd:4,dodge:4,prot:10,crit:8,
  skills:[{n:'Hooked Pull',from:[2,3],to:[2,3,4],acc:88,crit:0,mult:.6,fx:{pull:1}},
          {n:'Rattle of Bones',look:'wave',from:[1,2,3,4],to:'allE',acc:85,crit:0,mult:0,stress:8},
          {n:'Skull Staff',from:[1,2],to:[1,2],acc:88,crit:8,mult:1,fx:{mark:1}}]},
 vodnik:{name:'Vodník',gloss:'the drowned miller',img:'assets/e-vodnik.webp',back:1,hp:34,dmg:[6,11],spd:5,dodge:6,prot:5,crit:10,
  skills:[{n:'Trident Jab',from:[1,2,3],to:[1,2],acc:88,crit:12,mult:1,fx:{bleed:[3,3,70]}},
          {n:'Net Cast',look:'net',from:[2,3,4],to:[1,2,3,4],acc:86,crit:0,mult:.3,fx:{stun:35}},
          {n:'Drowning Pull',from:[1,2,3],to:[3,4],acc:86,crit:4,mult:.6,fx:{pull:2}}]},
 miner:{name:'Frozen Miner',img:'assets/e-miner.webp',back:0,hp:30,dmg:[7,12],spd:3,dodge:0,prot:10,crit:10,
  skills:[{n:'Pickaxe Swing',from:[1,2],to:[1,2],acc:86,crit:12,mult:1.2},
          {n:'Cave-In',from:[1],to:'allE',acc:78,crit:4,mult:.45},
          {n:'Dead Man’s Lamp',look:'orb',from:[2,3],to:[1,2,3],acc:90,crit:0,mult:.2,stress:10,fx:{debuff:{acc:-15},rounds:2}}]},
 permonik:{name:'Permoník',gloss:'the knocker in the rock',img:'assets/e-permonik.webp',back:2,hp:23,dmg:[4.6,9.2],spd:8,dodge:14,prot:5,
  crit:10,small:1,
  skills:[{n:'Little Pick',from:[1,2],to:[1,2],acc:92,crit:14,mult:1},
          {n:'Loose Stone',look:'stone',from:[2,3,4],to:[1,2,3,4],acc:86,crit:8,mult:.6,fx:{stun:25}},
          {n:'Three Knocks',look:'wave',from:[2,3,4],to:[2,3,4],acc:90,crit:0,mult:0,stress:11}]},
 ratcatcher:{name:'Plague Ratcatcher',img:'assets/e-ratcatcher.webp',back:2,hp:24,dmg:[4,8],spd:6,dodge:8,prot:0,crit:8,
  skills:[{n:'Cage of Rats',from:[2,3,4],to:'allE',acc:82,crit:0,mult:.3,fx:{bleed:[2,3,55]}},
          {n:'Censer of Rot',look:'cloud',from:[2,3,4],to:[1,2,3],acc:86,crit:4,mult:.6,fx:{blight:[4,3,80]}},
          {n:'Hook Yank',from:[1,2,3],to:[1,2],acc:88,crit:8,mult:.8,fx:{pull:1}}]},
 warden:{name:'Antlered Warden',img:'assets/e-warden.webp',maxW:.8,back:0,hp:46,dmg:[7,13],spd:4,dodge:6,prot:15,crit:10,big:1,stunRes:30,
  skills:[{n:'Thorn Lash',from:[1,2],to:[1,2,3],acc:88,crit:8,mult:.9,fx:{bleed:[4,3,75]}},
          {n:'Antler Charge',from:[1,2],to:[1,2],acc:84,crit:10,mult:1.15,fx:{push:1,stun:25}},
          {n:'Warden’s Howl',look:'wave',from:[1,2,3],to:'allE',acc:86,crit:0,mult:.2,stress:10}]},
 cert:{name:'Čert',gloss:'the little devil',img:'assets/e-cert.webp',back:0,hp:22,dmg:[5,10],spd:9,dodge:18,prot:0,crit:14,small:1,
  skills:[{n:'Jester’s Dagger',from:[1,2,3],to:[1,2],acc:92,crit:18,mult:1,fx:{bleed:[3,3,75]}},
          {n:'Jingling Bells',look:'wave',from:[2,3,4],to:[2,3,4],acc:90,crit:0,mult:0,stress:14,fx:{debuff:{acc:-10},rounds:2}}]},
 hulk:{name:'Bog Hulk',img:'assets/e-hulk.webp',maxW:.85,back:0,hp:52,dmg:[9,15],spd:2,dodge:0,prot:20,crit:8,big:1,stunRes:40,
  skills:[{n:'Crushing Fist',from:[1,2],to:[1,2],acc:86,crit:8,mult:1.2},
          {n:'Mud Slam',from:[1,2],to:'allE',acc:78,crit:4,mult:.5},
          {n:'Sinking Mire',look:'glob',from:[1,2,3],to:[1,2,3],acc:88,crit:0,mult:.5,fx:{debuff:{dodge:-15},rounds:2}}]},
 spinner:{name:'Rime Spinner',img:'assets/e-spinner.webp',back:3,hp:25,dmg:[4.6,9.2],spd:6,dodge:14,prot:0,crit:8,
  skills:[{n:'Frost Thread',look:'thread',from:[3,4],to:[1,2,3,4],acc:90,crit:0,mult:.4,fx:{debuff:{acc:-10},rounds:2}},
          {n:'Winter Whisper',look:'wave',from:[3,4],to:[2,3,4],acc:90,crit:0,mult:0,stress:14},
          {n:'Frostbite Touch',from:[2,3],to:[1,2,3],acc:86,crit:6,mult:.8,fx:{blight:[3,3,70]}}]}
};
stableKeys(...Object.values(ENEMIES).map(e=>e.skills));
/* What a foe's big attack is like (js/combat-foes.js). It is announced by a shadow a round ahead; who is on no list never makes one
   (the Hollow Servant, the bosses, the White Alpha). A new foe: add it here and run `python dev/make_shades.py <key>`. */
/** @type {Record<string,string>} */
const FOE_KINDS={
 wind:'hulk miner revenant knight warden footman polednice cook mold', // draws back for a heavy blow at the front ranks, or at everyone
 hunt:'wolf hound gnawer doll cert ghoul leech',                       // goes for the worst wounded, in any rank
 dread:'widow shade bride spinner dancer permonik',                    // goes for the most stressed
 drag:'vodnik marionette peddler ratcatcher herbwife'};                // throws a hero to the other end of the line
/** Foes whose heavy blow falls on every rank, not only the front two. */
const WIND_ALL=['miner','mold','cook','polednice'];
/* A superior: one ordinary foe of a fight, a little stronger than its kind (TUNE.superior, supRise in js/combat-foes.js), under this name.
   Who is not here never is one: the big foes, the bosses and the White Alpha. */
/** @type {Record<string,string>} */
const SUPERIORS={servant:'Head Servant',ghoul:'Elder Ghoul',hound:'Lead Hound',widow:'The Dowager',doll:'Queen Doll',leech:'Great Leech',
 wolf:'Grey Stalker',footman:'Rime Captain',cook:'Elder Hag',gnawer:'Old Rampouch',bride:'Old Bludička',shade:'Elder Mora',
 marionette:'Master Puppet',dancer:'First Dancer',mold:'Elder Matron',herbwife:'Elder Herbwife',polednice:'High Polednice',
 peddler:'Master Peddler',vodnik:'Old Vodník',miner:'Frozen Foreman',permonik:'Old Permoník',ratcatcher:'Master Ratcatcher',
 cert:'Old Čert',spinner:'Elder Spinner'};
/** Superiors with a picture of their own (dev/make_superiors.py, dev/make_shades.py); the others are their kind's, bigger and darker. */
const SUP_ART=('wolf ghoul vodnik footman polednice widow shade spinner servant hound doll leech cook gnawer bride marionette dancer mold '+
 'herbwife peddler miner permonik ratcatcher cert').split(' ');
/** The name of a foe's picture and shade: e-<name>.webp, shade-<name>.webp. */
const foePic=(key,sup)=>sup&&SUP_ART.includes(key)?key+'-sup':key;
/** Where the head is in a foe's picture, for its small portraits (foeFace): the middle across and down, and how much of the picture's width
    the portrait shows. By the picture's name; a new or repainted picture needs its line measured again. */
/** @type {Record<string,[number,number,number]>} */
const FOE_FACE={servant:[.42,.07,.36],ghoul:[.14,.15,.38],hound:[.14,.22,.28],widow:[.29,.065,.34],doll:[.56,.12,.42],revenant:[.56,.3,.38],
 leech:[.27,.12,.5],steward:[.42,.1,.8],perkmistr:[.24,.14,.44],wolf:[.14,.4,.3],
 footman:[.4,.085,.3],cook:[.36,.095,.42],gnawer:[.14,.21,.38],
 bride:[.35,.08,.36],shade:[.43,.09,.4],marionette:[.35,.13,.78],dancer:[.45,.14,.44],knight:[.47,.1,.38],mold:[.13,.21,.38],
 herbwife:[.17,.14,.44],polednice:[.62,.14,.42],peddler:[.33,.17,.38],vodnik:[.36,.155,.44],miner:[.34,.085,.5],permonik:[.27,.1,.54],
 ratcatcher:[.34,.12,.42],warden:[.26,.23,.48],cert:[.25,.14,.4],hulk:[.18,.22,.5],
 spinner:[.42,.12,.42],alpha:[.15,.21,.34],krakonos:[.34,.13,.5],
 'wolf-sup':[.14,.52,.36],'ghoul-sup':[.2,.16,.52],'vodnik-sup':[.52,.13,.54],'footman-sup':[.4,.15,.36],'polednice-sup':[.54,.14,.36],
 'widow-sup':[.36,.09,.6],'shade-sup':[.39,.08,.36],'spinner-sup':[.33,.17,.42],
 'servant-sup':[.46,.07,.38],'hound-sup':[.14,.29,.3],'doll-sup':[.38,.16,.46],'leech-sup':[.2,.14,.48],'cook-sup':[.31,.18,.54],
 'gnawer-sup':[.13,.27,.4],'bride-sup':[.28,.1,.34],'marionette-sup':[.4,.15,.62],'dancer-sup':[.45,.16,.38],'mold-sup':[.17,.15,.42],
 'herbwife-sup':[.27,.29,.44],'peddler-sup':[.35,.19,.5],'miner-sup':[.31,.11,.58],'permonik-sup':[.31,.12,.6],
 'ratcatcher-sup':[.33,.14,.48],'cert-sup':[.28,.16,.42]};
/** What a foe does when no skill of its own works from where it stands. */
const WEAK_BLOW={key:'Weak Blow',n:'Weak Blow',from:[1,2,3,4],to:[1,2],acc:86,crit:0,mult:.55};
/** The big attacks as the log names them. */
const OMENS={wind:{n:'Heavy Blow'},hunt:{n:'Killing Leap'},dread:{n:'Voice Behind You'},drag:{n:'Long Pull'}};
/** Stress an enemy skill deals to a hero: its listed value scaled by TUNE.stress.enemyMult. */
function skillStress(sk){ return Math.round((sk.stress||0)*TUNE.stress.enemyMult); }
/** What a location boss does on stage: `col` of its ring and burst, the half-HP turn (title, his words, shown
    when the turn changes nothing; narrator; optional `torch` = the lantern falls to this light, `shuffle` = new party order),
    and the narrator's line when it dies. */
/** @type {Record<string,{col:string,flash:string,turn:string,line:string,say:string,torch?:number,shuffle?:number,dies:string}>} */
const BOSS_ACTS={
 steward:{col:'220,180,255',flash:'190,150,255',turn:'The Steward is losing patience',
  line:'“You are, I am afraid, becoming a disturbance.”',
  say:'The Steward straightens his cuffs. Somewhere above, every key in the estate turns at once.',torch:0,
  dies:'The Steward’s keys ring once against the stone, then never again.'},
 perkmistr:{col:'150,225,235',flash:'90,190,205',turn:'The lamps go out',line:'“Below this level, we work by feel.”',
  say:'The Perkmistr closes one great hand, and every flame in the mine bows down.',torch:24,
  dies:'The Perkmistr sets down his pick, gently, as one does at the end of a shift. The rock closes over him.'}};
