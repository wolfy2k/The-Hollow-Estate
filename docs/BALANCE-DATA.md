# Naměřená data o vyvážení hry

Podklad pro každou další práci na vyvážení: **než změníš číslo, podívej se sem.** Přeměřuje se jen zřídka, viz „Kdy přeměřit“. Jak simulátor funguje a co umí bot: `docs/BALANCE-TOOLS.md`. Rozhodnutí vlastníka jsou v `docs/DESIGN-*.md`,
otevřené úkoly v `TODO.md`. Tabulky mezi značkami přepisuje příkaz, zbytek je psaný ručně.

## Jak s čísly zacházet
- **Bot není hráč.** Neplánuje dopředu, nemění dovednosti, neopakuje questy. „Hráč“ a „Slabší“ jsou krajní odhady, skutečný člověk bude nejspíš mezi nimi.
  Žádné číslo tu není ověřené hraním skutečných lidí.
- **Kampaň je chaotická:** jeden nákup posune všechno po něm. Medián z 20 kampaní se mezi sadami seedů liší klidně o 5–10 týdnů a výhry o pár kusů.
  Menší rozdíl neber jako výsledek; použij aspoň 40 kampaní a závěr ověř na jiných seedech (`--seed=`).
- **„Bot to nezvládl“ může znamenat „ani to nezkusil“.** Na quest jde jen při Fit Comfortable, na bosse při Hard nebo lepším (do 2026-12-27 Fair) (`--fit`, `--bossFit`). Ověř to přímo v `fights`.
- **Po Krakonošovi bot už jen chodí po Cestě**, protože finální lokace neexistuje. Zlato v týdnu 80 je proto z části umělé.
- Čísla starší než 2026-12-22 (v `TODO.md` a `DESIGN-*.md`) jsou od slabšího bota a hra v nich vychází těžší a chudší, než je.

## Kdy přeměřit
`npm run sim -- report` (asi 4 minuty), potom porovnat `git diff` a opravit ručně psané závěry, které už neplatí.

**Ano, jednou na konci celé práce:**
- je hotový a vlastníkem schválený blok změn, který hýbe tempem, příjmem nebo silou party či nepřátel v celé kampani;
- přibyla lokace, boss, třída hrdiny, úroveň nebo se změnila schopnost bota;
- seznam „Změny od posledního měření“ má kolem pěti položek, nebo se chystá velké rozhodnutí a seznam není prázdný;
- řekne si o to vlastník.

**Ne:** texty, grafika, zvuk, UI, refaktoring; jedno malé číslo (jen ho připiš do seznamu níž); zkoušení variant.
Varianty se měří cíleně přes `fights`, `runs` nebo `campaign` se `--set=`; celý report na zkoušku jen s `--out=` mimo repozitář.

### Změny od posledního měření
Jeden řádek na změnu (datum, co, odhad dopadu). Po přeměření seznam vyprázdnit.
- 2026-12-28 · bot umí tahat a strkat nepřátele (`moves`, `docs/BALANCE-TOOLS.md`). Kampaň 12 semínek × 60 týdnů: Důl 19 → 18, Summit 34 → 31, bossové 3 → 3; tedy malý dopad,
  hra se nezměnila. **Tahání samo moc nevydá:** z 32 nepřátel jsou v ranku 2 bezmocní 0, v ranku 1 čtyři, zato v ranku 4 dvanáct (strkat dozadu láme víc než tahat dopředu).
  Hook & Drag 1 % tahů, Reel In 6 %, Snare Shot 5 %, Antler Gore 2 %.
- 2026-12-28 · **Rytíř:** Lantern Bash označí cíl (omráčení 70 → 45 %, odpočinek 2 → 1 kolo), Stand Behind Me vrací rány poloviční silou. Oathblade v těžkých bojích 57–68 → 33–43 % tahů,
  stejná dovednost dvakrát po sobě 30–55 → 11–24 %, jeho parta vyhraje 83–86 → 89–91 % těžkých bojů. Kampaň (10 semínek × 60 týdnů): silný hráč beze změny, slabší hroby 6 → 4 (malý vzorek).
