# Naměřená data o vyvážení hry

Podklad pro každou další práci na vyvážení: **než změníš číslo, podívej se sem.** Přeměřuje se jen zřídka, viz „Kdy přeměřit“. Jak simulátor funguje a co umí bot: `docs/BALANCE-TOOLS.md`. Rozhodnutí vlastníka jsou v `docs/DESIGN-*.md`,
otevřené úkoly v `TODO.md`. Tabulky mezi značkami přepisuje příkaz, zbytek je psaný ručně.

## Jak s čísly zacházet
- **Bot není hráč.** Neplánuje dopředu, nemění dovednosti, neopakuje questy. „Hráč“ a „Slabší“ jsou krajní odhady, skutečný člověk bude nejspíš mezi nimi.
  Žádné číslo tu není ověřené hraním skutečných lidí.
- **Kampaň je chaotická:** jeden nákup posune všechno po něm. Medián z 20 kampaní se mezi sadami seedů liší klidně o 5–10 týdnů a výhry o pár kusů.
  Menší rozdíl neber jako výsledek; použij aspoň 40 kampaní a závěr ověř na jiných seedech (`--seed=`).
- **„Bot to nezvládl“ může znamenat „ani to nezkusil“.** Na quest jde jen při Fit Comfortable, na bosse při Fair (`--fit`, `--bossFit`). Ověř to přímo v `fights`.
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
- (nic, tabulky níž obsahují vše do 2026-12-23 včetně odměny za camp)

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2026-12-23, verze `701f5a5 + neuložené změny`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

### Kdo hraje
| Hráč | Kampaní | Jak hraje | Příznaky `campaign` |
|---|---|---|---|
| Hráč | 40 | začíná na Cestě nejvýš tam, kde je to pro partu ještě pohodlné | `--from=par` |
| Přizpůsobivý | 40 | začíná pod nejlepším campem, po ztrátě hrdiny couvne | `--from=adapt` |
| Vyhýbavý | 20 | vybírá cesty bez boje a po ztrátě zůstane týden doma | `--from=par --boards=dodge --home=1` |
| Slabší | 20 | bez trinketů, předmětů v boji, taktiky a pracovišť | `--from=par --can=none --works=none` |

### Tempo kampaně
Týden: **medián** (čtvrtiny). `n/N` = kolik kampaní to do konce stihlo, pokud ne všechny; pomlčka = polovina nestihla.

