# Finální specifikace ekonomiky, stavby vesnice a zásob — *The Hollow Estate*

Tento dokument drží **platná pravidla a rozhodnutí vlastníka** o ekonomice: prázdná startovní vesnice, stavba za zlato, role všech 10 domů, úleva stresu, trinkety a zásoby (*Provisions*). Všechno je ve hře. **Co hra skutečně dělá (příjmy, tempo, ztráty), je změřené v `docs/BALANCE-DATA.md`.**

**Čísla žijí v kódu** (`js/data-tuning.js`, `UPGRADES` v `js/hub-town.js`, `PROVISIONS` v `js/data.js`, ceny domů `VBUILD` v `js/village-state.js`), ceny ukazuje vygenerovaná tabulka v sekci 1. Jméno jako `relief.tavern` je nastavení (`npm run where -- relief.tavern` ho vypíše i s komentářem).
Hodnota je v textu jen tam, kde by pravidlo bez ní nedávalo smysl, vcelku jako `TUNE.stress.roadMult=1.3`, a `check` ji porovná s hrou. Ostatní čísla jsou rozhodnutí vlastníka, měření nebo historie.

Stres má rozsah **0–200**: při **100** přichází zlom (`stress.virtueChance` Ctnost, jinak Affliction), při **200** infarkt (0 HP, Death's Door).

---

## 1. Ceny dnes a příjem

Tabulky píše `npm run check` z dat hry (`tools/docnums.mjs`), ručně je neupravuj. Ceny zásob a péče rostou s nejlepším campem (5.2).
<!-- gen:prices -->
| Dům | Stavba | Vylepšení, jedno po druhém |
| --- | --- | --- |
| Stagecoach | zdarma | 3 ◆ + 1 ♟, 6 ◆ + 3 ♟, 21 ◆ + 9 ♟ |
| Supplies | zdarma | – |
| Graveyard | 150g | – |
| Notice Board | 150g | – |
| Archive | 150g | – |
| Tavern | 300g | 3 ◆, 6 ◆, 21 ◆ |
| Blacksmith | 500g | 4 ◆, 8 ◆, 13 ◆, 26 ◆, 43 ◆ |
| Guild Hall | 600g | 4 ♟, 9 ♟, 13 ♟, 26 ♟, 41 ♟ |
| Abbey | 750g | 3 ♟, 6 ♟, 22 ♟ |
| Sanitarium | 850g | 1 ◆ + 1 ♟, 3 ◆ + 3 ♟, 22 ◆ + 22 ♟ |
| **Dohromady** | 3450g | 180 ◆ + 163 ♟ |

| Zásoby | Cena u campu 0 | V balíku | Ve skladišti | Obvyklý balík |
| --- | --- | --- | --- | --- |
| Rations | 32g | 4 | 8 | 3 |
| Lantern Oil | 12g | 8 | 16 | 6 |
| Bandages | 15g | 4 | 8 | 2 |
| Antivenom | 15g | 4 | 8 | 2 |
| Skeleton Key | 25g | 2 | 4 | 1 |
| Shovel | 20g | 3 | 6 | 2 |
| Signal Flare | 160g | 1 | 2 | 1 |

| Péče (camp 0, bez vylepšení) | Level 1 | Level 4 | Level 6 |
| --- | --- | --- | --- |
| Tavern | 60g | 96g | 120g |
| Abbey | 220g | 364g | 460g |
| Sanitarium: Affliction | 220g | 328g | 400g |
| Sanitarium: špatná vlastnost | 140g | 230g | 290g |

| Pracoviště | Stavba | Práce za týden, hrdina Level 2 |
| --- | --- | --- |
| Hunter’s Lodge | 1000g | Supply the road: 8 zásob, +8 stresu · Trap for pelts: 160g, +8 stresu |
| Gold Mine | 1500g | Work the seam: 240g, +8 stresu · Dig deep: 360g, +16 stresu |
| Veterans’ Camp | 1200g | Drill: +2 XP, +8 stresu · Hard drill: +3 XP, +16 stresu |
<!-- /gen -->

Naměřené příjmy a útraty po týdnech: `docs/BALANCE-DATA.md`, „Zlato po týdnech“.

---

## 2. Start kampaně — prázdná vesnice

### Uzamčené parametry startu
- **Mapa vesnice:** Na začátku stojí **pouze Brána cesty (`Road Gate`)** — na stavební mřížce `10×10` je **0 domů**.
- **Startovní zdroje (`freshGame` v `js/state.js`):**
  - málo zlata schválně, aby hráč nemohl vykoupit placené domy před první výpravou; pár ◆ a ♟
  - **0 trinketů** (dříve `t2`, `t6`)
  - 4 startovní hrdinové (`knight`, `warden`, `hunter`, `cantor`, stres `0`)

### Start bez budov (`Stagecoach` a `Supplies` za `0g`)
1. **Atmosféra i onboarding v jednom:** Hráč vidí prázdnou vesnici jen s Bránou cesty a bez rizika si vyzkouší `Build` mód (`＋ Add building`), když umisťuje `Stagecoach` a `Supplies`.
2. **Startovní zlato zůstane na výbavu:** Oba startovní domy jsou zdarma, rozpočet na první výbavu zůstává celý a první placený dům (`Graveyard` nebo `Tavern`) si hráč musí vydělat na cestě.
3. **Hraniční stavy (povinná pravidla pro kód):**
   - **První spuštění (`newGame`):** Úvodní okno (`narratorModal`) a rady na Nástěnce (dokud nestojí, první kroky: `js/village-guide.js`) navedou hráče: *„Vesnice leží v troskách. Otevři Build a postav zdarma Dostavník (`Stagecoach`) a Zásoby (`Supplies`), než vyrazíš na cestu.“*
   - **Embark s prázdným skladištěm:** Krok `4 · Pack` místo mřížky ukáže výzvu s tlačítkem do `Supplies`. **Vyrazit lze i tak, bez zásob.** Platí i pro `embarkAgain` (balí plný balík z toho, co skladiště má). Dřívější pravidlo „bez domu Supplies prázdný balík“ nahradilo skladiště (5.1).
   - **Bez `Stagecoach` nepřijíždějí rekruti:** `refreshCoach()` (týdenní obměna ve `finishExpedition` i doplnění v `gotoEmbark`) nechá `G.coach` prázdné, dokud Dostavník nestojí. Hráč může vyrazit se 4 startovními hrdiny; hra upozorní, že Dostavník je potřeba postavit (`0g`).
   - **Příjezd hned po stavbě (změna 2026-12-17):** Postavení Dostavníku přivolá rekruty tohoto týdne okamžitě (`refreshCoach()`), jednou za týden: `G.coachWeek` si pamatuje týden posledního losu, takže zbourání a znovupostavení ve stejném týdnu rekruty nepřelosuje. Proti zaseknutí chrání sedadlo dobrovolníka (5b).
   - **Zbourání (`Demolish`):** Protože `Stagecoach` i `Supplies` stojí `0g`, jejich zbourání a přestavba nikdy nic nestojí.

---

## 3. Ekonomický model staveb & pravidlo bourání

- **Stavba nových budov:** Platí se výhradně ve **zlatě (`G.gold`)**. Všechny nepostavené budovy jsou od 1. týdne vidět v Build liště (`.vtray`) se svou cenou (`Zdarma` / `300g`) a krátkým popisem přínosu; při nedostatku zlata je položka zamčená, cena zůstává vidět a vedle ní `Ng short`. Postavené budovy jsou na konci lišty (`✓ Built`).
- **Upgrady stojících budov (`Lv 1–3`, Blacksmith a Guild Hall do `Lv 5`):** Platí se výhradně v **dědictví (`crests ◆`, `busts ♟`)** přes stávající `UPGRADES`.
- **Moment platby:** Zlato se odečte až při reálném umístění budovy na volné pole (`villageBuildAt`); tažení plánu ho jen přesune a nic nestojí; zrušení výběru (`Cancel`/`Esc`) nic nestrhne.
- **Stavba trvá týden, vždy jen jedna** (vlastník 2026-12-24, `js/village-job.js`): placený dům, každý upgrade i pracoviště za vesnicí (4a) se zaplatí hned a hotové jsou po návratu z výpravy (nebo po týdnu doma). Dokud stavitelé pracují, nejde začít nic dalšího placeného.
  - **Hned a mimo pořadí** stojí Stagecoach, Supplies a znovupostavení domu s listinou (`0g`).
  - Dům nebo pracoviště na staveništi ještě neslouží; dům, který se vylepšuje, dál slouží na staré úrovni.
  - Rozdělanou stavbu lze zrušit, vrátí se celá cena. Zbourání vylepšovaného domu udělá totéž.
  - **Proč:** všech 9 domů stálo ve 4.–5. týdnu a dál se ve vesnici většinu týdnů nic nedělo. Volba „co teď“ má být každý týden. Malá stavení mezi domy a plány z cesty jsou odložené, dokud se tohle nezahraje (`TODO.md`).
- **Pravidlo pro přesun a bourání (`owned`):**
  - Zaplacením stavby hráč získává trvalou zakládací listinu (`G.village.owned`).
  - Přesouvání je zdarma. Zbourání ponechá listinu v `owned`, takže znovupostavení stojí **`0g`** (žádný trest za překlik, žádný refund exploit).
  - `villageData()` přestavuje `G.village` při každém volání — **musí `owned` přenést dál**, jinak se listiny ztratí.
- **Staré savy:** Žádná migrace, načtou se, jak jsou (hra je ve vývoji). Jediné nutné minimum, aby nespadly: chybějící `owned` se doplní ze stojících domů, chybějící `G.village` dál dostane výchozí rozložení `VDEFAULT` (nový save má prázdnou vesnici zapsanou explicitně ve `freshGame`).

---

## 4. Kompletní přehled všech 10 budov, rolí a cen

Nové domy se do vesnice nepřidávají (pracoviště u cesty, sekce 4a, stojí mimo stavební mřížku). Jediná výjimka vlastníka je **Archive** (2026-12-27). Každý z 10 domů má čistou, nepřekrývající se roli. Ceny jsou v tabulce v sekci 1.

| Kdy | Budova (`id`) | Co dělá | Každé vylepšení |
|---|---|---|---|
| **Start (zdarma)** | **Stagecoach** (`coach`) | Nábor hrdinů a místa v rosteru; **bez něj žádní rekruti** | +2 místa, +1 rekrut, zkušenější rekruti (5b) |
| **Start (zdarma)** | **Supplies** (`shop`) | Skladiště zásob (nákup, balí se na Embarku), **rotující trinkety**, **směna zlata za ◆/♟** | – |
| **1. vlna** | **Graveyard** (`graveyard`) | Kronika padlých; noví rekruti přicházejí **bez stresu** a **bez negativního quirku** | – |
| **1. vlna** | **Notice Board** (`board`) | Rady vypravěče, questy a seznam toho, co vesnice ještě potřebuje; **nic nezamyká** | – |
| **1. vlna** | **Archive** (`archive`) | Písař prodává čtení: **kroniku** po týdnech a **poznámky o nepřátelích**, které už parta potkala. **Do hry nic nedává** (viz níže) | – |
| **1. vlna** | **Tavern** (`tavern`) | **Malá levná úleva bez vyřazení**, max 1×/týden/hrdina | +1 slot, levnější |
| **1. vlna** | **Blacksmith** (`smith`) | **Odemyká** vylepšení zbraně a zbroje | limit výbavy o 1 výš |
| **2. vlna** | **Guild Hall** (`guild`) | **Odemyká** trénink dovedností | limit tréninku o 1 výš |
| **2. vlna** | **Abbey** (`abbey`) | **Hluboký klid**, hrdina **vynechá 1 výpravu** | +1 slot, levnější |
| **3. vlna** | **Sanitarium** (`sanitarium`) | Léčba Afflictions a **vybraného** negativního quirku | +1 lůžko, levnější |

**Poslední úrovně jsou drahé schválně** (owner 2026-12-22): domy stojí asi v týdnu 8 (do 2026-12-24 v týdnu 4–5, viz „Stavba trvá týden“ v sekci 3), ale vše hotové je až v poslední čtvrtině kampaně
(sim 2026-12-30: medián týden 45–56, u slabšího hráče 70); Město (`TUNE.growth.stages`) přijde až s poslední stupnicí úrovní domů, asi v týdnu 45.

### Přesná mechanická pravidla jednotlivých budov

- **Přelosování rekrutů stojí zlato:** `shuffleCoach()` (stránka Dostavníku) zahodí tohle týdenní příchozí a vylosuje nové; každé další v týdnu je o `shop.shuffleStep` dražší, s novým týdnem od začátku. Propuštění hrdiny stojí podle úrovně (`shop.dismissPerLevel`, `dismissCost`).
- **Nábor veteránů a výbava podle úrovně hrdiny:** příchozí Level 1 je zdarma (po wipe se vždy dá obnovit), vyšší úroveň stojí víc (`shop.recruitPerLevel`, `recruitCost`). Každý stupeň výbavy je dražší než předchozí (`shop.gearPrice`) a hrdina nízké úrovně platí jen podíl (`shop.gearLevelMult`, `heroUpCost`): čerstvý rekrut se levně vybaví.
- **Týden prochází jen výpravě s bojem nebo kořistí:** návrat bez jediného boje (vyhraného, prohraného či uprchlého, `EXP.fought`) a bez zlata, ◆, ♟ či trofeje je „Turned back“ (`tripWasIdle`): týden se neposune, Dostavník, obchod i lůžka se nepřelosují a utracená vývěsní cedule se vrací (`EXP.keptMap`).
- **Strop výbavy** (owner 2026-12-22, `TUNE.shop.gearCap=7`): tam končí zbraň, zbroj i dovednost a s nimi Blacksmith a Guild Hall (`upMax`, `openCost`); limit vylepšení hrdinů je `2 + úroveň domu`. Ostatní domy končí na Lv 3.
- **Skill trénink** (`combat.skillPct` na úroveň) zvyšuje přímé poškození i poškození bleed a blight; léčení méně (`combat.skillHealPct`).

- **Pojistka proti zablokování party (Abbey, Sanitarium):** hrdina smí jít odpočívat (`resting`) jen tehdy, když po tom zůstane aspoň 4 připravených hrdinů — počítají se i volná místa v rosteru, dokud stojí Dostavník, protože dobrovolník (5b) přijede vždy (`restLeavesShort`, `js/hub-town.js`). Jinak je tlačítko vypnuté s důvodem „Needs four ready heroes to march“. Tavern nic nezamyká (hrdina zůstává připravený).

1. **`Supplies` (`shop`) — Zásoby, Trinkety a směna dědictví:**
   - **Zásoby:** Nákup proviantu do skladiště `G.store` (viz 5.1); Embark jen balí ze skladiště. Bez domu se nedá nakupovat, uložené zásoby lze dál balit.
   - **Rotující Trinkety (`G.shopStock`):**
     - Na startu kampaně a po každém návratu (`finishExpedition`) se vylosují **trinkety, které hráč ještě nevlastní** (`!G.trinkets.includes(id)`; nasazené trinkety jsou v `G.trinkets` také).
     - Cena je pevná (`shop.trinketPrice`, 2026-12-22 zvednutá ze 450g; zhruba jako 3. úroveň zbraně; síla trinketu ≈ jedna úroveň zbraně či tréninku). Po koupi se trinket přidá do `G.trinkets` a zmizí z nabídky.
     - Trinket, který mezitím padl na cestě, se z nabídky při vykreslení vyřadí. Když zbývá méně nevlastněných, nabídka ukáže jen zbytek; při 0 ukáže *„Nothing new — you own every trinket already.“*.
   - **Směna `Zlato → Dědictví`:** Stálá nabídka v okně `Supplies`, jeden ◆ nebo ♟ za `shop.heirloomPrice`. Nález na cestě dává 1–2 kusy, směna se tedy vyplatí, jen když některé chybí.

- **`Archive` (`archive`) (rozhodnutí vlastníka 2026-12-27):**
   - Zapisuje se **od prvního týdne, i když dům nestojí**; dům záznamy jen zpřístupní. Starý save začíná s prázdnou kronikou.
   - **Každý týden je zvláštní stránka a platí se jednou.** Za každý týden zpátky je to dražší (`archive.page`, `archive.pageStep`), takže nepřečtená stránka týden co týden zdražuje. Běžící týden se neprodává.
   - **Poznámky o nepříteli** se platí jednou, velký a boss víc (`archive.foe`, `archive.big`, `archive.boss`). Jsou **jen ke čtení**, v souboji nic nemění. Nepřítel, kterého nikdo nepotkal, v seznamu není.
   - Vedle návštěv a pozdních vylepšení je to další dobrovolné utrácení pro pozdní hru; na sílu party nemá vliv.

2. **`Graveyard` (`graveyard`):**
   - Dokud nestojí, noví rekruti z `newHero()` mají trochu stresu a často negativní quirk.
   - Jakmile stojí, noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** (kladný quirk se losuje dál).
   - Netýká se startovních hrdinů (ti mají stres 0 vždy).

3. **`Tavern` (`tavern`) vs. `Abbey` (`abbey`):**
   - Každá má **vlastní stránku** (oddělený `tab`); nepostavená budova stránku nemá.
   - Obě ceny rostou s nejlepším kempem (`G.path.best`, 5.2) a s úrovní hrdiny a klesají s upgradem budovy; nikdy nejdou pod `min`. Čísla: `relief.tavern`, `relief.abbey`.
   - **Tavern — malá úleva za málo peněz, bez pauzy:**
     - Účinek: malá úleva okamžitě (`heal`), **NEVYŘADÍ hrdinu** (`h.resting` zůstává `false`).
     - Omezení: `2 + G.upgrades.tavern` slotů za týden **a max 1 návštěva za týden na hrdinu** (`h.tavernUsed`, reset po návratu z výpravy). Hrdina musí mít stres ≥ 15 (stávající pravidlo).
   - **Abbey — hluboká úleva, hrdina vynechá výpravu:**
     - Účinek: skoro všechen stres pryč (`heal`; hrdinu ze zlomu vrátí na 0), **vyřadí hrdinu na příští výpravu** (`h.resting = true`).
     - Celkově výrazně dražší než Taverna, za bod stresu o něco levnější, protože hrdina vynechá výpravu. Tenhle poměr při ladění drž.
     - Omezení: `2 + G.upgrades.abbey` slotů za týden, stres ≥ 15.
   - **Kombinace:** Jeden hrdina smí v jednom týdnu nejdřív do Taverny a pak do Opatství. Opačně to nejde, protože odpočívající hrdina už další služby nevidí.

4. **`Blacksmith` (`smith`) & `Guild Hall` (`guild`) — skutečné odemčení:**
   - **Zámek v detailu hrdiny (`heroDetail`):** Řádky *Weapon* a *Armour* jsou aktivní jen se stojící Kovárnou, řádek *Skill training* jen se stojícím Cechem. Jinak je tlačítko zamčené s textem *„Build the Blacksmith (…g)“* / *„Build the Guild Hall (…g)“*. Platí pro všechny cesty do detailu hrdiny (Roster i klepnutí na hrdinu ve vesnici).
   - **Stránka budovy:** Kromě karty upgradu budovy ukáže seznam hrdinů s tlačítky vylepšení (cena `heroUpCost`, limit `heroUpMax`).
   - **Zbourání:** Dosažené úrovně hrdinům zůstanou, další vylepšení jsou zamčená, dokud budova znovu nestojí.
   - **Upgrady nepostavených budov:** Řádek Nástěnky *„Upgrades you can afford“* a značka ◆ na domě počítají jen upgrady **stojících** budov.

5. **`Sanitarium` (`sanitarium`) — klinika** (čísla: `relief.sanitarium`, `sanCost`)**:**
   - Má **vlastní stránku** oddělenou od Taverny a Opatství.
   - **Kapacita:** **`1 + G.upgrades.sanitarium`** lůžek za týden (`G.reliefUsed.sanitarium`, sdílený čítač pro Afflictions i quirky; obojí nastavuje `h.resting = true`).
   - **Léčba Affliction:**
     - Efekt: odstraní `h.affliction` a sníží stres nejvýš na `TUNE.relief.sanitarium.affStressCap=60`. Zbytek stresu je práce pro Opatství.
   - **Odstranění negativního quirku:**
     - Levnější než léčba Affliction.
     - UI nabídne tlačítko pro **každý konkrétní negativní quirk** hrdiny (`treatQuirk(id, quirk)`).

---

## 4a. Pracoviště za vesnicí (Lovecká chata, Zlatý důl a Tábor veteránů)

Pravidla a rozhodnutí vlastníka jsou tady, mapa v `docs/VILLAGE.md` (Worksites), pravidla v kódu `js/hub-works.js`. Čísla jsou na jednom místě, v `TUNE.works` (`js/data-tuning.js`); tabulku výnosů a
zastavení, srovnání s příjmem z výpravy a cenu Taverny pro dělníka vypíše `npm run balance -- --works`.

- **Stavba z menu Build, jen za zlato (změna 2026-12-21).** Za vesnicí, kousek od Road Gate, jsou v lese dvě čtvercové parcely 2×2 (sever a jih od cesty), jediná místa, kde se dá postavit; hráč si vybere, kam.
  Žádný camp se nevyžaduje, vše od začátku hry, ale cena z nich dělá **střední hru** (jedno pracoviště stojí asi třetinu všech domů). Stavba trvá týden ve společné frontě s domy (sekce 3, 2026-12-24). Les se vykácí kolem budovy, až když se začne stavět (cena to obsahuje); přesun na druhou volnou parcelu je zdarma. **Bez listiny:** po zbourání a novém postavení se platí plná cena (parcela zůstane vymýcená).
- **Dvě parcely, tři pracoviště** (owner 2026-12-22): hráč si vybírá dvě ze tří: důl dává zlato, chata zásoby, tábor zkušené hrdiny. Výměna = zbourat a zaplatit
  nové. Zamítnuté varianty třetí stavby (měřeno): dvůr na ◆/♟ (vesnice hotová moc brzy), hlídka na cestě (−0,4 boje na výpravu), světlejší ohně (pomáhají jen silným).
- **Pracovní plán** (Work / For / Stress limit): každé pracoviště má dvě práce (tabulka v sekci 1; pro hrdinu Level 2). Trvání 1 týden / 2 týdny / dokud nezastavím; zastavení při zvoleném stresu (`works.stops`).
  Nasazené trinkety a vlastnosti (quirks) se *stress taken* platí i při práci (owner 2026-12-23): −25 % dělá z `+8` stresu `+6`.
- **Chata zásobuje celou výpravu** (owner 2026-12-22; jen maso nedávalo smysl, výprava sní 1–2 dávky): jídlo, obvazy, protijed a olej, každý kus do nejprázdnější
  police (`shareGoods`, `goodsKinds`); co se nevejde, se prodá jako kožešiny (`works.peltGold`). Klíče, lopaty a světlice zůstávají Supplies. Dokud na chatě někdo pracuje,
  unese výprava **víc obvazů a protijedů** (`packMax`, `works.packBonus`); jídlo ani olej ne (12 oleje dalo silné partě +30 % zlata).
- **Tábor veteránů učí jen ty, kdo zaostávají:** nikdo se tu nedostane nad podíl XP nejlepšího hrdiny (`trainRoom`, `TUNE.works.xpCap=.8`); kdo tam dojde, vrátí se domů sám.
  XP nezávisí na úrovni, stres ano. Silného hráče tak nezrychluje, pomáhá po ztrátě hrdiny.
- **Zkušenost určuje výnos a stres** (`works.yieldMult`, `works.stressMult`, `works.goods`, od Level 4 dál stejně): nováček přinese polovinu a unaví se dvakrát víc. Dělník nikdy nedosáhne stresu 100
  (plán skončí PŘED týdnem, který by překročil zvolenou hranici, nejvýš 90), neztrácí HP a kromě tábora nedostává XP.
- **Výnos se doručí sám** při každém týdnu, který posune výprava (`worksWeek()` po `G.week++`); „Turned back“ týden neposouvá. Plné skladiště plán chaty neukončí:
  doručí se, co se vejde, a zbytek se prodá jako kožešiny (zlato). Zlato z pracovišť se nepočítá do `G.stats.goldEarned`. Výnos neroste s `G.path.best`; Taverna ano (`reliefMult`), takže pozdní dělník stojí víc na udržení.
- **Úleva ve střední hře** (owner 2026-12-22: „člověk by je měl prostě chtít“): výnosy ×2, ceny beze změny. Obě pracoviště nesou v simulaci ~380g týdně
  s jídlem (~16 % příjmu), návratnost ~6–7 týdnů; tempo bossů se měřitelně nemění. Strop: nejlepší týden obou zůstává pod polovinou výpravy.
- **Týden doma** (`homeWeek`, `stayHome`): se stojícím pracovištěm nemusí nikdo pochodovat; pracoviště doručí, odpočívající se vrátí, Taverna, Opatství
  a Sanatorium mají volno, Dostavník a obchod nové zboží (`passWeek`, stejné jako po výpravě). Nikdy dvakrát po sobě (`G.homeWeek`). Tlačítko je na Embarku a na stránkách pracovišť.
- Dělník se nepočítá mezi hrdiny připravené k výpravě (`heroReady`), nesmí do Opatství ani Sanatoria a nejde propustit; do Taverny smí. Při přidělení musí zůstat čtyři připravení hrdinové.
  Pracovat může každý od Level 1, jen ne odpočívající nebo s Affliction (`workWhy`). Domů ho lze zavolat kdykoli a zdarma (Call home) a ještě ten týden může pochodovat.
- **Na mapě není vidět výnos** (žádné mince ani pytle; rozhodnutí vlastníka): zprávy jsou jen na Nástěnce a v knize pracoviště. Tlačítko „vyzvednout“ neexistuje.

## 4b. Návštěvy (vlastník 2026-12-24)

**Proč:** po návratu hráč našel ve vesnici přesně to, co si zaplatil. Návštěva přináší něco nečekaného a volbu, která něco stojí. Funguje celou kampaň, i po 30. týdnu, kdy stavitelům dojde práce.

- Od týdne `visits.from` asi každý druhý týden, nikdy dvakrát po sobě; kdo už byl, vrátí se, až se vystřídají ostatní, kteří mají důvod přijít.
- Čekají **u Notice Boardu; dokud nestojí, u ohně před bránou** (rozhodnutí vlastníka). Okno se samo neotevírá.
- Tlačítko říká přesně, co hráč dostane a co zaplatí. Bez odpovědi odejdou, nic víc se nestane.
- Zlato (ceny i odměny) roste s cestou jako v Taverně (`TUNE.reliefScale`). Čísla: `visits.who.<jméno v závorce>` (třeba `visits.who.dice`), pravidla: `js/village-visit.js`.

| Kdo (kdy přijde) | Buď | Nebo |
|---|---|---|
| **Master carpenter** (`carpenter`; je co stavět) | za zlato: příští (nebo rozdělaná) stavba stojí hned, stavitelé jsou volní | příští stavba levnější; po zrušení stavby se sleva vrátí |
| **Monk** (`monk`; aspoň 2 hrdinové mají stres, který má smysl brát) | všem úleva, ale týden nejde začít placená stavba (nejde, když už se staví) | totéž za ♟, staví se dál |
| **Storekeeper** po krádeži (`thief`; půlka skladu stojí za řeč, někoho lze postrádat) | hrdina odpočívá do příštího týdne; všechno se vrátí a k tomu ◆ | půlka každé zásoby (dolů) je pryč |
| **Family on the run** (`family`; volné místo v rosteru) | za jídlo: po pár týdnech přijde zdarma hrdina o úroveň pod nejlepším, s dobrými vlastnostmi, bez stresu; při plném rosteru počká | zaplatí zlatem |
| **Merchant** (`merchant`; aspoň 2 ◆ nebo 2 ♟) | ◆ za ♟ nebo naopak, 1 : 1 | trinket, který nikdo nenosí, za jeden z jeho |
| **Dice player** (`dice`; stojí Tavern) | sázka: vyhraje víc, než vsadil, nebo nic | všem úleva za zlato |
| **Old soldier** (`soldier`; stojí Blacksmith) | jeden hrdina dostane XP a stres (ne přes bod zlomu) | zbraně a zbroj ten týden levnější |
| **Widow** (`widow`; nedávno padl hrdina) | za zlato: všem úleva a ♟ | všem trochu stresu (nikdy ne k bodu zlomu), další nováček dostane zbraň padlého |

### Návštěvy s důvodem (vlastník 2026-12-30: kombinace)

Osm návštěv výše se dál střídá a důvod nepotřebuje. K nim chodí návštěvy, které přivedlo něco, co se v kampani stalo; mají přednost před tím, kdo je na řadě (`js/village-visit-cause.js`).
Death a Quartermaster přijdou vždy hned, i dva týdny po sobě (`sure`); ostatní drží pravidlo „nikdy dvakrát po sobě“ (`cause`).

| Kdo (proč přijde) | Buď | Nebo | Proti zneužití |
|---|---|---|---|
| **Death** (`death`; padl 1 nebo 2 hrdinové, aspoň jeden od Level 4) | padlý se vrátí i s výbavou (padli-li dva takoví, hráč vybere kdo) za **jednu cenu, kterou určí Death**: půlka zlata (nejméně `TUNE.visits.who.death.gold=5000`), nejvylepšenější dům i s listinou a vylepšeními, nebo jiný hrdina nadobro | mrtví odpočívají, všem úleva | cenu losuje Death při příchodu z toho, co vesnice má, a už se nemění (zbourat dům předem nepomůže); hrdina jen o málo pod padlým (`under`), nikdy nováček; nikdy Stagecoach; každý se vrátí jen jednou, se stresem, novou špatnou vlastností a týdnem odpočinku; propuštění nikoho nepřivolají |
| **Quartermaster** (`quarter`; jen týden po výpravě, kde padli aspoň `TUNE.visits.who.quarter.fell=3` hrdinové) | na několik týdnů levnější: zbraně, zbroj a výcvik do průměrného +N padlých; najímání, Tavern, Abbey, Sanitarium a zásoby | hned a zdarma náhradníci (kolik se jich vejde): třídy nejlepších padlých, každý o úroveň níž a výbava o stupeň níž | počítají se jen hroby, ne propuštění; padlí bez výbavy nestačí |
| **Pilgrims** (`pilgrims`; první vítězství nad bossem) | ◆ a ♟ | hostina za zlato: všem úleva | jednou za bosse |
| **Deserter** (`deserter`; úkol se nedokončil) | za zlato: hrdina, který tam byl, dostane XP a stres jako u starého vojáka | všem úleva | jednou za úkol |
| **Hunter** (`hunter`; několik výprav po cestě bez nového tábora) | sázka: nový tábor včas a nikdo nepadne = trinket a ◆ | trochu jídla a obvazů | platí se předem, počítá se jen nový tábor, znovu až po delší době (`wait`) |
| **Tax collector** (`tax`; víc než `TUNE.visits.who.tax.from=15000` zlata) | pětina zlata, dlouho klid | odmítnout: všem stres, vrátí se mnohem dřív | bez odpovědi = odmítnutí |

**Quartermaster** (vlastník 2026-12-30: pomoc po katastrofě má mít tvář a volbu) nemá svou řadu: přijde vždy (`sure`), i dva týdny po sobě, a nikdy jindy. Počítají se jen skuteční padlí (hroby); propuštění hrdinové ne. Padlí bez výbavy ho nepřivolají,
takže obětovat nováčky se nevyplatí. Jeho sleva a sleva starého vojáka se nesčítají, platí ta lepší.

**Jedna starost, jeden návštěvník** (vlastník 2026-12-30): jeden nebo dva padlí = Death, tři a víc = Quartermaster. Heir (dědic za 500g) byl zrušen. Ceny Death vybral vlastník: peníze, dům, hrdina; svíčka (návrat na 10 týdnů) a „poslední svého druhu“ se nepoužijí.
**Stres na výpravě** `TUNE.stress.roadMult=1.3` (vlastník 2026-12-30: ať je přirozené hrdiny střídat): násobí všechen stres z výpravy; čísla na obrazovce ho už obsahují (`stressRoad`). Práce, návštěvy a ceny úlevy se nemění.

**Krádež se stane hned při příchodu** (proto o ní mluví správce skladu, ne zloděj): zabalit zásoby na výpravu před odpovědí tak ničemu nepomůže.

Vliv na kampaň je v mezích náhody (`docs/BALANCE-DATA.md`, 2026-12-24).

## 5. Zásoby, trinkety a pozdní ekonomika

### 5.1 Skladiště a stropy (`PROVISIONS` v `js/data.js`, `TUNE.shop`) — změna 2026-12-17
Zásoby se **kupují v domě `Supplies`** do skladiště `G.store` a na Embarku se z něj jen **balí**. Nevyužité zásoby se po návratu vracejí do skladiště.

Ceny a stropy: tabulka v sekci 1. Proč jsou takové:
- **Rations:** 1 příděl = 1 jídlo (večeře v táboře, hlad v lokaci). Dřív 4 kusy za jídlo.
- **Lantern Oil:** od 2026-12-22 skutečný zdroj: olej jde použít kdekoli, oheň v táboře rozsvítí jen na Tlumené, tma skrývá rozcestníky, dveře a úmysly (`docs/DESIGN-ROAD.md`, „The light is knowledge“). Cena i strop zůstávají (owner 2026-12-22).
- **Skeleton Key:** v balíku míň než lopat, protože klíčových kurií je méně.
- **Signal Flare:** jen jedna, protože výpravu ukončí a druhá se nedá použít; jen Cesta.

- **Skladiště:** `G.store` (uložené), limit `storeCap(k)` = strop balíku × `shop.storeMult`. Nová kampaň začíná **prázdná**. Staré savy dostanou prázdné skladiště; nesené `food` probíhající výpravy se převede na příděly (`ceil(food / 4)`).
- **Nákup (stránka Supplies):** `+1`, `Fill` (do limitu skladiště, kolik zlato dovolí) a **„Restock the usual pack“** = doplnění na obvyklý balík `TUNE.shop.restock` v tomto pořadí, dokud stačí zlato (na startu se světlice nevejde).
- **Embark (krok `4 · Pack`):** balík se předvyplní **plný** (`max` každé položky, kolik skladiště má; světlice jen na Cestu). Tlačítka *All that fits* a *Suggested* (upozornění na málo zásob se měří proti `suggestedProv`, ne proti `max`) (`suggestedProv` = `TUNE.shop.restock`, na Cestu i na questy stejně, na quest bez světlice; owner 2026-12-26, dřív chtěly questy víc). Žádná cena ani kontrola zlata. Prázdné skladiště: výzva s tlačítkem do Supplies, vyrazit lze i bez balíku. Odjezdem balík opouští skladiště.
- **Návrat:** úspěch, ústup, Ride Home i světlice vrátí nevyužitý balík do skladiště (nad limit se neukládá) a shrnutí ukáže *„Returned to the Supplies house: …“* a co se nevešlo (*„No room left for: …“*). **Wipe balík ztratí** spolu s ostatní kořistí (`forfeitSpoils`); skladiště doma se nikdy nedotkne.
- **Boj:** příděly se v boji nepoužívají (jsou to jídla: v Panství kdykoli mimo boj, na Cestě v táboře). V nabídce předmětů v boji zůstávají obvazy, protijed a olej.
- **Upozornění:** Nástěnka ukáže *„The Supplies house is nearly out of …“*, když ve skladišti zbývá méně než `TUNE.shop.low`.

### 5.2 Ceny podle nejdále dosaženého tábora (`provPrice`, `TUNE.supplyScale`)
- Cena roste o `supplyScale.perCamp` základu za camp až po `TUNE.supplyScale.cap=1.5`. Stejný princip jako Taverna a Opatství.
- **Péče ve vesnici (Taverna, Opatství, Sanitarium)** se od 2026-12 násobí `reliefMult()` (`reliefScale.perCamp`, strop `TUNE.reliefScale.cap=2`; po slevách z upgradů a minimu), aby pozdní zlato mělo kam jít.
- Nahrazuje dřívější škálování podle startovního tábora (`1 + 0.10 × startCamp`) a tieru mise Panství; při nákupu ve vesnici ještě není cíl známý.
- Pojistka po wipe: nižší sazba (5 % místo 10 %), strop a skladiště, o které wipe nepřijde. Stránka Supplies při násobiteli `> 1` ukáže *„Road freight from camp N: ×1.3 prices“*.

### 5.3 Vzácné trinkety (owner 2026-12-22)
- Padají málo: truhla `expedition.treasureTrinketChance`, boj `expedition.victoryTrinketChance`, pár kurií; v Zásobách za `shop.trinketPrice`.
- Když už není co najít, výsledek `trinket` vyplatí běžnou hromádku zlata. Unikátní trinkety dávají jen bossové.
- **Záměr:** trinket je událost a obchod má smysl. Parta jich unese 8 (dva na hrdinu) a má je kolem týdne 20. Dřív (truhla 20 %, boj 6 %, 450g) jich hráč měl 9 už v týdnu 10.

### 5.4 Zpomalení pozdní inflace kořisti (`TUNE.exterior.scale`)
- Zlato z bojů a nálezů roste za camp pomaleji než nepřátelé (`exterior.scale.lootPerCamp`, dřív 0.13). Možnost `0.05` pro pozdní zlato je změřená, ale nezapnutá: `docs/BALANCE-DATA.md`.
- Za campem `exterior.scale.knee` se zpomalí stejně jako HP a poškození nepřátel (`exterior.scale.kneeRate`).
- Příjem ze Cesty tak roste zhruba v kroku s cenami zásob a služeb i daleko nahoře.

### 5.5 Měny: odkud jsou
- Dědictví za kroky na Cestě (`exteriorDepthBonus`): 1◆ od 5 kroků, 1♟ od 8, +1 za každých 6 dalších, strop 2+2.
- Za výhru někdy (`expedition.victoryHeirloomChance`, v lokacích × `locations.heirloomMult`), z truhly často (`expedition.treasureHeirloomChance`), ze skrýše a za Hard nepřátele jistě (`exterior.paths.stashHeirlooms`, `exterior.paths.hardHeirlooms`).
- Zlato platí camp (5a) a výhra; nález na cestě jen část (`exterior.findGoldMult`).

### 5.6 Lokace: škálování Zámku, první dokončení, Nástěnka (2026-12-19)
- Mise každé lokace mají obtížnost **jejího vlastního campu** + offset (`locations.offset`) a s nejlepším campem hráče nerostou (`TUNE.locations.share=0`, owner 2026-12-21).
  Všechny questy, jejich síla a odměny: tabulka v `docs/DESIGN-LOCATIONS.md`. Hlubší lokace platí víc, zlato z místností v lokaci se násobí (`locations.roomLoot`) a Cesta vydělává míň: lokace jsou nebezpečnější i výdělečnější než Cesta. Boss bere jen část růstu odměny (`locations.bossShare`), aby odveta nepřebila běžné mise; síla bossů: `docs/DESIGN-LOCATIONS.md`.
  Na obrazovce výpravy je vidět odměna, Fit (jak těžké to je pro zvolenou partu) a doporučená úroveň.
- První dokončení každé mise dá jednou erby (`quests.firstClear`), záchrana navíc nového hrdinu, boss unikátní trinket. Opakování platí zlato; dvě největší mise navíc po jednom ◆ nebo ♟ (`quests.repeatClear`).
- **Učení od veteránů** (owner 2026-12-22): hrdina hodně pod nejlepším v rosteru (`quests.catchUpGap`) dostane XP navíc (`quests.catchUpXp`) z každé výpravy, na které
  nějaké XP získal, na Cestě i v lokaci stejně. Totéž (nesčítá se) dostane po dokončené misi hrdina pod doporučenou úrovní; varování před výpravou je jen rada, nikdy zámek.
- Zámecké mise se berou bez Nástěnky (brána byla odstraněna); Nástěnka je jen rady, oznámení a seznam potřeb vesnice.
  Šest záchran, každá osvobodí jednoho hrdinu a jen jednou: tři malé věznice a po jedné misi v Zámku, Dole a na Vrcholu. Hrdinu do té doby dostavník nevozí (`classAvailable`). Podrobnosti: `docs/DESIGN-LOCATIONS.md`.

---

### 5a. Odměna podle campu, výprava má konec (vlastník 2026-12-23)
Zlato určuje jen číslo campu, pro každou partu stejně: příchod do campu N dá `exterior.campPay` + `exterior.campPayStep` × N, boje a nálezy
rostou o `exterior.scale.lootPerCamp` za camp. Výprava má nejvýš `TUNE.exterior.runCamps=5` campů od startu, pak povoz jede domů. Nahradilo to násobení zlata podle party (`fitPay`,
2026-12-21), zlato za krok, bonus +10 % za camp v řadě, poloviční výplatu světlice a násobek zlata z bojů (1,7): dohromady je nešlo hráči ukázat.
**Proč strop:** týden stojí stejně za krátkou i dlouhou výpravu. Bez stropu a bez násobení podle party vydělala L6 g6 od vesnice 9 600g a z campu 10 7 700g.
Se stropem platí dokončená výprava z vyššího campu víc (týdny 11–20: ø 5 900g proti 3 800g od vesnice). Měření: `docs/BALANCE-DATA.md`.
XP podle obtížnosti zůstává (`fightLesson`): snadný boj partu skoro nic nenaučí.

### 5b. Zkušenější rekruti podle Dostavníku (2026-12-21)
Každý upgrade Dostavníku pouští zkušenější příchozí (`arrivalLevel`, `shop.recruitMaxLevel`, počítáno od 0),
nikdy nad nejlepšího hrdinu rosteru − 1; polovina přijde o level níž. Bez upgradu jako dřív (Level 2 jen po 4 misích, 40 %).
Cena zůstává `recruitPerLevel` × level. Účel: smrt hrdiny nevrací partu na Level 1 (spirála smrti).

**Sedadlo dobrovolníka (vlastník 2026-12-22):** Dostavník má `3 + upgrade` míst a poslední je vždy Level 1 zdarma; upgrady zlepšují jen ta ostatní.
Dokud jsou připravení méně než 4 hrdinové, po najmutí hned přijede další dobrovolník (`seatVolunteer`, `js/state.js`); se čtyřmi připravenými až s novým týdnem.
Partu čtyř tak jde sestavit vždy, i s 0 zlata po úplném wipe (dřív mohli po upgradu Dostavníku všichni příchozí stát zlato a kampaň skončila ve slepé uličce).

### 5c. Boj vs. vyhýbání se boji (vlastník 2026-12-21)
**Od 2026-12-25 platí nová cesta** (`docs/DESIGN-ROAD.md`, „The stretch“): cenou za vyhýbání je délka cesty a spálené světlo. Počet bojů na úsek určuje `TUNE.exterior.paths`, dědictví ze skrýší `stashHeirlooms`.
Předtím Cesta platila za vzdálenost, takže kdo se boji vyhýbal, došel dál a vydělal 2–3× víc. Z té změny dál platí:
- **Nálezy = dědictví a cetky, boje = zlato:** nález platí jen část hodu (`exterior.findGoldMult`, dřív 1,1), výhra celý (násobek 1,7 zrušen 2026-12-23, viz 5a);
  dědictví za výhru je vzácnější než dřív (`expedition.victoryHeirloomChance`, bylo .2; trinkety: 5.3).
- **XP hlavně z bojů:** `expedition.xpPerWin` × `fightLesson`; za návrat s výsledkem málo (`expedition.xpWin`, bylo 3).
Boj = zlato a XP, opatrnost = vzdálenost. Měření: `docs/BALANCE-DATA.md`.

## 6. Průběh kampaně a pojistka proti spirále smrti

Orientační průběh; skutečné tempo (medián a rozptyl): `docs/BALANCE-DATA.md`.

1. **Týden 1:** Prázdná vesnice. Hráč zdarma postaví `Stagecoach` a `Supplies`, nakoupí zásoby (*Restock*; na světlici už nevyjde) a vyrazí na Cestu.
2. **Po 1. výpravě:** Postaví `Tavern` a srazí stres tahounům, nebo postaví `Graveyard`.
3. **Další týdny:** `Blacksmith` a `Guild Hall` — teprve teď jde vylepšovat zbraně, zbroj a trénink. První upgrady budov za ◆ a ♟.
4. **Do týdne asi 8:** `Abbey` pro hluboký klid a `Sanitarium` pro léčbu cenných veteránů. Do té doby se vysoký stres řeší rotací hrdinů a Tavernou.
5. **Potom (Steward & hluboká Cesta):** První kupované trinkety a směna přebytečného zlata za ◆ a ♟, zatímco dražší zásoby a péče (5.2) udržují hodnotu zlata.
6. **Pojistka proti bankrotu po wipe:** Základní nákup je levný a vyrazit lze úplně bez zásob. Ceny se po wipe nezlevňují (rostou s `G.path.best`). Nábor je zdarma, jen musí stát Dostavník.
