# Design system: one quiet look (owner, 2026-12)

Every bar, window, page and label uses the parts below. A page says **which** part it wants and lays it out; it never paints one.
`npm run check` fails on a hand-made `<button>` in `js/` and on a rule outside `css/base.css` that repaints a button.

## Principles
- One flat dark surface with one thin gold edge. **No frames inside frames**, no gradients, corner ornaments or glows.
- What is inside a surface is either a **row** (information, a hairline above it) or a **cell** (something to press, a faint plate).
- The main action differs only by **gold letters**. Chosen or open = amber tint + amber line under it. Danger = muted red letters.
- States and facts are coloured words, not pills: a pill looks like a button.

## Tokens (top of `css/base.css`)
| Token | Use |
|---|---|
| `--bar-bg`, `--bar-line`, `--bar-rule` | surface, its edge towards the picture, the hairline between parts |
| `--cell`, `--cell-hi` | a thing to press, the same under the pointer |
| `--on`, `--on-line`, `--main` | chosen: tint and amber line; letters of the main action |
| `--mp` | padding of a window; headers and feet use it to reach the edges |

## Parts (`js/ui-widgets.js`, painted in `css/base.css`)
| Part | Builder | When |
|---|---|---|
| Button | `uiBtn({label,act,a1,tone,size,...})` | tone `primary`/`quiet`/`danger`; size `sm` inside a row, `bar` in a top bar |
| Pouch | `pouchBtn({art,name,n,main,...})` | icon over one word on a bottom bar |
| Foot | `uiFoot([props...],{info,row,lead})` | the bar at the foot of every window; `row`: words beside the button; `lead`: first cell on its own row on phones |
| Choice | `uiPick([props...],label)` | one of a few (settings, sorting, plans); uses `pressed` |
| Cross | `uiX(act)` | closes a window or panel |
| Window | `modal(html)` | on upright phones a sheet standing on the bottom edge |
| Scene label | `tagPlate(ctx,x,y,w,h,hover)` (`js/scene-plates.js`) | plate behind a door, object or way back on the canvas |

Surfaces, rows, cells and state words are grouped selectors in one block of `css/base.css` ("Surfaces"): add a new class to the
right list there instead of writing its own background and border.

Exceptions: pieces of the map and the scene (houses, camps, plots, room discs, skill cards, the lantern switch), painted signboards,
the gold medallion of a hero's special skill, and the developer menu.
