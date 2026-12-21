# TODO — Putující Lucerna, sousedství a systém Tepla / Mrazu

Nahrazení klasického 4-rankového omezení schopností (styl *Darkest Dungeon*) vlastní mechanikou založenou na **Putující Lucerně**, sousedství v družině a kontrastu **Tepla a Mrazu**.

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
- [ ] Promítnout mechaniku Tepla/Mrazu a Putující Lucerny i do nekonečného exteriéru *The Ještěd Road* (`js/expedition-exterior.js`, `js/scene-exterior.js` — např. zrychlené prochladnutí v hlubších pásmech/vánici a zahřívání v přístřešcích *Hunter’s Lean-To*).

## Dotčené soubory (orientační přehled)
- `js/data-classes.js` — úprava definic dovedností (bez `from` rank-locku, teplé/mrazivé efekty a komba)
- `js/data-enemies.js` — úprava cílení a mrazivých efektů nepřátel
- `js/combat.js` — `usableSkills()`, `validTargets()`, stav nositele Lucerny, logika předání Lucerny a nabíhání Mrazu
- `js/scene-skillbar.js` — karty dovedností bez rank teček, ovládání pro předání Lucerny (`combatBelt`)
- `js/scene-passes.js` & `js/scene-figures.js` — odstranění rank diamantů, vykreslení světelného/teplého kuželu Lucerny
- `js/scene-plates.js` — ukazatel Tepla / Mrazu a označení nositele Lucerny
- `js/embark.js` — sestavení družiny podle sousedství kolem Lucerny
- `js/expedition.js` & `js/expedition-exterior.js` — provázání paliva Lucerny a chladu při průzkumu panství i na cestě pod Ještědem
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
- **Zobrazení:** na mapě jen budova a dělník u ní (žádné mince); hlášení jen na Nástěnce a v účetní knize na stránce pracoviště. Dělník má štítek v Rosteru a na stránce hrdiny tlačítko **Call home**. Malby `v-lodge`, `v-goldmine` dodá autor (**`v-mine` je důl-lokalita Drowned Mine, nepřepisovat**). **Stav: kroky 1–4 a 6 hotové, čeká se jen na malby (krok 5).**

**Později:** další parcely dál po cestě; svíčkař, kameník, strážní věž (nejvýš tři pracoviště); plány s trvalým účinkem (železo pro Kovárnu, kůže pro Tavernu); nestvůry občas obsadí pracoviště (vesnice se nikdy nenapadá).

# TODO — Růst vesnice a obrázky úrovní domů

**Implementační plán: [`docs/PLAN-VILLAGE-GROWTH.md`](docs/PLAN-VILLAGE-GROWTH.md).** Jen grafika, žádná nová pravidla.

- **Osada → Vesnice → Městečko** podle toho, co ve vesnici stojí: listiny domů a úrovně upgradů (Vesnice ≈ 6 domů a 4 úrovně, Městečko = všech 9 domů a 12 úrovní). Mění se samo, nikdy nespadne zpět; při změně toast.
- **Vzhled:** Osada = louče, plaňkové ploty, blátivé cesty, méně lidí; Vesnice = dnešní vzhled; Městečko = víc lamp, dlážděné cesty, víc lidí.
- **Obrázky úrovní:** 6 domů s upgrady (Stagecoach, Tavern, Blacksmith, Guild Hall, Abbey, Sanitarium) × úrovně 1–3 = 18 maleb (úroveň 0 je dnešní obrázek). Malby dodá autor; stejný rám, dveře a komín na stejném místě. Chybějící úroveň použije nejbližší nižší.

---

# TODO — Konec hry: čtyři dějství a finální boss na Vrcholu

**Rozhodnuto (owner, 2026-12-20):** hra má konec, **finálního bosse na konci Cesty**. Má být zábavná, náročná a odměňující a hrát se rozumně dlouho.
Smí přibýt nové úrovně (lokace jako Panství a Důl), noví nepřátelé, nové třídy hrdinů a vyšší stropy hrdinů i budov.
**Nové mechaniky ne** (poslední jsou Pracoviště u cesty). Cesta zůstává otevřená, nic hráči nebrání jít dál (kouzlo průzkumu).
Na staré savy se nehledí: hra ještě nevyšla, žádný převod savů.

## Co je dnes špatně
1. **Konec přijde moc brzy:** Steward jde už od campu 5 (~týden 12–15) a ukončí kampaň (`G.campaignWon`, modal v `js/village.js`); Důl, jeho boss, většina vězňů a upgrady budov přicházejí až po něm.
2. **Lokace škálují s Cestou:** `missionScale` = `max(odemykací camp, G.path.best) + offset` (`TUNE.locations.share` 1). Každý nový nejlepší camp natrvalo ztíží všechny mise Panství i Dolu, zatímco síla hrdinů má strop. Postup se trestá a nedodělané questy se časem jen zhoršují.
3. **Cesta nemá od campu 6 nové nepřátele:** seznamy `TUNE.exterior.comp` mají už na campu 6 skoro všechny nepřátele ve hře, i ty z Dolu (horník, vodník). Pozdní Cesta nemá co představit a nepřátelé Dolu nepůsobí jako „jeho“.
4. **Důl zdržuje Panství:** questy vypisuje jedny společné hodiny (1 za 2 výpravy, nejdřív naposled objevená lokace). Objev Dolu na campu 10 uprostřed 1. dějství odsune zbytek questů Panství i Stewarda.
5. **Stropy dojdou brzy:** Level 4 po ~10 výhrách, výbava a dovednosti Lv 5, upgrady budov hotové ~týden 29.