- 2026-12-28 · **Nepřítel, kterého hrdina přitáhne nebo odstrčí, stojí otevřený** (`fx.open`: další zásah je jistý kritický). Hook & Drag 1 → 4–8 % tahů, Reel In 6 → 10–12 %, Snare Shot
  3–6 → 13–18 %, Antler Gore 2–4 → 10–13 %; těžké boje v průměru asi +3 výhry ze sta; kampaň (10 semínek × 60 týdnů): silný i slabší hráč prakticky beze změny.
  Zkoušeno i jen pro přitažení: Snare Shot a Antler Gore (strkají) zůstanou mrtvé.
- 2026-12-28 · **Harpunář:** Gaff Spike krvácí (síla ,95 → ,8) a Reel In dosáhne na všechny ranky; poslední nepřítel stojí vždy v ranku 1 (36 % jeho tahů) a tam měl jen Gaff Spike.
  Gaff Spike 31–56 → 25–40 % tahů, Reel In 9–12 → 22–29 %, dvakrát totéž po sobě 32–59 → 21–31 %, výhry v těžkých bojích 84–89 → 85–90 %. Zkoušeno a zamítnuto: Harpoon Throw na všechny ranky
  (opakuje se zase on, až 58 %), jen dosah Reel In bez krvácení (poloviční účinek), silnější krvácení (nic navíc).
- (tabulky níž jsou z 2026-12-27 a obsahují všechno do verze 1.182 i slovo Fit pro celý quest. Starší záznamy jsou v historii gitu tohoto souboru.)

- 2026-12-27: **Archive** (150 g, stránky od 30 g, poznámky o nepřátelích 150–500 g). Nic nedává, takže síla party beze změny; bot ho nestaví. Hráč, který ho chce, odloží jeden týden stavby a pár set zlatých.

### Co ukázalo měření 2026-12-27
- **Slovo Fit slibovalo u dlouhých questů moc.** Hodnotilo jeden souboj, ne řadu. Poslušný hráč šel na The Deep Winter jako na „Comfortable“ a dokončil ho v 54 % pokusů (The Thirteenth Level 50 %,
  Before the Storm 49 %): skoro nikdo neumřel, parta se jen utahaná vracela. Nově se poměr násobí √(místností / 5,4) (`locations.fit.questRooms`). Nepřátelé ani odměny se nezměnili.
  Potom dokončeno: The Deep Winter 96 %, The Thirteenth Level 99 %, The Wolf Road 62 → 94 %, Before the Storm 80 %; Krakonoše porazí 39 a 32 ze 40 kampaní místo 33 a 27, Perkmistr týden 29 a 33 místo 33 a 34.
- Bot slovo poslouchá. Kdo ho nedbá, má questy stejně těžké jako dřív. S nejlepší výbavou bot zkusí i quest o slovo těžší (na Before the Storm je i ta nejlepší parta jen Fair).
- **Before the Storm** je nejtěžší výprava mimo bosse. Méně ubraného světla (`summit.stormDrain` 1,1 → 0,8 a 0,5) ani slabší nepřátelé (camp +3 místo +5) to v 60 výpravách na partu skoro nezměnily.
- „Slabší“ hráč reportu je nově ten uvěřitelný z `docs/PLAN-PACE.md` (každý třetí tah náhodný, bez pracovišť); s dřívějšími sloupci „Slabší“ ho neporovnávej.

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2026-12-27, verze `b693bd7 + neuložené změny`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

### Kdo hraje
| Hráč | Kampaní | Jak hraje | Příznaky `campaign` |
|---|---|---|---|
| Hráč | 40 | začíná na Cestě nejvýš tam, kde je to pro partu ještě pohodlné | `--from=par` |
| Přizpůsobivý | 40 | začíná pod nejlepším campem, po ztrátě hrdiny couvne | `--from=adapt` |
| Vyhýbavý | 20 | vybírá cesty bez boje a po ztrátě zůstane týden doma | `--from=par --boards=dodge --home=1` |
| Slabší | 20 | každý třetí tah v boji náhodný, bez pracovišť | `--from=par --sloppy=.33 --works=none` |

