# TODO — Putující Lucerna, sousedství a systém Tepla / Mrazu

Nahrazení klasického 4-rankového omezení schopností (styl *Darkest Dungeon*) vlastní mechanikou založenou na **Putující Lucerně**, sousedství v družině a kontrastu **Tepla a Mrazu**.

> **Pozn. 2026-12-22:** lucerna byla mezitím přestavěná jinak: **„světlo je informace“** (tma skrývá rozcestníky, dveře a úmysly nepřátel,
> zvedá stres za krok, bludičky; žádné násobiče poškození ani kořisti), viz `docs/DESIGN-ROAD.md`. Tento starší návrh Tepla/Mrazu je proto jen námět.

> **Pozn. ke stavu hry (2026-12-13):** hrdina si do boje bere **4 z 5 dovedností** (`h.kit`, `TUNE.combat.kitSize`, volba na stránce hrdiny v Rosteru) — bod „všech 5 dovedností z jakékoli pozice“ v sekci 1 s tím počítej. Na cestě se olej a jídlo dají použít jen v táboře a pochodeň ubývá rychleji (`TUNE.exterior.torchStep`); přístřešky *Hunter’s Lean-To* se už negenerují (staré savy je ještě načtou). Útěk na cestě stojí zlato a světlo (`fleeGoldDrop`, `fleeTorch`) a vrací družinu k předchozímu rozcestníku (nepřátelé zůstávají na svém rozcestí). Lucerna už ve hře existuje jako **ukazatel světla**: sklo o 4 tabulkách = 4 pásma světla (`lanternGlass`, `torchEffects(band)`), tlačítko Light vedle Map otevírá panel lucerny (`js/scene-lantern.js`, klávesa L); v táboře se lucerna postaví na zem (`lanternBody`). Na to Putující Lucerna v sekci 2 navazuje.

## 1. Zrušení rank-locku schopností
- [ ] Odstranit `from` omezení schopností (všech 5 dovedností hrdiny lze použít z jakékoli pozice v družině).
- [ ] Zjednodušit nebo odstranit `to` omezení cílení (každý může mířit na kohokoli, případně zachovat jen jednoduché rozlišení blízko/kdokoli u nepřátel).
- [ ] Odstranit 4-tečkové ukazatele ranků ze skill karet (`pips()` v `js/scene-skillbar.js`) a číselné rank diamanty z podlahy bojiště (`js/scene-passes.js`).
- [ ] Upravit `usableSkills()` a `validTargets()` v `js/combat.js` tak, aby schopnosti nebyly blokovány pořadím v řadě.

## 2. Putující Lucerna a sousedství
- [ ] Zavést v družině jednu **hřejivou Lucernu**, kterou vždy drží právě jeden konkrétní hrdina.
- [ ] Lucerna hřeje **nositele a jeho bezprostřední sousedy** (hrdinu vlevo a vpravo v sestavě).
- [ ] Nahradit pohybová tlačítka `Back / Fwd` akcí **Předat Lucernu** (přesun teplého kuželu světla na jiného hrdinu během tahu, např. jako volnou vedlejší akci jednou za tah nebo za drobnou cenu).
- [ ] Přidat vizuální světelný kužel / teplou záři Lucerny na bojišti kolem nositele a jeho sousedů (`js/scene-passes.js`, `js/scene-figures.js`).
- [ ] Přizpůsobit obrazovku **Embark** (`js/embark.js`), aby pořadí družiny řešilo sousedství (kdo s kým tvoří „teplou trojici“) místo ranků `1–4`.

## 3. Mechanika Tepla a Mrazu (místo generické pochodně)
- [ ] Přidat hrdinům (a případně i nepřátelům) stav **Teplo / Mráz (Chill)** sledovaný na štítcích (`js/scene-plates.js`).
- [ ] **V dosahu Lucerny (V teple):** hrdinové neztrácejí tělesné teplo, pomaleji nabírají Stres a mohou využívat „teplé“ bonusy (léčení, ochrana, silnější světlo).
- [ ] **Mimo Lucernu (V mrazu / Ve stínu):** hrdinové každé kolo nabírají **Mráz (Chill)** — snižuje se jim `SPD` a při plném promrznutí **Zmrznou (Frozen)** (vynechají tah / berou bonusové poškození).
- [ ] Přidat vybraným třídám (`Frost Witch`, `Wolf Hunter`) schopnosti, které jsou **silnější ze stínu a mrazu**, aby mělo smysl nechávat je mimo Lucernu na hraně chladu.
- [ ] Navrhnout **tepelná komba** napříč třídami (`Frost Witch`, `Plague Alchemist` / `Incendiary`, `Lantern Knight`, `Wolf Hunter`): např. *Prochladlý* nepřítel se při fyzickém zásahu tříští za bonusový kritický zásah, *Zahřátý* hrdina shazuje Stres a odolává omrzlinám.

