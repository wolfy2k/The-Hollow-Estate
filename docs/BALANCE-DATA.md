# Naměřená data o vyvážení hry

Podklad pro každou další práci na vyvážení: **než změníš číslo, podívej se sem.** Přeměřuje se jen zřídka, viz „Kdy přeměřit“. Jak simulátor funguje a co umí bot: `docs/BALANCE-TOOLS.md`. Rozhodnutí vlastníka jsou v `docs/DESIGN-*.md`,
otevřené úkoly v `TODO.md`. Tabulky mezi značkami přepisuje příkaz, zbytek je psaný ručně.

## Jak s čísly zacházet
- **Bot není hráč.** Neplánuje kolo dopředu (na Cestě jen k dalšímu campu a jen podle toho, co ukázala lucerna), nemění dovednosti, neopakuje questy. „Hráč“ a „Slabší“ jsou krajní odhady, skutečný člověk bude nejspíš mezi nimi.
  Žádné číslo tu není ověřené hraním skutečných lidí.
- **Kampaň je chaotická:** jeden nákup posune všechno po něm. Medián z 20 kampaní se mezi sadami seedů liší klidně o 5–10 týdnů a výhry o pár kusů.
  Menší rozdíl neber jako výsledek; použij aspoň 40 kampaní a závěr ověř na jiných seedech (`--seed=`).
- **„Bot to nezvládl“ může znamenat „ani to nezkusil“.** Na quest jde jen při Fit Comfortable (s výbavou na stropu i Fair), na bosse při Hard nebo lepším (do 2026-12-27 Fair) (`--fit`, `--bossFit`). Ověř to přímo v `fights`.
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
- 2027-01-02 · **Doporučený balíček na Cestu: 6 olejů, 3 obvazy, 3 protijedy** (dřív 4, 4, 4), Restock doplní olej do 6; 8 olejů by Vyhýbavému pomohlo víc, vlastník zvolil střed (`shop.packs.road`, `shop.restock`). Kdo se vyhýbal bojům, skoro nikdy hru nedohrál: klidná cesta je delší, lucerna dohasla a stres poslal partu domů.
  Zlomilo se to v `2325118` (společný balíček na 16 věcí; do té doby bot bral až 8 olejů): návratů kvůli stresu 18 → 64 %, zlato za výpravu na Cestu v týdnech 1–30 2 147 → 1 366 g. Předchozí i pozdější změny na tom mají malý podíl. Kampaně 80 týdnů:
  Vyhýbavý (2 × 20, dvě sady seedů), 4 oleje → 8 (a po 2 obvazech a protijedech): Steward 31–32 → 22–23, Perkmistr 59–61 → 39–42, Krakonoš padl ve 4 ze 40 a 2 z 20 → 34 ze 40. Hráč (40): Krakonoš 37 → 38 ze 40, týden 49 → 47, Steward 16 → 17, Perkmistr 30 → 29; zlato za výpravu na Cestu v týdnech 1–30 o 9 % níž.
  Tamtéž Vyhýbavý: 6 olejů a po 3 obvazech a protijedech: Krakonoš 20 ze 40; 7 olejů, 3 a 2: 26 ze 40. Zkoušeno a nepostaveno: 6 olejů, 4 jídla, po 2: 15 ze 40; bez zavalených cest 6 z 20; balíček na 24 věcí 12 z 20, k tomu bez zavalených cest 17 z 20; 8 olejů bez zavalených cest 19 z 20 (Steward 19, Perkmistr 36); bez pastí a přeházeného pořadí 3 z 20.
  Na Cestě se čtyřmi tvary úseku znovu (2027-01-02, 40 kampaní na políčko, 4 oleje → 8): Vyhýbavý Krakonoš 6 → 30, Steward 31 → 23, Perkmistr 60 → 42; Hráč Krakonoš 39 → 40, týden 50 → 49.
  **Dnešní balíček (6, 3, 3) tamtéž:** Vyhýbavý Krakonoš 14 ze 40, Steward týden 26, Perkmistr 50; Hráč Krakonoš 36 ze 40, týden 49 (rozdíly Hráče jsou v mezích náhody).
- 2027-01-01 · **Čtyři tvary úseku místo jednoho** (`exterior.paths.layouts`, `exterior.paths.bothFrom`, `exterior.paths.small`, `LAYOUTS`). Kampaně, předtím → teď: neopatrný (468 na variantu, 60 týdnů) Krakonoš padl v 65 → 62 %, medián týdne 51 → 52, mrtvých na kampaň 3,7 → 4,5 (290 na variantu; v cíli 4–8).
  Silný (130): 117 → 122. Vyhýbavý (90, 80 týdnů): 13 → 10, Steward týden 32 → 33, Perkmistr 60 → 59: jeho potíž je starší než tahle změna. Jednotlivé sady skákaly 33 → 19 ze 40 a 26 → 36 ze 48: z jedné sady nic nevyvozuj.
  Jedna výprava (700 her na políčko, čte cedule): campů od vesnice 4,0 → 3,9, od campu 5 3,5 → 3,2, od campu 10 3,4 → 3,0; zlato 2 470 → 2 472, 2 990 → 2 838, 4 624 → 4 177.
  Zkoušeno a nepostaveno: slabší menší skupiny (půl na půl Weak) a dřívější rozcestí výpravu neprodloužily; dvě cesty, které se v půli sejdou (od campu 5 1,7 campu místo 3,3).

