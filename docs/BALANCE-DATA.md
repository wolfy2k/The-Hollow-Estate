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
- 2026-12-27: tři malé věznice (campy 3, 10, 18), každá záchrana osvobodí jednoho hrdinu a jen jednou (The Chained Guest se nevrací). Týdny 21–30 (24 kampaní, `player` bot):
  lehkých soubojů 66 → 60 % (nepozorný) a 69 → 62 % (silný), Perkmistr o 3 týdny později, Krakonoš poražen 12 → 11 a 21 → 22 z 24. Přidaná místa: přeměřit na konci bloku.
- 2026-12-24: ohlášené velké útoky, chytřejší nepřátelé, oblasti na Cestě, odkrytý nepřítel, nepřátelé až 1,35x odolnější (Camp 18), oheň v campu vrátí 90 % chybějících životů.
  Lehkých soubojů o 10–12 bodů méně, nepozorný hráč porazí Krakonoše v 62 % kampaní místo 78 %, silný beze změny (`docs/PLAN-FUN.md`). Bot čte stíny místo záměrů. Přeměřit, až bude hotový celý blok.
- 2026-12-24, stavba trvá týden a vždy jen jedna (domy i upgrady). Změřeno cíleně, 60 týdnů, před → po. Silný hráč (40 kampaní): 9 domů týden 4 → 8, týdny s něčím novým ve vesnici 11–20 29 % → 100 %, 21–30 26 % → 55 %, Steward 16 → 15, Perkmistr 28 → 28, Krakonoš 39 → 39 (36 → 33 ze 40 kampaní), vyhlazené party celkem 2 → 8. Slabší hráč (24 kampaní): 9 domů 5 → 8, vyhlazené party 17 → 14. Tabulky níž jsou ještě před touto změnou.
- 2026-12-24, i pracoviště za vesnicí se staví týden ve stejné frontě. Silný hráč (40 kampaní, 60 týdnů, důl a chata), před → po: obě pracoviště stojí v týdnu 10 → 10, týdny s něčím novým 21–30 55 % → 76 % (upgrady se o dva týdny posunou), Steward 15, Perkmistr 28 a Krakonoš 39 beze změny (33 → 36 ze 40 kampaní), vyhlazené party celkem 8 → 5. Slabší hráč pracoviště v simulaci nestaví.
- 2026-12-24, návštěvy ve vesnici (`TUNE.visits`, bot odpovídá podle pravidel v hlavičce `tools/sim/campaign.mjs`, asi 24 odpovědí za kampaň). 60 týdnů, bez návštěv → s nimi. Silný hráč (64 kampaní): vesnice hotová týden 41 → 41, Steward 15, Perkmistr 28 a Krakonoš 40 beze změny (54 → 55 ze 64), vyhlazené party 12 → 13, medián zlata v týdnu 40 12 100 → 14 300, úroveň party v týdnu 40 5,25 → 5,75. Slabší hráč (90 kampaní): vesnice hotová 58 → 57, Steward 19 → 18, Perkmistr 50 → 56 (52 → 49 z 90), Krakonoš 13 → 13 z 90, vyhlazené party 56 → 56. Čísla návštěv se proto neladila.
- 2026-12-25, **nová Horská cesta** (`js/expedition-paths.js`: dlouhá klidná a krátká cesta s nepřáteli, odbočky, lucerna ubývá 10–12 za křižovatku místo 6–8, jistá odměna za ⚔⚔⚔ a ve skrýši). 40 kampaní, 60 týdnů, před → po. Neopatrný: Krakonoš 73 % → 68 %, střední týden 48 → 50. Silný: 90 % → 88 %, týden 39 → 40. Zkažených výprav o 10–15 bodů méně. Tabulky níže o Cestě (boje na tábor, světlo, zlato za tábor) platí pro cestu starou. Podrobně `docs/PLAN-ROAD.md`.
- 2026-12-25, **lidé na cestě** (`TUNE.people`, 10 postav) a sázka od ohně k sázkaři. 40 kampaní, 60 týdnů: neopatrný 68 % → 63 %, silný 88 % → 88 % (rozdíly v rámci náhody). Sázek je místo asi 30 za kampaň jen kolem 6.
- 2026-12-25, **druhé nabídky pro toho, kdo nemá čím platit** (`alt`) a sázkař až za prvním táborem výpravy. Neopatrný 64 % → 63 % (140 kampaní), silný 84 % → 84 % (80). Setkání bez jediné možné nabídky: asi 10 % → 1 % (dřív hlavně sázkař na prvním úseku, kde parta nemá zlato). Druhou nabídku hráč vidí asi u 4 % setkání. Sázek za kampaň: neopatrný 4 → 5, silný 7 → 9.
- 2026-12-25, **uhlířka dává 2 oleje do batohu** (`TUNE.people.charcoal.oil`) místo +40 světla rovnou do lucerny. 20 kampaní na hráče: Krakonoš neopatrný 11/20 → 11/20, silný 18/20 → 19/20 (v rámci náhody).
- 2026-12-25, **písař 1 → 2 XP** (`TUNE.people.scribe.xp`), ranhojič prodává obvaz vždy, voják bez jídla bere 1 olej místo 20 světla. 40 kampaní na hráče: Krakonoš neopatrný 23/40 → 24/40, silný 36/40 → 36/40, týdny ±3 (v rámci náhody).
- 2026-12-26, **cesta uklidňuje méně** (oheň `exterior.restCalm` 8 → 4, tichá cesta `quietCalm` 5–9 → 2–4; přístřešek dál −8), **slovo Fit počítá i sestavu** (`lineupOdds`; XP dál jen výbava a úroveň) a **questy doporučují stejný balík jako Cesta**. Hrdina s 65 stresu odloží na výpravě ke Campu 1 asi 12 (dřív 19), ke Campu 3 asi 30 (dřív 45); kam parta dojde, se nemění. 16 kampaní na hráče: Krakonoš neopatrný 9/16 → 13/16, silný 16/16 → 14/16 (v rámci náhody).
- 2026-12-27, **bossové berou násobek svého campu jako každý nepřítel** (vlastník; zvláštní podíly `bossOwn` zrušeny, místo nich vlastní životy a poškození: Správce 150 → 106, Perkmistr 185 → 224, Krakonoš 190 → 219).
  Souboje jsou stejné (200 na buňku, 7 part). Nové je jen slovo Fit (`setRef` 525, `setExp` .75): Krakonoš je pro nejlepší partu Hard, ne Fair. Bot proto chodí na bosse i při Hard (`--bossFit`). 8 kampaní na hráče: bossové padli
  v podobných týdnech, neopatrný porazil Krakonoše 5/8 → 5/8, silný 8/8 → 7/8, neopatrný ztratil víc hrdinů (medián 2 → 7; malý vzorek).