## 4. Napojení na průzkum panství a exteriéru
- [ ] Provázat současnou `EXP.torch` / olej (`oil`) v `js/expedition.js` s palivem a dosahem Lucerny mimo souboj (udržování tepla při průchodu chodbami zamrzlého panství).
- [ ] Promítnout mechaniku Tepla/Mrazu a Putující Lucerny i do nekonečného exteriéru *The Mountain Road* (`js/expedition-exterior.js`, `js/scene-exterior.js` — např. zrychlené prochladnutí v hlubších pásmech/vánici a zahřívání v přístřešcích *Hunter’s Lean-To*).

## Dotčené soubory (orientační přehled)
- `js/data-classes.js` — úprava definic dovedností (bez `from` rank-locku, teplé/mrazivé efekty a komba)
- `js/data-enemies.js` — úprava cílení a mrazivých efektů nepřátel
- `js/combat.js` — `usableSkills()`, `validTargets()`, stav nositele Lucerny, logika předání Lucerny a nabíhání Mrazu
- `js/scene-skillbar.js` — karty dovedností bez rank teček, ovládání pro předání Lucerny (`combatBelt`)
- `js/scene-passes.js` & `js/scene-figures.js` — odstranění rank diamantů, vykreslení světelného/teplého kuželu Lucerny
- `js/scene-plates.js` — ukazatel Tepla / Mrazu a označení nositele Lucerny
- `js/embark.js` — sestavení družiny podle sousedství kolem Lucerny
- `js/expedition.js` & `js/expedition-exterior.js` — provázání paliva Lucerny a chladu při průzkumu panství i na cestě pod horou
- `js/scene-exterior.js` — vizuální světlo a teplo Lucerny v exteriéru (včetně odrazu ve zmrzlém potoce)

---

# TODO — Specializace domů (strategie ve stavbě vesnice)

**Proč:** stavba dnes nenutí k volbě. Všech 9 domů zabere 33 ze 100 polí, přesun je zdarma, každý dům má jednu cestu vylepšení a hráč nakonec vlastní všechno.

**Nápad:** na úrovni 2 si hráč u každého ze 6 vylepšitelných domů vybere **jednu ze dvou verzí**. Vzniká tak plán kampaně: pár elitních hrdinů, nebo velký a nahraditelný roster. Žádná nová měna, obrazovka ani týdenní povinnost.

První návrh (čísla a účinky určí až ladění):

| Dům | Buď | Nebo |
|---|---|---|
| **Blacksmith** | *Weaponsmith*: limit zbraní o 1 výš | *Armourer*: limit zbroje o 1 výš |
| **Guild Hall** | *Masters*: limit dovedností o 1 výš | *Drill yard*: rekruti přicházejí už vycvičení |
| **Stagecoach** | *Open road*: víc rekrutů a míst v rosteru | *Veterans' line*: méně rekrutů, ale jeden je vždy zkušený |
| **Tavern** | *Quiet hearth*: silnější úleva pro méně hrdinů | *Long tables*: slabší úleva pro více hrdinů |
| **Abbey** | *Cloister*: odstraní všechen stres | *Pilgrims*: menší úleva, ale na další výpravě hrdina nabírá méně stresu |
| **Sanitarium** | *Surgery*: levnější léčba Afflictions | *Study*: umí natrvalo upevnit dobrý quirk |

- [ ] Sepsat přesné účinky a ceny do `docs/DESIGN-ECONOMY.md` (dnes je to uzamčená specifikace s jednou cestou vylepšení).
- [ ] Nejdřív vyzkoušet **Blacksmith a Stagecoach**, ostatní domy až podle toho, jestli volba baví.
- [ ] Volba verze na liště vylepšení domu (`pgUpgrade` v `js/village-pages.js`, pravidla v `js/hub-town.js`); uložit do savu a doplnit starým savům, které už mají úroveň 2+.
- [ ] Pozdější změna verze: znovu zaplatit cenu vylepšení (zbourání a znovupostavení volbu nesmí obejít).
- [ ] Každá verze i úroveň domu je **vidět na mapě** (komín, okna, prapory, přístavek).