### Co ukázalo měření 2027-01-01
Zahrnuje všechno z dalšího oddílu. Proti tabulkám z 2026-12-30 (stejné seedy, stejní čtyři hráči):
- **Tempo drží u všech kromě Vyhýbavého.** Steward, Perkmistr a Krakonoš padnou Hráči v týdnu 16, 30 a 49 (dřív 16, 30 a 47), Přizpůsobivému 18, 31 a 57 (19, 33 a 54). Slabší porazí Krakonoše v 8 z 20 kampaní (7). To je v mezích náhody, příjem a výbava také.
- **Vyhýbat se bojům teď kampaň zničí:** Steward v týdnu 33 místo 21, Perkmistr 63 místo 39, Krakonoš padne ve 2 z 20 kampaní místo 18, výbavu 4 má parta v týdnu 55 místo 33.
  Příčina (rozebráno 2027-01-01): doporučený balíček na Cestu měl jen 4 oleje. Zmírněno až po tomto měření, viz „Změny od posledního měření“; **sloupec Vyhýbavý v tabulkách je ještě se 4 oleji.**
- **Lehčí začátek:** The Servants’ Wing vyjde v 95 % pokusů (dřív 81 %), Steward v 98 % (84 %), Below the Frost Line v 98 % (87 %).
- **Konec spíš těžší:** The Wolf Road 66 % (76 %), The Thirteenth Level 87 % (95 %). Before the Storm 62 % (59 %) beze změny.
- **Krakonoš víc zabíjí:** vyjde stejně (64 %, dřív 67 %), ale vyhladil 24 part na 108 pokusů místo 15 na 110 a mrtvých na pokus je 1,27 místo 0,96.
- **Mrtvých do Krakonoše** má Hráč i Přizpůsobivý 4 (dřív 2 a 3), tedy na spodní hraně cíle 4–8.

### Změny zahrnuté v měření 2027-01-01
- 2027-01-01 · **Přepad pod Bright zaskočí partu v přeházeném pořadí, po každém boji se vrací pochodové pořadí** (`exterior.ambushMix`, `Expedition.march`). Klidná cesta se 4 oleji, 1 200 výprav na variantu (tři party, silný a neopatrný hráč, stejné seedy), předtím → teď: přepady ve tmě lehké 24 → 18 %, těsné 8 → 13 %, útěky 4 → 13 %,
  mrtvých na 100 takových přepadů 1,2 → 3,3; za světla beze změny; všech pět campů 41 → 34 %, zlato 2 864 → 2 683. Kampaně (40 na hráče, kopie hry): beze změny v mezích náhody, přepadů ve tmě jsou v nich asi dva. Na kratší cestě přepady skoro nejsou (asi 4 na 100 výprav).
  Nová parta Levelu 1: 7–10 mrtvých na 100 přepadů ve tmě (dřív 0–1), potká ho asi v každé druhé kampani za prvních šest týdnů.
  Zkoušeno a nepostaveno (pod Bright): nepřátelé o 30 % silnější (lehkých 9 %, útěků 21 %, pět campů 31 %), nepřátelé hrají první (beze změny), první a poslední si vymění místo (stejně těžké, některé party to ničí vždy), k přeházení i 1,5× častější přepady (pět campů 22 %). Pochodové pořadí po boji samo výsledky nemění.
- 2027-01-01 · **Světlo v lokacích** (`torch.walkStep` 8–11 → 14–18, `expedition.events` místo stálých 15 % pastí a 12 % závalů, `expedition.trapHp`: past zraní všechny, na Cestě i uvnitř, `summit.beaconLight`: kříž světlo dává, dřív ho bral 15). 21 questů × 60 her, předtím → teď:
  Comfortable s olejem 85 → 84 % splněných, bez oleje 83 → 79 %; Fair 57 → 55 % a 55 → 52 %. Stres na konci (Comfortable) 18 → 25 s olejem, 27 → 40 bez něj. Cest pod Bright 3 → 11 % a 25 → 40 %, pastí a závalů na quest 1,4 → 1,4 a 1,4 → 1,6. Past za 8 nebo 10 % místo 12 % výsledek neměnila.
  Bez oleje nejvíc trpí Vrchol (The Wolf Road 67 → 40 %, 60 her). Kampaně (30 na hráče, stejné seedy): neopatrný Krakonoš 20 → 20 ze 30, týden 51 → 49, padlých 4 → 3; silný 30 → 29, týden 44 → 44, padlých 2 → 2.
- 2027-01-01 · **Méně bojů, ale těžších** (`exterior.paths.threat`, `FOES_AT`, `expedition.foeRooms` .45 → .3, `expedition.foeHp`, `expedition.xpPerWin` .4 → .55). Kampaně 60 týdnů, 30 na hráče, stejné seedy, předtím → teď, lehké boje počítané už správně:
  silný: bojů 186 → 134, lehkých 50 → 31 %, prohraných nebo útěků 6 → 12 %, Krakonoš 27 → 28 ze 30 v týdnu 43 → 44, padlých 2 → 2. Neopatrný: 241 → 163, 49 → 33 %, 7 → 12 %, 17 → 24 ze 30 v týdnu 52 → 51, padlých 4 → 3.
  Výprava o pěti campech (300 her): bojů 6,7 → 4,6, lehkých 57 → 35 %, všech pět campů 77 → 80 %, zlato 5 667 → 5 751. Questy (150 her na quest): Comfortable 83 → 88 %, Fair 50 → 55 % splněných.
  **Příčina nudy nebyla léčba u ohně:** i s `exterior.restHeal` .1 vstupuje parta do dalšího boje s 94 % životů (dnes 96 %) a lehkých bojů je stejně. Boj trval 3,3 kola a vzal 15 % životů, polovina se vyléčila ještě v něm. Silnější rány nepřátel (×1,25) ke kratším výpravám: 51 % lehkých, pět campů 70 %.
  Zkoušeno a nepostaveno: questy o dvě místnosti delší (77 % místo 83 %).
