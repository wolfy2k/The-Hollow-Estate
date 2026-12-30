# Gemini prompts: house pictures per upgrade level

**All 18 pictures are painted and in the game**; kept for a redo. How they are used: `docs/VILLAGE.md`, "Stages and house levels". Reference pictures (today's art on white, 2x) are in `.tmp/gemini-refs/<house>-today.png`.

## How to work (one house at a time, as a chain)

1. Open a **new Gemini chat per house**. Upload the reference picture and paste the prompt for the first step.
2. For each next step, **upload the picture you just accepted** (not the original) and paste the next prompt. Chaining keeps the footprint, door,
   chimney and style identical from level to level.
3. If a result moves the door, changes the camera angle or the ground patch, reply "keep the door and the snow base exactly where they were" or regenerate.
4. Save each accepted picture as `<house>-L<n>.png` and give them to me; I cut them (`tools/cutout.py`), measure the windows (`tools/winfind.py`) and wire them in.

| House | Today's picture is | Order of work | Final files |
|---|---|---|---|
| Tavern, Blacksmith, Stagecoach | level 0 | L1 → L2 → L3 (each from the previous) | `v-<id>.webp` (today), `-1`, `-2`, `-3` |
| Guild Hall, Abbey, Sanitarium | **level 2** | L1 (from today) → L0 (from L1); L3 (from today) | today's file becomes `-2`; new `v-<id>.webp` (L0), `-1`, `-3` |

## Common block (paste at the start of EVERY prompt, then the house text)

```
Edit the attached image of a small snowy gothic village building (a game asset, high 3/4 isometric view, painted illustration with
warm candle-lit windows, snow on the roofs and ground). Keep EXACTLY: the camera angle and perspective, the painting style and
colour palette, the size and outline of the snow patch the building stands on, the position of the front door, the position of the
main chimney, and the overall canvas proportions. Pure flat white background, no shadow cast on the background, no text, no
people, no watermark. Change only what is described below. The building must still clearly be the same building, only changed.
```

## Tavern (today = level 0: timber inn with barrels)

**L1 (from today):**
```
Level 1, a little better kept: hang a painted wooden sign on an iron bracket by the door, add two glowing lanterns on posts at the
entrance, new shingles on the roof, a few more barrels and a bench by the wall. Same building size.
```
**L2 (from L1):**
```
Level 2, grown: add a timber side annex (a lower wing with its own snowy roof) attached to the RIGHT side, a larger chimney, more
lit windows, window boxes with snow. The original front, door and chimney stay where they are.
```
**L3 (from L2):**
```
Level 3, a proper coaching tavern: raise the main building to a second storey with a wooden balcony over the door, lit lanterns along
the balcony, a bigger painted sign, stone foundation, richer roof with a small dormer. Door and chimney stay in the same place on the
canvas; growth goes upward and to the back.
```

## Blacksmith (today = level 0: stone chimney, open forge glowing on the right)

**L1 (from today):**
```
Level 1: a larger iron forge hood over the glowing forge, a bigger anvil and a rack of tools, stacked iron bars, a stone water
trough. The big stone chimney and the glowing forge stay exactly where they are.
```
**L2 (from L1):**
```
Level 2: add a covered timber workshop shed on the left side with a snowy roof, more stacked ingots and coal, a hanging iron sign.
Chimney and forge opening unchanged.
```
**L3 (from L2):**
```
Level 3, a stone smithy: replace the timber walls with grey stone blocks, a heavier slate roof, a SECOND tall stone chimney beside the
first (the original chimney stays), a bright glowing forge, an iron-banded door. Same footprint and forge position.
```

## Stagecoach (today = level 0: coach shed, coach on the left, stable on the right)

**L1 (from today):**
```
Level 1: add a small timber lean-to roof along the stable, a hay stack and a water trough, a lantern on a post by the yard. The
coach on the left and the stable fence stay where they are.
```
**L2 (from L1):**
```
Level 2: add a second coach shed with its own snowy roof behind the first, a second parked cart, tidier fencing, more lit windows.
The coach, the main door and the yard keep their place.
```
**L3 (from L2):**
```
Level 3, a coaching inn: raise the main building by a storey with lit windows, a wrought-iron lantern arch over the yard entrance,
a painted coaching sign, stone footing. The yard, the stable fence and the coach stay where they are; growth goes upward and back.
```

## Guild Hall (today = LEVEL 2: timber hall with banners and a big gabled front)

**L1 (from today, a step DOWN):**
```
Make this building simpler (a lower level of the same hall): remove the two tall banner poles and the side wings, keep ONE small
blue banner above the door, plain shutters, a simpler roof with a single small dormer, fewer lit windows. Same front, door and chimney.
```
**L0 (from L1, another step DOWN):**
```
Make it humbler again: a plain timber cottage-like hall, no banners at all, no dormer, a small lantern over the door, rough
shingles, two or three lit windows. Same footprint and door position.
```
**L3 (from today, a step UP):**
```
Level 3, grander: add a stone bell tower with a small snowy spire rising from the BACK of the roof, a training yard rail with
a straw practice dummy at the front-left, extra banners on the facade, more lit windows. The front, door and chimney stay where they are.
```

## Abbey (today = LEVEL 2: stone church with a tall spire and a walled yard)

**L1 (from today, a step DOWN):**
```
Make this building simpler (a lower level of the same abbey): remove the yard wall except a short low stretch by the gate, make the
spire shorter (a small belfry with a little bell instead of the tall steeple), fewer lit windows. Same nave, door and position.
```
**L0 (from L1, another step DOWN):**
```
Make it humbler again: a small plain stone chapel with a simple pitched roof, a tiny bell hanging in an open wooden frame beside the
door, no wall, no spire, two lit windows. Same footprint and door position.
```
**L3 (from today, a step UP):**
```
Level 3, a cathedral abbey: a taller, slimmer spire with pinnacles, a rose window, flying buttress details, a cloister wall with
lit arched windows around the yard, extra lanterns at the gate. The gate and the nave position stay where they are.
```

## Sanitarium (today = LEVEL 2: stone ward with a round tower and a chapel cross)

**L1 (from today, a step DOWN):**
```
Make this simpler (a lower level of the same sanitarium): remove the round stone tower and the chimney wing, keep one stone ward
with a small cross over the door, add a fenced herb garden (snow-covered beds) at the front-left. Same door position.
```
**L0 (from L1, another step DOWN):**
```
Make it humbler again: a small timber-and-stone infirmary cottage with a simple roof, a lantern and a small cross by the door,
a couple of lit windows, no garden. Same footprint and door position.
```
**L3 (from today, a step UP):**
```
Level 3: add a second stone wing with a chapel window (tall arched stained glass, softly glowing) on the right, a second chimney
with smoke, more lit windows and a lantern-lit entrance porch. The round tower, door and main chimney stay where they are.
```

## After Gemini

Names to give me: `<house>-L0.png` (only for guild, abbey, sanitarium), `-L1`, `-L2` (not for guild/abbey/sanitarium: today's art is their L2), `-L3`.
I check: same door x-position, same ground patch, chimney spots (`VDOOR_X`, `VSMOKE`), then cut to today's exact canvas size.