---

# TODO — Pracoviště u cesty

**Implementační plán (rozhodnutí, čísla, soubory, kroky): [`docs/PLAN-WORKSITES.md`](docs/PLAN-WORKSITES.md).** Platí plán; tady je jen shrnutí.

- **Odemyká je Cesta, ne růst vesnice:** po campu 3 se u cesty za Road Gate objeví označené místo pro **Loveckou chatu** (400g), po campu 5 i pro **Zlatý důl** (550g). Stavba pracoviště vymýtí jeho parcelu (žádný zvláštní krok „Clear the forest“). Dvě parcely; parcelu vybírá hráč, pracoviště jde zdarma přesunout na druhou vymýcenou a volnou.
- **Pracovní plán:** *Work* (důl „Work the seam“ / „Dig deep“, chata „Game for the larder“ / „Pelts for the market“), *For* (1 týden / 2 týdny / dokud nezastavím), *Stop if* (stres 40 / 60 / 90). Výnos se doručí sám po každém týdnu, který posune výprava; hrdina se po konci plánu vrátí sám a nikdy nedojde na stres 100.
- **Kdo smí pracovat:** kdokoli (i Level 1); zkušenost určuje výnos a stres (Lv 1 ×0,5 a dvojnásobný stres … Lv 4 ×1,5 a poloviční). Nesmí odpočívat, být afflicted ani nechat méně než čtyři připravené. Bez XP během práce. Jen stres, žádné HP. Bez trvalé listiny.
- **Zobrazení:** na mapě jen budova a dělník u ní (žádné mince); hlášení jen na Nástěnce a v účetní knize na stránce pracoviště. Dělník má štítek v Rosteru a na stránce hrdiny tlačítko **Call home**. Malby `v-lodge`, `v-goldmine` dodal autor (**`v-mine` je důl-lokalita Drowned Mine, nepřepisovat**). **Stav: hotovo, včetně maleb.**

**Později:** další parcely dál po cestě; svíčkař, kameník, strážní věž (nejvýš tři pracoviště); plány s trvalým účinkem (železo pro Kovárnu, kůže pro Tavernu); nestvůry občas obsadí pracoviště (vesnice se nikdy nenapadá).

# TODO — Růst vesnice a obrázky úrovní domů

**Implementační plán: [`docs/PLAN-VILLAGE-GROWTH.md`](docs/PLAN-VILLAGE-GROWTH.md).** Jen grafika, žádná nová pravidla.

- **Osada → Vesnice → Městečko** podle toho, co ve vesnici stojí: listiny domů a úrovně upgradů (Vesnice ≈ 6 domů a 4 úrovně, Městečko = všech 9 domů a 12 úrovní). Mění se samo, nikdy nespadne zpět; při změně toast.
- **Vzhled:** Osada = louče, plaňkové ploty, blátivé cesty, méně lidí; Vesnice = dnešní vzhled; Městečko = víc lamp, dlážděné cesty, víc lidí.
- **Obrázky úrovní:** 6 domů s upgrady (Stagecoach, Tavern, Blacksmith, Guild Hall, Abbey, Sanitarium) × úrovně 1–3 = 18 maleb (úroveň 0 je dnešní obrázek). Malby dodá autor; stejný rám, dveře a komín na stejném místě. Chybějící úroveň použije nejbližší nižší.

---

# TODO — Konec hry: tři pečetě a finální boss na konci Cesty

**Rozhodnuto (owner, 2026-12-20/21):** hra má konec na **konci Cesty**. Hráč musí porazit **všechny tři bosse lokací** (Steward, Perkmistr, Krakonoš);
každý dá pečeť. Teprve se všemi třemi lze porazit **finálního bosse** v nové závěrečné úrovni na konci Cesty, ne dřív.
Smí přibýt nové úrovně, nepřátelé, třídy hrdinů a vyšší stropy hrdinů i budov. **Nové mechaniky ne** (poslední byly Pracoviště a typy questů Vrcholu).
Cesta zůstává otevřená (kouzlo průzkumu). Na staré savy se nehledí (hra nevyšla, žádný převod savů).