- 2027-01-01 · **Co potká partu mezi dvěma rozcestími, řídí světlo** (`exterior.events`, `expedition.trapHp`): nálezy, přepady, závaly a nové pasti. Výprava o pěti campech, 300 her na políčko (dvě neopatrné party, jedna silná, doporučený balíček na Cestu), dosavadní hra → nová:
  klidná cesta s 4 oleji: událostí 5,2 → 7,0, všech pět campů 47 % → 41–51 % (dvě měření, v mezích náhody); bez oleje 3,9 → 5,9 a 1 % → 1 %; kratší cesta s 4 oleji 3,2 → 3,0 a 76 % → 79 %. Zlato klidné cesty s olejem ~3 100, bez něj ~2 300.
  Neopatrný hráč, 40 kampaní: Krakonoš padl 26 → 28×, týden 51 → 48, padlých 3 → 3. Samotné závaly (12 % na každé cestě) předtím srazily klidnou cestu se 4 oleji ze 73 % na 47–53 %.
  Zkoušeno: past, která bere i 6 stresu, se závaly 12 % ve každém světle: 25 %. Past za 10 % nebo 15 % životů vychází stejně, oheň v campu skoro všechno vrátí; rozhoduje stres.
- 2027-01-01 · **Společný balíček na 16 věcí, zavalené cesty, doporučený start, Before the Storm 9 mýtin místo 10, začátek se 490 g** (`shop.packSpace`, `shop.packs`, `expedition.blocked`, `locations.fit.advised`).
  Kampaně 60 týdnů, 48 na hráče, stejné seedy, předtím → teď: Krakonoš padl neopatrnému (start .55) v 33 → 32, silnému (.6) v 47 → 45; Steward 17–18 / 15–17 → 17–19 / 15–16, Perkmistr 31–33 / 28–29 → 34–36 / 30, Krakonoš 52–54 / 41–43 → 51–52 / 43; mrtvých na kampaň 4,6 / 1,9 → 3,6 / 2,5.
  Before the Storm: neopatrný 48–53 % → 70 %, silný 60–68 % → 60 % (beze změny). Lehkých bojů nepatrně víc (53–60 % → 59–61 %). Neopatrný na doporučeném startu .6: Krakonoš 28 ze 48.
  Proč: bez lopat ani klíčů dopadly výpravy stejně jako s nimi (68 / 69 / 69 % z 2 200 výprav); bez oleje 66, bez jídla 62, bez obvazů a protijedu 60.
  **Start rozhoduje o všem:** kdo poslechl radu „nejdál, kde je to Fair“, prohrál 33–46 % soubojů a Krakonoše porazil ve 2 ze 48 kampaní. S novými pravidly (a o něco častějšími superiory) poměr .65: silný 43, neopatrný 16 ze 48; .72: 32 a 6.
  **Superiorové nudu neléčí** (24 kampaní na hráče a variantu, lehkých bojů dnes 55 / 58 %): častější 53 / 56, silnější (HP ×1,45, poškození +20 %) 55 / 56, dva v boji 53 / 56, všichni v boji 51 / 54 (víc prohraných), přepady ze samých superiorů 55 / 56. Strmější plat za campy (100 + 70 × N) odvážnějšího hráče taky nevyrovnal.
- 2026-12-31 · **XP v běžných místnostech záchran podle skutečné síly nepřátel** (`roomScale`; dřív podle celé síly questu). Za výhru a hrdinu nejvýš o 0,35 XP jinak: The Chained Guest, The Last Shift a The Hermit’s Cell učí méně, Bridewell a Cold Keep víc, Toll Gaol stejně.
  Kampaně 80 týdnů, stejné seedy, bez opravy → s ní: Hráč (39 dvojic) Krakonoš medián 46 → 46, první Level 6 29 → 29; Slabší (321 dvojic) Krakonoš padl v 132 → 146 kampaních, týden o 0,7 dřív [−1,8; 0,5], padlých o 0,4 méně [−0,7; −0,1]: v mezích náhody nebo zanedbatelné.
- 2026-12-31 · **Obvaz a protijed léčí 10 % maxima životů** (`combat.cureHeal`; dřív 2–4 HP, u Levelu 6 jen asi 4 %). 11 různých výprav po 400 hrách, bez trinketů, bot s `--can=player`. Dobře dopadlo (splněný quest, nebo návrat z Cesty beze ztrát, ústupu a světlice):
  bez obvazů a protijedu 60 %; po dvou 63 → 65 %; po čtyřech 67 → 70 %; mrtvých na výpravu po čtyřech 0,25 → 0,23. Celé kampaně (24 na variantu, 60 týdnů, stejné seedy): tempo stejné, důl i Vrchol objevené v rozmezí tří týdnů, bossové a výbava beze změny.
  Se starým léčením: po šesti 70 %, po osmi 72 %. Cena 30 g místo 15 g a Restock po čtyřech místo po dvou (20 kampaní na variantu, 40 týdnů, bez pracovišť): bez zřetelného rozdílu v tempu. Obojí nechané, jak bylo.
