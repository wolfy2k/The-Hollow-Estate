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
- 2026-12-23: nasazené trinkety a vlastnosti (quirks) se *stress taken* platí i na pracovištích (Level 2 na žíle s −25 %: `+6` místo `+8`).
  Měřeno (silný hráč, důl + chata, 40 + 25 kampaní × 70 týdnů, stejné seedy): jen quirks −1 % stresu na týden práce, s volnými trinkety pro pracovníky −9 %; zlato z dolu
  +408 ± 360 / +666 ± 380 z 18 400, příjem, hroby i bossové v rámci šumu. Ani horní mez (všichni pracovníci stále −45 %) nedala opakovatelný rozdíl v příjmu; ušetří jen
  ~1 300 zlata za Hospodu za 70 týdnů. Od stresu 0 na žíle při *Careful*, Level 2: 5 týdnů → 6 (−25 %) → 10 (−45 %); s Nervous 4.
- 2026-12-22: chata nosí 8 zásob čtyř druhů místo 4 dávek jídla a zvedá limit obvazů a protijedů na 6; nové třetí pracoviště Tábor veteránů (+2/+3 XP, strop 80 % nejlepšího).
  Cíleně (40 kampaní × 70 týdnů na dvojici a hráče): všechny tři dvojice pracovišť vycházejí v rámci šumu stejně (silný hráč: Perkmistr týden 32–35, Krakonoš 47–50;
  slabší: Krakonoš 14–16 ze 40); s táborem o ~1 mrtvého méně za 70 týdnů a slabší hráč má čtyři hrdiny Level 5 v týdnu 47–49 místo 58.
- 2026-12-22: zlom ze stresu platí i mimo souboj (tma, pasti, kuriozity, hlad; `settleBreaks`). Dopad v rámci šumu (20 kampaní × 60 týdnů, stejné seedy: hrobů 5 → 5, slabší 8 → 9;
  Vrchol týden 39 → 38).