## Stav (2026-12-21)
| | Místo | Boss | Stav |
|---|---|---|---|
| 1 | Hollow Estate (camp 6) | Steward → pečeť 1 | hotovo |
| 2 | Drowned Mine (camp 14) | Perkmistr → pečeť 2 | hotovo |
| 3 | Summit (camp 22) | Krakonoš → pečeť 3 | hotovo |

**2026-12-21 (balanc, krok 3):** lokace roztaženy na camp 6 / 14 / 22, pomalejší křivka Cesty (`TUNE.exterior.scale`: hpPerCamp .2→.14,
dmgPerCamp .11→.08, dmgBase .95→.8) a nepřátelé míří na nejzraněnějšího jen ve 40 % útoků (bylo 65 %; Fair souboj zabil hrdinu ~1× z 10).
Sim (100 týdnů, 5 seedů, bot `--from=push --fit=Fair`): týdny z nejlepšího campu 16 % → 33 %, Vrchol nalezen 3 z 5 (dřív 0), mrtvých
19–27 (dřív 15–39). Úmrtí i tempo teď drží ekonomika (gear ~1,5): krok 4.
| **Finále** | **konec Cesty (~camp 20–22)**, nová úroveň (jméno a téma zatím ne) | **finální boss, potřebuje 3 pečetě** | **udělat** |

## Co je dnes špatně
1. **Konec přijde moc brzy:** Steward (od campu 5, ~týden 12–15) ukončí kampaň (`expedition-finish.js`: `m.id==='boss'` → `G.campaignWon`). Dvě lokace přicházejí až po „konci“.
2. **Lokace škálují s Cestou** (`TUNE.locations.share` 1): při nejlepším campu 15 je nejdelší mise Panství (camp 20) stejně těžká jako nejdelší mise Vrcholu. Postup se trestá, nedodělané questy se zhoršují.
3. ~~Hodiny questů zdržují starší místa~~ — omyl (2026-12-21): kód (`nextTimedQuest`) vypisuje nejdřív nejstarší místo (Panství > Důl > Vrchol), jak má. Opravena jen věta v `docs/DESIGN-LOCATIONS.md`.
4. **Nepřátelé na Cestě se od campu 6 nemění** (`TUNE.exterior.comp`) a Vrchol má jen 2 vlastní (Alfa, Krakonoš); zbytek jsou nepřátelé Cesty.
5. **Ukazatel Fit podceňuje pozdní obtížnost** (viz analýza): počítá jen HP nepřátel, ne jejich poškození.
6. **Stropy:** Level 4, výbava a dovednosti 5, upgrady budov 3. Na finále za campem 15 je potřeba trochu víc.

## Analýza balancu (2026-12-21)
Model: průměrný hrdina proti průměrné skupině 4 nepřátel, vzorce z `heroStats` (`js/state.js`) a z `combat-flow.js` (prot, zásah), křivka `TUNE.exterior.scale`.
Bez léčení, omráčení, kritů a ubývání nepřátel během boje, takže **absolutní čísla jsou nadsazená (~2×), platí poměry**. Skript: `danger.mjs` (scratch, zatím ne v repu).
Buňka = kola do výhry / % HP party ztracené za boj.

| Parta | camp 5 | camp 10 | camp 15 | camp 20 | camp 22 | camp 28 |
|---|---|---|---|---|---|---|
| začátek (L1, výbava 0, dovednost 0) | 7,0 / 95 % | 10,6 / 195 % | 13,7 / 312 % | 16,5 / 441 % | | |
| střed (L3, výbava 3, dovednost 2) | 3,2 / 21 % | 4,8 / 44 % | 6,2 / 70 % | 7,5 / 99 % | 8,0 / 112 % | |
| pozdě (L4, výbava 4, dovednost 4) | 2,3 / 12 % | 3,5 / 25 % | 4,5 / 40 % | 5,4 / 57 % | 5,8 / 64 % | |
| dnešní maximum (L4, 5, 5) | 2,0 / 9 % | 3,0 / 19 % | 3,9 / 30 % | 4,7 / 42 % | 5,0 / 47 % | 6,0 / 66 % |
| mírně zvednuté (L5, 6, 6) | 1,7 / 6 % | 2,5 / 12 % | 3,2 / 19 % | 3,9 / 27 % | 4,1 / 31 % | 4,9 / 43 % |
| hodně zvednuté (L6, 7, 7) | 1,4 / 4 % | 2,1 / 8 % | 2,7 / 13 % | 3,2 / 18 % | 3,5 / 21 % | 4,1 / 29 % |

