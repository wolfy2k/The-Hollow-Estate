/* The Hollow Estate · sw.js
   Service worker: keeps a whole copy of the game on the device, so it starts without a connection. Guide: docs/DEPLOY.md
   Online nothing changes: the page and the pictures come from the server, scripts and style sheets by their print (?v=..).
   Only the web copy uses it (offlineCopy, js/ui.js): never file://, a local server or a dev session.
   It must lie next to index.html: a service worker serves only its own folder. */
'use strict';
/** Every file of the game and the print of its content; the deploy writes the list here (tools/site.mjs). */
const FILES={};
const STORE='hollow-estate-files',WAIT=3000,REST=60000;
const HOME=new URL('./',self.location.href).href;
const keyOf=f=>`${HOME}${f}?v=${FILES[f]}`;
const kept=f=>caches.match(keyOf(f),{cacheName:STORE});
let restUntil=0; // after the server did not answer in time: do not wait for it again until then

const printOf=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,10);
/** Keep one file. The browser's own copy will do when it is the right one (its print tells); else ask the server past it. */
async function keep(store,f){ if(await kept(f))return;
 const url=/\.(js|css)$/.test(f)?keyOf(f):HOME+f; // the same address the page uses, so nothing is downloaded twice
 for(const cache of /** @type {RequestCache[]} */(['default','reload'])){ const r=await fetch(url,{cache}); if(!r.ok)continue;
  const data=await r.arrayBuffer(); if(await printOf(data)!==FILES[f])continue;
  await store.put(keyOf(f),new Response(data,{headers:{'Content-Type':r.headers.get('Content-Type')||''}})); return; }
 throw new Error('not kept: '+f); }
/** All or nothing: one missing file and the older complete copy stays in use; the next start goes on where this one stopped. */
async function keepAll(){ const store=await caches.open(STORE),left=Object.keys(FILES);
 await Promise.all([1,2,3,4].map(async()=>{ while(left.length)await keep(store,left.shift()); })); }
async function dropOld(){ const store=await caches.open(STORE),now=new Set(Object.keys(FILES).map(keyOf));
 for(const r of await store.keys())if(!now.has(r.url))await store.delete(r); }
/** The server's file; ours when there is no connection, or no answer within WAIT. */
async function serverFirst(req,f){ const own=await kept(f);
 if(!own)return fetch(req);
 if(!navigator.onLine||Date.now()<restUntil)return own;
 const late=new Promise(ok=>setTimeout(ok,WAIT,'late'));
 const r=await Promise.race([fetch(req).catch(()=>null),late]);
 if(r==='late')restUntil=Date.now()+REST;
 return r instanceof Response&&(r.ok||r.type==='opaqueredirect')?r:own; }

self.addEventListener('install',e=>e.waitUntil(keepAll().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(dropOld().then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const req=e.request,url=new URL(req.url),page=req.mode==='navigate';
 if(req.method!=='GET'||!url.href.startsWith(HOME))return;
 const f=decodeURIComponent((url.origin+url.pathname).slice(HOME.length))||'index.html',print=url.searchParams.get('v');
 if(!Object.hasOwn(FILES,f))return;
 if(!page&&req.destination===''&&req.cache==='no-cache'){ restUntil=0; return; } // Settings → Update asks the server itself (askFile, js/ui.js)
 if(page||!print)e.respondWith(serverFirst(req,f));
 else if(print===FILES[f])e.respondWith(kept(f).then(own=>own||fetch(req))); });