### Tempo kampaně
Týden: **medián** (čtvrtiny). `n/N` = kolik kampaní to do konce stihlo, pokud ne všechny; pomlčka = polovina nestihla.

| Týden, kdy nastane | Cíl | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|---|
| Steward poražen | 15–20 | **16** (15 až 18) | **18** (17 až 20) | **17** (16 až 19) | **18** (16 až 22) |
| Perkmistr poražen | 35–40 | **29** (27 až 32) | **33** (29 až 36) | **36** (30 až 40) | **42** (38 až 49) |
| Krakonoš poražen | 55–60 | **46** (39 až 50) · 39/40 | **47** (43 až 70) · 32/40 | **53** (49 až 62) · 18/20 | **–** (60 až –) · 9/20 |
| Důl objeven |  | **19** (17 až 21) | **21** (18 až 24) | **26** (21 až 30) | **28** (24 až 32) |
| Vrchol objeven |  | **33** (30 až 38) | **36** (31 až 42) · 39/40 | **41** (37 až 45) | **66** (45 až 79) · 17/20 |
| První hrdina Level 4 |  | **12** (10 až 13) | **13** (11 až 14) | **16** (15 až 18) | **14** (13 až 15) |
| První hrdina Level 6 | 45–50 | **29** (28 až 32) | **31** (29 až 34) | **39** (36 až 40) | **36** (36 až 43) |
| Čtyři hrdinové Level 5 |  | **22** (21 až 32) | **29** (23 až 37) | **32** (29 až 41) · 19/20 | **47** (38 až 58) |
| Výbava 4 (průměr party) |  | **20** (18 až 22) | **24** (21 až 28) | **28** (25 až 32) | **29** (26 až 33) |
| Výbava 7 (strop) | kolem Vrcholu | **45** (40 až 55) · 37/40 | **52** (44 až 67) · 33/40 | **59** (54 až 68) · 17/20 | **–** (68 až –) · 8/20 |
| 8 trinketů (plná parta) |  | **18** (16 až 21) | **23** (19 až 26) | **27** (24 až 31) | **22** (19 až 30) |
| Všech 9 domů |  | **8** (7 až 8) | **8** (7 až 8) | **8** (8 až 8) | **8** (8 až 8) |
| Vesnice úplně hotová | poslední čtvrtina | **43** (41 až 47) | **46** (43 až 52) | **48** (45 až 52) | **54** (47 až 59) |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 2 | 3 | 3 | 7 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 0 |
| Zlato v pokladně, když padne Krakonoš | 6 085 | 5 717 | 6 038 | 4 838 |
| Zlato v pokladně na konci | 164 037 | 67 207 | 100 794 | 5 339 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 1 981 g | 1 625 g | 1 | 78 % | 3 |
| 11–20 | 2 758 g | 2 807 g | 5 | 41 % | 9 |
| 21–30 | 3 408 g | 3 270 g | 7 | 45 % | 10 |
| 31–40 | 4 214 g | 3 545 g | 8 | 50 % | 13 |
| 41–50 | 4 878 g | 3 003 g | 9 | 75 % | 15 |
| 51–80 | 6 273 g | 2 137 g | 4 | 97 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 81 | 99 % | 0 | 0.01 | 8 |
| Relics of the House (`gather`, 8 míst.) | 81 | 99 % | 0 | 0.01 | 11 |
| The Servants’ Wing (`medium`, 10 míst.) | 90 | 89 % | 0 | 0.04 | 14 |
| The Deep Winter (`long`, 12 míst.) | 83 | 96 % | 0 | 0.01 | 22 |
| Dismiss the Steward (`boss`, 9 míst.) | 89 | 90 % | 4 | 0.26 | 17 |
| The Chained Guest (`captive`, 9 míst.) | 80 | 100 % | 0 | 0.00 | 16 |
| Below the Frost Line (`adit`, 8 míst.) | 86 | 93 % | 0 | 0.01 | 22 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 82 | 98 % | 0 | 0.00 | 24 |
| The Dead Pumps (`pumps`, 11 míst.) | 88 | 91 % | 0 | 0.01 | 29 |
| The Thirteenth Level (`level13`, 13 míst.) | 79 | 99 % | 0 | 0.00 | 37 |
| The Last Shift (`lastshift`, 9 míst.) | 81 | 99 % | 0 | 0.01 | 29 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 87 | 92 % | 1 | 0.26 | 31 |
| The Pilgrim Steps (`steps`, 8 míst.) | 82 | 96 % | 0 | 0.01 | 36 |
| The Weather Crosses (`crosses`, 10 míst.) | 80 | 98 % | 0 | 0.01 | 37 |
| The Wolf Road (`wolfroad`, 11 míst.) | 81 | 94 % | 0 | 0.04 | 41 |
| Before the Storm (`storm`, 13 míst.) | 89 | 80 % | 0 | 0.08 | 45 |
| The Hermit’s Cell (`hermit`, 9 míst.) | 80 | 98 % | 0 | 0.01 | 42 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 90 | 79 % | 14 | 1.18 | 45 |
| The Unpaid Toll (`tollgaol`, 5 míst.) | 80 | 100 % | 0 | 0.03 | 5 |
| Hard Labour (`bridewell`, 5 míst.) | 96 | 83 % | 0 | 0.15 | 18 |
| The Forgotten Cell (`coldkeep`, 5 míst.) | 90 | 89 % | 0 | 0.17 | 32 |