Závěry:
- **Nebezpečí roste násobně:** HP nepřátel × jejich poškození. Pro stejnou partu je camp 20 ~4,5× nebezpečnější než camp 5. **Fit** (`partyFit`) bere jen HP, proto pozdní mise podceňuje (~1,5–2×). Opravit Fit tak, aby počítal i `dmg` (jen jiný výpočet existujícího ukazatele).
- **Hlavní páka síly je výbava:** zbroj dává +5 % prot, +3 HP a +2 úhyb na úroveň, zbraň +1,5 průměrného poškození. Od začátku po dnešní maximum klesne nebezpečí ~10×. Stres roste s počtem kol (pozdní boje jsou ~2× delší).
- **Zlato je skutečné tempo hry:** výbava jedné party (zbraň + zbroj + dovednost, 4 hrdinové) stojí do úrovně 3 ~16 200 g, do 5 ~40 500 g, do 6 ~56 700 g, do 7 ~75 600 g. Při ~1 000–1 500 g čistého za týden (+ až 390 g z pracovišť) je jedna plně vybavená parta otázkou ~30–45 týdnů. Smrt vybaveného hrdiny stojí ~10 000 g investice (napětí jako v Darkest Dungeon).
- **Stropy pro finále na campu ~22: stačí mírné zvednutí** (Level 5, výbava a dovednosti 6). Taková parta má na campu 22 stejné nebezpečí jako dnešní maximum na campu ~15. Level 6 / výbava 7 by finále udělaly snadným (jako dnes camp ~10), na campu 22 příliš.
- **S `share` 0 sedí lokace na tempo party:** Panství (nejdelší mise camp 10) je při příchodu se střední partou ~44 %, Důl (camp 15) s pozdní ~40 %, Vrchol (camp 20) s dnešním maximem ~42 %, finále (camp ~22–26) se zvednutými stropy ~31–37 %. Každé místo je „těžké při příchodu, férové po dohnání“.

## Ladění (stav 2026-12-22) — PŘEDÁNO DALŠÍ SESSION
Hotovo v session 2026-12-21/22 (vše v `js/data-tuning.js`, čísla měřená `npm run sim`):
- Level 6 (`xpLevels`, `maxHeroLevel()`), pečeti, Fit počítá poškození, rozcestníky ukazují Fit party „teď“ a celé zlato za boj.
- Zlato podle Fit (`fitPay`, snadný úsek ×0,1 … těžký ×1,3), i nálezy a road bonus; embark to ukazuje.
- Dostavník: zkušenější rekruti podle úrovně (`shop.recruitMaxLevel`). Death's Door zůstává (owner: „neléčit symptomy“).
- Nepřátelé míří na nejzraněnějšího jen ve 40 % útoků (`enemyFocusChance`, bylo 65 %).
- Pomalejší křivka Cesty (hpPerCamp .14, dmgBase .8, dmgPerCamp .08), lokace na campech 6 / 14 / 22.
- Méně bojů (~1,8 na camp); polovina bojů bez obchvatu (`fightWalledChance` .5); XP hlavně z vyhraných bojů podle Fit.
- Boje dávají zlato (`fightGoldMult` 1,7), nálezy dědictví a cetky (`findGoldMult` .5, `treasureHeirloomChance` .6, `victoryHeirloomChance` .1).
- Péče ve vesnici levnější na úroveň (Tavern 12, Abbey 48, Sanitarium 36/30 za level), škáluje přes všech 6 úrovní.
- Lucerna = informace (viz výše a `docs/DESIGN-ROAD.md`): olej kdekoli, stres za krok [10,5,2,0,0], oheň v táboře jen na 30 (+10),
  na Cestě −6–8 světla za rozcestí, uvnitř −8–11 za místnost; kritický zásah +6/+1 stresu, `stress.enemyMult` 1,15.
- Simulátor: bot na Cestě i v lokacích vidí jen to, co ukazuje světlo; `--flee=avoid`, `--oilAt=N`, `--from=pay|push`.
- `quiet.hpCost` existuje, ale je vypnutý ([0,0]); změřený efekt zatím nebyl.

