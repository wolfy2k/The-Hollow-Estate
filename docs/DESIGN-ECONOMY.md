# Finální specifikace ekonomiky, stavby vesnice a zásob — *The Hollow Estate (Ještěd)*

Tento dokument je **uzamčená implementační specifikace** (bez otevřených variant) pro prázdnou startovní vesnici, stavbu budov za zlato, přepracované role všech 8 domů, úlevu stresu, trinkety a vyvážení zásob (*Provisions*).

Stres má rozsah **0–200**: při **100** přichází zlom (22 % Ctnost → stres 45, jinak Affliction), při **200** infarkt (0 HP, Death's Door, stres 170). Zkratka **g/bod** = zlato za 1 odebraný bod stresu.

---

## 1. Výchozí stav před úpravou (referenční čísla)

- **Dosavadní stav:**
  - Start `1,200g`, `4 ◆ crests`, `2 ♟ busts`, 2 trinkety (`t2`, `t6`), všech 8 domů postavených zdarma (plány dočasně odemčené; původní záměr „plány nalezené na cestě“ tímto dokumentem padá).
  - Zásoby fixně `251g` (`351g` se světlicí) s limitem `24` ks/položka.
  - Úleva: Taverna `120g / −40` (`3g/bod`), Opatství `180g / −60` (`3g/bod`), obojí hrdinu vyřadí na 1 výpravu. Sanatorium `200g` (Affliction, stres max 40) / `150g` (první negativní quirk).
  - Vylepšení zbraní, zbroje a tréninku jde v detailu hrdiny i bez Kovárny a Cechu.
  - `extScale.loot` rostl lineárně o `+17.5 %` za kemp bez stropu.
  - Trinkety padají ~1 za výpravu na Cestě (30 % po vyhraném boji, 55 % z truhly, 20 % z jednoho curia). Všech 10 je sesbíraných kolem 8.–10. týdne.
- **Orientační příjem za 1 kempový úsek na Ještěd Road (`Ride Home`)** — odhad, neověřeno playtestem:
  - Camp `0 → 1`: **~850 – 1,050g**
  - Camp `2 → 3`: **~1,050 – 1,350g**
  - Camp `5 → 6`: **~1,350 – 1,800g**
- **Problém k vyřešení:** Příjem roste s kempy, zatímco zásoby a Sanatorium zůstaly fixní, `Tavern`/`Abbey`/`Supplies`/`Graveyard` se funkčně překrývaly nebo byly prázdné a `Blacksmith`/`Guild Hall` nic neodemykaly.

---

## 2. Start kampaně — prázdná vesnice

### Uzamčené parametry startu
- **Mapa vesnice:** Na začátku stojí **pouze Brána cesty (`Road Gate`)** — na stavební mřížce `10×10` je **0 domů**.
- **Startovní zdroje (`freshGame` v `js/state.js`):**
  - **`450g`** (sníženo z `1,200g`, aby hráč nemohl vykoupit placené domy před první výpravou)
  - **`4 ◆ crests`**, **`2 ♟ busts`**
  - **0 trinketů** (dříve `t2`, `t6`)
  - 4 startovní hrdinové (`knight`, `warden`, `hunter`, `cantor`, stres `0`)

### Start bez budov (`Stagecoach` a `Supplies` za `0g`)
1. **Atmosféra i onboarding v jednom:** Hráč vidí prázdnou vesnici jen s Bránou cesty a bez rizika si vyzkouší `Build` mód (`＋ Add building`), když umisťuje `Stagecoach` a `Supplies`.
2. **Žádný ekonomický posun proti `450g`:** Oba startovní domy jsou zdarma, rozpočet na první výbavu zůstává celý a první placený dům (`Graveyard 150g` nebo `Tavern 300g`) si hráč musí vydělat na cestě.
3. **Hraniční stavy (povinná pravidla pro kód):**
   - **První spuštění (`newGame`):** Úvodní okno (`narratorModal`) a checklist v `Journal` navedou hráče: *„Vesnice leží v troskách. Otevři Build a postav zdarma Dostavník (`Stagecoach`) a Zásoby (`Supplies`), než vyrazíš na cestu.“*
   - **Embark s prázdným skladištěm:** Krok `4 · Pack` místo mřížky ukáže výzvu s tlačítkem do `Supplies`. **Vyrazit lze i tak, bez zásob.** Platí i pro `embarkAgain` (balí plný balík z toho, co skladiště má). Dřívější pravidlo „bez domu Supplies prázdný balík“ nahradilo skladiště (5.1).
   - **Bez `Stagecoach` nepřijíždějí rekruti:** `refreshCoach()` (týdenní obměna ve `finishExpedition` i doplnění v `gotoEmbark`) nechá `G.coach` prázdné, dokud Dostavník nestojí. Hráč může vyrazit se 4 startovními hrdiny; checklist upozorní, že Dostavník je potřeba postavit (`0g`).
   - **Příjezd hned po stavbě (změna 2026-12-17):** Postavení Dostavníku přivolá rekruty tohoto týdne okamžitě (`refreshCoach()`), jednou za týden: `G.coachWeek` si pamatuje týden posledního losu, takže zbourání a znovupostavení ve stejném týdnu rekruty nepřelosuje. Pojistka proti zaseknutí zůstává: když `G.roster.length + G.coach.length < 4`, rekruti se vygenerují i při znovupostavení.
   - **Zbourání (`Demolish`):** Protože `Stagecoach` i `Supplies` stojí `0g`, jejich zbourání a přestavba nikdy nic nestojí.

---

## 3. Ekonomický model staveb & pravidlo bourání

- **Stavba nových budov:** Platí se výhradně ve **zlatě (`G.gold`)**. Všechny nepostavené budovy jsou od 1. týdne vidět v Build liště (`.vtray`) se svou cenou (`Zdarma` / `300g`) a krátkým popisem přínosu; při nedostatku zlata je položka zamčená s textem `Need Ng`.
- **Upgrady stojících budov (`Lv 1–3`):** Platí se výhradně v **dědictví (`crests ◆`, `busts ♟`)** přes stávající `UPGRADES`.
- **Moment platby:** Zlato se odečte až při reálném umístění budovy na volné pole (`vTapGround`); zrušení výběru (`Cancel`/`Esc`) nic nestrhne.
- **Pravidlo pro přesun a bourání (`owned`):**
  - Zaplacením stavby hráč získává trvalou zakládací listinu (`G.village.owned`).
  - Přesouvání je zdarma. Zbourání ponechá listinu v `owned`, takže znovupostavení stojí **`0g`** (žádný trest za překlik, žádný refund exploit).
  - `villageData()` přestavuje `G.village` při každém volání — **musí `owned` přenést dál**, jinak se listiny ztratí.
- **Staré savy:** Žádná migrace, načtou se, jak jsou (hra je ve vývoji). Jediné nutné minimum, aby nespadly: chybějící `owned` se doplní ze stojících domů, chybějící `G.village` dál dostane výchozí rozložení `VDEFAULT` (nový save má prázdnou vesnici zapsanou explicitně ve `freshGame`).

---

## 4. Kompletní přehled všech 9 budov, rolí a cen

Nové domy se do vesnice nepřidávají (pracoviště u cesty, sekce 4a, stojí mimo stavební mřížku). Všech 9 stávajících domů dostává čistou, nepřekrývající se roli. Celková cena placených staveb je **`3,300g`** (včetně Notice Boardu za `150g`).

| Pořadí / Fáze | Budova (`id`) | Cena stavby | Funkce budovy | Upgrady (`UPGRADES`, `Lv 1–3`) |
|---|---|---:|---|---|
| **Start (zdarma)** | **Stagecoach** (`coach`) | **0g** | Nábor hrdinů (3/týden), kapacita 10; **bez něj žádní rekruti** | `3◆+1♟`, `6◆+3♟`, `21◆+9♟` (+2 kapacita, +1 rekrut) |
| **Start (zdarma)** | **Supplies** (`shop`) | **0g** | Skladiště zásob (nákup, balí se na Embarku) + **2 rotující Trinkety za `700g`** + **směna `170g → ◆/♟`** | Žádné |
| **1. vlna** | **Graveyard** (`graveyard`) | **150g** | Kronika padlých + noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** | Žádné |
| **1. vlna** | **Notice Board** (`board`) | **150g** | Rady vypravěče, estate questy a seznam toho, co vesnice ještě potřebuje; **nic nezamyká** (questy a mise se odemykají i bez něj) | Žádné |
| **1. vlna** | **Tavern** (`tavern`) | **300g** | Vlastní stránka: **malá levná úleva `−25` bez vyřazení**, max 1×/týden/hrdina | `3◆`, `6◆`, `21◆` (+1 slot, −10g) |
| **1. vlna** | **Blacksmith** (`smith`) | **500g** | **Odemyká** vylepšení zbraně a zbroje (Lv 1–2; Lv 3–5 přes upgrady) + seznam hrdinů v modalu | `4◆`, `8◆`, `13◆`, `26◆`, `43◆` (max úroveň výbavy 3–7) |
| **2. vlna** | **Guild Hall** (`guild`) | **600g** | **Odemyká** trénink dovedností (Lv 1–2; Lv 3–5 přes upgrady) + seznam hrdinů v modalu | `4♟`, `9♟`, `13♟`, `26♟`, `41♟` (max úroveň tréninku 3–7) |
| **2. vlna** | **Abbey** (`abbey`) | **750g** | Vlastní stránka: **hluboký klid `−100`**, hrdina **vynechá 1 výpravu** | `3♟`, `6♟`, `22♟` (+1 slot, −30g) |
| **3. vlna** | **Sanitarium** (`sanitarium`) | **850g** | Vlastní stránka: léčba Afflictions a **vybraného** negativního quirku, `1 + lvl` lůžek | `1◆+1♟`, `3◆+3♟`, `22◆+22♟` (+1 lůžko, sleva) |

**Poslední úrovně jsou drahé schválně** (owner 2026-12-22): domy stojí v týdnu 4–5, ale vše hotové je až v poslední čtvrtině kampaně
(sim: medián týden 51–59, dřív 35–38); Město (`TUNE.growth.stages`) přijde až s 18 úrovněmi (Lv 3 všude), asi v týdnu 45.

### Přesná mechanická pravidla jednotlivých budov

0. **Přelosování rekrutů stojí zlato:** `shuffleCoach()` (stránka Dostavníku) zahodí tohle týdenní příchozí a vylosuje nové; cena `100g × (počet shuffle tento týden + 1)`, s novým týdnem zpět na `100g` (`TUNE.shop.shuffleStep`). Propuštění hrdiny stojí `50g × (úroveň + 1)` (`TUNE.shop.dismissPerLevel`, `dismissCost`).
0. **Nábor veteránů a výbava podle úrovně hrdiny:** příchozí Level 1 je zdarma (po wipe se vždy dá obnovit), vyšší úroveň stojí `100g × úroveň` (`TUNE.shop.recruitPerLevel`, `recruitCost`). Upgrad výbavy stojí `225 + 225 × již koupená úroveň`, krát podíl podle úrovně hrdiny `[0.6, 0.75, 0.9, 1]` (`TUNE.shop.gearLevelMult`, `heroUpCost`), zaokrouhleno na 5g.
0. **Týden prochází jen výpravě s bojem nebo kořistí:** návrat bez jediného boje (vyhraného, prohraného či uprchlého, `EXP.fought`) a bez zlata, ◆, ♟ či trofeje je „Turned back“ (`tripWasIdle`): týden se neposune, Dostavník, obchod i lůžka se nepřelosují a utracená vývěsní cedule se vrací (`EXP.keptMap`).
0. **Strop výbavy 7** (owner 2026-12-22, `TUNE.shop.gearCap`): zbraň, zbroj i dovednost končí na 7, Blacksmith a Guild Hall na Lv 5; ceny výbavy beze změny. Ceny upgradů: `4, 8, 13, 26, 43 ◆` (Guild `4, 9, 13, 26, 41 ♟`, `openCost`); limit vylepšení hrdinů je `2 + úroveň domu`. Ostatní domy končí na Lv 3.
0. **Skill trénink** (`+10 %` na úroveň, `TUNE.combat.skillPct`) zvyšuje přímé poškození, léčení i poškození bleed a blight.

0. **Pojistka proti zablokování party (Abbey, Sanitarium):** hrdina smí jít odpočívat (`resting`) jen tehdy, když po tom zůstane aspoň 4 připravených hrdinů — počítají se i příchozí z Dostavníku, kteří se ještě vejdou do kapacity (`restLeavesShort`, `js/hub-town.js`). Jinak je tlačítko vypnuté s důvodem „Needs four ready heroes to march“. Tavern nic nezamyká (hrdina zůstává připravený).

1. **`Supplies` (`shop`) — Zásoby, Trinkety a směna dědictví:**
   - **Zásoby:** Nákup proviantu do skladiště `G.store` (viz 5.1); Embark jen balí ze skladiště. Bez domu se nedá nakupovat, uložené zásoby lze dál balit.
   - **Rotující Trinkety (`G.shopStock`):**
     - Na startu kampaně a po každém návratu (`finishExpedition`) se vylosují **2 trinkety, které hráč ještě nevlastní** (`!G.trinkets.includes(id)`; nasazené trinkety jsou v `G.trinkets` také).
     - Cena **`700g` pevně** (2026-12-22, bylo 450g; zhruba jako 3. úroveň zbraně; síla trinketu ≈ jedna úroveň zbraně či tréninku). Po koupi se trinket přidá do `G.trinkets` a zmizí z nabídky.
     - Trinket, který mezitím padl na cestě, se z nabídky při vykreslení vyřadí. Když zbývá méně než 2 nevlastněné, nabídka ukáže jen zbytek; při 0 ukáže *„Nic nového — všechny trinkety už máš“*.
   - **Směna `Zlato → Dědictví`:** Stálá nabídka v okně `Supplies`:
     - **`170g → +1 ◆ Crest`**
     - **`170g → +1 ♟ Bust`**
     - *Rovnováha:* Nález dědictví na cestě dává 1–2 kusy, takže `170g` za kus je cena, za kterou se broker skutečně vyplatí použít při deficitu. Všechny upgrady budov dohromady stojí 180 ◆ + 163 ♟.

2. **`Graveyard` (`graveyard`) — `150g`:**
   - Dokud nestojí, noví rekruti z `newHero()` mají stres `RI(0, 15)` a 45% šanci na negativní quirk.
   - Jakmile stojí, noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** (kladný quirk se losuje dál, 60 %).
   - Netýká se startovních hrdinů (ti mají stres 0 vždy).

3. **`Tavern` (`tavern`) vs. `Abbey` (`abbey`):**
   - Každá má **vlastní stránku** (oddělený `tab`); nepostavená budova stránku nemá.
   - Obě ceny rostou s nejlepším kempem (`G.path.best`, +5 % základu za kemp) a klesají s upgradem budovy; nikdy nejdou pod `min`.
   - **Tavern — malá úleva za málo peněz, bez pauzy:**
     - Účinek: **`−25` stresu okamžitě**, **NEVYŘADÍ hrdinu** (`h.resting` zůstává `false`).
     - Cena: `base 60`, `perLevel 12` (× úroveň hrdiny 0–5; do 2026-12-21 `20` × 0–3), `discount 10`, `min 30` → Lv 1 **`60g` (`2.4g/bod`)**, Lv 4 `96g`, Lv 6 `120g`. Cena nezávisí na kempu: po wipe jsou noví rekruti zase levní.
     - Omezení: `2 + G.upgrades.tavern` slotů za týden **a max 1 návštěva za týden na hrdinu** (`h.tavernUsed`, reset po návratu z výpravy). Hrdina musí mít stres ≥ 15 (stávající pravidlo).
   - **Abbey — hluboká úleva, hrdina vynechá výpravu:**
     - Účinek: **`−100` stresu** (hrdinu ze zlomu vrátí na 0), **vyřadí hrdinu na příští výpravu** (`h.resting = true`).
     - Cena: `base 220`, `perLevel 48` (× úroveň hrdiny 0–5; do 2026-12-21 `80` × 0–3), `discount 30`, `min 110` → Lv 1 **`220g` (`2.2g/bod`)**, Lv 4 `364g`, Lv 6 `460g`. Cena nezávisí na kempu. Celkově výrazně dražší než Taverna, za bod o něco levnější, protože hrdina vynechá výpravu.
     - Omezení: `2 + G.upgrades.abbey` slotů za týden, stres ≥ 15.
   - **Kombinace:** Jeden hrdina smí v jednom týdnu nejdřív do Taverny a pak do Opatství (`280g` za `−125`). Opačně to nejde, protože odpočívající hrdina už další služby nevidí.

4. **`Blacksmith` (`smith`) & `Guild Hall` (`guild`) — skutečné odemčení:**
   - **Zámek v detailu hrdiny (`heroDetail`):** Řádky *Weapon* a *Armour* jsou aktivní jen se stojící Kovárnou, řádek *Skill training* jen se stojícím Cechem. Jinak je tlačítko zamčené s textem *„Postav Kovárnu (500g)“* / *„Postav Cech (600g)“*. Platí pro všechny cesty do detailu hrdiny (Roster i klepnutí na hrdinu ve vesnici).
   - **Stránka budovy:** Kromě karty upgradu budovy ukáže seznam hrdinů s tlačítky vylepšení (`150 + lvl × 150` gold, limit `2 + G.upgrades.smith` / `2 + G.upgrades.guild`).
   - **Zbourání:** Dosažené úrovně hrdinům zůstanou, další vylepšení jsou zamčená, dokud budova znovu nestojí.
   - **Upgrady nepostavených budov:** Řádek checklistu *„You can afford an upgrade“* a štítek `N ready` na domě počítají jen upgrady **stojících** budov.

5. **`Sanitarium` (`sanitarium`) — klinika (`850g`):**
   - Má **vlastní stránku** oddělenou od Taverny a Opatství.
   - **Kapacita:** **`1 + G.upgrades.sanitarium`** lůžek za týden (`G.reliefUsed.sanitarium`, sdílený čítač pro Afflictions i quirky; obojí nastavuje `h.resting = true`).
   - **Léčba Affliction:**
     - Cena: **`220 + 60 × hero.level − 25 × G.upgrades.sanitarium`**, min `80g` (`220g` Lv 0 → `400g` Lv 3).
     - Efekt: odstraní `h.affliction` a sníží stres na max **`60`** (dříve 40). Zbytek stresu je práce pro Opatství.
   - **Odstranění negativního quirku:**
     - Cena: **`140 + 50 × hero.level − 20 × G.upgrades.sanitarium`**, min `50g` (`140g` Lv 0 → `290g` Lv 3).
     - UI nabídne tlačítko pro **každý konkrétní negativní quirk** hrdiny (`treatQuirk(id, quirk)`).
   - **Upgrady:** `assets/place-sanitarium.webp`; ceny `Lv 1–3`: `1◆+1♟`, `2◆+2♟`, `3◆+3♟`.

---

## 4a. Pracoviště za vesnicí (Lovecká chata a Zlatý důl)

Plán, rozhodnutí vlastníka a pravidla: `docs/PLAN-WORKSITES.md`. Čísla jsou na jednom místě, v `TUNE.works` (`js/data-tuning.js`); tabulku výnosů a
zastavení, srovnání s příjmem z výpravy a cenu Taverny pro dělníka vypíše `npm run balance -- --works`.

- **Stavba z menu Build, jen za zlato (změna 2026-12-21).** Za vesnicí, kousek od Road Gate, jsou v lese dvě čtvercové parcely 2×2 (sever a jih od cesty), jediná místa, kde se dá postavit; hráč si vybere, kam.
  Žádný camp se nevyžaduje: **Lovecká chata `1000g`**, **Zlatý důl `1500g`**, obojí od začátku hry, ale cena z nich dělá **střední hru** (všech 7 placených domů stojí dohromady `3300g`, výprava vynese `850–1800g`). Les se vykácí kolem budovy, až když se postaví (cena to obsahuje); přesun na druhou volnou parcelu je zdarma. **Bez listiny:** po zbourání a novém postavení se platí plná cena (parcela zůstane vymýcená).
- **Pracovní plán** (Work / For / Stop if): důl *Work the seam* `240g` + stres `8`, *Dig deep* `360g` + stres `16`; chata *Hunt game* `4` dávky jídla + stres `8`,
  *Trap for pelts* `160g` + stres `8` (čísla pro hrdinu Level 2). Trvání 1 týden / 2 týdny / dokud nezastavím; zastavení při stresu 40 / 60 / 90.
- **Zkušenost určuje výnos a stres** (hrdina Level 1 až 4): výnos ×0,5 / ×1 / ×1,25 / ×1,5, stres ×2 / ×1 / ×0,75 / ×0,5, dávky jídla 2 / 4 / 5 / 6. Dělník nikdy nedosáhne stresu 100
  (plán skončí PŘED týdnem, který by překročil zvolenou hranici, nejvýš 90), neztrácí HP a nedostává XP.
- **Výnos se doručí sám** při každém týdnu, který posune výprava (`worksWeek()` po `G.week++`); „Turned back“ týden neposouvá. Plné skladiště plán chaty neukončí:
  doručí se, co se vejde, a za zbytek přinese lovec kožešiny (zlato). Zlato z pracovišť se nepočítá do `G.stats.goldEarned`. Výnos neroste s `G.path.best`; Taverna ano (`reliefMult`), takže pozdní dělník stojí víc na udržení.
- **Úleva ve střední hře** (owner 2026-12-22: „člověk by je měl prostě chtít“): výnosy ×2, ceny beze změny. Obě pracoviště nesou v simulaci ~380g týdně
  s jídlem (~16 % příjmu), návratnost ~6–7 týdnů; tempo bossů se měřitelně nemění. Strop: nejlepší týden obou (`780g`) zůstává pod polovinou výpravy.
- **Týden doma** (`homeWeek`, `stayHome`): se stojícím pracovištěm nemusí nikdo pochodovat; pracoviště doručí, odpočívající se vrátí, Taverna, Opatství
  a Sanatorium mají volno, Dostavník a obchod nové zboží (`passWeek`, stejné jako po výpravě). Nikdy dvakrát po sobě (`G.homeWeek`). Tlačítko je na Embarku a na stránkách pracovišť.
- Dělník se nepočítá mezi hrdiny připravené k výpravě (`heroReady`), nesmí do Opatství ani Sanatoria a nejde propustit; do Taverny smí. Při přidělení musí zůstat čtyři připravení hrdinové.

## 5. Zásoby, trinkety a pozdní ekonomika

### 5.1 Skladiště, ceník a stropy (`PROVISIONS` v `js/data.js`, `TUNE.shop`) — změna 2026-12-17
Zásoby se **kupují v domě `Supplies`** do skladiště `G.store` a na Embarku se z něj jen **balí**. Nevyužité zásoby se po návratu vracejí do skladiště.

| Položka | Cena | Balík (`max`) | Skladiště (`2 × max`) | Poznámka |
|---|---:|---:|---:|---|
| **Rations** (`food`) | **32g** | **4** | 8 | 1 příděl = 1 jídlo (večeře v táboře, hlad v Panství, 1 hrdina v boji). Dříve 4 food za jídlo, `16` max. |
| **Lantern Oil** (`oil`) | 12g | **8** (dř. 10) | 16 | Od 2026-12-22 skutečný zdroj: olej jde použít kdekoli, oheň v táboře rozsvítí jen na 30 (Tlumené), tma skrývá rozcestníky, dveře a úmysly (`docs/DESIGN-ROAD.md`, „The light is knowledge“). Cena a `max` se ladí v kroku ekonomiky. |
| **Bandages** (`bandage`) | 15g | 4 | 8 | |
| **Antivenom** (`antivenom`) | 15g | 4 | 8 | |
| **Skeleton Key** (`key`) | 25g | **2** (dř. 3) | 4 | klíčových kurií je méně (4 druhy) než lopatových (7) |
| **Shovel** (`shovel`) | 20g | 3 | 6 | |
| **Signal Flare** (`flare`) | 160g | **1** (dř. 2) | 2 | světlice výpravu ukončí, druhá se nedá použít; jen Cesta |

- **Skladiště:** `G.store` (uložené), limit `storeCap(k) = max × TUNE.shop.storeMult (2)`. Nová kampaň začíná **prázdná** (450g beze změny). Staré savy dostanou prázdné skladiště; nesené `food` probíhající výpravy se převede na příděly (`ceil(food / 4)`).
- **Nákup (stránka Supplies):** `+1`, `Fill` (do limitu skladiště, kolik zlato dovolí) a **„Restock for the road“** = doplnění na obvyklý balík `TUNE.shop.restock` `{food 3, oil 6, bandage 2, antivenom 2, shovel 2, key 1, flare 1}` v tomto pořadí, dokud stačí zlato (z prázdna `293g` bez světlice, `453g` se světlicí; na startu se světlice nevejde).
- **Embark (krok `4 · Pack`):** balík se předvyplní **plný** (`max` každé položky, kolik skladiště má; světlice jen na Cestu). Tlačítka *Full pack* a *Suggested pack* (`suggestedProv`, Cesta `3 food, 6 oil, 2/2, 1 key, 2 shovel, 1 flare`). Žádná cena ani kontrola zlata. Prázdné skladiště: výzva s tlačítkem do Supplies, vyrazit lze i bez balíku. Odjezdem balík opouští skladiště.
- **Návrat:** úspěch, ústup, Ride Home i světlice vrátí nevyužitý balík do skladiště (nad limit se neukládá) a shrnutí ukáže *„Returned to the storehouse: …“*. **Wipe balík ztratí** spolu s ostatní kořistí (`forfeitSpoils`); skladiště doma se nikdy nedotkne.
- **Boj:** příděly se v boji nepoužívají (jsou to jídla: v Panství kdykoli mimo boj, na Cestě v táboře). V nabídce předmětů v boji zůstávají obvazy, protijed a olej.
- **Upozornění:** checklist Nástěnky ukáže *„The storehouse is nearly out of rations or oil“*, když ve skladišti zbývá méně než `TUNE.shop.low` (`2` příděly nebo `3` oleje).

### 5.2 Ceny podle nejdále dosaženého tábora (`provPrice`, `TUNE.supplyScale`)
- `price = round(base × min(1.5, 1 + 0.05 × G.path.best))` — stejný princip jako Taverna a Opatství. Camp `0` = `1.00×`, Camp `6` = `1.30×`, Camp `10+` = strop `1.50×`.
- **Péče ve vesnici (Taverna, Opatství, Sanitarium)** se od 2026-12 násobí `reliefMult()` = `min(TUNE.reliefScale.cap 2, 1 + 0.05 × G.path.best)` (po slevách z upgradů a minimu), aby pozdní zlato mělo kam jít. Camp `0` beze změny, camp `10+` = `2×`. `TUNE.combat.skillPct` je od téhož data `10` (bylo 6) a `TUNE.locations.heirloomMult` `1.5` násobí šanci na dědictví po výhře v místnostech lokace.
- Nahrazuje dřívější škálování podle startovního tábora (`1 + 0.10 × startCamp`) a tieru mise Panství; při nákupu ve vesnici ještě není cíl známý.
- Pojistka po wipe: nižší sazba (5 % místo 10 %), strop a skladiště, o které wipe nepřijde. Stránka Supplies při násobiteli `> 1` ukáže *„Road freight from camp N: ×1.3 prices“*.

### 5.3 Vzácnější trinkety (`TUNE.expedition`)
> **Platí od 2026-12-22 (owner):** truhla `5 %`, boj `3 %`, strašák a důlní rumpál `10 %` (Vrchol beze změny), v Zásobách `700g`. Bot hrající jako hráč měl předtím 9 trinketů
> v týdnu 10 a 16 v týdnu 20 (parta unese 8); teď 3 / 7–9 / 16 v týdnu 10 / 20 / 40 a 2–3 z nich koupí. Čísla níže jsou starší návrh.
- `victoryTrinketChance`: `0.12` → **`0.06`**
- `treasureTrinketChance`: `0.30` → **`0.15`**
- Beze změny: curio výsledek `trinket` (20 %, `data-missions.js`), když už není co najít (všechny trinkety vlastněné), výsledek vyplatí jako běžná hromádka zlata (`gainLoot('loot')`).
- **Záměr:** Se startem bez trinketů a zhruba polovičním dropem vystačí sbírka 10 trinketů na ~20–25 výprav (odhad z tuningu, neověřeno playtestem) a nabídka v Zásobách dává hráči volbu místo náhody.

### 5.4 Zpomalení pozdní inflace kořisti (`TUNE.exterior.scale`)
- `lootPerCamp`: `0.13` → **`0.09`**.
- Od `camp > 12` aplikovat na `loot` stejný **`kneeRate` (`0.8`)** jako na HP a poškození nepřátel (`loot: 1 + S.lootPerCamp * e`, kde `e` už v `extScaleAt` existuje).
- Příjem ze Cesty tak roste zhruba v kroku s cenami zásob a služeb i za Campem 12.

### 5.5 Balanc měn (2026-12-19, simulace 24 kampaní × 70 týdnů)
- Depth heirloom bonus (`exteriorDepthBonus`): 1◆ od 5 kroků, 1♟ od 8, +1 za každých 6 dalších, strop 2+2 (13krokový run ≈ 3 kusy místo 9).
- `victoryHeirloomChance` 0.40 → **0.20**, `treasureHeirloomChance` 0.60 → **0.35**.
- `findGoldMult` 2.2 → **1.3**, `depthBonusGold` 30 → **22**.
- Upgrady budov ×1.4 (celkem 67◆+59♟), `heroUpCost` 150+lvl×150 → **225+lvl×225**.
- `xpLevels` [0,4,10,18] → **[0,6,16,30]**.
- Očekávání ze simulace: upgrady hotové ~týden 29 (místo 9–10), broker se používá, early game nehladoví.

### 5.6 Lokace: škálování Zámku, první dokončení, Nástěnka (2026-12-19)
- Mise Zámku škálují jako Cesta v „efektivním táboře“ = `max(odemykací tábor 5, G.path.best) + offset` (short +1, gather +1, medium +3, long +5, captive +2, boss +4):
  HP a poškození nepřátel i zlato z odměny a ze zásob po cestě rostou s nejdál dosaženým táborem (`TUNE.locations`, `missionScale`). Odměna je vztažená k odemykacímu táboru: při prvním vstupu platí psané částky (350 / 450 / 650 / 1000 / 2000) a rostou jen s postupem. Zlato z místností v lokaci je ×1,5 (`roomLoot`) a Cesta vydělává o ~20 % míň (`depthBonusGold` 22 → 18, `findGoldMult` 1,3 → 1,1): lokace jsou nebezpečnější i výdělečnější než Cesta. Boss bere polovinu škály (`bossShare` 0.5) v HP, poškození i zlatě, aby opakovaný rematch nepřebil běžné mise.
  Na obrazovce výpravy je vidět „Foes ×N“ a doporučená úroveň. Endless Path se nemění.
- První dokončení každé zámecké mise dá jednou erby: short ◆2, gather ♟2, medium ◆2, long ♟2, captive ◆1 + ♟1 + nový hrdina, boss ◆3 + ♟3 + unikátní trinket (Dismissal Letter). Opakování platí zlato; střední mise navíc ◆1 a dlouhá ♟1 (`TUNE.quests.repeatClear`), ostatní a boss jen zlato.
  Tím Zámek přestává být bez erbů (před tím stavba budov stála ~týden 30 oproti ~16 na Cestě). Čísla: `TUNE.quests.firstClear`.
- **Učení od veteránů** (owner 2026-12-22): hrdina 2+ úrovně pod nejlepším v rosteru (`catchUpGap`) dostane +1 XP (`catchUpXp`) z každé výpravy, na které
  nějaké XP získal, na Cestě i v lokaci stejně. Totéž +1 (nesčítá se) dostane po dokončené misi hrdina pod doporučenou úrovní; varování před výpravou je jen rada, nikdy zámek.
- Zámecké mise se berou bez Nástěnky (brána byla odstraněna); Nástěnka je jen rady, oznámení a seznam potřeb vesnice.
  Každá lokace má jednu misi „osvoboď vězně“ (Zámek: `captive`, Chain Harpooner): hrdina, kterého dostavník do jejího splnění nevozí (`classAvailable`), po první výhře vstoupí rovnou do party. Podrobnosti a návod na novou lokaci: `docs/DESIGN-LOCATIONS.md`.

---

### 5a. Výdělek podle party (2026-12-21)
Zlato z bojů, nálezů i road bonusu se násobí `fitPay` (`TUNE.locations.fit.payAt/payExp/payMin/payMax`): úsek nebo mise,
která je na výbavu a level party snadná, platí méně (až ×0,1), těžká víc (až ×1,3). Měřeno `npm run sim -- runs`:
L6 g6 dřív vydělala od kraje vesnice 7 470 g a z campu 15 2 000 g, teď ~2 960 g vs ~2 350 g (z campu 5 ~3 120 g);
L2 g2 se skoro nezměnila (1 830 → 1 700 g). Pozdní příjem tím klesl asi o polovinu: srovnat při ladění ekonomiky.

### 5b. Zkušenější rekruti podle Dostavníku (2026-12-21)
Každý upgrade Dostavníku pouští zkušenější příchozí (`arrivalLevel`, `TUNE.shop.recruitMaxLevel` [1,2,3,4] = Level 2/3/4/5),
nikdy nad nejlepšího hrdinu rosteru − 1; polovina přijde o level níž. Bez upgradu jako dřív (Level 2 jen po 4 misích, 40 %).
Cena zůstává `recruitPerLevel` × level. Účel: smrt hrdiny nevrací partu na Level 1 (spirála smrti). Sim (100 týdnů, 5 seedů,
pokračování z nejlepšího campu): level party na konci 3,0 → 4,8.

### 5c. Boj vs. vyhýbání se boji (vlastník 2026-12-21)
Cesta platí za vzdálenost, takže kdo se boji vyhýbal, došel dál a vydělal 2–3× víc. Nyní:
- **Méně bojů, víc bez cesty kolem:** ~1,8 boje na tábor (`fightSecondChance` .3, `fightLongChance` .2, `ambushChance` .2);
  `fightWalledChance` .5 = polovina naplánovaných bojů má jen dvě tabule nepřátel (vybíráš velikost, ne zda).
- **Nálezy = dědictví a cetky, boje = zlato:** `findGoldMult` 1,1 → .5 (stash, curio), nový `fightGoldMult` 1,7 (vítězství a tabule);
  `treasureHeirloomChance` .35 → .6, `treasureTrinketChance` .15 → .2, `victoryHeirloomChance` .2 → .1.
- **XP hlavně z bojů:** `xpPerWin` .4 × výplata boje, `xpWin` 3 → 1 za návrat s výsledkem.
Sim (`runs`, 60 běhů, bot bere boje vs. bot se jim vyhýbá): zlato ×0,6–1,3 (dřív ×0,35–0,56), erby u vyhýbání stále víc
(např. L4 g4 z campu 10: 6 vs 11). Oba styly zhruba rovnocenné: boj = zlato a XP, opatrnost = vzdálenost a erby.
Znovu změřeno 2026-12-22 (48 kampaní na styl): příjem i bossové stejně, kdo se vyhýbá, má Level 4 o ~3–4 týdny později.

## 6. Průběh kampaně a pojistka proti spirále smrti

1. **Týden 1:** Prázdná vesnice. Hráč zdarma postaví `Stagecoach` a `Supplies`, za `277g` nakoupí zásoby (zbyde `173g`; se světlicí `437g`, zbyde `13g`) a vyrazí na Cestu.
2. **Po 1. výpravě (`~850g` zisk, celkem `~1,020g`):** Postaví `Tavern (300g)` a srazí stres tahounům (`60g` za hrdinu), nebo postaví `Graveyard (150g)`. Případně první trinket (`450g`).
3. **Týdny 2–4:** `Blacksmith (500g)` a `Guild Hall (600g)` — teprve teď jde vylepšovat zbraně, zbroj a trénink (`225g`/`450g`). První upgrady budov za `crests`/`busts`.
4. **Týdny 5–8 (Estate):** `Abbey (750g)` pro hluboký klid (`−100`) a `Sanitarium (850g)` pro léčbu cenných veteránů. Do té doby se vysoký stres řeší rotací hrdinů a Tavernou.
5. **Týdny 8–15+ (Steward & hluboká Cesta):** Výbava Lv 3–5, zbývající trinkety (`450g`) a směna přebytečného zlata za `crests`/`busts` (`170g`), zatímco dražší zásoby (`1.5×–2.0×`) udržují hodnotu zlata.
6. **Pojistka proti bankrotu po wipe:** Z `Camp 0` stojí zásoby `1.00×` (nouzové `4 Food + 2 Oil` = `56g`), případně lze vyrazit úplně bez zásob. Úleva stresu se po wipe nezlevňuje (roste s `G.path.best`). Nábor je zdarma, jen musí stát Dostavník.

---

## 7. Přesný seznam změn do kódu (Implementation Checklist)

1. **`dev/types.d.ts`:**
   - `Game.village` (inline typ): přidat `owned?: string[]`.
   - `Game`: přidat `shopStock?: string[]`.
   - `Hero`: přidat `tavernUsed?: boolean`.
   - `upgrades` a `reliefUsed` jsou `Record<string, number>` a `VBUILD` nemá typ — klíč `sanitarium` ani pole `cost` nevyžadují změnu typů.
2. **`js/data-tuning.js`:**
   - `TUNE.relief.tavern`: `{base: 60, perLevel: 12, discount: 10, min: 30, heal: 25}`.
   - `TUNE.relief.abbey`: `{base: 220, perLevel: 48, discount: 30, min: 110, heal: 100}`.
   - `TUNE.relief.sanitarium`: `{affBase: 220, affPerLevel: 36, affDiscount: 25, affMin: 80, affStressCap: 60, quirkBase: 140, quirkPerLevel: 30, quirkDiscount: 20, quirkMin: 50}`.
   - `TUNE.supplyScale`: `{perCamp: 0.10, tierMult: [1, 1.25, 1.5]}` (nahrazeno skladištěm, viz 5.1–5.2).
   - `TUNE.shop`: `{trinketPrice: 450, trinketSlots: 2, heirloomPrice: 170}`.
   - `TUNE.expedition.victoryTrinketChance`: `0.12 → 0.06`; `treasureTrinketChance`: `0.3 → 0.15`.
   - `TUNE.exterior.scale.lootPerCamp`: `0.13 → 0.09`.
3. **`js/expedition-camp.js` (`extScaleAt`):** `loot: 1 + S.lootPerCamp * e` (místo `* c`).
4. **`js/data.js` (`PROVISIONS`):** Ceny a `max` limity podle tabulky 5.1.
5. **`js/state.js`:**
   - `freshGame`: `gold: 450`, `trinkets: []`, `upgrades.sanitarium: 0`, `reliefUsed.sanitarium: 0`, `shopStock` (2 náhodné nevlastněné), `village: {houses: {}, owned: []}` (`grid` doplní `villageData()`; prázdné domy se posunem nic nerozbijí).
   - `newHero`: pokud stojí Hřbitov, stres `0` a žádný negativní quirk. **Číst přímo `G.village && G.village.houses && G.village.houses.graveyard`** — `state.js` je nižší vrstva a nesmí volat `villageHouses()` z `village-state.js`; `freshGame` navíc volá `newHero` nad dočasným `G`.
   - `refreshCoach`: bez stojícího Dostavníku (`G.village.houses.coach`) nastaví `G.coach = []` a nic negeneruje.
   - `normalizeSave`: výchozí hodnoty `upgrades` a `reliefUsed` doplnit o `sanitarium: 0`; `shopStock` na pole. Jiná migrace se nedělá.
6. **`js/expedition-finish.js` (`finishExpedition`):** `G.reliefUsed = {tavern: 0, abbey: 0, sanitarium: 0}`, `h.tavernUsed = false` pro všechny hrdiny, nové `G.shopStock`; `refreshCoach()` respektuje Dostavník.
7. **`js/village-state.js`:**
   - `VBUILD`: přidat `cost` (`coach:0, shop:0, graveyard:150, tavern:300, smith:500, guild:600, abbey:750, sanitarium:850`), krátký popis přínosu, vlastní `tab` pro `tavern`, `abbey`, `sanitarium` a `up: 'sanitarium'` u Sanatoria.
   - `villageData()`: při přestavbě `G.village` přenést `owned`; chybějící `owned` doplnit ze stojících domů; chybějící `G.village` dál dostane `VDEFAULT`.
   - Pomocné funkce `villageCost(id)`, `villageOwned(id)`; `villageSub(id)` s novými štítky (např. volné sloty, nabídka trinketů, „N ready“ jen pro stojící budovy).
8. **`js/village-build.js`, `js/village.js`, `js/hub.js`:**
   - `.vtray`: cena (`Zdarma` / `300g`), popis, zamčení při nedostatku zlata (`owned` = vždy `Zdarma`).
   - `vTapGround`: při první stavbě odečíst `cost`, přidat `id` do `G.village.owned` (`SFX.coin()`, `popRes('gold')`). Po postavení Dostavníku, pokud `roster + coach < 4`, zavolat `refreshCoach()`.
   - `villagePage` / `villageTab`: oddělené stránky `tavern`, `abbey`, `sanitarium`; rozšířené `shop` (trinkety + směna + tlačítko *Pack provisions*); `smith` & `guild` se seznamem hrdinů; mapování `villageTab` doplnit o Sanatorium.
   - `hub.js` `newGame()`: nový úvodní text. `marchChecklist()`: řádky pro nepostavený `Stagecoach` / `Supplies` (`0g`); řádek úlevy míří na stojící budovu (stres ≥ 60 → Opatství, pokud stojí, jinak Taverna); řádek upgradu jen pro stojící budovy.
9. **`js/hub-town.js`:**
   - `UPGRADES`: doplnit `sanitarium` (`img: 'place-sanitarium'`, `1◆+1♟`, `2◆+2♟`, `3◆+3♟`); popisy Taverny a Opatství podle nových slev.
   - `reliefCost(kind)`: `Math.max(r.min, …)` místo pevných `20`.
   - Rozdělit `hubRelief()` na `hubTavern()`, `hubAbbey()`, `hubSanitarium()`; `relief()` u Taverny nenastavuje `resting` a zapisuje `tavernUsed`; `treatAffliction` a `treatQuirk(id, quirk)` s novými cenami a sdíleným čítačem lůžek.
   - Akce `buyShopTrinket` a `buyHeirloom` registrované přes `registerFns`.
10. **`js/hub-roster.js` (`heroDetail`):** zámek řádků Weapon/Armour bez Kovárny a Skill training bez Cechu; sdílet vykreslení řádků se seznamem hrdinů na stránkách Kovárny a Cechu.
11. **`js/embark.js` & `js/expedition.js`:**
    - `provMult()` a `provPrice(k)`, použít v `renderEmbark`, `provCost`, `applySuggestedProv` a `startExpedition`.
    - Bez `Supplies`: vynulovat balíček, krok 4 s výzvou, odjezd povolen; ošetřit i `embarkAgain`.
    - `gotoEmbark`: oříznout `G.last.prov` na nové limity.
    - `suggestedProv` (Cesta): `bandage: 2, antivenom: 2`.
12. **`dev/dev-fixtures.js` & `dev/dev-smoke.js`:**
    - Fixtury `hub`, `village`, `embark`, `explore`, `combat`, `exterior`, `summary` dostanou volbu „postav vše“ (výchozí zapnutá, aby stávající testy dál testovaly domy a nákup zásob) a dost zlata.
    - Smoke *„every village page renders“* musí ověřit, že nějaký dům stojí (jinak s prázdnou vesnicí projde naprázdno).
    - Nové kroky: prázdný start (0 domů, 450g, 0 trinketů), stavba strhne cenu jednou, zbourání + znovupostavení zdarma, Embark bez Zásob (balíček 0, odjezd jde), bez Dostavníku žádní rekruti, Taverna nevyřadí a jde 1×/týden, rekrut se Hřbitovem bez negativního quirku, zámek Kovárny/Cechu v detailu hrdiny.
13. **Dokumentace:** `docs/VILLAGE.md` — nahradit poznámku *TEMP (owner): plány nalezené na cestě* stavbou za zlato (řádky o Build módu, plánech a „Not done yet“); `js/ui-modal.js` (How to Play) — zkontrolovat text o Taverně a Opatství. Na tento dokument (`docs/DESIGN-ECONOMY.md`) odkázat z `CLAUDE.md`.
