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
  - Trinkety padají ~1 za výpravu na Cestě (30 % po vyhraném boji, 55 % z truhly, 20 % z jednoho curia, 45 % za Ride Home od hloubky 8). Všech 10 je sesbíraných kolem 8.–10. týdne.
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
   - **Embark bez `Supplies`:** Balíček se **vynuluje** (`UI.prov` i převzatý `G.last.prov` = 0 všech položek), krok `4 · Supplies` místo mřížky ukáže *„Zásobovací bouda ještě nestojí — postav ji zdarma v Build módu“* s tlačítkem zpět do vesnice. **Vyrazit lze i tak, bez zásob** (`provCost() = 0`). Platí i pro `embarkAgain` ze shrnutí výpravy, který Embark obchází.
   - **Bez `Stagecoach` nepřijíždějí rekruti:** `refreshCoach()` (týdenní obměna ve `finishExpedition` i doplnění v `gotoEmbark`) nechá `G.coach` prázdné, dokud Dostavník nestojí. Hráč může vyrazit se 4 startovními hrdiny; checklist upozorní, že Dostavník je potřeba postavit (`0g`).
   - **Pojistka proti zaseknutí:** Když se Dostavník postaví a `G.roster.length + G.coach.length < 4`, rekruti se vygenerují hned (`refreshCoach()`), jinak by hráč bez hrdinů nemohl posunout týden. Stejná podmínka jako v `gotoEmbark`, takže bourání a znovustavění nedává nekonečné rekruty.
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

## 4. Kompletní přehled všech 8 budov, rolí a cen

Nové budovy se v této fázi nepřidávají. Všech 8 stávajících domů dostává čistou, nepřekrývající se roli. Celková cena placených staveb je **`3,150g`**.

| Pořadí / Fáze | Budova (`id`) | Cena stavby | Funkce budovy | Upgrady (`UPGRADES`, `Lv 1–3`) |
|---|---|---:|---|---|
| **Start (zdarma)** | **Stagecoach** (`coach`) | **0g** | Nábor hrdinů (3/týden), kapacita 10; **bez něj žádní rekruti** | `2◆+1♟`, `4◆+2♟`, `6◆+3♟` (+2 kapacita, +1 rekrut) |
| **Start (zdarma)** | **Supplies** (`shop`) | **0g** | Nákup zásob na Embarku + **2 rotující Trinkety za `300g`** + **směna `300g → ◆/♟`** | Žádné |
| **1. vlna** | **Graveyard** (`graveyard`) | **150g** | Kronika padlých + noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** | Žádné |
| **1. vlna** | **Tavern** (`tavern`) | **300g** | Vlastní stránka: **malá levná úleva `−25` bez vyřazení**, max 1×/týden/hrdina | `2◆`, `4◆`, `6◆` (+1 slot, −10g) |
| **1. vlna** | **Blacksmith** (`smith`) | **500g** | **Odemyká** vylepšení zbraně a zbroje (Lv 1–2; Lv 3–5 přes upgrady) + seznam hrdinů v modalu | `3◆`, `6◆`, `9◆` (max úroveň výbavy 3–5) |
| **2. vlna** | **Guild Hall** (`guild`) | **600g** | **Odemyká** trénink dovedností (Lv 1–2; Lv 3–5 přes upgrady) + seznam hrdinů v modalu | `3♟`, `6♟`, `9♟` (max úroveň tréninku 3–5) |
| **2. vlna** | **Abbey** (`abbey`) | **750g** | Vlastní stránka: **hluboký klid `−100`**, hrdina **vynechá 1 výpravu** | `2♟`, `4♟`, `6♟` (+1 slot, −30g) |
| **3. vlna** | **Sanitarium** (`sanitarium`) | **850g** | Vlastní stránka: léčba Afflictions a **vybraného** negativního quirku, `1 + lvl` lůžek | `1◆+1♟`, `2◆+2♟`, `3◆+3♟` (+1 lůžko, sleva) |

### Přesná mechanická pravidla jednotlivých budov

1. **`Supplies` (`shop`) — Zásoby, Trinkety a směna dědictví:**
   - **Zásoby:** Podmínka pro nákup proviantu v kroku `4 · Supplies` na Embarku (viz kap. 2).
   - **Rotující Trinkety (`G.shopStock`):**
     - Na startu kampaně a po každém návratu (`finishExpedition`) se vylosují **2 trinkety, které hráč ještě nevlastní** (`!G.trinkets.includes(id)`; nasazené trinkety jsou v `G.trinkets` také).
     - Cena **`300g` pevně** (zhruba jako 2. úroveň zbraně; síla trinketu ≈ jedna úroveň zbraně či tréninku). Po koupi se trinket přidá do `G.trinkets` a zmizí z nabídky.
     - Trinket, který mezitím padl na cestě, se z nabídky při vykreslení vyřadí. Když zbývá méně než 2 nevlastněné, nabídka ukáže jen zbytek; při 0 ukáže *„Nic nového — všechny trinkety už máš“*.
   - **Směna `Zlato → Dědictví`:** Stálá nabídka v okně `Supplies`:
     - **`300g → +1 ◆ Crest`**
     - **`300g → +1 ♟ Bust`**
     - *Rovnováha:* Nález dědictví na cestě dává 1–2 kusy, takže `300g` za kus je férová až mírně dražší cena. Nedovolí levně vykoupit upgrady na začátku hry, ale zužitkuje přebytečné zlato ve střední a pozdní hře (všechny upgrady budov dohromady stojí 48 ◆ + 42 ♟).

