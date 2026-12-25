import { readFileSync } from 'node:fs';
const D=JSON.parse(readFileSync('legs.json')); const pc=(a,b)=>b?Math.round(100*a/b)+'%':'-'; const med=v=>{v=[...v].sort((a,b)=>a-b);return v[v.length>>1]}; const avg=v=>v.length?(v.reduce((a,b)=>a+b,0)/v.length):0; const f1=x=>x.toFixed(1);
const tally=(v,k=12)=>{const o={};for(const x of v)o[x]=(o[x]||0)+1;return Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,k).map(([k,n])=>k+' '+pc(n,v.length)).join(', ')};
for(const p of ['careless','strong']){ const C=D.filter(c=>c.p===p),L=C.flatMap(c=>c.legs); console.log('\n=====',p);
 const kind=l=>l.ev==='ambush'?'ambush':l.pick==='battle'?'fight':l.ev==='curio'?'roadside':l.pick;
 const dead=l=>['empty'].includes(kind(l));
 // stretches: legs between camps within a trip
 const S=[]; for(const c of C){ let cur=null,tr=-1; for(const l of c.legs){ if(l.trip!==tr){ if(cur)S.push(cur); cur=[]; tr=l.trip; } cur.push(l); if(l.pick==='milestone'){ cur.done=1; S.push(cur); cur=[]; } } if(cur&&cur.length)S.push(cur); }
 const Q=S.filter(s=>s.done); console.log('full stretches',Q.length,'len',tally(Q.map(s=>s.length)));
 console.log(' per stretch avg: fights',f1(avg(Q.map(s=>s.filter(l=>l.pick==='battle').length))),'ambush',f1(avg(Q.map(s=>s.filter(l=>l.ev==='ambush').length))),'empty',f1(avg(Q.map(s=>s.filter(dead).length))),'finds',f1(avg(Q.map(s=>s.filter(l=>kind(l)==='treasure').length))),'curio',f1(avg(Q.map(s=>s.filter(l=>l.pick==='curio'||l.ev==='curio').length))));
 console.log(' fights per stretch',tally(Q.map(s=>s.filter(l=>l.pick==='battle'||l.ev==='ambush').length)));
 // longest quiet run in stretch (no fight, no curio)
 const run=(s,q)=>{let m=0,n=0;for(const l of s){ if(q(l)){n++;m=Math.max(m,n);}else n=0;}return m;}; const calm=l=>!['fight','ambush'].includes(kind(l))&&l.pick!=='curio'&&l.ev!=='curio';
 console.log(' longest run without fight/curio',tally(Q.map(s=>run(s,calm))),'| without a fight',tally(Q.map(s=>run(s,l=>!['fight','ambush'].includes(kind(l))))));
 // cost of a stretch
 const d=(s,k)=>s.at(-1).b[k]-s[0].a[k]; const G=Q.filter(s=>s.at(-1).b);
 for(const [a,b] of [[0,5],[6,11],[12,17],[18,99]]){ const X=G.filter(s=>s[0].lv>=a&&s[0].lv<=b); console.log(' camp',a+'-'+b,'n',X.length,'| arrive hp',f1(100*avg(X.map(s=>s.at(-1).a.hp))),'lowest hero',f1(100*avg(X.map(s=>s.at(-1).a.low))),'| any hero<50%',pc(X.filter(s=>s.at(-1).a.low<.5).length,X.length),'<35%',pc(X.filter(s=>s.at(-1).a.low<.35).length,X.length),'| stress max',f1(avg(X.map(s=>s.at(-1).a.stm))),'>=50',pc(X.filter(s=>s.at(-1).a.stm>=50).length,X.length),'| death',pc(X.filter(s=>s.at(-1).b.n<s[0].a.n).length,X.length),'| torch',f1(avg(X.map(s=>s.at(-1).a.torch))),'min torch',f1(avg(X.map(s=>Math.min(...s.map(l=>l.a.torch)))))); }
 // choice quality
 const R=L.filter(l=>l.opts.length>1); const key=l=>l.opts.map(o=>o.unch?'?':o.t).sort();
 const hasT=R.filter(l=>l.opts.some(o=>o.t==='treasure'&&!o.unch)); console.log(' a Discovery on a board',pc(hasT.length,R.length),'taken',pc(hasT.filter(l=>l.pick==='treasure'&&!l.unch).length,hasT.length));
 const forced=R.filter(l=>l.opts.every(o=>o.t==='battle')); console.log(' only foes boards',pc(forced.length,R.length),'| foes among others',pc(R.filter(l=>l.opts.some(o=>o.t==='battle')&&!l.opts.every(o=>o.t==='battle')).length,R.length),'picked then',pc(R.filter(l=>l.opts.some(o=>o.t==='battle')&&!l.opts.every(o=>o.t==='battle')&&l.pick==='battle').length,R.filter(l=>l.opts.some(o=>o.t==='battle')&&!l.opts.every(o=>o.t==='battle')).length),'| no foes at all',pc(R.filter(l=>!l.opts.some(o=>o.t==='battle')).length,R.length));
 const B=L.filter(l=>l.pick==='battle'); console.log(' threat picked',tally(B.map(l=>l.pth)),'| fit of picked',tally(B.map(l=>(l.opts.find(o=>o.t==='battle'&&o.th===l.pth)||{}).fit)));
 const g=(x)=>x.filter(l=>l.b).map(l=>l.b.gold-l.a.gold); const h=(x)=>x.filter(l=>l.b).map(l=>l.b.her-l.a.her);
 const tot=avg(g(L))*L.length; for(const k of ['milestone','fight','ambush','treasure','empty','curio','roadside']){ const X=L.filter(l=>kind(l)===k); console.log('  ',k.padEnd(9),'n/camp',f1(X.length/C.length),'gold avg',f1(avg(g(X))),'share',pc(avg(g(X))*X.length,tot),'heirl',f1(avg(h(X))),'share',pc(avg(h(X))*X.length,avg(h(L))*L.length),'dHP',f1(100*avg(X.filter(l=>l.b).map(l=>l.b.hp-l.a.hp))),'dStress',f1(avg(X.filter(l=>l.b).map(l=>l.b.st-l.a.st)))); }
 // repetition of curios seen (offered or passed)
 const per=C.map(c=>{const o={};let last=0;for(const l of c.legs){const names=[l.evc,...l.opts.filter(o=>!o.unch).map(o=>o.curio)].filter(Boolean);for(const n of names){if(!o[n])last=l.week;o[n]=(o[n]||0)+1;}}return{k:Object.keys(o).length,tot:Object.values(o).reduce((a,b)=>a+b,0),last,wk:c.k};}); console.log(' curios seen per campaign',avg(per.map(x=>x.tot)).toFixed(0),'kinds',avg(per.map(x=>x.k)).toFixed(1),'last new one in week',med(per.map(x=>x.last)),'of',med(per.map(x=>x.wk)));
 console.log(' trips end',tally(C.flatMap(c=>c.trips.map(t=>t.why))));
}