- 2026-12-27, **Perkmistr o něco slabší** (224 → 205 životů, poškození 19,5–33,7 → 16,1–27,9), aby bossové sílili popořadě. Parta L5g5s5 u něj ztratí 53 % životů místo 66 %, L6g7s7 27 % místo 32 %; Krakonoš beze změny.
- (tabulky níž obsahují vše do 2026-12-23: odměnu za camp, nové dovednosti, přepady na 30 % a bota, který vždy bere léčitele; část „Chybí uprostřed kampaně zlato?“ je ještě se starými dovednostmi)
- 2026-12-27, **útěk v lokacích jako na Cestě** (zpět do předchozí místnosti, nepřátelé svou drží, stojí i zlato a světlo; místnost s nepřáteli je prozkoumaná až po výhře). Bot nepřátele dřív útěkem obcházel. 40 kampaní, 60 týdnů, před → po:
  z výprav do lokací skončí ústupem 4 % → 19 % (nejvíc „prozkoumej“: The Deep Winter 9 → 48, Before the Storm 3 → 31, The Servants’ Wing 5 → 36 ústupů), padlí na kampaň 2,9 → 4,4, Krakonoš 33 → 26 ze 40, Summit týden 30 → 34, medián zlata na konci 67 tis. → 18 tis. Proto další řádek.