**Zbývá, v tomto pořadí** (owner chce u každého velkého rozhodnutí nejdřív čísla a otázku, ne hotovou věc):
1. **Strop výbavy + ekonomika spolu:** zbraň/zbroj/dovednost dnes bez stropu (sim: výbava 16–21, miliony zlata); návrh strop 6–8.
   Ceny výbavy a vylepšení jsou nastavené na příjem před `fitPay` (pozdní příjem ~poloviční → kampaň hladoví, výbava ~1,5).
   Olej (12 g, balík max 8) je teď skutečný zdroj: rozhodnout cenu a kolik se nese. Veterán Level 4 z Dostavníku za 300 g je možná levný.
   **Hotovo 2026-12-22 (owner):** strop výbavy 7 (`shop.gearCap`), ceny výbavy, veteránů i oleje zůstávají. Návrh cen (výbava 175, veterán 200, olej 18)
   je změřený, ale odložený: znovu posoudit při celkové kontrole (bod 5). Otevřené: po stropu se hromadí zlato i dědictví, chybí pozdní útrata.
2. [x] **Tempo vesnice:** bot postaví všech 9 domů do 3.–11. týdne; cíl je dokončení až v poslední čtvrtině hry.
   **Hotovo 2026-12-22 (owner):** domy beze změny, drahé jen poslední úrovně vylepšení, Město až při 18 úrovních → vše hotovo ~týden 51–59 (bylo 35–38).
   **Zlato navíc, čeká na ownera:** nad 10 000 g má v týdnu 50 / 60 / 75 jen 14 / 19 / 30 ze 48 kampaní, a to většinou až po dostavění vesnice.
   Zlato v ceně Lv 3 (1000 g) a Smith/Guild Lv 5 (2000 g): vesnice hotová až 65–75+, výhry nad Krakonošem 34 → 22 ze 48; jen Smith/Guild Lv 5 za 3000 g: 34 → 27.
   Doplatit chybějící dědictví zlatem (170 g/ks přímo u vylepšení): neškodí, ale přebytek nespotřebuje. Návrh: velká útrata = příprava finální výpravy.
2b. [x] **Pracoviště jako úleva ve střední hře** (hotovo 2026-12-22): výnos ×2, plná spíž neukončí lov, týden doma (`docs/DESIGN-ECONOMY.md` 4a).
   Příprava finální výpravy jako velká útrata zlata: řešit s finální lokací.
   - [ ] **Animace týdne doma** (owner 2026-12-22): když parta zůstane týden doma (`stayHome`, `js/village-works.js`), přehrát ve vesnici pěknou
     animaci; dnes jen potvrzení, zvuk a toast. Podoba zatím neurčená. Musí jít přeskočit a respektovat `reduce-motion`.
3. [x] **Tempo úrovní** (hotovo 2026-12-22): křivka zůstává (první Level 5 v týdnu 27–28, Level 6 ~41); hrdina 2+ úrovně pod nejlepším se učí od veteránů
   (+1 XP za výpravu, Cesta i lokace) → celá čtveřice Level 5 v týdnu 40–50, Level 6 v 61–74 (bylo 47–54 a ~75).
   Změřeno XP za výpravu: Cesta 2,1, lokace 1,9 v průměru; návrat z campu 3,0–3,3, vyhraná lokace ~2,1, boss jen 2,1–2,4. První výhra nad bossem lokace dává +2 XP navíc (`xpBoss`).
4. [x] **Bot kampaně** (hotovo 2026-12-22): lije olej na Cestě i v táboře, když světlo klesne pod Jasné (50); u překupníka kupuje jen, když ho dům brzdí.
   Opraveno i ve hře: olej na Cestě nešel použít (pás zásob ho mimo tábor neukázal, v boji na Cestě chyběl).
4b. [x] **Bot hraje jako hráč** (hotovo 2026-12-22, `--can`, `tools/sim/player.mjs`): trinkety, předměty v boji, kuriozity, taktika podle úmyslů. Výsledek (32 kampaní):
   Steward v týdnu 17–20, Perkmistr 30–35, Krakonoš 40–45 (cíl 55–60), první Level 6 ve 31–33, výbava 7 ve 40–44, zlato 150–310 tis. v týdnu 75.
   **Konec hry je tedy moc snadný a rychlý; hlavní příčina jsou trinkety:** 9–10 kusů v týdnu 8, skoro všechny kolem týdne 20 (parta jich unese jen 8).