- 2026-12-31 · **Nepřátelé dál na Cestě bijí o trochu víc** (`combat.foeSkill.dmg` 0,0135 → 0,0165 za camp od campu 4, nejvýš +34,7 % místo +28,4 %), aby silnější obvazy hru neulehčily. 11 výprav, dvě sady seedů, 6 600 her na variantu, plný balíček: původní hra 68,2 % dobrých výprav a 0,246 mrtvých na výpravu, se silnějšími obvazy 71,1 % a 0,228, s vyrovnáním 68,2 % a 0,246.
  Jednotlivě to nesedí úplně: A Short Foray zůstává o něco lehčí (75 → 80 %), The Wolf Road spíš těžší (63 → 57 %). Hodnota 0,015 vyrovná jen půlku. Kampaně 70 týdnů proti původní hře: opatrný hráč (12 na variantu) Vrchol v týdnu 30 → 33, bossové a výbava stejně. Neopatrný bez pracovišť (tři sady, 40 na variantu) Vrchol 46/51/59 → 40/52/58, bossové 2 → 2, výbava 6,6/6,9/6,6 → 6,9/6,3/5,9: v mezích náhody, ale možná o něco pomalejší. Víc nepřidávat: 0,02 a 0,026 slabšímu hráči ublížily (`docs/PLAN-PACE.md`).
- 2026-12-30 · **Superiorové a o 15 % silnější strašící nepřátelé** (`TUNE.superior`, `SUPERIORS`, `docs/DESIGN-FOES.md`). `npm run sim -- fun`, 120 nových kampaní na hráče (seedy od 7101, 7301, 7501), dnešní hra → se superiory:
  lehké souboje mezi Perkmistrem a Krakonošem neopatrný 59 % → 53 %, silný 61 % → 54 %; na začátku 57 → 55 a 59 → 56. Krakonoš padl neopatrnému v 75 → 72 kampaních ze 120, silnému v 109 → 113; mediány týdne podle seedů 49–51 → 47–49 a 42–43 → 41–43.
  Starší seedy (8001, 9501; 80 na hráče): neopatrný 54 → 44, silný 75 → 78. Dohromady neopatrný 129 → 116 z 200 (rozdíl může být náhoda, ale spíš je to o něco těžší).
  Zkoušeno: `superior.heal` 30 % a `calm` 10: neopatrný 84 ze 120, silný 115, ale o týden až dva dřív; necháno 20 %. HP ×1,6 a poškození +25 %: neopatrný 17 ze 40 místo 30. Bez odměny 18 ze 40 místo 24. Nové triky (vrací rány, dvakrát za kolo...) dají konec 44–50 % lehkých, vlastník je nechce.

### Co ukázalo měření 2026-12-30
Zahrnuje všechno z dalšího oddílu. Proti tabulkám z 2026-12-28 (stejné seedy, stejní čtyři hráči):
- **Hra je delší a těžší.** Krakonoš padne v týdnu 47 místo 39 (Hráč), 54 místo 43 (Přizpůsobivý), 59 místo 48 (Vyhýbavý). Perkmistr 30, 33 a 39 místo 29, 29 a 33. Steward skoro beze změny u Hráče (16), u ostatních o 2–4 týdny později.
- **Slabší hráč na to doplácí nejvíc:** Krakonoše porazí do týdne 80 jen 7 z 20 místo 16 z 20 a výbavu 7 má 4 z 20 místo 16.
- **Nejtěžší questy:** Before the Storm vyjde v 59 % pokusů (dřív 84 %), Krakonoš v 67 % (87 %), The Wolf Road v 76 % (94 %).
- **Pozdní zlato** je na konci zhruba poloviční (94 000 místo 229 000 g u Hráče), pořád ale není za co ho utratit.
- **Proč, není rozebrané.** Měření má všechny změny najednou a dílčí měření níž takový posun celý nevysvětlují (stres ×1,3 s návštěvami +1,8 týdne, víc místností s nepřáteli hlavně u neopatrného). Část může být náhoda (5–10 týdnů mezi sadami seedů). Před dalším laděním to ověř na jiných seedech.

### Změny zahrnuté v měření 2026-12-30
- 2026-12-30 · **Návštěvy s důvodem vedle těch, které se střídají** (`js/village-visit-cause.js`, `TUNE.visits.who`): Death, Quartermaster, Pilgrims, Deserter, Hunter, Tax collector. Celé kampaně (80 týdnů, stejné seedy) proti hře, kde z nich chodí jen Quartermaster, rozdíl průměru [95 %]:
  neopatrný (160 dvojic) Krakonoš o 1,4 týdne dřív [−3,7; 0,8], prvních 80 dvojic −2,6, dalších 80 −0,2; silný (80) −0,5 [−3,4; 2,7]: žádná jasná změna. Perkmistr, padlí a porážky celé party stejné, zlata na konci o 5 000–7 000 méně.
  Návštěv 4,5 za 10 týdnů místo 4,2, z toho asi 3 ti, kdo se střídají (každý kolem dvakrát za kampaň). Death přijde 0,9× (neopatrný) a 0,6× (silný) za kampaň, hazardérovi 0,15× (nemá zlato). Hazardér potká Desertera 6× (pokaždé jiný úkol), Krakonoš 2 → 3 ze 40.
  **Quartermaster** po vynucené porážce u Krakonoše (80 kampaní, `quarter.weeks` 6) ušetří 7,6 týdne [3,2; 12,6]; v běžné kampani Krakonoše neposune (−0,1 [−0,9; 0,8], 160 kampaní). Měřeno spolu se zrušenou druhou úrovní tábora: 4 týdny slev 6,3, 6 týdnů 10,0, 8 týdnů 10,9, 12 týdnů 11,5.