### Jeden souboj čerstvé party
Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.

| Souboj (výhry / ztráta životů) | L3g3s3 | L4g4s4 | L5g6s6 | L6g7s7 |
|---|---|---|---|---|
| Cesta za campem 5 | 100 % / −15% | 100 % / −11% | 100 % / −7% | 100 % / −5% |
| Cesta za campem 10 | 100 % / −32% | 100 % / −24% | 100 % / −15% | 100 % / −11% |
| Cesta za campem 15 | 96 % / −52% | 100 % / −33% | 100 % / −17% | 100 % / −15% |
| Cesta za campem 20 | 56 % / −88% | 85 % / −67% | 100 % / −33% | 100 % / −23% |
| Cesta za campem 25 | 48 % / −89% | 71 % / −68% | 99 % / −37% | 100 % / −23% |
| Steward | 99 % / −40% | 100 % / −23% | 100 % / −15% | 100 % / −12% |
| Perkmistr | 46 % / −95% | 91 % / −78% | 100 % / −40% | 100 % / −24% |
| Krakonoš | 0 % / −100% | 0 % / −100% | 29 % / −97% | 81 % / −75% |
<!-- sim:report:end -->

## Co s čím hýbe
Změřeno 2026-12-21/22 při ladění, vždy proti tehdejší verzi hry. Směr platí dál, přesná čísla se mezitím posunula: před použitím přeměř.

