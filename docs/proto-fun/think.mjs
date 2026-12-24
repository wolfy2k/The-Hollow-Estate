/* does answering the shadow pay? the same fights, four players */
const F='/tmp/claude-0/s/537946191842/scratchpad/fun/tools/sim/';
const E=await import(F+'engine.mjs'); const {parseParty}=await import(F+'party.mjs'); const {parseCan,W}=await import(F+'player.mjs'); const {fightCell}=await import(F+'fights.mjs');
const parties=[['knight','warden','hunter','cantor'],['hussite','reaver','witch','pilgrim'],['knight','harpooner','alchemist','nun']];
const [,,name,setS]=process.argv,set=E.parseSets(setS||''); const N=+(process.env.N||50),SD=+(process.env.SD||3);
for(const [pn,can,bot,sl,blind] of [['first button','none','naive',0,0],['30% random','player','smart',.3,0],['ignores shadows','player','smart',0,1],['answers shadows','player','smart',0,0]]){
 let lost=0,win=0,n=0,dead=0,r=0; W.blind=!!blind; const om={};
 for(const cls of parties)for(const [p,c] of [['L2g2s2',4],['L4g4s4',12],['L5g6s6',20]]){ const w=E.makeWorld({seed:1,set}); w.can=parseCan(can); w.sloppy=sl; w.srand=E.rng(7); w.rec={fights:[],cross:[]}; w.run('checkObjective=function(){}; finishExpedition=function(){};');
  const a=await fightCell(w,parseParty(p),cls,{camp:c,threat:2,key:'c'+c},{n:N,seed:SD,bot,torch:60}); lost+=a.hpLost; win+=a.win; n+=a.n; dead+=a.deaths; r+=a.rounds; for(const f of w.rec.fights)for(const k in f.om||{})for(const e in f.om[k])om[e]=(om[e]||0)+f.om[k][e]; }
 console.log(name.padEnd(12),pn.padEnd(16),'win',Math.round(100*win/n)+'%','HP lost',(100*lost/n).toFixed(1)+'%','deaths/100',Math.round(100*dead/n),'rounds',(r/n).toFixed(1),om.cast?`landed ${Math.round(100*om.land/om.cast)}% stunned ${Math.round(100*(om.stun||0)/om.cast)}% killed ${Math.round(100*(om.killed||0)/om.cast)}% guarded ${Math.round(100*(om.guard||0)/om.cast)}%`:''); }
