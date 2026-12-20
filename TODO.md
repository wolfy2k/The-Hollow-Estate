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
- **Zobrazení:** na mapě jen budova a dělník u ní (žádné mince); hlášení jen na Nástěnce a v účetní knize na stránce pracoviště. Dělník má štítek v Rosteru a na stránce hrdiny tlačítko **Call home**. Malby `v-lodge`, `v-mine` dodá autor.

**Později:** další parcely dál po cestě; svíčkař, kameník, strážní věž (nejvýš tři pracoviště); plány s trvalým účinkem (železo pro Kovárnu, kůže pro Tavernu); nestvůry občas obsadí pracoviště (vesnice se nikdy nenapadá).

# TODO — Růst vesnice a obrázky úrovní domů

**Implementační plán: [`docs/PLAN-VILLAGE-GROWTH.md`](docs/PLAN-VILLAGE-GROWTH.md).** Jen grafika, žádná nová pravidla.

- **Osada → Vesnice → Městečko** podle toho, co ve vesnici stojí: listiny domů a úrovně upgradů (Vesnice ≈ 6 domů a 4 úrovně, Městečko = všech 9 domů a 12 úrovní). Mění se samo, nikdy nespadne zpět; při změně toast.
- **Vzhled:** Osada = louče, plaňkové ploty, blátivé cesty, méně lidí; Vesnice = dnešní vzhled; Městečko = víc lamp, dlážděné cesty, víc lidí.
- **Obrázky úrovní:** 6 domů s upgrady (Stagecoach, Tavern, Blacksmith, Guild Hall, Abbey, Sanitarium) × úrovně 1–3 = 18 maleb (úroveň 0 je dnešní obrázek). Malby dodá autor; stejný rám, dveře a komín na stejném místě. Chybějící úroveň použije nejbližší nižší.

---

# TODO — Konec hry: finální boss na konci Cesty

**Proč:** Cesta dnes nemá konec a po campu 10 nepřináší nic nového (nové druhy nepřátel přicházejí na campech 1/3/6, Panství na 5, Důl na 10), jen větší čísla. Hrdinové končí na Level 4 a výbava na Lv 5, ale nepřátelé rostou dál. Hra tedy nekončí cílem, ale zdí. Dnešní „výhra“ (Steward, `G.campaignWon`, modal *The Steward Is Dismissed* v `js/village.js`) přichází v půlce hry: Steward jde už od campu 5, Důl, jeho boss, většina vězňů a upgrady budov (~týden 29) přicházejí až po něm.

**Rozhodnuto (owner, 2026-12-20):** na konci Cesty bude **finální boss**. Jak daleko (který camp), zatím nevíme.

- [ ] Rozhodnout, na kterém campu Cesta končí (návrh ~15: podle `npm run balance` tam je plně vybavená parta ještě „Fair“, na 20 už „Brutal“).
- [ ] Rozhodnout rozsah: jen souboj s bossem na posledním campu / krátká závěrečná lokace (3–4 místnosti + boss) / navíc ještě jedna lokace mezi Dolem a koncem.
- [ ] Rozhodnout, zda se boss otevře až po poražení Stewarda a Perkmistra (jejich unikátní trinkety jako „pečetě“).
- [ ] Přesunout výhru kampaně ze Stewarda na finálního bosse; Steward = konec 1. dějství.
- [ ] Po výhře: závěrečná obrazovka a rekapitulace; volba Nová kampaň / hrát dál (Cesta za koncem jako nekonečný režim na skóre?).
- [ ] Příběh: kdo je finální boss (pán, kterému Steward sloužil?).
- [ ] Změřit skutečnou délku jedné výpravy a celé kampaně (odhad: poslední nová věc ~výprava 25–35).

**Souvisí s balancem (owner není spokojen):** mise lokací škálují podle nejdál dosaženého campu (`missionScale`, `TUNE.locations.share` 1: `max(odemykací camp, G.path.best) + offset`). Čím dál hráč dojde po Cestě, tím těžší jsou i Panství a Důl, zatímco síla hrdinů má strop. Projít s balancem dřív, než se určí camp finálního bosse.