| Páka | Co udělala |
|---|---|
| Cena výbavy (`shop.gearPrice`) | Nejsilnější páka na tempo celé hry, ale choulostivá: při 275 g místo 225 g porazil přizpůsobivý bot Krakonoše jen ve 3 z 12 kampaní (při 225 g v 9), při 175 g padl Krakonoš o 4–19 týdnů dřív. |
| Strop výbavy (`shop.gearCap` 7) | Do Krakonoše tempo nemění, potom zastaví nekonečný růst. |
| Trinkety (`treasureTrinketChance`, `victoryTrinketChance`) | Jedna z největších sil v rukou hráče: s nimi padl Krakonoš o 9–12 týdnů dřív než bez nich. Parta jich unese 8. |
| Odměna za camp (`exterior.campPay` 250 + `campPayStep` 40 × N, `runCamps` 5) | Nahradila násobení zlata podle party, zlato za krok i bonus za campy (2026-12-23, report před a po). Bossové padají ve stejných týdnech v rámci šumu, slabší hráč porazil Krakonoše v 9 z 20 kampaní místo 4. Příjem hráče v týdnech 1–20 o 9–12 % nižší, 21–40 o 17–21 % nižší, od 51 skoro stejný. Základ 300 místo 250: týdny 1–10 jen o 3 % víc, tempo stejné. |
| Strop výpravy (`exterior.runCamps`) | Drží, že se nevyplatí farmit od vesnice: vybavené partě by bez něj nekonečná výprava od kraje vydělala víc než start z campu 10. Kdo se od kraje vesnice nehne, vydělává nejvýš ~3 900 g týdně a žádného bosse neporazí (10 kampaní). |
| Růst kořisti s hloubkou (`scale.lootPerCamp`) | .09 → .05 posunulo Krakonoše o 6–9 týdnů a zlato v týdnu 60 snížilo asi na třetinu. **Nezapnuto**, připravené pro pozdní zlato. |
| Ceny posledních vylepšení domů | Jen Lv 3 (Kovárna a Cech Lv 4–5): vesnice hotová o ~18 týdnů později a kampaň to nezpomalilo. |
| Síla bossů (jejich `hp` a `dmg` v `ENEMIES`) | Poškození bolí víc než životy (ty hlavně prodlužují boj). Boss bral polovinu růstu lokace a připravenou partu stál jen 20 % životů. |
| Odpověď nepřátel na dovednosti (`combat.foeSkill`) | Od campu 4 +1,8 % životů a +1,35 % poškození za camp. S .015 od campu 3 silný hráč skoro beze změny, ale slabší pohřbil 15 hrdinů místo 11–12; s .013 od campu 5 padl Krakonoš v týdnu 41 místo 50 (bossové byli přitom nastavení trochu jinak, `bossOwn`). |
| Učení od veteránů (`quests.catchUpXp`) | Celá čtveřice Level 5 o ~5–8 týdnů dřív, první Level 6 beze změny. |
| Pracoviště (`works`) | Dvojnásobný výnos ~380 g týdně (16 % příjmu), tempo bossů beze změny. Týden doma: méně peněz, zneužít nejde. |
| Olej na Cestě | 0 → 8 lahví: silná parta (L5 g6) dojde o 1–5 campů dál, nejvíc při startu od vesnice. Slabé partě na hraně sil navíc lahve nepomohou. |
| Vyhýbání bojům | Příjem i bossové stejně jako při bojování, Level 4 o 3–4 týdny později. Utíkat z každého boje stojí ~30 % výdělku a hodně stresu. |
| Světlice | Pojistka: bez ní umírá na Cestě 3–5× víc hrdinů. Jak často se používá, záleží na opatrnosti hráče (návrat při 50 / 65 / 80 % životů). |

## Další naměřené údaje
- **XP pro hrdinu za výpravu** (~3 500 výprav, před učením od veteránů a bonusem za bosse): Cesta v průměru 2,1 (návrat z campu 3,0–3,3, ústup nebo světlice 1,6–1,9), lokace 1,9
  (většina vyhraných misí 2,0–2,8, sběr a kříže 1,2–1,8, ústup 0,4–1,0). První výhra nad bossem dnes dává +2 navíc.
- **Cena výbavy celé party** (4 hrdinové, zbraň + zbroj + dovednost, bez slevy pro nízké úrovně): do úrovně 3 16 200 g, do 5 40 500 g, do 7 75 600 g. Smrt vybaveného hrdiny stojí hlavně výbavu, ne nábor.
- **Dědictví:** do týdne 20 / 40 / 60 přiteče asi 70 / 140 / 210 ◆ a 57 / 118 / 180 ♟; všechna vylepšení stojí 180 ◆ + 163 ♟.
- **Z čeho je pozdní zlato** (týden 41+, před úpravou trinketů a před odměnou za camp, dnes už neplatí): zhruba dvě třetiny z bojů na Cestě, čtvrtina z nálezů, zbytek pracoviště.
- **Co stojí za kolik v rukou bota** (týden, kdy padl Krakonoš, dva způsoby startu; před úpravou trinketů a bossů): bez ničeho 53 / 63, předměty v boji 53 / 58, kuriozity 57 / 65, taktika 61 / 50, trinkety 44 / 51, všechno 40 / 45.

