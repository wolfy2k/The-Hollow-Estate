import {readFileSync} from 'node:fs'; const m=v=>(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1);
for(const f of process.argv.slice(2)){const D=JSON.parse(readFileSync(f));for(const p of [...new Set(D.map(c=>c.p))].filter(p=>/care|w_/.test(p))){const C=D.filter(c=>c.p===p);
 const won=c=>c.hist.some(h=>h[1]==='krakonos win'),fst=(c,re)=>(c.hist.find(h=>re.test(h[1]))||[60])[0];
 const by=n=>Math.round(100*C.filter(c=>c.k<=n&&won(c)).length/C.length);
 const T={};C.forEach(c=>c.hist.forEach(h=>{T[h[1]]=(T[h[1]]||0)+1/C.length}));
 console.log(f,p,'won by wk40/50/60',by(40),by(50),by(60),'| tried Krakonos never',C.filter(c=>!c.hist.some(h=>/krakonos/.test(h[1]))).length+'/'+C.length,'first try wk',m(C.map(c=>fst(c,/krakonos/))),'losses',m(C.map(c=>c.hist.filter(h=>/krakonos/.test(h[1])&&!/win/.test(h[1])).length)),'| camp5/10/15/20 wk',[5,10,15,20].map(n=>m(C.map(c=>(c.hist.find(h=>h[3]>=n)||[60])[0]))).join(' '),'fights in all',m(C.map(c=>c.trips.reduce((a,t)=>a+t.fights,0))));
 console.log('   ',Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+v.toFixed(1)).join(', '));}}
