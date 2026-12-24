# Design system: one quiet look (owner, 2026-12)

Every bar, window, page and label uses the parts below. A page says **which** part it wants and lays it out; it never paints one.
`npm run check` fails on a hand-made `<button>` in `js/` and on a rule outside `css/base.css` that repaints a button.

## Principles
- One flat dark surface with one thin gold edge. **No frames inside frames** (the one thin frame is a button's: `--btn-line`; icons on a bar have none), no gradients, corner ornaments or glows.
- What is inside a surface is either a **row** (information, a hairline above it) or a **cell** (something to press, a faint plate).
- The main action differs only by **gold letters**. Chosen or open = amber tint + amber line under it. Danger = muted red letters.
- States and facts are coloured words, not pills: a pill looks like a button.

## Tokens (top of `css/base.css`)
| Token | Use |
|---|---|
| `--bar-bg`, `--bar-line`, `--bar-rule` | surface, its edge towards the picture, the hairline between parts |
| `--bar-glass` | the bars over the live scene (expedition and fight: `#topbar`, `#dock`; the title's bar): the same surface, see-through (owner, 2026-12). The scene eases its own shading there (`bgStepBack`, `bgFloorLight`), or the bar would look black anyway. No blur over the moving canvas (slow on phones). Village bars, windows, panels and trays stay solid (`--bar-bg`) |
| `--note-glass`, `--note-band` | a message on the glass bars; the same where it lies over figures and boards |
| `--cell`, `--cell-hi` | a thing to press, the same under the pointer |
| `--on`, `--on-line`, `--main` | chosen: tint and amber line; letters of the main action |
| `--mp` | padding of a window; headers and feet use it to reach the edges |

## Parts (`js/ui-widgets.js`, painted in `css/base.css`)
| Part | Builder | When |
|---|---|---|
| Button | `uiBtn({label,act,a1,tone,size,...})` | tone `primary`/`quiet`/`danger`; size `sm` inside a row, `bar` in a top bar; `gauge` when a meter runs along its bottom (the lantern): open = the plate alone, no amber line over the meter |
| Pouch | `pouchBtn({art,name,n,main,...})` | icon over one word on a bottom bar |
| Head | `uiHead(title,{art,more,x,tip})` | the header of **every** window and panel: one title size, one height, the cross on the right, a line under it; `x:''` = no cross, centred |
| Foot | `uiFoot([props...],{info,lead,x})`, `uiPageFoot(info)` | the bar at the foot of a window that asks something: ONE row. `info`: what to know, left of the framed buttons, two short `<span>` lines (`.warn` = amber), never a row of its own above them; between the two a hairline as high as the button (`--hair`, fading at both ends), never a full-height divider. **On an upright phone every window closes from its foot** and the header's cross is hidden: a foot with its own closing button needs nothing, any other passes `x` (a small framed cross before the main button), a page that asks nothing ends with `uiPageFoot` (Close, beside the purse). `lead`: first cell on its own row on phones |
| Choice | `uiPick([props...],label)` | one of a few (settings, sorting, plans); uses `pressed` |
| Cross | `uiX(act)` | closes a window or panel |
| Window | `modal(html)` | on upright phones a sheet standing on the bottom edge, at most up to the top bar; one that nearly reaches it goes all the way (`winFill`), so no thin strip of the map is left above. The Notice Board stands on the bottom bar, the map, pack and lantern hang from the top bar: all as wide as the screen |
| Notice | `#msg` (`showEvent`, `showGain`, `narrate`, `msgNote`, `guide`), `toast(msg)`, `.vguide` | whatever the game says: a strip from edge to edge standing on a bar or hanging from one, **never a floating box**. One rule in `css/base.css`; a screen decides only which bar. Bad news: red line, dark red tint |
| Scene label | `tagPlate(ctx,x,y,w,h,hover)` (`js/scene-plates.js`) | plate behind a door, object or way back on the canvas |

Surfaces, rows, cells and state words are grouped selectors in one block of `css/base.css` ("Surfaces"): add a new class to the
right list there instead of writing its own background and border.

Exceptions: pieces of the map and the scene (houses, camps, plots, room discs, skill cards, the lantern switch), painted signboards,
the gold medallion of a hero's special skill, and the developer menu.

## Windows of a bottom bar
A window opened from a bar button **stands on the bar** (`modal(html, act)` with the button's action, `vWinBtn` in the village; Notices does the
same with its own panel): the bar stays visible, the button is lit and closes the window again, another button swaps it, and the cross stays in the
header. Such a window has no closing button at its foot. Windows opened elsewhere (a house, a worksite) cover the bar, so on an upright phone
they close from their foot (`uiPageFoot`, or `x` of `uiFoot`).

**One thing at a time.** `modal()` itself puts away whatever else is open (`villageAlone`: the board, Build mode; `roadPanelsOff`: map, lantern,
pack, "Retreat?"), so an opener never closes anything by hand; a small question (`confirmModal`) keeps Build mode under it. A panel of the road
opens through `roadPanel(k)`. The phone's Back closes what is open, step by step, before it asks about leaving the game.
**Exception, a computer** (`boardBeside`, 1200 px and wider): the Notice Board stays open at the side while houses, Roster, Build or Settings
stand beside it, until the player closes it; only the Road Gate (same quests, whole width) takes its place.

## Spacing and sizes
- Everything in a window starts and ends `--mp` from its edge; no 2 px extras. Buttons in a row are `size:'sm'`; a full-width button is plain. The button of a row stands at its **right** end, also when it
  wraps under the words.
- Sections of a long page: a hairline **above** the heading (`.emb-sec`, `.hp-h`), never one below it.
- Every meter is `.bar`/`.pg-bar`/`.sr-bar`/`.obj-prog`: one flat track; numbers beside stacked meters have a fixed width, so the tracks line up.
