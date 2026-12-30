/* The Hollow Estate · js/i18n.js
   Languages: which one the game speaks, and Tx() / Txn() / TxList() / localize(), through which every player-facing text passes.
   English lives in the code and is the key; a language pack (js/lang/<code>.js) maps it to its own words. Guide: docs/TEXTS.md.
   Classic script (not a module): all js/ files share one global scope
   and must load in the order listed in index.html. */
'use strict';
/** Languages on offer, by code. Each but English needs a pack js/lang/<code>.js that sets LANG_PACK. */
const LANGS=/** @type {Record<string,string>} */({en:'English'});
/** The pack of the language in use (set by js/lang/<code>.js), null in English.
    words: English -> translation, or for Txn() [one,few,..] in the order of `plurals` (the language's Intl.PluralRules categories);
    forms: other cases of a name, {'Frost Ghoul':{acc:'..'}} for a slot {name.acc}. @type {LangPack|null} */
let LANG_PACK=null;
/** The language: ?lang= in the URL (testing; 'xx' = every text stretched and bracketed), the choice in Settings, else the device's. */
const LANG=(()=>{ const ask=new URLSearchParams(location.search).get('lang')||'';
 if(LANGS[ask]||ask==='xx')return ask;
 let own=''; try{ own=(JSON.parse(localStorage.getItem('hollow-estate-settings')||'null')||{}).lang||''; }catch(e){}
 if(LANGS[own])return own;
 const dev=typeof navigator==='undefined'?[]:navigator.languages||[navigator.language||''];
 return dev.map(l=>String(l).slice(0,2).toLowerCase()).find(l=>LANGS[l])||'en'; })();
if(LANG!=='en'&&LANG!=='xx')document.write(`<script src="js/lang/${LANG}.js"><\/script>`); // runs before the next script of index.html
if(typeof document!=='undefined'&&document.documentElement)document.documentElement.lang=LANG==='xx'?'en':LANG;
/** The test language: vowels doubled and the text in ⟦ ⟧, so an unwrapped text and a label that is too tight both stand out. */
const pseudoText=s=>'⟦'+s.replace(/<[^>]*>|\{[^}]*\}|&\w+;|[aeiouy]/gi,m=>m.length>1?m:m+m)+'⟧';
/** Fill the slots of a text: {name} a value; {name.acc} the value in that case (LANG_PACK.forms); {name:his|her} picks by gender,
    where `name` is a slot given as 'm' or 'f' (heroG). */
function fillText(s,p){ return p?s.replace(/\{(\w+)(?:\.(\w+)|:([^|}]*)\|([^}]*))?\}/g,(m,k,form,a,b)=>{ if(!(k in p))return m;
 if(a!==undefined)return p[k]==='f'?b:a; const f=form&&LANG_PACK&&LANG_PACK.forms&&LANG_PACK.forms[p[k]];
 return f&&f[form]!=null?f[form]:typeof p[k]==='number'?numT(p[k]):String(p[k]); }):s; }
/** A number as a player reads it, the same on every screen: 12,840 and −5. The slots of Tx() do it by themselves. */
function numT(v){ return (v<0?'−':'')+Math.abs(v).toLocaleString(LANG==='en'||LANG==='xx'?'en-US':LANG); }
/** Gold as "1,085g". */
function gFmt(v){ return numT(v)+'g'; }
/** English texts whose meaning depends on the place carry a context: 'nav::Back'. It is dropped on screen. */
const plainText=s=>s.replace(/^\w+::/,'');
/** The text `s` in the player's language, its {slots} filled from `p`. `s` must be a literal: tools/texts.mjs collects them.
    @param {string} s @param {Record<string,any>} [p] @returns {string} */
function Tx(s,p){ if(LANG==='en')return fillText(plainText(s),p);
 if(LANG==='xx')return s&&/[a-z]/i.test(s)?fillText(pseudoText(plainText(s)),p):s;
 const w=LANG_PACK&&LANG_PACK.words[s]; return fillText(typeof w==='string'?w:plainText(s),p); }
/** A text that counts: `one` for 1, `many` otherwise; {n} is the count. A pack lists it under 'one|many' with all its plural forms.
    @param {number} n @param {string} one @param {string} many @param {Record<string,any>} [p] @returns {string} */
function Txn(n,one,many,p){ const q={n,...p},w=LANG_PACK&&LANG_PACK.words[one+'|'+many];
 if(Array.isArray(w)){ const i=LANG_PACK.plurals.indexOf(new Intl.PluralRules(LANG).select(n)); return fillText(w[i<0?w.length-1:i],q); }
 return Tx(n===1?one:many,q); }
/** Marks texts that are stored or compared in English and shown later with Tx(value) (road names in a save). Returns them unchanged.
    @template V @param {V} list @returns {V} */
function TxList(list){ return list; }
/** Translate a data table in place, once, as its file loads: the texts under the property names `keys` ('n d barks'; '' = every one).
    One lower-case word is never a text (kinds, ids, asset names). Rules must use ids or `key` (stableKeys), never these texts. */
const _done=new WeakSet(); // a table reached twice (a curio list inside its location) is translated once
function localize(table,keys='',all=!keys){ if((LANG==='en'&&!localize.seen)||_done.has(table))return;
 _done.add(table); const ks=keys.split(' ');
 for(const k of Object.keys(table)){ const v=table[k],on=all||ks.includes(k); if(k==='key'&&typeof v==='string')continue;
  if(v&&typeof v==='object')localize(v,keys,on);
  else if(on&&typeof v==='string'&&v&&!/^[a-z][\w-]*$/.test(v)){ if(localize.seen)localize.seen(v); table[k]=Tx(v); } } }
/** tools/texts.mjs sets this to collect the texts of the tables. @type {null|((s:string)=>void)} */
localize.seen=null;
/** Gender of a hero's name for texts that agree with it ('m' / 'f'). The names tables say; nothing is saved. */
const heroG=h=>NAMES_F.includes(String(h&&h.name||'').split(' ')[0])?'f':'m';
/** Slots about a hero: {h} the first name (safe in HTML), {g:..|..} by gender. */
const heroT=h=>({h:esc(h.name.split(' ')[0]),g:heroG(h)});
/** The same with the full name. */
const heroTF=h=>({h:esc(h.name),g:heroG(h)});
/** Slots about a fighter: {who} the name, {g:..|..} by gender (a foe counts as 'm': write foes' lines so that they fit). */
const unitT=u=>({who:esc(u.name),g:u.hero?heroG(u.hero):'m'});
/** "a, b and c" / "a, b or c" in the player's language. */
const listJoin=(a,w)=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} ${w} ${a[a.length-1]}`;
const listAnd=a=>listJoin(a,Tx('and')), listOr=a=>listJoin(a,Tx('or'));
/** Settings: switch the language. The page reloads (the tables are translated as they load); the campaign is saved first. */
function setLang(code){ if(!LANGS[code]||code===LANG)return; settings().lang=code; saveAside();
 try{ localStorage.setItem('hollow-estate-settings',JSON.stringify(settings())); }catch(e){} location.reload(); }
registerFns({setLang});
