# Finální specifikace ekonomiky, stavby vesnice a zásob — *The Hollow Estate*

Tento dokument drží **platná pravidla a rozhodnutí vlastníka** o ekonomice: prázdná startovní vesnice, stavba za zlato, role všech 10 domů, úleva stresu, trinkety a zásoby (*Provisions*). Všechno je ve hře. Čísla žijí v kódu
(`js/data-tuning.js`, `UPGRADES` v `js/hub-town.js`, `PROVISIONS` v `js/data.js`): když se liší, platí kód a tady je potřeba oprava. **Co hra skutečně dělá (příjmy, tempo, ztráty), je změřené v `docs/BALANCE-DATA.md`.** Kontrola proti kódu: 2026-12-30.

Stres má rozsah **0–200**: při **100** přichází zlom (22 % Ctnost → stres 45, jinak Affliction), při **200** infarkt (0 HP, Death's Door, stres 170). Zkratka **g/bod** = zlato za 1 odebraný bod stresu.

---

## 1. Příjem

Naměřené příjmy a útraty po týdnech: `docs/BALANCE-DATA.md`, „Zlato po týdnech“. (Původní popis stavu před přestavbou ekonomiky je v historii gitu.)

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

Nové domy se do vesnice nepřidávají (pracoviště u cesty, sekce 4a, stojí mimo stavební mřížku). Jediná výjimka vlastníka je **Archive** (2026-12-27). Každý z 10 domů má čistou, nepřekrývající se roli. Celková cena placených staveb je **`3,450g`** (včetně Notice Boardu a Archivu, každý za `150g`).

| Pořadí / Fáze | Budova (`id`) | Cena stavby | Funkce budovy | Upgrady (`UPGRADES`) |
|---|---|---:|---|---|
| **Start (zdarma)** | **Stagecoach** (`coach`) | **0g** | Nábor hrdinů (3/týden), kapacita 10; **bez něj žádní rekruti** | `3◆+1♟`, `6◆+3♟`, `21◆+9♟` (+2 kapacita, +1 rekrut) |
| **Start (zdarma)** | **Supplies** (`shop`) | **0g** | Skladiště zásob (nákup, balí se na Embarku) + **2 rotující Trinkety za `700g`** + **směna `170g → ◆/♟`** | Žádné |
| **1. vlna** | **Graveyard** (`graveyard`) | **150g** | Kronika padlých + noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** | Žádné |
| **1. vlna** | **Notice Board** (`board`) | **150g** | Rady vypravěče, estate questy a seznam toho, co vesnice ještě potřebuje; **nic nezamyká** (questy a mise se odemykají i bez něj) | Žádné |
| **1. vlna** | **Archive** (`archive`) | **150g** | Písař prodává čtení: **kroniku** po týdnech a **poznámky o nepřátelích**, které už parta potkala. **Do hry nic nedává** (viz níže) | Žádné |
| **1. vlna** | **Tavern** (`tavern`) | **300g** | Vlastní stránka: **malá levná úleva `−25` bez vyřazení**, max 1×/týden/hrdina | `3◆`, `6◆`, `21◆` (+1 slot, −10g) |
| **1. vlna** | **Blacksmith** (`smith`) | **500g** | **Odemyká** vylepšení zbraně a zbroje (do +2; +3 až +7 přes upgrady) + seznam hrdinů v modalu | `4◆`, `8◆`, `13◆`, `26◆`, `43◆` (max úroveň výbavy 3–7) |
| **2. vlna** | **Guild Hall** (`guild`) | **600g** | **Odemyká** trénink dovedností (do +2; +3 až +7 přes upgrady) + seznam hrdinů v modalu | `4♟`, `9♟`, `13♟`, `26♟`, `41♟` (max úroveň tréninku 3–7) |
| **2. vlna** | **Abbey** (`abbey`) | **750g** | Vlastní stránka: **hluboký klid `−100`**, hrdina **vynechá 1 výpravu** | `3♟`, `6♟`, `22♟` (+1 slot, −30g) |
| **3. vlna** | **Sanitarium** (`sanitarium`) | **850g** | Vlastní stránka: léčba Afflictions a **vybraného** negativního quirku, `1 + lvl` lůžek | `1◆+1♟`, `3◆+3♟`, `22◆+22♟` (+1 lůžko, sleva) |

**Poslední úrovně jsou drahé schválně** (owner 2026-12-22): domy stojí asi v týdnu 8 (do 2026-12-24 v týdnu 4–5, viz „Stavba trvá týden“ v sekci 3), ale vše hotové je až v poslední čtvrtině kampaně
(sim 2026-12-30: medián týden 45–56, u slabšího hráče 70); Město (`TUNE.growth.stages`) přijde až s 18 úrovněmi (Lv 3 všude), asi v týdnu 45.

### Přesná mechanická pravidla jednotlivých budov

0. **Přelosování rekrutů stojí zlato:** `shuffleCoach()` (stránka Dostavníku) zahodí tohle týdenní příchozí a vylosuje nové; cena `100g × (počet shuffle tento týden + 1)`, s novým týdnem zpět na `100g` (`TUNE.shop.shuffleStep`). Propuštění hrdiny stojí `50g × (úroveň + 1)` (`TUNE.shop.dismissPerLevel`, `dismissCost`).
0. **Nábor veteránů a výbava podle úrovně hrdiny:** příchozí Level 1 je zdarma (po wipe se vždy dá obnovit), vyšší úroveň stojí `100g × úroveň` (`TUNE.shop.recruitPerLevel`, `recruitCost`). Upgrad výbavy stojí `225 + 225 × již koupená úroveň`, krát podíl podle úrovně hrdiny `[0.6, 0.75, 0.9, 1]` (`TUNE.shop.gearLevelMult`, `heroUpCost`), zaokrouhleno na 5g.
0. **Týden prochází jen výpravě s bojem nebo kořistí:** návrat bez jediného boje (vyhraného, prohraného či uprchlého, `EXP.fought`) a bez zlata, ◆, ♟ či trofeje je „Turned back“ (`tripWasIdle`): týden se neposune, Dostavník, obchod i lůžka se nepřelosují a utracená vývěsní cedule se vrací (`EXP.keptMap`).
0. **Strop výbavy 7** (owner 2026-12-22, `TUNE.shop.gearCap`): zbraň, zbroj i dovednost končí na 7, Blacksmith a Guild Hall na Lv 5; ceny výbavy beze změny. Ceny upgradů: `4, 8, 13, 26, 43 ◆` (Guild `4, 9, 13, 26, 41 ♟`, `openCost`); limit vylepšení hrdinů je `2 + úroveň domu`. Ostatní domy končí na Lv 3.
0. **Skill trénink** (`+10 %` na úroveň, `TUNE.combat.skillPct`) zvyšuje přímé poškození i poškození bleed a blight; léčení o `+5 %` (`skillHealPct`: dřív hra psala 10 % a dávala polovinu).

0. **Pojistka proti zablokování party (Abbey, Sanitarium):** hrdina smí jít odpočívat (`resting`) jen tehdy, když po tom zůstane aspoň 4 připravených hrdinů — počítají se i volná místa v rosteru, dokud stojí Dostavník, protože dobrovolník (5b) přijede vždy (`restLeavesShort`, `js/hub-town.js`). Jinak je tlačítko vypnuté s důvodem „Needs four ready heroes to march“. Tavern nic nezamyká (hrdina zůstává připravený).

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

- **`Archive` (`archive`) — `150g` (rozhodnutí vlastníka 2026-12-27):**
   - Zapisuje se **od prvního týdne, i když dům nestojí**; dům záznamy jen zpřístupní. Starý save začíná s prázdnou kronikou.
   - **Každý týden je zvláštní stránka a platí se jednou.** Minulý týden stojí `30g`, za každý týden zpátky je to o `10g` víc (`TUNE.archive.page`, `pageStep`), takže nepřečtená stránka týden co týden zdražuje. Běžící týden se neprodává.
   - **Poznámky o nepříteli** se platí jednou: běžný `150g`, velký `300g`, boss `500g`. Jsou **jen ke čtení**, v souboji nic nemění. Nepřítel, kterého nikdo nepotkal, v seznamu není.
   - Vedle návštěv a pozdních vylepšení je to další dobrovolné utrácení pro pozdní hru; na sílu party nemá vliv.

2. **`Graveyard` (`graveyard`) — `150g`:**
   - Dokud nestojí, noví rekruti z `newHero()` mají stres `RI(0, 15)` a 45% šanci na negativní quirk.
   - Jakmile stojí, noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** (kladný quirk se losuje dál, 60 %).
   - Netýká se startovních hrdinů (ti mají stres 0 vždy).

3. **`Tavern` (`tavern`) vs. `Abbey` (`abbey`):**
   - Každá má **vlastní stránku** (oddělený `tab`); nepostavená budova stránku nemá.
   - Obě ceny rostou s nejlepším kempem (`G.path.best`, +5 % základu za kemp) a klesají s upgradem budovy; nikdy nejdou pod `min`.
   - **Tavern — malá úleva za málo peněz, bez pauzy:**
     - Účinek: **`−25` stresu okamžitě**, **NEVYŘADÍ hrdinu** (`h.resting` zůstává `false`).
     - Cena: `base 60`, `perLevel 12` (× úroveň hrdiny 0–5; do 2026-12-21 `20` × 0–3), `discount 10`, `min 30` → Lv 1 **`60g` (`2.4g/bod`)**, Lv 4 `96g`, Lv 6 `120g`. To jsou ceny u campu 0, násobí se `reliefMult()` (5.2).
     - Omezení: `2 + G.upgrades.tavern` slotů za týden **a max 1 návštěva za týden na hrdinu** (`h.tavernUsed`, reset po návratu z výpravy). Hrdina musí mít stres ≥ 15 (stávající pravidlo).
   - **Abbey — hluboká úleva, hrdina vynechá výpravu:**
     - Účinek: **`−100` stresu** (hrdinu ze zlomu vrátí na 0), **vyřadí hrdinu na příští výpravu** (`h.resting = true`).
     - Cena: `base 220`, `perLevel 48` (× úroveň hrdiny 0–5; do 2026-12-21 `80` × 0–3), `discount 30`, `min 110` → Lv 1 **`220g` (`2.2g/bod`)**, Lv 4 `364g`, Lv 6 `460g`. I ta se násobí `reliefMult()`. Celkově výrazně dražší než Taverna, za bod o něco levnější, protože hrdina vynechá výpravu.
     - Omezení: `2 + G.upgrades.abbey` slotů za týden, stres ≥ 15.
   - **Kombinace:** Jeden hrdina smí v jednom týdnu nejdřív do Taverny a pak do Opatství (`280g` za `−125`). Opačně to nejde, protože odpočívající hrdina už další služby nevidí.

4. **`Blacksmith` (`smith`) & `Guild Hall` (`guild`) — skutečné odemčení:**
   - **Zámek v detailu hrdiny (`heroDetail`):** Řádky *Weapon* a *Armour* jsou aktivní jen se stojící Kovárnou, řádek *Skill training* jen se stojícím Cechem. Jinak je tlačítko zamčené s textem *„Postav Kovárnu (500g)“* / *„Postav Cech (600g)“*. Platí pro všechny cesty do detailu hrdiny (Roster i klepnutí na hrdinu ve vesnici).
   - **Stránka budovy:** Kromě karty upgradu budovy ukáže seznam hrdinů s tlačítky vylepšení (cena `heroUpCost`, limit `heroUpMax` = `2 +` úroveň domu, nejvýš 7).
   - **Zbourání:** Dosažené úrovně hrdinům zůstanou, další vylepšení jsou zamčená, dokud budova znovu nestojí.
   - **Upgrady nepostavených budov:** Řádek checklistu *„You can afford an upgrade“* a štítek `N ready` na domě počítají jen upgrady **stojících** budov.

5. **`Sanitarium` (`sanitarium`) — klinika (`850g`):**
   - Má **vlastní stránku** oddělenou od Taverny a Opatství.
   - **Kapacita:** **`1 + G.upgrades.sanitarium`** lůžek za týden (`G.reliefUsed.sanitarium`, sdílený čítač pro Afflictions i quirky; obojí nastavuje `h.resting = true`).
   - **Léčba Affliction:**
     - Cena: **`220 + 36 × hero.level − 25 × G.upgrades.sanitarium`**, min `80g`, × `reliefMult()` (Level 1 `220g`, Level 6 `400g`).
     - Efekt: odstraní `h.affliction` a sníží stres na max **`60`** (dříve 40). Zbytek stresu je práce pro Opatství.
   - **Odstranění negativního quirku:**
     - Cena: **`140 + 30 × hero.level − 20 × G.upgrades.sanitarium`**, min `50g`, × `reliefMult()` (Level 1 `140g`, Level 6 `290g`).
     - UI nabídne tlačítko pro **každý konkrétní negativní quirk** hrdiny (`treatQuirk(id, quirk)`).
   - **Upgrady:** `assets/place-sanitarium.webp`; ceny viz tabulka v sekci 4.

---

## 4a. Pracoviště za vesnicí (Lovecká chata, Zlatý důl a Tábor veteránů)

Pravidla a rozhodnutí vlastníka jsou tady, mapa v `docs/VILLAGE.md` (Worksites), pravidla v kódu `js/hub-works.js`. Čísla jsou na jednom místě, v `TUNE.works` (`js/data-tuning.js`); tabulku výnosů a
zastavení, srovnání s příjmem z výpravy a cenu Taverny pro dělníka vypíše `npm run balance -- --works`.

- **Stavba z menu Build, jen za zlato (změna 2026-12-21).** Za vesnicí, kousek od Road Gate, jsou v lese dvě čtvercové parcely 2×2 (sever a jih od cesty), jediná místa, kde se dá postavit; hráč si vybere, kam.
  Žádný camp se nevyžaduje: **Lovecká chata `1000g`**, **Tábor veteránů `1200g`**, **Zlatý důl `1500g`**, vše od začátku hry, ale cena z nich dělá **střední hru** (všech 8 placených domů stojí dohromady `3450g`, výprava vynese `850–1800g`). Stavba trvá týden ve společné frontě s domy (sekce 3, 2026-12-24). Les se vykácí kolem budovy, až když se začne stavět (cena to obsahuje); přesun na druhou volnou parcelu je zdarma. **Bez listiny:** po zbourání a novém postavení se platí plná cena (parcela zůstane vymýcená).
- **Dvě parcely, tři pracoviště** (owner 2026-12-22): hráč si vybírá dvě ze tří: důl dává zlato, chata zásoby, tábor zkušené hrdiny. Výměna = zbourat a zaplatit
  nové. Zamítnuté varianty třetí stavby (měřeno): dvůr na ◆/♟ (vesnice hotová moc brzy), hlídka na cestě (−0,4 boje na výpravu), světlejší ohně (pomáhají jen silným).
- **Pracovní plán** (Work / For / Stress limit): důl *Work the seam* `240g` + stres `8`, *Dig deep* `360g` + stres `16`; chata *Provision the road* `8` zásob + stres `8`,
  *Trap for pelts* `160g` + stres `8`; tábor *Drill* `+2 XP` + stres `8`, *Hard drill* `+3 XP` + stres `16` (čísla pro hrdinu Level 2). Trvání 1 týden / 2 týdny / dokud nezastavím; zastavení při stresu 40 / 60 / 90.
  Nasazené trinkety a vlastnosti (quirks) se *stress taken* platí i při práci (owner 2026-12-23): −25 % dělá z `+8` stresu `+6`.
- **Chata zásobuje celou výpravu** (owner 2026-12-22; jen maso nedávalo smysl, výprava sní 1–2 dávky): jídlo, obvazy, protijed a olej, každý kus do nejprázdnější
  police (`shareGoods`, `goodsKinds`); co se nevejde, je za `20g` jako kožešiny. Klíče, lopaty a světlice zůstávají Supplies. Dokud na chatě někdo pracuje,
  unese výprava **6 obvazů a 6 protijedů** místo 4 (`packMax`, `packBonus`); jídlo ani olej ne (12 oleje dalo silné partě +30 % zlata).
- **Tábor veteránů učí jen ty, kdo zaostávají:** nikdo se tu nedostane nad `80 %` XP nejlepšího hrdiny (`trainRoom`, `xpCap`); kdo tam dojde, vrátí se domů sám.
  XP nezávisí na úrovni, stres ano. Silného hráče tak nezrychluje, pomáhá po ztrátě hrdiny.
- **Zkušenost určuje výnos a stres** (hrdina Level 1 až 4): výnos ×0,5 / ×1 / ×1,25 / ×1,5, stres ×2 / ×1 / ×0,75 / ×0,5, zásoby 4 / 8 / 10 / 12. Dělník nikdy nedosáhne stresu 100
  (plán skončí PŘED týdnem, který by překročil zvolenou hranici, nejvýš 90), neztrácí HP a kromě tábora nedostává XP.
- **Výnos se doručí sám** při každém týdnu, který posune výprava (`worksWeek()` po `G.week++`); „Turned back“ týden neposouvá. Plné skladiště plán chaty neukončí:
  doručí se, co se vejde, a zbytek se prodá jako kožešiny (zlato). Zlato z pracovišť se nepočítá do `G.stats.goldEarned`. Výnos neroste s `G.path.best`; Taverna ano (`reliefMult`), takže pozdní dělník stojí víc na udržení.
- **Úleva ve střední hře** (owner 2026-12-22: „člověk by je měl prostě chtít“): výnosy ×2, ceny beze změny. Obě pracoviště nesou v simulaci ~380g týdně
  s jídlem (~16 % příjmu), návratnost ~6–7 týdnů; tempo bossů se měřitelně nemění. Strop: nejlepší týden obou (`780g`) zůstává pod polovinou výpravy.
- **Týden doma** (`homeWeek`, `stayHome`): se stojícím pracovištěm nemusí nikdo pochodovat; pracoviště doručí, odpočívající se vrátí, Taverna, Opatství
  a Sanatorium mají volno, Dostavník a obchod nové zboží (`passWeek`, stejné jako po výpravě). Nikdy dvakrát po sobě (`G.homeWeek`). Tlačítko je na Embarku a na stránkách pracovišť.
- Dělník se nepočítá mezi hrdiny připravené k výpravě (`heroReady`), nesmí do Opatství ani Sanatoria a nejde propustit; do Taverny smí. Při přidělení musí zůstat čtyři připravení hrdinové.
  Pracovat může každý od Level 1, jen ne odpočívající nebo s Affliction (`workWhy`). Domů ho lze zavolat kdykoli a zdarma (Call home) a ještě ten týden může pochodovat.
- **Na mapě není vidět výnos** (žádné mince ani pytle; rozhodnutí vlastníka): zprávy jsou jen na Nástěnce a v knize pracoviště. Tlačítko „vyzvednout“ neexistuje.

## 4b. Návštěvy (vlastník 2026-12-24)

**Proč:** po návratu hráč našel ve vesnici přesně to, co si zaplatil. Návštěva přináší něco nečekaného a volbu, která něco stojí. Funguje celou kampaň, i po 30. týdnu, kdy stavitelům dojde práce.

- Od 3. týdne asi každý druhý týden, nikdy dvakrát po sobě; kdo už byl, vrátí se, až se vystřídají ostatní, kteří mají důvod přijít.
- Čekají **u Notice Boardu; dokud nestojí, u ohně před bránou** (rozhodnutí vlastníka). Okno se samo neotevírá.
- Tlačítko říká přesně, co hráč dostane a co zaplatí. Bez odpovědi odejdou, nic víc se nestane.
- Zlato (ceny i odměny) roste s cestou jako v Taverně (`TUNE.reliefScale`). Čísla: `TUNE.visits`, pravidla: `js/village-visit.js`.

| Kdo (kdy přijde) | Buď | Nebo |
|---|---|---|
| **Master carpenter** (je co stavět) | `300g`: příští (nebo rozdělaná) stavba stojí hned, stavitelé jsou volní | příští stavba o 25 % levnější; po zrušení stavby se sleva vrátí |
| **Monk** (aspoň 2 hrdinové mají 20+ stresu) | všem −20 stresu, ale týden nejde začít placená stavba (nejde, když už se staví) | totéž za 2 ♟, staví se dál |
| **Storekeeper** po krádeži (půlka skladu jsou aspoň 4 kusy, někoho lze postrádat) | hrdina odpočívá do příštího týdne; všechno se vrátí a k tomu 2 ◆ | půlka každé zásoby (dolů) je pryč |
| **Family on the run** (volné místo v rosteru) | 4 jídla: za 3 týdny přijde zdarma hrdina o úroveň pod nejlepším, 2 dobré vlastnosti, bez stresu; při plném rosteru počká | zaplatí `150g` |
| **Merchant** (aspoň 2 ◆ nebo 2 ♟) | ◆ za ♟ nebo naopak, 1 : 1, po 2, 4 nebo 6 | trinket, který nikdo nenosí, za jeden ze dvou jeho |
| **Dice player** (stojí Tavern) | sázka `200g`, 50 %: zpět `500g`, jinak nic | všem −10 stresu za `120g` |
| **Old soldier** (stojí Blacksmith) | jeden hrdina +3 XP a +15 stresu (ne přes bod zlomu) | zbraně a zbroj ten týden o 20 % levnější |
| **Widow** (za poslední 4 týdny padl hrdina) | `200g`: všem −10 stresu a 2 ♟ | všem +5 stresu (nikdy ne k bodu zlomu), další nováček dostane zbraň padlého |

### Návštěvy s důvodem (vlastník 2026-12-30: kombinace)

Osm návštěv výše se dál střídá a důvod nepotřebuje. K nim chodí návštěvy, které přivedlo něco, co se v kampani stalo; mají přednost před tím, kdo je na řadě (`js/village-visit-cause.js`).
Death a Quartermaster přijdou vždy hned, i dva týdny po sobě (`sure`); ostatní drží pravidlo „nikdy dvakrát po sobě“ (`cause`).

| Kdo (proč přijde) | Buď | Nebo | Proti zneužití |
|---|---|---|---|
| **Death** (padl 1 nebo 2 hrdinové, aspoň jeden od Level 4) | padlý se vrátí i s výbavou (padli-li dva takoví, hráč vybere kdo) za **jednu cenu, kterou určí Death**: půlka zlata (nejméně 5 000g), nejvylepšenější dům i s listinou a vylepšeními, nebo jiný hrdina nadobro | mrtví odpočívají, všem −10 stresu | cenu losuje Death při příchodu z toho, co vesnice má, a už se nemění (zbourat dům předem nepomůže); hrdina nejvýš 2 úrovně pod padlým, nikdy nováček; nikdy Stagecoach; každý se vrátí jen jednou, s 60 stresu, novou špatnou vlastností a týdnem odpočinku; propuštění nikoho nepřivolají |
| **Quartermaster** (jen týden po výpravě, kde padli aspoň 3 hrdinové) | na 6 týdnů o 50 % levnější: zbraně, zbroj a výcvik do průměrného +N padlých; najímání, Tavern, Abbey, Sanitarium a zásoby | hned a zdarma tři hrdinové (kolik se jich vejde): třídy nejlepších padlých, každý o úroveň níž a výbava o stupeň níž | počítají se jen hroby, ne propuštění; padlí bez výbavy nestačí |
| **Pilgrims** (první vítězství nad bossem) | 2 ◆ a 2 ♟ | hostina `100g`: všem −25 stresu | jednou za bosse |
| **Deserter** (úkol se nedokončil) | `150g`: hrdina, který tam byl, +3 XP a +15 stresu | všem −10 stresu | jednou za úkol |
| **Hunter** (3 výpravy po cestě bez nového tábora) | sázka `300g`: nový tábor do 3 týdnů a nikdo nepadne = trinket a 3 ◆ | 2 jídla a 2 obvazy | platí se předem, počítá se jen nový tábor, nejdřív po 8 týdnech |
| **Tax collector** (víc než 15 000g) | pětina zlata, 15 týdnů klid | odmítnout: všem +15 stresu, vrátí se už za 5 týdnů | bez odpovědi = odmítnutí |

**Quartermaster** (vlastník 2026-12-30: pomoc po katastrofě má mít tvář a volbu) nemá svou řadu: přijde vždy (`sure`), i dva týdny po sobě, a nikdy jindy. Počítají se jen skuteční padlí (hroby); propuštění hrdinové ne. Padlí bez výbavy ho nepřivolají,
takže obětovat nováčky se nevyplatí. Jeho sleva a sleva starého vojáka se nesčítají, platí ta lepší.

**Jedna starost, jeden návštěvník** (vlastník 2026-12-30): jeden nebo dva padlí = Death, tři a víc = Quartermaster. Heir (dědic za 500g) byl zrušen. Ceny Death vybral vlastník: peníze, dům, hrdina; svíčka (návrat na 10 týdnů) a „poslední svého druhu“ se nepoužijí.
**Stres na výpravě** `TUNE.stress.roadMult` 1,3 (vlastník 2026-12-30: ať je přirozené hrdiny střídat): násobí všechen stres z výpravy; čísla na obrazovce ho už obsahují (`stressRoad`). Práce, návštěvy a ceny úlevy se nemění.

**Krádež se stane hned při příchodu** (proto o ní mluví správce skladu, ne zloděj): zabalit zásoby na výpravu před odpovědí tak ničemu nepomůže.

Vliv na kampaň je v mezích náhody (`docs/BALANCE-DATA.md`, 2026-12-24).

## 5. Zásoby, trinkety a pozdní ekonomika

### 5.1 Skladiště, ceník a stropy (`PROVISIONS` v `js/data.js`, `TUNE.shop`) — změna 2026-12-17
Zásoby se **kupují v domě `Supplies`** do skladiště `G.store` a na Embarku se z něj jen **balí**. Nevyužité zásoby se po návratu vracejí do skladiště.

| Položka | Cena | Balík (`max`) | Skladiště (`2 × max`) | Poznámka |
|---|---:|---:|---:|---|
| **Rations** (`food`) | **32g** | **4** | 8 | 1 příděl = 1 jídlo (večeře v táboře, hlad v lokaci; v boji se nepoužívá). Dříve 4 food za jídlo, `16` max. |
| **Lantern Oil** (`oil`) | 12g | **8** (dř. 10) | 16 | Od 2026-12-22 skutečný zdroj: olej jde použít kdekoli, oheň v táboře rozsvítí jen na 30 (Tlumené), tma skrývá rozcestníky, dveře a úmysly (`docs/DESIGN-ROAD.md`, „The light is knowledge“). Cena i `max` zůstávají (owner 2026-12-22). |
| **Bandages** (`bandage`) | 15g | 4 | 8 | |
| **Antivenom** (`antivenom`) | 15g | 4 | 8 | |
| **Skeleton Key** (`key`) | 25g | **2** (dř. 3) | 4 | klíčových kurií je méně (4 druhy) než lopatových (7) |
| **Shovel** (`shovel`) | 20g | 3 | 6 | |
| **Signal Flare** (`flare`) | 160g | **1** (dř. 2) | 2 | světlice výpravu ukončí, druhá se nedá použít; jen Cesta |

- **Skladiště:** `G.store` (uložené), limit `storeCap(k) = max × TUNE.shop.storeMult (2)`. Nová kampaň začíná **prázdná** (450g beze změny). Staré savy dostanou prázdné skladiště; nesené `food` probíhající výpravy se převede na příděly (`ceil(food / 4)`).
- **Nákup (stránka Supplies):** `+1`, `Fill` (do limitu skladiště, kolik zlato dovolí) a **„Restock the usual pack“** = doplnění na obvyklý balík `TUNE.shop.restock` `{food 3, oil 6, bandage 2, antivenom 2, shovel 2, key 1, flare 1}` v tomto pořadí, dokud stačí zlato (z prázdna `293g` bez světlice, `453g` se světlicí; na startu se světlice nevejde).
- **Embark (krok `4 · Pack`):** balík se předvyplní **plný** (`max` každé položky, kolik skladiště má; světlice jen na Cestu). Tlačítka *All that fits* a *Suggested* (upozornění na málo zásob se měří proti `suggestedProv`, ne proti `max`) (`suggestedProv` = `TUNE.shop.restock`, na Cestu i na questy stejně, na quest bez světlice; owner 2026-12-26, dřív chtěly questy víc). Žádná cena ani kontrola zlata. Prázdné skladiště: výzva s tlačítkem do Supplies, vyrazit lze i bez balíku. Odjezdem balík opouští skladiště.
- **Návrat:** úspěch, ústup, Ride Home i světlice vrátí nevyužitý balík do skladiště (nad limit se neukládá) a shrnutí ukáže *„Returned to the Supplies house: …“* a co se nevešlo (*„No room left for: …“*). **Wipe balík ztratí** spolu s ostatní kořistí (`forfeitSpoils`); skladiště doma se nikdy nedotkne.
- **Boj:** příděly se v boji nepoužívají (jsou to jídla: v Panství kdykoli mimo boj, na Cestě v táboře). V nabídce předmětů v boji zůstávají obvazy, protijed a olej.
- **Upozornění:** checklist Nástěnky ukáže *„The Supplies house is nearly out of rations or oil“*, když ve skladišti zbývá méně než `TUNE.shop.low` (`2` příděly nebo `3` oleje).

### 5.2 Ceny podle nejdále dosaženého tábora (`provPrice`, `TUNE.supplyScale`)
- `price = round(base × min(1.5, 1 + 0.05 × G.path.best))` — stejný princip jako Taverna a Opatství. Camp `0` = `1.00×`, Camp `6` = `1.30×`, Camp `10+` = strop `1.50×`.
- **Péče ve vesnici (Taverna, Opatství, Sanitarium)** se od 2026-12 násobí `reliefMult()` = `min(TUNE.reliefScale.cap 2, 1 + 0.05 × G.path.best)` (po slevách z upgradů a minimu), aby pozdní zlato mělo kam jít. Camp `0` beze změny, camp `10+` = `2×`. `TUNE.combat.skillPct` je od téhož data `10` (bylo 6) a `TUNE.locations.heirloomMult` `1.5` násobí šanci na dědictví po výhře v místnostech lokace.
- Nahrazuje dřívější škálování podle startovního tábora (`1 + 0.10 × startCamp`) a tieru mise Panství; při nákupu ve vesnici ještě není cíl známý.
- Pojistka po wipe: nižší sazba (5 % místo 10 %), strop a skladiště, o které wipe nepřijde. Stránka Supplies při násobiteli `> 1` ukáže *„Road freight from camp N: ×1.3 prices“*.

### 5.3 Vzácné trinkety (owner 2026-12-22)
- `treasureTrinketChance` **5 %** (truhla), `victoryTrinketChance` **3 %** (boj), strašák a důlní rumpál **10 %** (Vrchol 25 a 40 %), v Zásobách **700g**.
- Když už není co najít, výsledek `trinket` vyplatí běžnou hromádku zlata. Unikátní trinkety dávají jen bossové.
- **Záměr:** trinket je událost a obchod má smysl. Parta jich unese 8 a má je kolem týdne 20. Dřív (truhla 20 %, boj 6 %, 450g) jich hráč měl 9 už v týdnu 10.

### 5.4 Zpomalení pozdní inflace kořisti (`TUNE.exterior.scale`)
- `lootPerCamp`: **`0.09`** (dřív 0.13). Možnost `0.05` pro pozdní zlato je změřená, ale nezapnutá: `docs/BALANCE-DATA.md`.
- Od `camp > 12` aplikovat na `loot` stejný **`kneeRate` (`0.8`)** jako na HP a poškození nepřátel (`loot: 1 + S.lootPerCamp * e`, kde `e` už v `extScaleAt` existuje).
- Příjem ze Cesty tak roste zhruba v kroku s cenami zásob a služeb i za Campem 12.

### 5.5 Měny: platné hodnoty
- Dědictví za kroky na Cestě (`exteriorDepthBonus`): 1◆ od 5 kroků, 1♟ od 8, +1 za každých 6 dalších, strop 2+2.
- `victoryHeirloomChance` **.1** (v lokacích × `heirloomMult` 1.5), `treasureHeirloomChance` **.6**.
- Camp na Cestě platí `campPay` **250** + `campPayStep` **40** × číslo campu, výprava má nejvýš `runCamps` **5** campů (5a); `findGoldMult` **.5** (stash, curio).
- Všechny upgrady domů dohromady: 180 ◆ + 163 ♟. Úroveň výbavy: 225g × pořadí úrovně (`shop.gearPrice`).

### 5.6 Lokace: škálování Zámku, první dokončení, Nástěnka (2026-12-19)
- Mise každé lokace mají obtížnost **jejího vlastního campu** + offset (short +1, gather +1, medium +3, long +5, captive +2, boss +4) a s nejlepším campem hráče nerostou (`TUNE.locations.share` 0, owner 2026-12-21).
  Psané odměny (350 / 450 / 650 / 1000 / 2000) platí pro camp 6, hlubší lokace platí víc. Zlato z místností v lokaci je ×1,5 (`roomLoot`) a Cesta vydělává míň: lokace jsou nebezpečnější i výdělečnější než Cesta. Boss bere polovinu růstu odměny (`bossShare` 0.5), aby odveta nepřebila běžné mise; síla bossů: `docs/DESIGN-LOCATIONS.md`.
  Na obrazovce výpravy je vidět odměna, Fit (jak těžké to je pro zvolenou partu) a doporučená úroveň.
- První dokončení každé zámecké mise dá jednou erby: short ◆2, gather ♟2, medium ◆2, long ♟2, captive ◆1 + ♟1 + nový hrdina, boss ◆3 + ♟3 + unikátní trinket (Dismissal Letter). Opakování platí zlato; střední mise navíc ◆1 a dlouhá ♟1 (`TUNE.quests.repeatClear`), ostatní a boss jen zlato.
  Čísla: `TUNE.quests.firstClear`.
- **Učení od veteránů** (owner 2026-12-22): hrdina 2+ úrovně pod nejlepším v rosteru (`catchUpGap`) dostane +1 XP (`catchUpXp`) z každé výpravy, na které
  nějaké XP získal, na Cestě i v lokaci stejně. Totéž +1 (nesčítá se) dostane po dokončené misi hrdina pod doporučenou úrovní; varování před výpravou je jen rada, nikdy zámek.
- Zámecké mise se berou bez Nástěnky (brána byla odstraněna); Nástěnka je jen rady, oznámení a seznam potřeb vesnice.
  Šest záchran, každá osvobodí jednoho hrdinu a jen jednou: tři malé věznice (campy 3, 10, 18) a po jedné misi v Zámku, Dole a na Vrcholu. Hrdinu do té doby dostavník nevozí (`classAvailable`). Podrobnosti: `docs/DESIGN-LOCATIONS.md`.

---

### 5a. Odměna podle campu, výprava má konec (vlastník 2026-12-23)
Zlato určuje jen číslo campu, pro každou partu stejně: příchod do campu N dá 250 + 40 × N (Camp 1 290g, Camp 10 650g, Camp 20 1 050g), boje a nálezy
rostou o `lootPerCamp` (9 %) za camp. Výprava má nejvýš 5 campů od startu, pak povoz jede domů. Nahradilo to násobení zlata podle party (`fitPay`,
2026-12-21), zlato za krok, bonus +10 % za camp v řadě, poloviční výplatu světlice a násobek zlata z bojů (1,7): dohromady je nešlo hráči ukázat.
**Proč strop:** týden stojí stejně za krátkou i dlouhou výpravu. Bez stropu a bez násobení podle party vydělala L6 g6 od vesnice 9 600g a z campu 10 7 700g.
Se stropem platí dokončená výprava z vyššího campu víc (týdny 11–20: ø 5 900g proti 3 800g od vesnice). Měření: `docs/BALANCE-DATA.md`.
XP podle obtížnosti zůstává (`fightLesson`): snadný boj partu skoro nic nenaučí.

### 5b. Zkušenější rekruti podle Dostavníku (2026-12-21)
Každý upgrade Dostavníku pouští zkušenější příchozí (`arrivalLevel`, `TUNE.shop.recruitMaxLevel` [1,2,3,4] = Level 2/3/4/5),
nikdy nad nejlepšího hrdinu rosteru − 1; polovina přijde o level níž. Bez upgradu jako dřív (Level 2 jen po 4 misích, 40 %).
Cena zůstává `recruitPerLevel` × level. Účel: smrt hrdiny nevrací partu na Level 1 (spirála smrti).

**Sedadlo dobrovolníka (vlastník 2026-12-22):** Dostavník má `3 + upgrade` míst (3/4/5/6) a poslední je vždy Level 1 zdarma; upgrady zlepšují jen ta ostatní.
Dokud jsou připravení méně než 4 hrdinové, po najmutí hned přijede další dobrovolník (`seatVolunteer`, `js/state.js`); se čtyřmi připravenými až s novým týdnem.
Partu čtyř tak jde sestavit vždy, i s 0 zlata po úplném wipe (dřív mohli po upgradu Dostavníku všichni příchozí stát zlato a kampaň skončila ve slepé uličce).

### 5c. Boj vs. vyhýbání se boji (vlastník 2026-12-21)
**Od 2026-12-25 platí nová cesta** (`docs/DESIGN-ROAD.md`, „The stretch“): cenou za vyhýbání je délka cesty a spálené světlo. Počet bojů na úsek určuje `TUNE.exterior.paths`, dědictví ze skrýší `stashHeirlooms`.
Předtím Cesta platila za vzdálenost, takže kdo se boji vyhýbal, došel dál a vydělal 2–3× víc. Z té změny dál platí:
- **Nálezy = dědictví a cetky, boje = zlato:** `findGoldMult` 1,1 → .5 (stash, curio), výhra platí celý hod (násobek 1,7 zrušen 2026-12-23, viz 5a);
  `victoryHeirloomChance` .2 → .1 (trinkety: 5.3).
- **XP hlavně z bojů:** `xpPerWin` .4 × `fightLesson`, `xpWin` 3 → 1 za návrat s výsledkem.
Boj = zlato a XP, opatrnost = vzdálenost. Měření: `docs/BALANCE-DATA.md`.

## 6. Průběh kampaně a pojistka proti spirále smrti

Orientační průběh; skutečné tempo (medián a rozptyl): `docs/BALANCE-DATA.md`.

1. **Týden 1:** Prázdná vesnice. Hráč zdarma postaví `Stagecoach` a `Supplies`, za `293g` nakoupí zásoby (*Restock* bez světlice, zbyde `157g`; na světlici za `160g` už nevyjde) a vyrazí na Cestu.
2. **Po 1. výpravě (`~850g` zisk, celkem `~1,000g`):** Postaví `Tavern (300g)` a srazí stres tahounům (`60g` za hrdinu), nebo postaví `Graveyard (150g)`.
3. **Týdny 2–4:** `Blacksmith (500g)` a `Guild Hall (600g)` — teprve teď jde vylepšovat zbraně, zbroj a trénink (`225g`/`450g`). První upgrady budov za `crests`/`busts`.
4. **Týdny 4–8:** `Abbey (750g)` pro hluboký klid (`−100`) a `Sanitarium (850g)` pro léčbu cenných veteránů. Do té doby se vysoký stres řeší rotací hrdinů a Tavernou.
5. **Týdny 8–15+ (Steward & hluboká Cesta):** Výbava Lv 3–5, první kupované trinkety (`700g`) a směna přebytečného zlata za `crests`/`busts` (`170g`), zatímco dražší zásoby (až `1.5×`) a péče (až `2×`) udržují hodnotu zlata.
6. **Pojistka proti bankrotu po wipe:** Z `Camp 0` stojí zásoby `1.00×` (nouzové 2 příděly + 2 oleje = `88g`), případně lze vyrazit úplně bez zásob. Úleva stresu se po wipe nezlevňuje (roste s `G.path.best`). Nábor je zdarma, jen musí stát Dostavník.