- 2026-12-30 · **Death za cenu, Quartermaster se třemi hrdiny, stres na výpravě ×1,3, bez Heira** (`TUNE.visits.who.death/quarter`, `TUNE.stress.roadMult`). V týdnu, kdy je party poprvé připravená na bosse, padne nejlepší hrdina, dva, nebo všichni čtyři; o kolik týdnů později padne Krakonoš, průměr [95 %], strop 60, 60 kampaní na buňku:
  před Perkmistrem jeden 15,7 → −0,5 [−4,3; 3,3], dva 20,6 → 7,9, celá party 23,0 → 3,3; před Krakonošem jeden 3,5 → 5,0 [1,4; 8,9], dva 13,4 → 7,2, celá party 24,9 → 7,7 (před šipkou hra bez návštěv s důvodem a se stresem ×1).
  Celé kampaně proti téže hře (80 dvojic): Krakonoš 53,8 → 55,5 (+1,8 [−1,6; 5,0]), Perkmistr −0,3, padlí +0,5, porážky stejné; týdny se zlomeným hrdinou 17 % → 35 %, zlata na konci o 4 000 méně. Hazardér (40): Krakonoš 4 → 3, porážek celé party 1,3 → 2,0: nic nezíská.
  Čtyři nejpoužívanější hrdinové jdou pořád na 79 % výprav: stres sám boty střídat nenaučí. Stres ×1,5 prodlouží kampaň o 6 týdnů [2,1; 10,1], ×2 ji porazí jen 4 z 10. Bez stresu navíc by návštěvy Krakonoše uspíšily o 3,1 týdne [0,2; 6,0].
- 2026-12-30 · **Zkoušeno a zahozeno:** druhá úroveň Tábora veteránů (+5 XP týdně): sama po porážce nepomůže (0 týdnů) a s Quartermasterem uspíší Krakonoše v běžné kampani o 3,7 týdne [1,5; 5,9]. Výbava patřící celému domu (Armoury): polovina rozhodnutí o výbavě, smrt hrdiny méně bolí.
  Heir (dědic stejné třídy za 500g): účinný, ale třetí návštěvník na stejnou starost. Všechno zlato pro Death: návrat za něj nic nevrátí (~0 týdnů), proto půlka. XP doma (vlastník: nedává smysl) dá 7 vycvičených náhradníků místo 1–2, ale bez výbavy ztrátu nezmírní.
  Death za 800g na úroveň uspíší Krakonoše o 4,5 týdne, za 2 500g na úroveň se skoro nikdo nevrátí; proto půlka zlata, nejméně 5 000g. Štědřejší dary návštěv s důvodem: o 2,9 týdne dřív [0,4; 5,2].
- 2026-12-29 · **Nález „trinket“ v kuriozitě opravdu dá trinket** (`resolveCurio`; dřív se jen vyprávěl a hráč nedostal nic: strašák, studna, vězení, vrchol, 10–40 % podle kuriozity). Boti v `campaign` berou kuriozity, které se vyplatí (`--can=player`), takže část trinketů teď dostanou i oni; dopad zvlášť neměřen.
- 2026-12-29 · **Z místnosti vedou nejvýš troje dveře dál** a jedny zpět, u věci (nález, poklad, lůžko, boss) nejvýš dvoje (`expedition.maxDoors`, `genMap`; dřív bez omezení, až šestery). Troje mají jen vstup a nejvýš dvě místnosti s nepřáteli. 21 misí × 400 map: 4 a víc dveří
  mělo 11,6 % map, teď žádná; k nejvzdálenější místnosti 4,46 místo 4,39, k prozkoumání 80 % domu 8,09 místo 8,04 kroku, okruhů 2,32 místo 2,56. Kampaně 8 × 60 týdnů: milníky stejné do tří týdnů (důl 16 místo 19, vrchol 27 místo 30), úroveň party na konci 5,0 místo 5,8, padlých 3 místo 2: při 8 bězích v mezích náhody. Mez 2 všude: 4,72 / 8,22 / 1,59.
- 2026-12-28 · **Místnosti s nepřáteli 36 → 45 %** (`expedition.foeRooms`, v misích od 8 místností většinou o jednu víc; The Pilgrim Steps a The Weather Crosses zůstávají na třech, jinak by přišly o poklad nebo kříž). Proti hře z prvního testu (`0b2cd2a`), stejný bot, 80 kampaní × 60 týdnů na políčko,
  první test → 36 % → 45 %. Neopatrný: mrtvých na kampaň 4,9 → 3,2 → 4,2, Krakonoše porazí 60 → 76 → 64 %. Silný: mrtvých 3,0 → 1,9 → 1,7, Krakonoš 89 → 90 → 95 % (šum): na něj to nepůsobí. 40 % nestačí (3,7 a 71 %).
  Cena: v misích s 8–10 místnostmi (všichni tři bossové, záchrany, sběr, Adit) zabere boj navíc místo ohniště, stejně jako v prvním testu.
  Silný hráč ztrácí míň hrdinů hlavně u Stewarda a Perkmistra (na pokus 0,26 a 0,70 → 0,04 a 0,07); nejspíš je to poctivé slovo Fit (jde až připravený) a slabší Perkmistr, zvlášť to měřeno nebylo.
- 2026-12-28 · **Dvě ze čtyř dovedností si hráč vybírá** (od úrovně 3 může třetí místo místo `CLASSES[cls].swap` nést jinou; `js/skills.js`). 600 soubojů na políčko, náhodné party, dnešní nejlepší sady → nejlepší nové: ztráta HP o 0,6–4,8 bodu nižší
  (nejvíc těžký souboj na úrovni 6), výhry +0 až +4 body (chyba do 2,5). Proto **Dirge of Frost** ×0,9 → ×0,75 a −40 → −30 % poškození: byla ve všech nejlepších sadách Kantora. Zkoušeno a nestačí: jen čekání 2 kola, jen ×0,75.
  Bell of Dawn dál stojí HP a šetří stres (Kantor bez něj ztratí na úrovni 6 asi o 5 bodů HP míň, ale sebere zhruba o 6 stresu víc). Boti v `campaign` nesou pořád výchozí sadu, tedy i Dirge: party s ním ztratí v těžkých soubojích o 1–2 body HP víc než v tabulkách z 2026-12-28.
