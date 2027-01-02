# Design system: one quiet look (owner, 2026-12)

Every bar, window, page and label uses the parts below. A page says **which** part it wants and lays it out; it never paints one.
`npm run check` fails on a hand-made `<button>` in `js/` and on a rule outside `css/base.css` that repaints a button.

## Principles
- One flat dark surface with one thin gold edge. **No frames inside frames** (the one thin frame is a button's: `--btn-line`; icons on a bar have none), no gradients, corner ornaments or glows.
- What is inside a surface is either a **row** (information, a hairline above it) or a **cell** (something to press, a faint plate).
- The main action differs only by **gold letters** (as a framed button also by a slightly brighter plate and frame). Chosen or open = amber tint + amber line under it. Danger = muted red letters.
- States and facts are coloured words, not pills: a pill looks like a button.

## Tokens (top of `css/base.css`)
| Token | Use |
|---|---|
| `--bar-bg`, `--bar-line`, `--bar-rule` | surface, its edge towards the picture, the hairline between parts |
| `--bar-glass` | the bars over the live scene (expedition and fight: `#topbar`, `#dock`; the title's bar): the same surface, see-through (owner, 2026-12). The scene eases its own shading there (`bgStepBack`, `bgFloorLight`), or the bar would look black anyway. No blur over the moving canvas (slow on phones). Village bars, windows, panels and trays stay solid (`--bar-bg`) |
| `--note-glass`, `--note-band` | a message on the glass bars; the same where it lies over figures and boards |
| `--cell`, `--cell-hi` | a thing to press, the same under the pointer |
| `--on`, `--on-line`, `--main` | chosen: tint and amber line; letters of the main action |
| `--light`, `--soft`, `--dim` | letters: what is said, a second line (class, level, small facts), a note |
| `--good`, `--warn`, `--hard`, `--bad` | states in words, from best to worst |
| `--amber`, `--crest`, `--bust` | gold, crests, busts, wherever they are named. `check` refuses a hex that is all but one of these tokens |
| `--mp` | padding of a window; headers and feet use it to reach the edges |
| `--edge`, `--edge-t`, `--edge-b` | what every bar at the rim of the screen adds to its padding (sides, top, bottom; never a margin: lines and lit cells run to the rim), so nothing lies in a phone's round corners (owner, 2026-12). 0 except in fullscreen and the installed app on a touch screen. Those two look the same: write `:is(:fullscreen,.app-full)`, never `:fullscreen` alone |

## Parts (`js/ui-widgets.js`, painted in `css/base.css`)
| Part | Builder | When |
|---|---|---|
| Button | `uiBtn({label,act,a1,tone,size,...})` | tone `primary`/`quiet`/`danger`; size `sm` inside a row, `bar` in a top bar; `gauge` when a meter runs along its bottom (the lantern): open = the plate alone, no amber line over the meter |
| Pouch | `pouchBtn({art,name,n,main,...})` | icon over one word on a bottom bar |
| Head | `uiHead(title,{art,x,tip})` | the header of **every** window and panel (not of the narrator's; a person's low sheet has it lower and without the line): one title size, one height, the cross on the right, a line under it; `art` for every house, the Notice Board too; `x:''` = no cross, centred. On phones only a question (two ways out in its foot) hides its cross. Facts about the page stand under the header (`pgChips`), never in it. Titles are written like a sentence, never in capitals |
| Foot | `uiFoot([props...],{info,lead})`, `uiPageFoot(label)` | the bar at the foot of a window that asks something: ONE row. `info`: what to know, left of the framed buttons, two short `<span>` lines (`.warn` = amber), never a row of its own above them; between the two a hairline as high as the button (`--hair`, fading at both ends), never a full-height divider. **Only for a real action**: in the village Close is in the bottom bar, so no window has a closing button of its own there. `uiPageFoot`: the way out of a page that also opens on an expedition or the title (Settings, help); hidden in the village. `lead`: first cell on its own row on phones |
| Person | `uiPerson({n,say,about,pic,offers,body,foot,vh})` | somebody with a deal, on the road or in the village: one low sheet for both (name, words, offers), on the road they stay in sight above it, in the village their small picture (`pic`) is beside the words |
| Offer | `uiOffer({t,fx,why,act,a1})` | an offer that is its own button: its name, + what it gives, − what it costs and how much the party has; why not stands under it (people on the road, village visitors). `brief` = cannot be taken while another can: one quiet line, no button |
| Tile | `uiBtn({size:'tile',label:trinketFace(t,mod),...})` | a thing with a picture that is its own button (trinkets, `js/village-trinkets.js`): picture, name, one effect to a line, harmful ones red; `pressed` = the picked one, `on` = the places it can go |
| Deal | `wasNow(was,now,worse)` | a value that no longer counts because of somebody met: ~~was~~ **now**, green or red (`worse`): discounts they got you (`heroUpCost(h,key,true)`, `costStr(c,full)`), and drawn the same way the signposts (`signRows`: Fit word, pay). **Only for deals** (owner, 2026-12): regular changes (hero upgrades, levels, Tavern and Abbey) keep the arrow, 38 → 41; the fight preview, bars and reports have neither |
| Amount | `fromTo(was,now,worse)` | what you own before and after a deal: 8 → **2**, green or red; nothing crossed out, the old amount is not a price that no longer counts (owner, 2026-12): every offer of a traveller or a visitor (oil, bandages, light, HP, stress, XP, heirlooms) |
| Tell | `tellAttrs(say,name)`, tag: `tellTagHTML(cls,name,say)` | a fact that explains itself: with a mouse or the keyboard a tooltip at the word (`tipShow`, `#tip`; owner, 2027-01), on a touch screen a tap and the notice strip. Never a `title` beside it, it would be said twice. **Phones have no hover: never put something the player decides by only in a `title`** (owner, 2026-12). Sparingly, only what matters: the dotted underline (class `tell`) is spread with caution (owner, 2026-12): only on a word the player decides by, that the screen does not already explain, outside any button. Now: the hero page's stats and Stress, quirks and moods, pack items on a phone, the crests and busts a house still needs, the Stagecoach's volunteer rule. A ⚠ needs no mark. Not inside a card or button: there the price goes in visible words, a question (Flee) or a first-time tip (Back, Fwd, Pass) |
| Choice | `uiPick([props...],label)` | one of a few (settings, sorting, plans); uses `pressed`. From less to more: Off before On, Small before Large. At least 44 px high everywhere; its label beside it is `.set-lab` or `.ws-lab`. On and off is always this pair (`setRowHTML`), also in the lantern panel: no sliding switches |
| Cross | `uiX(act)` | closes a window or panel |
| Window | `modal(html,bar,ask)` | in the village between the two bars, see "One frame" below. On an expedition and the title: below the whole top bar; on upright phones a sheet standing on the bottom edge, one that nearly reaches the top bar goes all the way (`winFill`). The map, pack and lantern hang from the top bar on upright phones, as wide as the screen; elsewhere they are a box at the left, just under it |
| Focus frame | `:focus-visible:where(.by-key *)` | the gold frame of what has the focus: only for who moves by keyboard (Tab, arrows), never after a click or a tap (owner, 2027-01) |
| Notice | `#msg` (`showEvent`, `showGain`, `narrate`, `msgNote`, `guide`), `toast(msg)`, `.vguide` | whatever the game says: a strip standing on a bar or hanging from one and as wide as it: from edge to edge of the screen, over a window or the board only as wide as that (owner, 2027-01), **never a floating box**. One rule in `css/base.css`; a screen decides only which bar. Over a village window it stands at the window's lower edge (on its foot), under the header only over a visitor's low sheet. A window outside the village (the hero page on an expedition) has it on its foot too; only a small one (a question) leaves it at the top of the screen. A tap takes it away and presses nothing under it (`toastTap`); only fast taps on one button (+1 in Supplies) go on through it (owner, 2027-01). Bad news: red line, dark red tint |
| Rank | `rankMarks(fill,{foe,at,say})`, `skillRanksHTML(skill,at)` | a **place** in the line: four dots, the same everywhere (skill bar, hero page, party; owner, 2026-12: no diamonds): gold 4·3·2·1 for the party, red 1·2·3·4 for the foes; filled = works there, half = so-so, hollow = not, white ring = the hero's place. Never bars |
| Level | `levelBars(lvl,max,label)` | an **amount** out of a few (hero, gear and house level): short bars. A quest says its danger in words: the Fit word (on the Notice Board for the best four, at the Road Gate for the chosen party, owner 2027-01-02) and at the Road Gate also "advised Level 3–4". Never dots or diamonds (owner, 2026-12: ranks and levels looked the same) |
| Scene label | `tagPlate(ctx,x,y,w,h,hover)` (`js/scene-plates.js`) | plate behind a door, object or way back on the canvas |

Surfaces, rows, cells and state words are grouped selectors in one block of `css/base.css` ("Surfaces"): add a new class to the
right list there instead of writing its own background and border.

Exceptions: pieces of the map and the scene (houses, camps, plots, room discs, skill cards), painted signboards,
the gold medallion of a hero's special skill, and the developer menu.

## One frame (village windows)
The top bar and the bottom bar are a **fixed frame**: they never dim, move or get covered, and every window (houses, worksites, visitors, Roster, Road
Gate, Notices, Settings, help) fills the height between them, on every device. Only the width differs: the whole screen on a phone, a column of
980 px on a computer with the village on both sides. `modal()` does it by itself (`.over-bar`); no window sets its own place or size.
- **Close is always in the bottom bar**, in the place of the arrows (they only move the map); no other button of the bar shifts (`.vslot`, `barMark`).
  The cross at the top right stays as well.
- **On a computer the Notice Board is a pinned side panel, not a window**: its cross and the lit Notices close it. Close in the bar always means
  the window and names it ("Close Blacksmith"); with only the board open the arrows stay, because the map beside it is in use.
- A window opened from a bar button passes the button's action (`modal(html, act)`, `vWinBtn`, `data-win`): the button is lit and closes it again.
- The purse is in the top bar only; a window does not repeat it.
- **Exception, a visitor** (`uiPerson`): a low sheet on the bottom bar, only as high as its offers, like a person on the road; the bars stay the same.
- **Exception, a question or a story moment** (`modal(html,'',true)`: `confirmModal`, `narratorModal`, a seal won): it wants an answer first, so it
  is a small window and everything else is dimmed.

**One thing at a time.** `modal()` itself puts away whatever else is open (`villageAlone`: the board, Build mode; `roadPanelsOff`: map, lantern,
pack, "Retreat?"), so an opener never closes anything by hand; a small question (`confirmModal`) keeps Build mode under it. A panel of the road
opens through `roadPanel(k)`. The phone's Back closes what is open, step by step, before it asks about leaving the game.
**Exception, a computer** (`boardBeside`, 1200 px and wider, and wider than high): the Notice Board stays open at the side while houses, Roster, Build or Settings
stand beside it, until the player closes it; only the Road Gate (same quests, whole width) takes its place. The board is then a column of the same frame at the right edge.

## Spacing and sizes
- Everything in a window starts and ends `--mp` from its edge; no 2 px extras. Buttons in a row are `size:'sm'`; a full-width button is plain. The button of a row stands at its **right** end, also when it
  wraps under the words.
- Sections of a long page or panel: **one heading** (`.emb-sec`, `.hp-h`, `.arch-h`, `.lt-head`, `.store-head`, `.shop-split h3`: one rule in `css/base.css`): gold, 17 px, a hairline **above** it, never one below. The names of the things in the section (a hero, a quest, a supply, a trinket) are white; only an offer that is its own button has a gold name.
- A list to press (Roster, Stagecoach, Archive, the Notice Board): a hairline between the rows, from edge to edge of the text, and `›` where the row leads to a page of its own. A hero in a list has a 40 × 52 portrait (at the Road Gate 46 × 64, in the summary on phones 34 × 44).
- Amounts of gold are set in the text face, amber, with a small g (`gFmt`); Cinzel only on the label of a button. The purse is white beside its coin, the same in the village and on an expedition.
- What unfolds in place says so with a word and the arrow (`barIcon('unfold')`).
- Every meter is `.bar`/`.pg-bar`/`.sr-bar`/`.obj-prog`: one flat track; numbers beside stacked meters have a fixed width, so the tracks line up.

## One icon for one thing (owner 2026-12-26: "unify icons everywhere")
What waits somewhere has **one** drawn icon, from `BAR_ICONS`: swords = foes (one pair for each step of their size), spark = curio, chest = stash or strongroom, moon = rest or lean-to, a face under a floppy old hat =
somebody (owner's pick; a hood read as a monk), skull = a boss, two winding tracks = a Quiet Track, a star of lines = "something glints". The rules still name them by marks (`'⚔'`, `'◆'`, `extSignInfo`, `darkKind`, `doorWords`), but a mark is
**never shown**: HTML goes through `wayMark(ic)`, a canvas through `drawWayMark(ctx,ic,...)`, legends through `mapLegend`, the bottom bar through `wayIcon(ic)` (`js/scene-ways.js`). A new kind of place = a new mark
in `WAY_ICONS` with its icon. ◆ and ♟ in texts stay what they are: crests and busts, money. On screen `gems(html)` draws them like the ones in the purse, in their two colours
(a font would give each its own size). A trinket always has its drawn picture (`trinketPic`): on the hero page, in the shop, in the Pack and in the news of a find.
