// light on arrival at the camp and oil poured on whole stretches, long way vs short way
import {readFileSync} from 'node:fs';
for(const f of process.argv.slice(2)){const D=JSON.parse(readFileSync(f));for(const p of [...new Set(D.map(c=>c.p))]){const S=[[],[]];
 for(const c of D.filter(c=>c.p===p)){let cur=[];for(const l of c.legs){if(l.week>25)continue;if(cur.length&&cur[0].trip!==l.trip)cur=[];cur.push(l);
  if(l.pick==='milestone'){if(l.b&&!l.last){const fi=cur.filter(x=>x.pick==='battle').length,oil=cur.reduce((a,x)=>a+Math.max(0,x.a.oil-x.b.oil),0);S[fi?1:0].push([l.b.torch,oil,cur.length,l.b.hp,l.b.low,l.b.gold-cur[0].a.gold,l.b.her-cur[0].a.her]);}cur=[];}}}
 const m=(v,i)=>v.length?(v.reduce((a,x)=>a+x[i],0)/v.length).toFixed(2):'-';
 S.forEach((v,k)=>console.log(f,p,k?'with fights':'no fight',v.length,'light',m(v,0),'oil',m(v,1),'legs',m(v,2),'hp',m(v,3),'weakest',m(v,4),'gold',m(v,5),'her',m(v,6)));}}