2. **`Graveyard` (`graveyard`) — `150g`:**
   - Dokud nestojí, noví rekruti z `newHero()` mají stres `RI(0, 15)` a 45% šanci na negativní quirk.
   - Jakmile stojí, noví rekruti přicházejí se stresem **`0`** a **bez negativního quirku** (kladný quirk se losuje dál, 60 %).
   - Netýká se startovních hrdinů (ti mají stres 0 vždy).

3. **`Tavern` (`tavern`) vs. `Abbey` (`abbey`):**
   - Každá má **vlastní stránku** (oddělený `tab`); nepostavená budova stránku nemá.
   - Obě ceny rostou s nejlepším kempem (`G.path.best`, +5 % základu za kemp) a klesají s upgradem budovy; nikdy nejdou pod `min`.
   - **Tavern — malá úleva za málo peněz, bez pauzy:**
     - Účinek: **`−25` stresu okamžitě**, **NEVYŘADÍ hrdinu** (`h.resting` zůstává `false`).
     - Cena: `base 60`, `perCamp 3`, `discount 10`, `min 30` → na začátku **`60g` (`2.4g/bod`)**.
     - Omezení: `2 + G.upgrades.tavern` slotů za týden **a max 1 návštěva za týden na hrdinu** (`h.tavernUsed`, reset po návratu z výpravy). Hrdina musí mít stres ≥ 15 (stávající pravidlo).
   - **Abbey — hluboká úleva, hrdina vynechá výpravu:**
     - Účinek: **`−100` stresu** (hrdinu ze zlomu vrátí na 0), **vyřadí hrdinu na příští výpravu** (`h.resting = true`).
     - Cena: `base 220`, `perCamp 11`, `discount 30`, `min 110` → na začátku **`220g` (`2.2g/bod`)**. Celkově výrazně dražší než Taverna, za bod o něco levnější, protože hrdina vynechá výpravu.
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

## 5. Zásoby, trinkety a pozdní ekonomika

### 5.1 Nový ceník a stropy na položku (`PROVISIONS` v `js/data.js`)
Individuální stropy `max` na položku (bez sdílené váhy batohu):

| Položka | Základní cena | Původní cena | Limit (`max`) | Poznámka |
|---|---:|---:|---:|---|
| **Food** (`food`) | **8g** | 8g | **16** | Základní přežití zůstává dostupné |
| **Lantern Oil** (`oil`) | **12g** | 12g | **10** | Základní světlo zůstává dostupné |
| **Bandages** (`bandage`) | **15g** | 10g | **4** | Taktická léčba krvácení |
| **Antivenom** (`antivenom`) | **15g** | 10g | **4** | Taktická léčba nákazy |
| **Shovel** (`shovel`) | **20g** | 12g | **3** | Curio nástroj s vysokou návratností |
| **Skeleton Key** (`key`) | **25g** | 15g | **3** | Curio nástroj s nejvyšší návratností |
| **Signal Flare** (`flare`) | **160g** | 100g | **2** | Pojistka kořisti na Cestě |

- **Suggested load-out pro Cestu (`suggestedProv`)** se mění na `10 food, 6 oil, 2 bandage, 2 antivenom, 1 key, 2 shovel, 1 flare`:
  - bez světlice **`277g`** (ze startovních `450g` zbyde `173g`),
  - se světlicí **`437g`** (zbyde `13g`).
- Doporučené balíčky pro Panství (`suggestedProv` interiér) se do nových limitů vejdou (max `16 food, 8 oil, 4 bandage, 4 antivenom, 2 key, 2 shovel`).
- **Převzatý balíček z minulé výpravy** (`G.last.prov`) se v `gotoEmbark` ořízne na nové limity.

### 5.2 Škálování cen zásob podle náročnosti startu (`provPrice`)
- **The Ještěd Road:** `Math.round(basePrice * (1 + 0.10 * startCamp))`
  - Camp `0` = `1.00×`, Camp `5` = `1.50×`, Camp `10` = `2.00×`.
  - Škáluje se podle **`startCamp`** (odkud teď vyrážíš), nikoli podle `G.path.best`. Po wipe lze vždy levně vyrazit z okraje vesnice (`Camp 0`, `1.00×`).