- (starší záznamy jsou v historii gitu tohoto souboru)

### Co ukázalo měření 2026-12-28: přepracovaní hrdinové
Hrdina, který víc než polovinu tahů opakoval jednu dovednost, dostal druhý krok, který na ten první odpovídá. Podíl tahů a výhry jsou z těžkých bojů s náhodnou partou, rozpětí přes tři volby čtvrté dovednosti.
| Hrdina | Co se změnilo | Nejčastější dovednost | Totéž dvakrát po sobě |
|---|---|---|---|
| Rytíř | Lantern Bash označí (omráčení 70 → 45 %, odpočinek 1), Stand Behind Me vrací rány silou 30 % | 57–68 → 35–45 % | 30–55 → 11–26 % |
| Harpunář | Gaff Spike krvácí (,95 → ,8), Reel In na všechny ranky | 31–56 → 25–40 % (běžné boje) | 32–59 → 21–31 % |
| Čarodějnice | Winter’s Grasp ,4 → ,8, Ice Shard ,95 → ,85 a +75 % do omráčených, Rime Armour celé partě (+15, odpočinek 3) | 40–62 → 31–38 % | 13–35 → 5–13 % |
| Kantor | Bell of Dawn místo léčení +15 poškození na 2 kola, Dirge ,9 s odpočinkem 1 | 38–58 → 31–51 % | 33–51 → 8–48 % |
| Reaver | Splitting Chop 1,15 → 1,25, Hart’s Hunger +35 % do krvácejících | 40–53 → 35–44 % | 14–28 → 10–22 % |
| Poutnice | Relic Ward dá i +30 poškození na 2 kola | 40–52 → 33–43 % | 26–42 → 20–30 % |

- K tomu **přitažený nebo odstrčený nepřítel stojí otevřený** (`fx.open`: další zásah je jistý kritický): Hook & Drag 1 → 4–8 % tahů, Reel In 6 → 10–12 %, Snare Shot 3–6 → 13–18 %, Antler Gore 2–4 → 10–13 %.
  Jen přitahovat nestačí: v ranku 2 není bezmocný žádný z 32 nepřátel, v ranku 1 čtyři, v ranku 4 dvanáct.
- **Archive** (150 g, stránky od 30 g, poznámky o nepřátelích 150–500 g) bot nestaví; nic nedává, takže síla party beze změny. Kdo ho chce, odloží jeden týden stavby a pár set zlatých.
- **Slabiny, které zbyly:** Kantor se Sanctuary opakuje Chastise (51 % tahů, 48 % dvakrát po sobě), jakmile dojdou písně. Rime Armour se v lehkých bojích nevyplatí (3 % tahů), v těžkých ano (12 %).
- **Hra nesmí být lehčí (vlastník, 2026-12-28).** Noví hrdinové proti starým se stejným botem, náhodné party, 240–300 bojů na políčko: Cesta od campu 5 do 25, Steward i Perkmistr stejně těžké
  (rozdíl do 3 ze sta, i pro neopatrného hráče), **lehčí byl jen Krakonoš** pro partu pod stropem výbavy (L5g6s6 53 → 70 % výher). Proto má 219 → **280 životů** a poškození 17,5–30,3 → **19,6–33,9**.
  Celé kampaně, staří hrdinové → noví s posíleným Krakonošem: pokus o něj vyjde 87 → 87 %, vyhlazení 8 → 9, mrtvých na pokus 0,86 → 0,82; týden 41 → 39 (Hráč), 46 → 43, 48 → 48,
  Slabší 77 → 66 (11 → 16 z 20, s 270 životy 13: šum). Silnější už být nemá: i nejlepší parta by četla Brutal a poslušný hráč by na něj nikdy nešel.
- **Bot se zlepšil:** dřív skoro nehlídal spojence. Rozdíl proti tabulkám z 2026-12-27 (Krakonoš týden 46) je hlavně tím, ne hrdiny.
- Vracení ran 50 / 25 / 15 % a Rime Armour 20 / 15 mění výhry jen o 3–8 ze sta: sílu party nesrovnávej přes ně.
- Zamítnuto: Splitting Chop s bonusem do krvácejících (opakuje se místo Bearded Hook), Harpoon Throw na všechny ranky (až 58 % tahů), Winter’s Grasp s odpočinkem 1.

### Co ukázalo měření 2026-12-27
- **Slovo Fit slibovalo u dlouhých questů moc.** Hodnotilo jeden souboj, ne řadu. Poslušný hráč šel na The Deep Winter jako na „Comfortable“ a dokončil ho v 54 % pokusů (The Thirteenth Level 50 %,
  Before the Storm 49 %): skoro nikdo neumřel, parta se jen utahaná vracela. Nově se poměr násobí √(místností / 5,4) (`locations.fit.questRooms`). Nepřátelé ani odměny se nezměnili.
  Potom dokončeno: The Deep Winter 96 %, The Thirteenth Level 99 %, The Wolf Road 62 → 94 %, Before the Storm 80 %; Krakonoše porazí 39 a 32 ze 40 kampaní místo 33 a 27, Perkmistr týden 29 a 33 místo 33 a 34.
- Bot slovo poslouchá. Kdo ho nedbá, má questy stejně těžké jako dřív. S nejlepší výbavou bot zkusí i quest o slovo těžší (na Before the Storm je i ta nejlepší parta jen Fair).
- **Before the Storm** je nejtěžší výprava mimo bosse. Méně ubraného světla (`summit.stormDrain` 1,1 → 0,8 a 0,5) ani slabší nepřátelé (camp +3 místo +5) to v 60 výpravách na partu skoro nezměnily.
- „Slabší“ hráč reportu je nově ten uvěřitelný z `docs/PLAN-PACE.md` (každý třetí tah náhodný, bez pracovišť); s dřívějšími sloupci „Slabší“ ho neporovnávej.

