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
- (nic; naposledy přeměřeno 2026-12-23 po předělání dovedností, `docs/PLAN-SKILLS.md`)

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2026-12-23, verze `c0a4358`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

### Kdo hraje
| Hráč | Kampaní | Jak hraje | Příznaky `campaign` |
|---|---|---|---|
| Hráč | 40 | začíná na Cestě tam, kde dostane plnou výplatu | `--from=pay` |
| Přizpůsobivý | 40 | začíná pod nejlepším campem, po ztrátě hrdiny couvne | `--from=adapt` |
| Vyhýbavý | 20 | vybírá cesty bez boje a po ztrátě zůstane týden doma | `--from=pay --boards=dodge --home=1` |
| Slabší | 20 | bez trinketů, předmětů v boji, taktiky a pracovišť | `--from=pay --can=none --works=none` |

### Tempo kampaně
Týden: **medián** (čtvrtiny). `n/N` = kolik kampaní to do konce stihlo, pokud ne všechny; pomlčka = polovina nestihla.

| Týden, kdy nastane | Cíl | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|---|
| Steward poražen | 15–20 | **16** (15 až 19) | **16** (15 až 18) | **19** (17 až 21) | **18** (17 až 19) |
| Perkmistr poražen | 35–40 | **30** (27 až 33) | **30** (28 až 34) · 39/40 | **34** (32 až 41) · 19/20 | **–** (47 až –) · 7/20 |
| Krakonoš poražen | 55–60 | **50** (40 až 65) · 37/40 | **45** (39 až 80) · 31/40 | **60** (42 až 78) · 16/20 | **–** (– až –) · 1/20 |
| Důl objeven |  | **18** (16 až 22) | **21** (18 až 25) | **19** (14 až 22) | **28** (23 až 30) |
| Vrchol objeven |  | **32** (27 až 37) | **34** (28 až 40) · 37/40 | **32** (28 až 38) · 19/20 | **–** (73 až –) · 8/20 |
| První hrdina Level 4 |  | **13** (12 až 14) | **13** (12 až 15) | **17** (13 až 18) | **15** (14 až 17) |
| První hrdina Level 6 | 45–50 | **30** (28 až 34) | **30** (28 až 33) | **35** (33 až 40) | **38** (35 až 52) · 17/20 |
| Čtyři hrdinové Level 5 |  | **28** (23 až 45) | **28** (23 až 47) | **35** (29 až 49) | **59** (34 až –) · 15/20 |
| Výbava 4 (průměr party) |  | **20** (17 až 23) | **21** (18 až 23) | **24** (21 až 27) | **28** (21 až 31) |
| Výbava 7 (strop) | kolem Vrcholu | **45** (39 až 51) · 39/40 | **45** (39 až 66) · 34/40 | **56** (43 až 79) · 16/20 | **–** (– až –) · 1/20 |
| 8 trinketů (plná parta) |  | **17** (15 až 20) | **18** (15 až 19) | **20** (15 až 23) | **26** (21 až 30) |
| Všech 9 domů |  | **4** (4 až 5) | **4** (4 až 5) | **5** (4 až 5) | **4** (4 až 5) |
| Vesnice úplně hotová | poslední čtvrtina | **41** (39 až 46) | **42** (38 až 47) | **44** (38 až 48) | **58** (51 až 66) |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 4 | 4 | 7 | 12 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 1 |
| Zlato v pokladně, když padne Krakonoš | 18 401 | 8 012 | 10 281 | 1 693 |
| Zlato v pokladně na konci | 235 405 | 47 840 | 157 680 | 1 693 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 1 943 g | 1 730 g | 8 | 79 % | 4 |
| 11–20 | 2 862 g | 2 838 g | 6 | 29 % | 9 |
| 21–30 | 3 309 g | 3 149 g | 9 | 27 % | 13 |
| 31–40 | 5 557 g | 4 600 g | 11 | 64 % | 17 |
| 41–50 | 7 124 g | 4 033 g | 15 | 88 % | 18 |
| 51–80 | 8 364 g | 2 276 g | 6 | 97 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 80 | 100 % | 0 | 0.00 | 8 |
| Relics of the House (`gather`, 8 míst.) | 81 | 99 % | 0 | 0.01 | 9 |
| The Servants’ Wing (`medium`, 10 míst.) | 89 | 90 % | 0 | 0.10 | 11 |
| The Deep Winter (`long`, 12 míst.) | 97 | 82 % | 0 | 0.06 | 13 |
| Dismiss the Steward (`boss`, 9 míst.) | 82 | 98 % | 1 | 0.17 | 16 |
| The Chained Guest (`captive`, 9 míst.) | 430 | 100 % | 0 | 0.01 | 20 |
| Below the Frost Line (`adit`, 8 míst.) | 80 | 100 % | 0 | 0.00 | 22 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 81 | 99 % | 0 | 0.01 | 24 |
| The Dead Pumps (`pumps`, 11 míst.) | 83 | 96 % | 0 | 0.01 | 26 |
| The Thirteenth Level (`level13`, 13 míst.) | 88 | 91 % | 0 | 0.13 | 27 |
| The Last Shift (`lastshift`, 9 míst.) | 52 | 100 % | 0 | 0.00 | 25 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 83 | 95 % | 3 | 0.57 | 30 |
| The Pilgrim Steps (`steps`, 8 míst.) | 86 | 90 % | 0 | 0.07 | 33 |
| The Weather Crosses (`crosses`, 9 míst.) | 77 | 100 % | 0 | 0.00 | 34 |
| The Wolf Road (`wolfroad`, 11 míst.) | 96 | 80 % | 0 | 0.11 | 37 |
| Before the Storm (`storm`, 13 míst.) | 90 | 84 % | 0 | 0.12 | 38 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 78 | 87 % | 9 | 0.81 | 44 |