## Chybí uprostřed kampaně zlato? (2026-12-23)
384 kampaní × 60 týdnů: silný hráč, běžný (trinkety a předměty, bez taktiky a pracovišť, vybavuje 6 hrdinů) a slabší; vždy 32 na políčko, před odměnou za camp → po ní.
| | Silný | Běžný | Slabší |
|---|---|---|---|
| Příjem týdně, týdny 31–40 | 5 952 → 4 928 g | 3 352 → 3 505 g | 2 125 → 2 380 g |
| Výbava party, týdny 21–30 | 4,3 → 4,3 | 3,0 → 3,0 | 3,1 → 3,2 |
| Výbava party, týdny 31–40 | 5,7 → 5,6 | 4,1 → 4,3 | 4,0 → 4,2 |
| Perkmistr / Krakonoš (týden) | 32 / 43 → 32 / 44 | 44 / – → 41 / 57 | 48 / – → 42 / – |

**Nechybí:** pokles příjmu se týká jen silného hráče a na výbavě ani bossech není vidět. Zlato je ale hlavní páka tempa: o čtvrtinu víc v týdnech 15–45 posunulo běžnému hráči
Krakonoše z týdne 57 na 49, o čtvrtinu míň Perkmistra z 41 na 47 (silnému 44 → 41, resp. 48).

## Co jsme zkusili a nepomohlo
- **Strop výbavy 6:** stačil by na Krakonoše v souboji, ale nenechal by rezervu pro finální lokaci.
- **Dražší domy** (Opatství 1 800 g, Sanatorium 3 000 g): devátý dům jen o 5 týdnů později, zato Steward taky.
- **Pevná cena ve zlatě u posledních vylepšení:** trefí chudé hráče, bohaté ne; výhry nad Krakonošem 34 → 22 ze 48.
- **Víc XP z bojů pro všechny (+25 %):** první Level 6 už v týdnu 36, potom není kam růst.
- **Silnější Steward:** 9 vyhlazených part na 57 pokusů (předtím 3 na 47). Chodí na něj mladé party.
- **Stejné zesílení všech bossů:** Steward se stane pastí a pozdní bossové zůstanou snadní.
- **Dlouhá mise v Zámku:** druhý odpočinek ani o camp slabší nepřátelé nic nezměnili; pomohlo o jednu místnost (jeden boj) méně.
- **Léčba špatných vlastností u pochodujícího hrdiny:** týden mimo stojí víc, než vlastnost ubírá.

## Známá slabá místa
- **Pozdní zlato:** po Krakonošovi se hromadí, není za co utrácet. Čeká na finální lokaci (příprava velké výpravy) nebo na opakované questy, které neplatí zlatem.
- **Slovo na ukazatelích Cesty hodnotí jeden souboj**, ne celou výpravu (questy už ano, 2026-12-27).
- **Bossové padají silnému botovi dřív než cíl:** Perkmistr v týdnu 29 místo 35–40, Krakonoš 46 místo 55–60 (dřív 28 a 39); opatrnějším botům 33–36 a 47–53. Návrhy: `docs/PLAN-PACE.md`.
- **První týdny jsou po odměně za camp o něco pomalejší** (výbava party v týdnu 5 ø 0,3–0,4 místo 0,5–0,7), do týdne ~14 se to srovná. Steward tím těžší není: první pokus skončil
  vyhlazením v 11 z 96 kampaní před změnou i po ní.
- **Slabší hráč má pozdní hru těžkou:** každý třetí tah náhodný a bez pracovišť porazí Krakonoše do týdne 80 v 9 z 20 kampaní a ztratí medián 7 hrdinů. Mezi sadami seedů to hodně kolísá. Ověřit hraním.