- 2026-12-27, **méně místností s nepřáteli v lokacích** (majitel): `TUNE.expedition.foeRooms` .45 → .36, tj. o jednu méně všude kromě nejkratší výpravy (7 místností: dál 3). Stejných 40 kampaní, .45 → .36:
  ústupy 19 % → 12 %, padlí 4,4 → 2,8, medián zlata 18 → 46 tis., Krakonoš 26 → 28 ze 40, zlato na výpravu beze změny (2 150 → 2 180). Zkoušeno i .30 (ústupy 11 %, skoro nic navíc) a .25 (7 %, téměř stará obtížnost,
  ale jen 2–3 boje na výpravu a vlčí lov bez náhradní smečky).
- 2026-12-27, **opravy úkolů na Vrcholu**: The Weather Crosses má vždy 3 souboje, skrýš a odpočinek (10 míst místo 9; dřív majáky braly místo nepřátelům, často 0–1 souboj),
  a vyhaslá lucerna maják nezapálí; na The Wolf Road je Alfa ve 3 ze 4 smeček (`huntSpare` 1 → 0). Vlčí lov L6g7s7, 120 výprav: výhry 102 → 97, L4g5s5 22 → 9.

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2026-12-23, verze `e8b8188`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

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
| Steward poražen | 15–20 | **16** (15 až 17) | **16** (15 až 18) | **16** (15 až 18) | **18** (16 až 22) |
| Perkmistr poražen | 35–40 | **28** (27 až 29) | **29** (27 až 34) · 39/40 | **29** (28 až 30) | **–** (34 až –) · 10/20 |
| Krakonoš poražen | 55–60 | **39** (37 až 43) · 38/40 | **42** (38 až 51) · 34/40 | **40** (37 až 49) | **–** (– až –) · 3/20 |
| Důl objeven |  | **19** (18 až 21) | **20** (18 až 23) | **20** (19 až 21) | **27** (22 až 41) · 19/20 |
| Vrchol objeven |  | **30** (29 až 32) | **33** (30 až 38) · 39/40 | **31** (30 až 32) | **–** (51 až –) · 9/20 |
| První hrdina Level 4 |  | **12** (11 až 13) | **12** (11 až 13) | **13** (13 až 16) | **15** (14 až 17) |
| První hrdina Level 6 | 45–50 | **29** (28 až 30) | **29** (28 až 32) · 39/40 | **32** (31 až 35) | **39** (36 až 77) · 16/20 |
| Čtyři hrdinové Level 5 |  | **23** (20 až 28) | **25** (20 až 29) | **27** (22 až 33) | **71** (30 až –) · 11/20 |
| Výbava 4 (průměr party) |  | **19** (17 až 20) | **19** (17 až 22) | **20** (18 až 21) | **24** (21 až 41) · 19/20 |
| Výbava 7 (strop) | kolem Vrcholu | **37** (36 až 42) · 39/40 | **36** (35 až 40) · 39/40 | **40** (37 až 45) | **–** (76 až –) · 6/20 |
| 8 trinketů (plná parta) |  | **17** (15 až 19) | **18** (16 až 21) | **20** (16 až 22) | **27** (20 až 31) |
| Všech 9 domů |  | **4** (4 až 5) | **4** (4 až 5) | **5** (5 až 5) | **5** (5 až 6) |
| Vesnice úplně hotová | poslední čtvrtina | **41** (39 až 42) | **38** (36 až 42) · 39/40 | **40** (37 až 42) | **61** (53 až 65) · 19/20 |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 1 | 2 | 2 | 12 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 1 |
| Zlato v pokladně, když padne Krakonoš | 16 128 | 18 957 | 21 163 | 2 062 |
| Zlato v pokladně na konci | 374 319 | 189 253 | 371 704 | 1 900 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 1 935 g | 1 725 g | 5 | 78 % | 3 |
| 11–20 | 3 029 g | 2 921 g | 4 | 34 % | 9 |
| 21–30 | 3 679 g | 3 424 g | 3 | 22 % | 13 |
| 31–40 | 5 621 g | 4 003 g | 10 | 57 % | 17 |
| 41–50 | 8 732 g | 2 369 g | 6 | 96 % | 18 |
| 51–80 | 9 295 g | 1 102 g | 5 | 99 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 82 | 98 % | 0 | 0.01 | 9 |
| Relics of the House (`gather`, 8 míst.) | 81 | 99 % | 0 | 0.01 | 10 |
| The Servants’ Wing (`medium`, 10 míst.) | 89 | 90 % | 0 | 0.04 | 11 |
| The Deep Winter (`long`, 12 míst.) | 96 | 83 % | 0 | 0.08 | 13 |
| Dismiss the Steward (`boss`, 9 míst.) | 82 | 98 % | 1 | 0.12 | 16 |
| The Chained Guest (`captive`, 9 míst.) | 440 | 100 % | 0 | 0.00 | 20 |
| Below the Frost Line (`adit`, 8 míst.) | 80 | 100 % | 0 | 0.00 | 22 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 80 | 100 % | 0 | 0.00 | 24 |
| The Dead Pumps (`pumps`, 11 míst.) | 80 | 100 % | 0 | 0.01 | 26 |
| The Thirteenth Level (`level13`, 13 míst.) | 81 | 98 % | 0 | 0.04 | 27 |
| The Last Shift (`lastshift`, 9 míst.) | 41 | 100 % | 0 | 0.00 | 26 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 81 | 98 % | 2 | 0.28 | 28 |
| The Pilgrim Steps (`steps`, 8 míst.) | 80 | 99 % | 0 | 0.01 | 33 |
| The Weather Crosses (`crosses`, 9 míst.) | 79 | 100 % | 0 | 0.00 | 33 |
| The Wolf Road (`wolfroad`, 11 míst.) | 90 | 87 % | 0 | 0.06 | 35 |
| Before the Storm (`storm`, 13 míst.) | 82 | 96 % | 0 | 0.04 | 37 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 81 | 89 % | 9 | 0.77 | 39 |