- **The Frozen Manor:** podle `tier` mise — Tier 1 (`short`, `gather`) = `1.00×`, Tier 2 (`medium`) = `1.25×`, Tier 3 (`long`, `boss`) = `1.50×`.
- **UI:** V kroku `4 · Supplies` krátká poznámka při násobiteli `> 1` (např. *„Camp 5 freight: ×1.5 supply prices“*).

### 5.3 Vzácnější trinkety (`TUNE.expedition`)
- `victoryTrinketChance`: `0.30` → **`0.12`**
- `treasureTrinketChance`: `0.55` → **`0.30`**
- Beze změny: curio výsledek `trinket` (20 %, `data-missions.js`), `depthBonusTrinketChance` (45 % za Ride Home od hloubky 8), duplikát → `30–50g`.
- **Záměr:** Se startem bez trinketů a zhruba polovičním dropem vystačí sbírka 10 trinketů na ~20–25 výprav (odhad z tuningu, neověřeno playtestem) a nabídka v Zásobách dává hráči volbu místo náhody.

### 5.4 Zpomalení pozdní inflace kořisti (`TUNE.exterior.scale`)
- `lootPerCamp`: `0.175` → **`0.13`**.
- Od `camp > 12` aplikovat na `loot` stejný **`kneeRate` (`0.8`)** jako na HP a poškození nepřátel (`loot: 1 + S.lootPerCamp * e`, kde `e` už v `extScaleAt` existuje).
- Příjem ze Cesty tak roste zhruba v kroku s cenami zásob a služeb i za Campem 12.

---

## 6. Průběh kampaně a pojistka proti spirále smrti

1. **Týden 1:** Prázdná vesnice. Hráč zdarma postaví `Stagecoach` a `Supplies`, za `277g` nakoupí zásoby (zbyde `173g`; se světlicí `437g`, zbyde `13g`) a vyrazí na Cestu.
2. **Po 1. výpravě (`~850g` zisk, celkem `~1,020g`):** Postaví `Tavern (300g)` a srazí stres tahounům (`60g` za hrdinu), nebo postaví `Graveyard (150g)`. Případně první trinket (`300g`).
3. **Týdny 2–4:** `Blacksmith (500g)` a `Guild Hall (600g)` — teprve teď jde vylepšovat zbraně, zbroj a trénink (`150g`/`300g`). První upgrady budov za `crests`/`busts`.
4. **Týdny 5–8 (Manor):** `Abbey (750g)` pro hluboký klid (`−100`) a `Sanitarium (850g)` pro léčbu cenných veteránů. Do té doby se vysoký stres řeší rotací hrdinů a Tavernou.
5. **Týdny 8–15+ (Steward & hluboká Cesta):** Výbava Lv 3–5, zbývající trinkety (`300g`) a směna přebytečného zlata za `crests`/`busts` (`300g`), zatímco dražší zásoby (`1.5×–2.0×`) udržují hodnotu zlata.
6. **Pojistka proti bankrotu po wipe:** Z `Camp 0` stojí zásoby `1.00×` (nouzové `4 Food + 2 Oil` = `56g`), případně lze vyrazit úplně bez zásob. Úleva stresu se po wipe nezlevňuje (roste s `G.path.best`). Nábor je zdarma, jen musí stát Dostavník.

---

## 7. Přesný seznam změn do kódu (Implementation Checklist)

1. **`dev/types.d.ts`:**
   - `Game.village` (inline typ): přidat `owned?: string[]`.
   - `Game`: přidat `shopStock?: string[]`.
   - `Hero`: přidat `tavernUsed?: boolean`.
   - `upgrades` a `reliefUsed` jsou `Record<string, number>` a `VBUILD` nemá typ — klíč `sanitarium` ani pole `cost` nevyžadují změnu typů.
2. **`js/data-tuning.js`:**
   - `TUNE.relief.tavern`: `{base: 60, perCamp: 3, discount: 10, min: 30, heal: 25}`.
   - `TUNE.relief.abbey`: `{base: 220, perCamp: 11, discount: 30, min: 110, heal: 100}`.
   - `TUNE.relief.sanitarium`: `{affBase: 220, affPerLevel: 60, affDiscount: 25, affMin: 80, affStressCap: 60, quirkBase: 140, quirkPerLevel: 50, quirkDiscount: 20, quirkMin: 50}`.
   - `TUNE.supplyScale`: `{perCamp: 0.10, tierMult: [1, 1.25, 1.5]}`.
   - `TUNE.shop`: `{trinketPrice: 300, trinketSlots: 2, heirloomPrice: 300}`.
   - `TUNE.expedition.victoryTrinketChance`: `0.3 → 0.12`; `treasureTrinketChance`: `0.55 → 0.3`.
   - `TUNE.exterior.scale.lootPerCamp`: `0.175 → 0.13`.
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