### Jeden souboj čerstvé party
Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.

| Souboj (výhry / ztráta životů) | L3g3s3 | L4g4s4 | L5g6s6 | L6g7s7 |
|---|---|---|---|---|
| Cesta za campem 5 | 100 % / −12% | 100 % / −7% | 100 % / −5% | 100 % / −3% |
| Cesta za campem 10 | 99 % / −23% | 100 % / −17% | 100 % / −11% | 100 % / −8% |
| Cesta za campem 15 | 100 % / −39% | 100 % / −25% | 100 % / −14% | 100 % / −10% |
| Cesta za campem 20 | 91 % / −56% | 96 % / −40% | 100 % / −17% | 100 % / −15% |
| Cesta za campem 25 | 79 % / −71% | 91 % / −51% | 100 % / −26% | 100 % / −20% |
| Steward | 100 % / −39% | 100 % / −25% | 100 % / −15% | 100 % / −12% |
| Perkmistr | 25 % / −99% | 75 % / −88% | 100 % / −51% | 100 % / −32% |
| Krakonoš | 0 % / −100% | 0 % / −100% | 34 % / −97% | 84 % / −78% |
<!-- sim:report:end -->

## Co s čím hýbe
Změřeno 2026-12-21/22 při ladění, vždy proti tehdejší verzi hry. Směr platí dál, přesná čísla se mezitím posunula: před použitím přeměř.

| Páka | Co udělala |
|---|---|
| Cena výbavy (`shop.gearPrice`) | Nejsilnější páka na tempo celé hry, ale choulostivá: při 275 g místo 225 g porazil přizpůsobivý bot Krakonoše jen ve 3 z 12 kampaní (při 225 g v 9), při 175 g padl Krakonoš o 4–19 týdnů dřív. |
| Strop výbavy (`shop.gearCap` 7) | Do Krakonoše tempo nemění, potom zastaví nekonečný růst. |
| Trinkety (`treasureTrinketChance`, `victoryTrinketChance`) | Jedna z největších sil v rukou hráče: s nimi padl Krakonoš o 9–12 týdnů dřív než bez nich. Parta jich unese 8. |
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
- **Z čeho je pozdní zlato** (týden 41+, před úpravou trinketů): zhruba dvě třetiny z bojů na Cestě, čtvrtina z nálezů, zbytek pracoviště.
- **Co stojí za kolik v rukou bota** (týden, kdy padl Krakonoš, dva způsoby startu; před úpravou trinketů a bossů): bez ničeho 53 / 63, předměty v boji 53 / 58, kuriozity 57 / 65, taktika 61 / 50, trinkety 44 / 51, všechno 40 / 45.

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
- **Krakonoš padá silnému botovi dřív než cíl** (týden 55–60).
- **Slabší hráč má pozdní hru velmi těžkou:** bez trinketů, taktiky a pracovišť porazí do týdne 80 Perkmistra v 7 z 20 kampaní a Krakonoše v 1 (před předěláním dovedností 14 a 4), medián 12 mrtvých.
  Tenhle bot nepoužívá ani nové vazby mezi hrdiny (kombinace, krytí), takže část rozdílu je jeho nešikovnost. Mezi sadami seedů to hodně kolísá, směr ale platí.