## Naměřené tabulky

<!-- sim:report:start -->
Změřeno 2027-01-01, verze `e669323`: `npm run sim -- report --seeds=40 --weeks=80`, 120 kampaní.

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
| Steward poražen | 15–20 | **16** (15 až 17) | **18** (17 až 20) | **33** (27 až 39) | **17** (16 až 22) |
| Perkmistr poražen | 35–40 | **30** (27 až 32) | **31** (28 až 36) | **63** (55 až 68) | **42** (36 až 46) |
| Krakonoš poražen | 55–60 | **49** (43 až 57) · 37/40 | **57** (49 až 76) · 32/40 | **–** (– až –) · 2/20 | **–** (75 až –) · 8/20 |
| Důl objeven |  | **20** (16 až 22) | **21** (18 až 26) | **48** (42 až 55) | **28** (25 až 33) |
| Vrchol objeven |  | **34** (31 až 37) | **40** (33 až 49) · 38/40 | **73** (70 až –) · 13/20 | **64** (44 až 71) · 18/20 |
| První hrdina Level 4 |  | **11** (10 až 12) | **13** (11 až 14) | **22** (20 až 25) | **14** (13 až 15) |
| První hrdina Level 6 | 45–50 | **26** (25 až 28) | **31** (29 až 33) | **50** (46 až 53) | **32** (30 až 33) |
| Čtyři hrdinové Level 5 |  | **21** (19 až 24) | **25** (22 až 30) | **41** (37 až 45) | **28** (25 až 32) |
| Výbava 4 (průměr party) |  | **20** (19 až 22) | **26** (24 až 31) | **55** (49 až 62) | **29** (26 až 37) |
| Výbava 7 (strop) | kolem Vrcholu | **46** (43 až 59) · 38/40 | **58** (48 až 69) · 35/40 | **–** (– až –) · 1/20 | **–** (78 až –) · 7/20 |
| 8 trinketů (plná parta) |  | **19** (15 až 22) | **23** (20 až 29) | **41** (37 až 50) | **26** (22 až 30) |
| Všech 9 domů |  | **8** (8 až 8) | **8** (8 až 8) | **9** (8 až 9) | **8** (8 až 8) |
| Vesnice úplně hotová | poslední čtvrtina | **44** (40 až 48) | **47** (40 až 56) · 39/40 | **69** (65 až 74) · 19/20 | **61** (53 až 71) · 19/20 |

### Ztráty a pokladna
| Medián na kampaň | Hráč | Přizpůsobivý | Vyhýbavý | Slabší |
|---|---|---|---|---|
| Mrtví hrdinové do Krakonoše (cíl 4–8) | 4 | 4 | 2 | 6 |
| Vyhlazené party za celou dobu | 0 | 0 | 0 | 0 |
| Zlato v pokladně, když padne Krakonoš | 6 731 | 6 597 | 3 536 | 4 660 |
| Zlato v pokladně na konci | 77 218 | 21 637 | 3 536 | 3 206 |

### Zlato po týdnech (Hráč)
| Týdny | Příjem týdně | Útrata týdně | Mrtvých na 100 výprav | Výprav na Cestu | Trinketů na konci |
|---|---|---|---|---|---|
| 1–10 | 2 013 g | 1 692 g | 2 | 76 % | 2 |
| 11–20 | 3 019 g | 2 946 g | 2 | 42 % | 8 |
| 21–30 | 3 624 g | 3 690 g | 5 | 46 % | 10 |
| 31–40 | 3 937 g | 3 645 g | 8 | 49 % | 12 |
| 41–50 | 4 835 g | 3 591 g | 13 | 69 % | 14 |
| 51–80 | 5 148 g | 3 269 g | 8 | 94 % | 18 |

### Questy (Hráč a Přizpůsobivý dohromady)
| Quest | Pokusů | Úspěch | Vyhlazení | Mrtvých na pokus | Týden (medián) |
|---|---|---|---|---|---|
| A Short Foray (`short`, 7 míst.) | 80 | 100 % | 0 | 0.00 | 8 |
| Relics of the House (`gather`, 8 míst.) | 80 | 100 % | 0 | 0.00 | 12 |
| The Servants’ Wing (`medium`, 10 míst.) | 84 | 95 % | 0 | 0.02 | 15 |
| The Deep Winter (`long`, 12 míst.) | 88 | 91 % | 0 | 0.05 | 23 |
| Dismiss the Steward (`boss`, 9 míst.) | 82 | 98 % | 1 | 0.12 | 17 |
| The Chained Guest (`captive`, 9 míst.) | 80 | 100 % | 0 | 0.00 | 16 |
| Below the Frost Line (`adit`, 8 míst.) | 82 | 98 % | 0 | 0.02 | 22 |
| Saint Barbara’s Silver (`votive`, 9 míst.) | 81 | 99 % | 0 | 0.00 | 25 |
| The Dead Pumps (`pumps`, 11 míst.) | 90 | 89 % | 0 | 0.02 | 30 |
| The Thirteenth Level (`level13`, 13 míst.) | 91 | 87 % | 0 | 0.04 | 39 |
| The Last Shift (`lastshift`, 9 míst.) | 84 | 95 % | 0 | 0.01 | 29 |
| Stop the Great Wheel (`perkmistr`, 10 míst.) | 89 | 90 % | 2 | 0.33 | 30 |
| The Pilgrim Steps (`steps`, 8 míst.) | 84 | 93 % | 0 | 0.00 | 37 |
| The Weather Crosses (`crosses`, 10 míst.) | 82 | 95 % | 0 | 0.01 | 39 |
| The Wolf Road (`wolfroad`, 11 míst.) | 114 | 66 % | 0 | 0.15 | 48 |
| Before the Storm (`storm`, 13 míst.) | 115 | 62 % | 0 | 0.07 | 52 |
| The Hermit’s Cell (`hermit`, 9 míst.) | 77 | 100 % | 0 | 0.00 | 43 |
| The Lord of the Mountain (`krakonos`, 10 míst.) | 108 | 64 % | 24 | 1.27 | 52 |
| The Unpaid Toll (`tollgaol`, 5 míst.) | 80 | 100 % | 0 | 0.00 | 5 |
| Hard Labour (`bridewell`, 5 míst.) | 93 | 86 % | 0 | 0.05 | 19 |
| The Forgotten Cell (`coldkeep`, 5 míst.) | 90 | 89 % | 0 | 0.08 | 32 |