## Plán: čtyři dějství
| Dějství | Cesta | Místo a boss | Nepřátelé na Cestě | Stropy | Týdny |
|---|---|---|---|---|---|
| **I** | 0–11 | Panství (5), Steward | okolí vesnice, pak nepřátelé Panství | Level 4, výbava 3 | 1–14 |
| **II** | 12–19 | **Důl přesunout na 12**, Perkmistr | nepřátelé Dolu (horníci, permoníci, vodník) | Level 5, výbava 5 | 14–27 |
| **III** | 20–27 | **nová lokace (20)**, nový boss | její noví nepřátelé | Level 6, výbava 7 | 27–40 |
| **Finále** | 28 | **Vrchol (28)**, finální boss | noví nepřátelé Vrcholu | max | 40–46 |

- **Regionální nepřátelé na Cestě:** každý úsek bere nepřátele místa, ke kterému vede, místo jednoho seznamu se vším od campu 6. Stejné pravidlo jako dnešní řádky `TUNE.exterior.comp` (camp 0/1/3/6), jen víc řádků. Každé dějství pak působí jako nová část světa.
- **Pečetě:** tři bossové (Steward, Perkmistr, boss 3. lokace) dají každý unikátní trinket; poslední mise Vrcholu se otevře až se všemi třemi. Stejný druh zámku jako dnes u Stewarda (žádná nová mechanika). Na Vrchol lze dojít kdykoli dřív a vidět, co je potřeba.
- **Výhra:** porážka Stewarda = krátká scéna konce 1. dějství, ne konec kampaně. Finální boss = závěrečná obrazovka, rekapitulace kampaně, volba **Nová kampaň** / **jít dál** (Cesta za Vrcholem jako nekonečný režim na skóre).

## Obtížnost: křivka Cesty zůstane, zvednou se stropy
- **Lokace přestanou škálovat s Cestou:** `TUNE.locations.share` 1 → 0, každé místo má obtížnost svého campu (+ offset mise).
- **Stropy:** Level hrdiny 4 → 6 (další `xpLevels`), výbava a dovednosti 5 → 7, upgrady budov 3 → 5 (dražší v ◆/♟, které platí pozdější místa).
- S tím dnešní křivka `TUNE.exterior.scale` (knee 12, kneeRate .8) sedí (odhad podle vzorce Fit, `TUNE.locations.fit`):

| Místo | Nejtěžší běžná mise | Parta čekaná při příchodu | Dovybavená parta |
|---|---|---|---|
| Panství (5) | ×3,0 HP | Fair | Comfortable |
| Důl (12) | ×4,2 HP | Hard | Fair |
| Nová lokace (20) | ×5,5 HP | Hard | Fair |
| Cesta u Vrcholu (28) | ×6,0 HP | Hard | Fair na maximu |

  Každé místo je „těžké při příchodu, férové po dohnání“. Koeficienty Fit jsou první odhad: ověřit `npm run balance` a fixturami `?fixture=exterior&start=N` na campech 5, 12, 20 a 28.

## Obsah k vytvoření (bez nových mechanik)
- **Nová lokace (camp 20):** 6 misí jako Panství a Důl, postup `docs/DESIGN-LOCATIONS.md`. Téma vybrat: vyhořelý poutní kostel / zamrzlé rašeliniště / zřícený hrad na skále.
- **Vrchol (camp 28), závěrečná úroveň:** ~4 mise, poslední je finální boss. Sídlo pána, kterému Steward sloužil (pán Hollow Estate), na vrcholu Ještědu.
- **~12–16 nových nepřátel:** ~6–8 na každou novou úroveň + 2 bossové.
- **2 nové třídy hrdinů:** jeden vězeň v každé nové úrovni (celkem 14).
- **~8 nových trinketů**, včetně unikátních trinketů bossů.
- **Vyšší stropy:** viz výše, ceny upgradů rozložit tak, aby poslední došly kolem 3. lokace (~týden 40), ne ~týden 29.

## Délka hry (odhad)
~45 týdnů, tj. **~11–19 hodin** při 15–25 min na týden (výprava + vesnice). Dnes: 3–6 h do „výhry“ u Stewarda, 8–12 h, než dojde všechno nové.
Minuty na týden nejsou změřené. Každé dějství trvá ~13 týdnů, hlavně kvůli hodinám questů (6 misí na místo, 2 hned, pak 1 za 2 výpravy) a dohánění na „Fair“.

## Postup
1. [ ] **Čísla a drobný kód:** `share` 0, Důl na camp 12, regionální `TUNE.exterior.comp`, vyšší stropy (`xpLevels`, výbava, upgrady), výhra přesunutá na finálního bosse (Steward = konec 1. dějství, pečeť). Už to samo udělá z dnešního obsahu dvě dobrá dějství.
2. [ ] **Nová lokace (camp 20)** s nepřáteli, novým hrdinou a trinkety.
3. [ ] **Vrchol (camp 28)**, finální boss, závěrečná obrazovka.
4. [ ] **Balanc celé kampaně** (`npm run balance`, fixtury na campech 5, 12, 20, 28) a změřit skutečnou délku výpravy a kampaně.
5. [ ] Uklidit kód pro staré savy (`campInterval`, výchozí hodnoty pro staré savy v `js/locations.js`, typ místnosti `milestone` ap.) a do `CLAUDE.md` dopsat: žádná kompatibilita savů.
6. [ ] Aktualizovat `docs/DESIGN-ROAD.md`, `docs/DESIGN-LOCATIONS.md` a `docs/DESIGN-ECONOMY.md` (dnes: Důl na 10, škálování lokací s nejlepším campem, Steward končí kampaň).