- 2026-12-22: poslední místo v Dostavníku je vždy dobrovolník Level 1 (`seatVolunteer`). Dvě sady po 20 kampaních × 60 týdnů: hroby silný hráč 5/4 → 4/5, slabší 9/10 → 8/10,
  Vrchol silný 38/32 → 37/36, vše v rámci šumu. Zlato v týdnu 60 u silného nižší v obou sadách (54/87 tis. → 26/77 tis.), příčina neověřena; při dalším přeměření se na něj podívat.

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2026-12-22, verze `7d6ab78`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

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
| Steward poražen | 15–20 | **18** (15 až 21) | **17** (16 až 20) | **17** (16 až 20) | **23** (19 až 26) |
| Perkmistr poražen | 35–40 | **33** (29 až 38) | **35** (31 až 41) · 39/40 | **33** (32 až 38) | **62** (47 až –) · 14/20 |
| Krakonoš poražen | 55–60 | **44** (40 až 57) · 37/40 | **48** (42 až 61) · 37/40 | **48** (46 až 59) · 18/20 | **–** (– až –) · 4/20 |
| Důl objeven |  | **23** (19 až 29) | **24** (20 až 32) | **22** (18 až 24) | **35** (30 až 53) · 17/20 |
| Vrchol objeven |  | **33** (30 až 40) | **36** (31 až 44) · 39/40 | **34** (31 až 36) | **71** (53 až –) · 12/20 |
| První hrdina Level 4 |  | **14** (13 až 15) | **14** (12 až 16) | **16** (14 až 17) | **18** (16 až 20) |
| První hrdina Level 6 | 45–50 | **32** (29 až 36) | **33** (30 až 37) · 39/40 | **37** (33 až 40) | **44** (42 až 59) · 17/20 |
| Čtyři hrdinové Level 5 |  | **37** (27 až 40) | **37** (27 až 42) | **43** (30 až 53) | **65** (42 až 76) · 16/20 |
| Výbava 4 (průměr party) |  | **21** (19 až 26) | **24** (20 až 27) | **24** (22 až 27) | **37** (28 až 63) · 16/20 |
| Výbava 7 (strop) | kolem Vrcholu | **45** (39 až 52) · 39/40 | **46** (43 až 54) · 38/40 | **46** (43 až 56) · 19/20 | **–** (– až –) · 4/20 |
| 8 trinketů (plná parta) |  | **19** (16 až 22) | **19** (15 až 22) | **19** (18 až 21) | **26** (23 až 30) |
| Všech 9 domů |  | **4** (4 až 5) | **4** (4 až 5) | **5** (4 až 5) | **5** (4 až 5) |
| Vesnice úplně hotová | poslední čtvrtina | **41** (38 až 48) | **44** (41 až 47) | **42** (40 až 45) | **63** (54 až 67) |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 3 | 4 | 4 | 11 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 0 |
| Zlato v pokladně, když padne Krakonoš | 14 255 | 12 539 | 12 655 | 2 684 |
| Zlato v pokladně na konci | 296 338 | 161 677 | 286 275 | 2 684 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 1 906 g | 1 719 g | 9 | 82 % | 4 |
| 11–20 | 2 607 g | 2 491 g | 11 | 41 % | 9 |
| 21–30 | 3 502 g | 3 251 g | 7 | 32 % | 12 |
| 31–40 | 5 999 g | 4 953 g | 10 | 53 % | 17 |
| 41–50 | 8 500 g | 3 813 g | 7 | 83 % | 18 |
| 51–80 | 9 867 g | 2 126 g | 4 | 97 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 80 | 100 % | 0 | 0.03 | 9 |
| Relics of the House (`gather`, 8 míst.) | 82 | 98 % | 0 | 0.04 | 10 |
| The Servants’ Wing (`medium`, 10 míst.) | 96 | 83 % | 0 | 0.18 | 11 |
| The Deep Winter (`long`, 12 míst.) | 101 | 79 % | 0 | 0.09 | 14 |
| Dismiss the Steward (`boss`, 9 míst.) | 88 | 91 % | 4 | 0.25 | 17 |
| The Chained Guest (`captive`, 9 míst.) | 457 | 98 % | 2 | 0.04 | 22 |
| Below the Frost Line (`adit`, 8 míst.) | 81 | 99 % | 0 | 0.04 | 25 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 83 | 96 % | 0 | 0.01 | 27 |
| The Dead Pumps (`pumps`, 11 míst.) | 83 | 96 % | 0 | 0.05 | 28 |
| The Thirteenth Level (`level13`, 13 míst.) | 90 | 89 % | 0 | 0.08 | 31 |
| The Last Shift (`lastshift`, 9 míst.) | 31 | 100 % | 0 | 0.00 | 27 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 81 | 98 % | 2 | 0.57 | 33 |
| The Pilgrim Steps (`steps`, 8 míst.) | 84 | 94 % | 0 | 0.04 | 36 |
| The Weather Crosses (`crosses`, 9 míst.) | 78 | 100 % | 0 | 0.00 | 37 |
| The Wolf Road (`wolfroad`, 11 míst.) | 94 | 83 % | 0 | 0.14 | 40 |
| Before the Storm (`storm`, 13 míst.) | 81 | 95 % | 0 | 0.04 | 40 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 86 | 86 % | 7 | 0.60 | 46 |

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
| Růst kořisti s hloubkou (`scale.lootPerCamp`) | .09 → .05 posunulo Krakonoše o 6–9 týdnů a zlato v týdnu 60 snížilo asi na třetinu. **Nezapnuto**, připravené pro pozdní zlato. |
| Ceny posledních vylepšení domů | Jen Lv 3 (Kovárna a Cech Lv 4–5): vesnice hotová o ~18 týdnů později a kampaň to nezpomalilo. |
| Síla bossů (`locations.bossOwn`) | Poškození bolí víc než životy (ty hlavně prodlužují boj). Boss bral polovinu růstu lokace a připravenou partu stál jen 20 % životů. |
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
- **Slabší hráč má pozdní hru velmi těžkou:** bez trinketů, taktiky a pracovišť porazí Krakonoše do týdne 80 jen ve 4 z 20 kampaní a ztratí medián 11 hrdinů. Mezi sadami seedů
  to hodně kolísá (dřív 16 z 24 a 9 z 20, ještě před silnějšími bossy), takže síla efektu není jistá, směr ano. Ověřit hraním.
