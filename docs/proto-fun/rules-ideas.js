'use strict';
/* PROTOTYPE of three ideas on top of omens.js; inert while 0. open: a spoiled big attack leaves the foe open (next hit on it is a sure crit).
   regions: from Camp 3 every stretch of road has foes of mostly one kind. wager: stakes at the camp fire (played in tools/sim/road.mjs). */
TUNE.idea={open:0,regions:0,regionShare:.7,wager:0,wagerPay:1};
const o_adv2=advanceQueue; advanceQueue=async function(){ const C=EXP.combat; if(C&&TUNE.idea.open&&omenOn())for(const e of C.enemies)if(e.omen&&e.stun&&!e.dead){ e.open=1; C.opened=(C.opened||0)+1; } return o_adv2(); };
const o_skT=skillTarget; skillTarget=async function(a,sk,t,...r){ if(!(t.open&&a.side==='hero'&&sk.mult>0))return o_skT(a,sk,t,...r);
 const hp=t.hp; await o_skT(a,{...sk,crit:999},t,...r); if(t.hp<hp||t.dead){ t.open=0; if(EXP.combat)EXP.combat.openHit=(EXP.combat.openHit||0)+1; } };
const REGIONS=[{id:'woods',from:3,pool:'wolf hound ghoul gnawer doll cert wolf ghoul'},{id:'bog',from:6,pool:'vodnik marionette peddler ratcatcher herbwife vodnik leech'},
 {id:'quarry',from:9,pool:'hulk miner warden footman polednice cook mold miner'},{id:'graves',from:12,pool:'widow shade bride spinner dancer permonik widow'},
 {id:'wolf ridge',from:15,pool:'wolf hound ghoul gnawer cert leech wolf'},{id:'dead water',from:17,pool:'vodnik marionette peddler ratcatcher herbwife'},
 {id:'giant steps',from:19,pool:'hulk warden footman polednice mold miner cook'},{id:'haunted pass',from:21,pool:'widow shade bride spinner dancer permonik'},{id:'summit road',from:23,pool:'wolf shade warden footman spinner hound polednice'}];
for(const r of REGIONS)r.pool=r.pool.split(' ');
const regionAt=lv=>REGIONS.filter(r=>r.from<=lv).pop()||null;
const o_ext=extComposition; extComposition=function(room){ if(!TUNE.idea.regions)return o_ext(room); const T=TUNE.exterior,lv=extLevel(EXP.foeDepth!=null?EXP.foeDepth:(EXP.depth||0)),R=regionAt(lv); if(!R)return o_ext(room);
 const row=extCompRow(lv),th=room.threat||2,n=clamp(RI(row.size[0],row.size[1])+T.threat.foesAdj[th-1],T.foeMin,T.foeMax),one=()=>pick(Math.random()<TUNE.idea.regionShare?R.pool:row.pool);
 const comp=th!==1&&n>=3&&Math.random()<row.revenant*(R.id==='quarry'||R.id==='giant steps'?1.4:.7)?[Math.random()<.35?'knight':'revenant',one(),one()]:Array.from({length:n},one);
 return comp.sort((a,b)=>backOf(a)-backOf(b)); };
/* rhythm: a hero's attack does this much more when it is not the skill that hero used last */
TUNE.idea.rhythm=0;
const freshBlow=(u,sk)=>TUNE.idea.rhythm&&u.side==='hero'&&sk.mult>0&&u.lastSk&&u.lastSk!==sk.key?1+TUNE.idea.rhythm:1;
function freshMult(u,sk){ return freshBlow(u,sk); }
const o_ex3=executeSkill; executeSkill=async function(a,sk,ts){ const k=a.side==='hero'?freshBlow(a,sk):1; if(a.side==='hero')a.lastSk=sk.key; return o_ex3(a,k>1?{...sk,mult:sk.mult*k}:sk,ts); };
TUNE.idea.knightPick=0;
/* the camp fire heals this share of what each hero is missing (on top of today's rest); kinds of big attacks come in one after another */
TUNE.idea.fire=0; TUNE.omen.introduce=0;
const o_rest=restAtCamp; restAtCamp=async function(){ const room=EXP.map.rooms[EXP.room],was=room.rested; await o_rest(); if(TUNE.idea.fire&&!was&&room.rested)partyHeroes().forEach(h=>{ const m=maxHp(h); h.hp=Math.min(m,Math.round(h.hp+(m-h.hp)*TUNE.idea.fire)); }); };
const KINDFROM={wind:1,hunt:3,drag:6,dread:12};
const o_plan=omenPlan; omenPlan=function(u){ if(TUNE.omen.introduce){ const lv=isExterior()?extLevel(EXP.foeDepth!=null?EXP.foeDepth:EXP.depth):EXP.locScale?EXP.locScale.camp:0; if(lv<KINDFROM[OKIND[u.key]])return null; } return o_plan(u); };
