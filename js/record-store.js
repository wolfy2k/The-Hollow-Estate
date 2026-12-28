/* The Hollow Estate · js/record-store.js
   Where the records of fights and ways lie (js/record.js): the browser's IndexedDB, apart from the save, which has little room.
   Nothing here may ever stop or slow the game: whatever fails, there is simply no record.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/* Tests and fixtures keep no records unless they ask (&record=1), and then in a store of their own. */
const REC_TEST=['seed','fixture','smoke','compare'].some(k=>DEV_PARAMS.has(k));
const REC_STORE={name:REC_TEST?'hollow-estate-test':'hollow-estate-records',off:REC_TEST&&DEV_PARAMS.get('record')!=='1',
 db:/** @type {Promise<IDBDatabase>|null} */(null)};
/** Does this browser keep records here? False for good once the store could not be opened. */
function recStoreOn(){ if(REC_STORE.off)return false; try{ return !!window.indexedDB; }catch(e){ return false; } }
function recOpen(){ return REC_STORE.db||(REC_STORE.db=new Promise((ok,no)=>{ const q=indexedDB.open(REC_STORE.name,1);
 q.onupgradeneeded=()=>{ q.result.createObjectStore('rec'); };
 q.onsuccess=()=>{ const d=q.result; d.onclose=d.onversionchange=()=>{ d.close(); REC_STORE.db=null; }; ok(d); };
 q.onerror=()=>no(q.error); })); }
/** One request in a transaction of its own; null when it could not be done.
 *  @param {'readonly'|'readwrite'} mode @param {(s:IDBObjectStore)=>IDBRequest} ask @returns {Promise<any>} */
async function recAsk(mode,ask){ if(!recStoreOn())return null; let d; try{ d=await recOpen(); }catch(e){ REC_STORE.off=true; return null; }
 try{ return await new Promise((ok,no)=>{ const t=d.transaction('rec',mode),q=ask(t.objectStore('rec'));
  t.oncomplete=()=>ok(q.result===undefined?null:q.result); t.onerror=t.onabort=()=>no(t.error); }); }catch(e){ return null; } }
/** The campaign has an id of its own, so records of two campaigns never mix. n: number of the fight in week w, 0 = the way walked. */
function recKey(w,n){ G.cid=G.cid||Date.now().toString(36)+FRI(0,1e6).toString(36); return [G.cid,w,n]; }
/** The record as it stands when the store gets to it: a turn more in it does no harm (recResume cuts it). */
function recPut(key,o){ return recAsk('readwrite',s=>s.put(o,key)); }
function recGet(key){ return recAsk('readonly',s=>s.get(key)); }
/** Which fights of week w can be played again: their numbers. */
async function recHave(w){ const range=IDBKeyRange.bound(recKey(w,1),recKey(w,999));
 return (await recAsk('readonly',s=>s.getAllKeys(range))||[]).map(k=>k[2]); }
/** A new campaign: the old village is forgotten, its records too. */
function recClear(){ return recAsk('readwrite',s=>s.clear()); }