4c. [x] **Trinkety** (hotovo 2026-12-22): vzácnější nálezy a obchod za 700 g (`docs/DESIGN-ECONOMY.md` 5.3).
4d. **Pozdní zlato** (owner: řešit až po trinketech, možná opakováním questů): do týdne 30 bot utratí skoro vše (příjem ~3 000 g týdně); po Krakonošovi příjem ~8 500,
   hlavně z bojů (5 500) a nálezů (2 200) na hlubokých campech, a není co koupit. Změřená možnost: `lootPerCamp` .09 → .05 → Krakonoš v týdnu 51–53 (bez ní 43–45),
   zlato v týdnu 60 22–45 tis. (bez ní 76–117). Opakované questy dnes platí zlato, samy by přebytek zvětšily: musely by platit jinak, nebo něco stát.
   **Naměřená data celé hry: `docs/BALANCE-DATA.md`** (obnova `npm run sim -- report`). Nové: slabší hráč má pozdní hru velmi těžkou (viz tam).
5. **Celá kontrola kampaně:** smrti ~4–8 za hru, většinou start z nejlepšího campu, pečeti ~týden 15–20 / 35–40 / 55–60, finále ~70.
   [x] **Těžší bossové** (hotovo 2026-12-22, `bossOwn`, `docs/DESIGN-LOCATIONS.md`): boss bral jen polovinu růstu síly (`bossShare` .5), pomocníci celý. Vlastní podíl životů / poškození /
   váhy ve Fit: Perkmistr 1.25 / 2.5 / .9, Krakonoš 1.4 / 2.75 / .9; Steward a únosci zůstávají na .5. Ztráta životů připravené party: Perkmistr 22 → 58 %, Krakonoš 21 → 68 %.
   44 kampaní (dnes → návrh): napoprvé Perkmistr 43 → 43, Krakonoš 43 → 39; mrtvých na pokus .13 → .38 a .16 → .49; vyhlazení 3 → 7; Krakonoš v týdnu 42 → 43–46.
   Zesílit i Stewarda (.75 / .75) se neosvědčilo: 9 vyhlazení na 57 pokusů (dnes 3 na 47). `long` o camp níž (offset 5 → 4) nepomohlo.
   **Výsledek 2026-12-22** (124 kampaní po 80 týdnech; 80 s botem jako hráč, 24 se slabším botem, 20 s vyhýbavým), medián týdne hráč / slabší: Steward 19 / 25, Perkmistr 33–35 / 51,
   Krakonoš 44 / 69, první Level 6 32 / 43, výbava 7 44 / 65, vesnice hotová 42 / 56, smrti do Krakonoše 2–4 / 6. Žádný zásek, příjem a útrata se do Krakonoše rovnají.
   Slabá místa: (a) bossové nebyli vrchol (vyřešeno výš); (b) `long` (hotovo: 12 místností, úkol 10; pokusy úspěšné 64 → 77 %, 5 bojů místo 6; druhý odpočinek ani o camp nižší síla nepomohly) byl nejtěžší quest: 38 % pokusů končí ústupem;
   (c) světlice (prověřeno, beze změny): přes polovinu výprav jimi končí jen kvůli zvyku bota (jde dál, dokud má každý 50 % HP, a střílí, když jeden klesne pod 30 %;
   všech 563 světlic, parta měla v průměru 61 % HP). Kdo se vrací při 65 / 80 %, končí v campu v 30–65 / 62–97 % výprav. Světlice je pojistka: bez ní 4× víc mrtvých; (d) zlato po Krakonošovi (4d); (e) smrti spíš pod cílem 4–8.

**Nápady na změny mechanik (owner: „teď nechme být“, na později):** padlý hrdina se nese místo Death's Door; zlom ze stresu podle
povahy třídy; kuriozity jako pravidla pověstí; reakce na ohlášené úmysly nepřátel (krýt, uhnout, přerušit).

## Plán
1. [~] **Výhra:** Steward, Perkmistr a Krakonoš dají každý pečeť a krátkou scénu konce dějství; `G.campaignWon` a závěrečnou obrazovku dá až finální boss.
   Hotovo 2026-12-21: pečeť = první výhra nad bossem místa (`sealsHeld()` z `questCleared`, žádný nový předmět), řádek pečeti v souhrnu výpravy,
   okno „Pečeť N ze 3“ ve vesnici (`villageSealCheck`, `G.sealsSeen`). Steward už kampaň neukončí. Zbývá: finální boss nastaví `G.campaignWon`
   a nový text `villageVictoryCheck` (dnes mluví o Stewardovi).