| Týden, kdy nastane | Cíl | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|---|
| Steward poražen | 15–20 | **18** (17 až 22) | **21** (17 až 23) | **18** (16 až 21) | **24** (19 až 27) |
| Perkmistr poražen | 35–40 | **34** (30 až 40) | **35** (32 až 38) | **32** (28 až 36) | **50** (44 až –) · 13/20 |
| Krakonoš poražen | 55–60 | **47** (42 až 52) · 37/40 | **46** (43 až 53) · 39/40 | **43** (40 až 50) | **–** (60 až –) · 9/20 |
| Důl objeven |  | **24** (21 až 28) | **26** (24 až 30) | **22** (20 až 26) | **36** (29 až 41) · 19/20 |
| Vrchol objeven |  | **36** (33 až 42) | **38** (36 až 44) | **33** (31 až 39) | **70** (47 až –) · 13/20 |
| První hrdina Level 4 |  | **14** (12 až 15) | **14** (13 až 16) | **17** (14 až 18) | **17** (16 až 18) |
| První hrdina Level 6 | 45–50 | **33** (30 až 38) | **35** (31 až 36) | **36** (35 až 39) | **44** (40 až 50) · 18/20 |
| Čtyři hrdinové Level 5 |  | **33** (26 až 45) | **33** (25 až 36) | **34** (27 až 50) | **55** (41 až –) · 12/20 |
| Výbava 4 (průměr party) |  | **23** (21 až 27) | **22** (20 až 27) | **21** (19 až 26) | **34** (28 až 39) · 19/20 |
| Výbava 7 (strop) | kolem Vrcholu | **45** (40 až 48) | **40** (37 až 44) | **41** (39 až 46) | **–** (55 až –) · 9/20 |
| 8 trinketů (plná parta) |  | **19** (16 až 23) | **18** (16 až 21) | **18** (15 až 21) | **30** (28 až 37) |
| Všech 9 domů |  | **5** (4 až 6) | **5** (4 až 6) | **5** (5 až 6) | **5** (5 až 6) |
| Vesnice úplně hotová | poslední čtvrtina | **44** (40 až 47) | **41** (39 až 44) | **40** (37 až 44) | **61** (57 až 66) · 19/20 |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 4 | 2 | 2 | 10 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 0 |
| Zlato v pokladně, když padne Krakonoš | 21 436 | 31 950 | 16 473 | 5 714 |
| Zlato v pokladně na konci | 335 025 | 214 945 | 372 598 | 5 714 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 1 677 g | 1 539 g | 8 | 89 % | 4 |
| 11–20 | 2 377 g | 2 216 g | 11 | 40 % | 9 |
| 21–30 | 2 912 g | 2 810 g | 12 | 28 % | 11 |
| 31–40 | 4 746 g | 3 637 g | 9 | 51 % | 16 |
| 41–50 | 7 636 g | 3 245 g | 6 | 77 % | 18 |
| 51–80 | 9 648 g | 952 g | 3 | 98 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 80 | 100 % | 0 | 0.03 | 11 |
| Relics of the House (`gather`, 8 míst.) | 83 | 96 % | 0 | 0.04 | 12 |
| The Servants’ Wing (`medium`, 10 míst.) | 87 | 92 % | 0 | 0.08 | 13 |
| The Deep Winter (`long`, 12 míst.) | 115 | 70 % | 0 | 0.14 | 18 |
| Dismiss the Steward (`boss`, 9 míst.) | 93 | 86 % | 9 | 0.54 | 20 |
| The Chained Guest (`captive`, 9 míst.) | 469 | 99 % | 3 | 0.03 | 23 |
| Below the Frost Line (`adit`, 8 míst.) | 81 | 99 % | 0 | 0.01 | 27 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 81 | 99 % | 0 | 0.01 | 29 |
| The Dead Pumps (`pumps`, 11 míst.) | 80 | 100 % | 0 | 0.00 | 30 |
| The Thirteenth Level (`level13`, 13 míst.) | 83 | 96 % | 0 | 0.04 | 31 |
| The Last Shift (`lastshift`, 9 míst.) | 14 | 100 % | 0 | 0.00 | 29 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 85 | 94 % | 4 | 0.47 | 34 |
| The Pilgrim Steps (`steps`, 8 míst.) | 82 | 98 % | 0 | 0.01 | 39 |
| The Weather Crosses (`crosses`, 9 míst.) | 80 | 100 % | 0 | 0.00 | 40 |
| The Wolf Road (`wolfroad`, 11 míst.) | 84 | 95 % | 0 | 0.04 | 41 |
| Before the Storm (`storm`, 13 míst.) | 81 | 99 % | 0 | 0.02 | 43 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 83 | 92 % | 4 | 0.52 | 46 |

### Jeden souboj čerstvé party
Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.

| Souboj (výhry / ztráta životů) | L3g3s3 | L4g4s4 | L5g6s6 | L6g7s7 |
|---|---|---|---|---|
| Cesta za campem 5 | 100 % / −12% | 100 % / −9% | 100 % / −5% | 100 % / −3% |
| Cesta za campem 10 | 100 % / −23% | 100 % / −19% | 100 % / −11% | 100 % / −7% |
| Cesta za campem 15 | 99 % / −35% | 100 % / −26% | 100 % / −15% | 100 % / −9% |
| Cesta za campem 20 | 94 % / −50% | 100 % / −32% | 100 % / −20% | 100 % / −14% |
| Cesta za campem 25 | 86 % / −55% | 96 % / −45% | 100 % / −23% | 100 % / −16% |
| Steward | 100 % / −31% | 100 % / −24% | 100 % / −13% | 100 % / −9% |
| Perkmistr | 8 % / −99% | 41 % / −91% | 99 % / −58% | 100 % / −47% |
| Krakonoš | 0 % / −100% | 4 % / −98% | 64 % / −82% | 90 % / −68% |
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
| Síla bossů (`locations.bossOwn`) | Poškození bolí víc než životy (ty hlavně prodlužují boj). Boss bral polovinu růstu lokace a připravenou partu stál jen 20 % životů. |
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
- **Fit hodnotí jeden souboj**, ne řadu soubojů za sebou: u dlouhých misí slibuje víc pohody, než jaká čeká.
- **Krakonoš padá silnému botovi dřív než cíl** (týden 43–47 místo 55–60).
- **První týdny jsou po odměně za camp o něco pomalejší** (výbava party v týdnu 5 ø 0,3–0,4 místo 0,5–0,7), do týdne ~14 se to srovná. Steward tím těžší není: první pokus skončil
  vyhlazením v 11 z 96 kampaní před změnou i po ní.
- **Slabší hráč má pozdní hru velmi těžkou:** bez trinketů, taktiky a pracovišť porazí Krakonoše do týdne 80 v 9 z 20 kampaní a ztratí medián 10 hrdinů. Mezi sadami seedů
  to hodně kolísá (dřív 4 z 20, 16 z 24 a 9 z 20), takže síla efektu není jistá, směr ano. Ověřit hraním.