### Jeden souboj čerstvé party
Bez trinketů, s taktikou; L = úroveň, g = zbraň a zbroj, s = dovednosti. 80 soubojů na políčko.

| Souboj (výhry / ztráta životů) | L3g3s3 | L4g4s4 | L5g6s6 | L6g7s7 |
|---|---|---|---|---|
| Cesta za campem 5 | 100 % / −15% | 100 % / −11% | 100 % / −7% | 100 % / −4% |
| Cesta za campem 10 | 100 % / −32% | 100 % / −21% | 100 % / −11% | 100 % / −9% |
| Cesta za campem 15 | 86 % / −52% | 99 % / −30% | 100 % / −15% | 100 % / −11% |
| Cesta za campem 20 | 54 % / −83% | 79 % / −63% | 100 % / −26% | 100 % / −17% |
| Cesta za campem 25 | 26 % / −93% | 54 % / −78% | 100 % / −32% | 100 % / −21% |
| Steward | 99 % / −40% | 100 % / −24% | 100 % / −16% | 100 % / −13% |
| Perkmistr | 29 % / −97% | 84 % / −84% | 100 % / −45% | 100 % / −29% |
| Krakonoš | 0 % / −100% | 1 % / −100% | 51 % / −95% | 73 % / −86% |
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
| Růst kořisti s hloubkou (`exterior.scale.lootPerCamp`) | .09 → .05 posunulo Krakonoše o 6–9 týdnů a zlato v týdnu 60 snížilo asi na třetinu. **Nezapnuto**, připravené pro pozdní zlato. |
| Ceny posledních vylepšení domů | Jen Lv 3 (Kovárna a Cech Lv 4–5): vesnice hotová o ~18 týdnů později a kampaň to nezpomalilo. |
| Síla bossů (jejich `hp` a `dmg` v `ENEMIES`) | Poškození bolí víc než životy (ty hlavně prodlužují boj). Boss bral polovinu růstu lokace a připravenou partu stál jen 20 % životů. |
| Odpověď nepřátel na dovednosti (`combat.foeSkill`) | Od campu 4 +1,8 % životů a +1,35 % poškození za camp. S .015 od campu 3 silný hráč skoro beze změny, ale slabší pohřbil 15 hrdinů místo 11–12; s .013 od campu 5 padl Krakonoš v týdnu 41 místo 50 (bossové byli přitom nastavení trochu jinak, `bossOwn`). |
| Učení od veteránů (`quests.catchUpXp`) | Celá čtveřice Level 5 o ~5–8 týdnů dřív, první Level 6 beze změny. |
| Pracoviště (`works`) | Dvojnásobný výnos ~380 g týdně (16 % příjmu), tempo bossů beze změny. Týden doma: méně peněz, zneužít nejde. |
| Olej na Cestě | 0 → 8 lahví: silná parta (L5 g6) dojde o 1–5 campů dál, nejvíc při startu od vesnice. Slabé partě na hraně sil navíc lahve nepomohou. |
| Vyhýbání bojům | Stojí a padá s olejem (2027-01-02, 40 kampaní): se 4 lahvemi padl Krakonoš v 6, s 6 (dnešní balíček) ve 14, s 8 ve 30; Steward a Perkmistr dnes o 10 a 19 týdnů později než při bojování. Starší údaj: Utíkat z každého boje stojí ~30 % výdělku a hodně stresu. |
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
- **Bossové padají silnému botovi dřív než cíl:** Perkmistr v týdnu 30 místo 35–40, Krakonoš 49 místo 55–60; Přizpůsobivému 31 a 57 (2027-01-01). Návrhy: `docs/PLAN-PACE.md`.
- **Kdo se vyhýbá bojům, má to těžké** (2027-01-02): s doporučeným balíčkem porazí Krakonoše do týdne 80 ve 14 ze 40 kampaní. Ví se proč (olej) a vlastník to tak zvolil; kdo si přibalí 8 olejů, má 30 ze 40.
- **První týdny jsou po odměně za camp o něco pomalejší** (výbava party v týdnu 5 ø 0,3–0,4 místo 0,5–0,7), do týdne ~14 se to srovná. Steward tím těžší není: první pokus skončil
  vyhlazením v 11 z 96 kampaní před změnou i po ní.
- **Slabší hráč měl pozdní hru těžkou:** každý třetí tah náhodný a bez pracovišť porazil Krakonoše do týdne 80 v 9 z 20 kampaní (2026-12-27), po úpravě hrdinů a posílení Krakonoše v 16 z 20 (2026-12-28), potom zase jen v 7 z 20 s mediánem 7 padlých (2026-12-30) a v 8 z 20 se 6 padlými (2027-01-01). Mezi sadami seedů to hodně kolísá. Ověřit hraním.