2. [x] **`TUNE.locations.share` 1 → 0** (hotovo 2026-12-21): každé místo má obtížnost svého campu (+ offset mise).
3. [x] **Hodiny questů:** už teď nejdřív nejstarší místo (`nextTimedQuest`); nic neměnit.
4. [ ] **(později, obsah, ne balanc)** **Regionální nepřátelé na Cestě:** další řádky `TUNE.exterior.comp` pro campy 10+, 15+ a úsek k finále (nepřátelé místa, ke kterému úsek vede).
   Rozhodnuto 2026-12-21: odloženo ke Vrcholu a finální úrovni. Simulace: druh nepřátel obtížnost skoro nemění. Až se udělá,
   znovu pustit `npm run sim -- fights --camps=...` a přefitovat `TUNE.locations.fit.road`.
4b. [x] **Hluboký start se vyplatí** (hotovo 2026-12-21, varianta „platba podle party“ místo zákazu jako v Darkest Dungeon): zlato
   z bojů, nálezů i road bonusu × `fitPay` (snadný úsek až ×0,1, těžký až ×1,3); rozcestníky ukazují celé zlato za boj, embark
   násobek a camp plné platby. Kraj vesnice už není nejlepší farma. **Pozdní příjem klesl ~o polovinu → doladit ekonomiku.**
5. [x] **Fit počítá i poškození nepřátel** (hotovo 2026-12-21, `fitAgainst`, `TUNE.locations.fit`): nebezpečí = HP × poškození, boss a únosci
   navíc váhou podle vlastních nepřátel (`setPieceWeight`); koeficienty nafitované na `npm run sim -- fights`.
   Rozcestníky na Cestě ukazují Fit party tak, jak je teď (`roadBoardFit` → `fitNow`: přičte ztracené HP, stres a padlé hrdiny).
6. [ ] **Stropy:** Level 5 (`xpLevels`), výbava a dovednosti 6, upgrady budov 4; ceny v ◆/♟ tak, aby poslední došly kolem Vrcholu.
7. [ ] **Finální úroveň (~camp 20–22):** jméno a téma (Cesta za vrcholem hory), mise (méně než 6, poslední je finální boss), ~6–8 vlastních nepřátel, 1 nová třída hrdiny (vězeň), trinkety. Postup: `docs/DESIGN-LOCATIONS.md`.
8. [ ] **Vlastní nepřátelé Vrcholu:** 2–4 noví, ať poslední lokace nepůsobí jako Cesta.
8b. [~] **Bot simulace dohraje kampaň** (2026-12-21): bot čte rozcestníky (Fit teď), střílí světlici, na sběru otvírá kuriozity,
   neúspěšný quest zkusí až za 4 týdny, nové starty `--from=pay|push`. Se starou ekonomikou (bez `fitPay`) vyhraje 3 pečetě,
   Důl ~týden 38, Vrchol ~49, camp 40 — pak ale výbava a zlato utečou (výbava 16–24, statisíce zlata: upgrady nemají strop).
   S dnešním `fitPay` hladoví: týden 80–100 nejlepší camp ~10–15, výbava ~2–3, 12–25 hrobů. → Ladění: příjem po `fitPay`,
   strop výbavy, úmrtnost na Cestě.
9. [ ] **Simulace bojů** (`tools/sim.mjs`: skutečný kód boje v Node vm, jednoduchá taktika): míra výher, ztracené HP a stres za boj podle campu a síly party. Dnešní `npm run balance` boje nesimuluje; bez simulace jsou čísla výše jen model.
10. [ ] **Po výhře:** závěrečná obrazovka a rekapitulace, Nová kampaň / jít dál (Cesta za finále jako nekonečný režim na skóre).
11. [ ] Změřit skutečnou délku výpravy a kampaně (odhad ~45–50 týdnů, ~12–20 h při 15–25 min na týden).
12. [ ] Uklidit kód pro staré savy a do `CLAUDE.md` dopsat: žádná kompatibilita savů. Aktualizovat `docs/DESIGN-ROAD.md`, `docs/DESIGN-LOCATIONS.md`, `docs/DESIGN-ECONOMY.md`.