### Jeden souboj čerstvé party
Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.

| Souboj (výhry / ztráta životů) | L3g3s3 | L4g4s4 | L5g6s6 | L6g7s7 |
|---|---|---|---|---|
| Cesta za campem 5 | 100 % / −12% | 100 % / −9% | 100 % / −5% | 100 % / −4% |
| Cesta za campem 10 | 100 % / −21% | 100 % / −16% | 100 % / −11% | 100 % / −7% |
| Cesta za campem 15 | 98 % / −38% | 100 % / −24% | 100 % / −13% | 100 % / −11% |
| Cesta za campem 20 | 94 % / −52% | 98 % / −40% | 100 % / −17% | 100 % / −15% |
| Cesta za campem 25 | 79 % / −70% | 96 % / −54% | 100 % / −28% | 100 % / −19% |
| Steward | 99 % / −40% | 100 % / −23% | 100 % / −15% | 100 % / −12% |
| Perkmistr | 33 % / −98% | 73 % / −91% | 99 % / −52% | 100 % / −31% |
| Krakonoš | 0 % / −100% | 0 % / −100% | 29 % / −97% | 80 % / −75% |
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
- **Fit hodnotí jeden souboj**, ne řadu soubojů za sebou: u dlouhých misí slibuje víc pohody, než jaká čeká.
- **Krakonoš padá silnému botovi dřív než cíl** (týden 39–42 místo 55–60) a Perkmistr taky (28–29 místo 35–40); návrhy, co s tím: `docs/PLAN-PACE.md`.
- **První týdny jsou po odměně za camp o něco pomalejší** (výbava party v týdnu 5 ø 0,3–0,4 místo 0,5–0,7), do týdne ~14 se to srovná. Steward tím těžší není: první pokus skončil
  vyhlazením v 11 z 96 kampaní před změnou i po ní.
- **Slabší hráč má pozdní hru velmi těžkou:** bez trinketů, taktiky a pracovišť porazí Krakonoše do týdne 80 ve 3 z 20 kampaní a ztratí medián 12 hrdinů. Mezi sadami seedů
  to hodně kolísá (dřív 4 z 20, 9 z 20, 4 z 20, 16 z 24 a 9 z 20), takže síla efektu není jistá, směr ano. Ověřit hraním.
