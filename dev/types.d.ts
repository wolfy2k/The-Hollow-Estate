// Dev-only type contracts (NOT shipped; read by `tsc --noEmit` via tsconfig.json).
// These are the single source of truth for the shape of the game's shared state.
// A misspelled or undeclared field on Scene / Expedition / Game / UIState now fails `npm run check`.
// To add state: add the field here (with a one-line comment), then use it.
// All shared state interfaces (`Scene`, `Expedition`, `Game`, `UIState`, `Hero`, `Unit`, `Combat`, `Room`) are closed.

type SceneRect = { x: number; y: number; w: number; h: number };

/** Who is where round a camp fire. trav: ground passed on this walk, dist: its length, pace: how fast they came (px/s), run: they came running, lamp: the
    lantern, 0 on the belt .. 1 on the snow, tr: the transit they leave by. */
interface CampGathering { exp: any; way: 'in' | 'at' | 'out'; id: number; tr: any; men: CampMan[]; trav: number; dist: number; pace: number; run: boolean; lamp: number }
/** u: px ahead of his place in the row, v: his speed over the ground, stage: 0 on his way, 1 there (or, leaving, in
    line again), turned: he faces back to the fire, near: 0 the row's depth and size .. 1 his
    place's, rest: 0 walking .. 1 at ease, wait: s to go before he moves, from / near0: u, near as he left. */
interface CampMan { u: number; v: number; stage: number; near: number; turned: boolean; rest: number; wait: number; from: number; near0: number }

/** Canvas scene state returned by scene(); created once in scene-layout.js. */
interface Scene {
  /** the land of the road the party is in, the one it comes from, the camera where the new one began (extLand) */
  land?: { id: string, was: string, cam: number };
  /** a signpost board / door chosen with ↑/↓ (Enter marches there) */
  kbDoor?: boolean;
  // --- camera / framing
  camX: number; zoom: number; zoomT: number; focusX: number; focusXT: number; focusY: number | null; focusYT: number | null;
  shake: number; shakeAmp: number; shakeT: number; shakeDX: number; shakeDY: number; flash: number; flashCol: string; flashAt?: {x:number,y:number} | null;
  hitStop: number; resolveZoom: number; celebrate: number; /** how far the party is into a flight, 0 = it does not flee (partyFlees); winded: it gets its breath back */ flight: number; winded: boolean; bgBlur: number; vig?: number; stageShift?: number;
  /** celebrate: how far the party is into taking in a won fight, 0..1, 0 = it is not (partyWins). rankGap: px each rank stands further
      behind the next than on the walk, while the party leaves a fight (leaveFight) */ rankGap?: number;
  /** px each rank of the party still stands beside its place, while they go back to their marching order after a fight (leaveFight) */ reform?: number[] | null;
  /** just out of a fight: the figures' height there (px of rank 1) and how far they are to the height they walk at, 0..1 */ sizing?: { h: number; u: number } | null;
  /** the party on its way to ('in'), round ('at') or away from ('out') the fire of camp room id (js/scene-camp-gather.js) */
  gather?: CampGathering | null;
  /** riding home: they are walking to the carriage (campBoard) */
  boarding?: boolean;
  _camX?: number; _camY?: number; _camZoom?: number; _shiftVar?: number;
  /** a rescue won: the hero who walks out of the last cell of `room` (js/scene-freed.js), each 0..1: hide (the one at the bars steps back),
      gate (it is open), out (he is out of the dark), u (his way), plate (its strength); gait: his walk */
  freed?: { hero: Hero; exp: any; room: number; hide: number; gate: number; out: number; u: number; plate: number; gait: { d: number; D: number } | null } | null;
  // --- effects
  particles: any[]; lanternAt?: {x:number,y:number}; floaters: any[]; projectiles: any[]; rings?: any[]; slashes?: any[]; /** landed blows still flashing (fxImpact) */ impacts?: any[]; /** marks closing and life drifting (fxMoment) */ moments?: any[];
  /** what an element does to whoever it struck, the marks it leaves on the floor (of the fight stainsOf), this frame's lights of the effects,
      a critical blow's dark blink 1..0 (js/scene-fx-aura.js) */
  auras?: any[]; stains?: any[]; stainsOf?: any; _fxL?: {x:number,y:number,c:string,a:number,r:number}[]; critT?: number;
  /** the errand hero (expedition-errand.js): u 0..1 along his route, dir 1 out / -1 back / 0 standing; drawn by errandPose() */
  errand?: {id: string, u: number, dir: number, stuck?: number, foot?: {x: number, y: number}, gait?: {d: number, D: number, run?: boolean, turn?: number}|null} | null;
  pokeT?: number; spinA?: number; lidU?: number; lidGlow?: number; /* a hero touched the object (extKick/extSpin); chest lid opening 0..1 */
  objFoot?: {x: number, y: number} | null; /* left edge + ground line of the object being drawn (setObjFoot) */
  /** the foes the party is walking up to, by the signpost of room id (foesAwait, js/scene-foes-ahead.js); heroes: who leads, for the layout */
  foesAhead?: { id: number; exp: any; enemies: any[]; heroes: any[] } | null;
  heroAnim: Record<string, any>; gait?: {d: number, D: number, run?: boolean, /** px more for each rank further back */ gap?: number, /** px of it he takes facing on, at its end (homeStep) */ turn?: number}|null; recoilHero: any; recoilT: number; trapT: number; trapOnErrand?: boolean; /** a trap on the way: one patch of stakes under each hero, and how far the land had slid by (landShift) */ trapSpots?: {x: number, y: number}[]|null; trapCam?: number;
  // --- flow flags
  busy: boolean; skip: boolean; run?: boolean; speed: number; ended: boolean; lootPop: boolean; summary: any; transit: any;
  mapOpen: boolean; lightOpen?: boolean; /** the light level the lantern panel shows beside the present one; null: the next darker */ lightSee?: number | null; lootOpen?: boolean; /* the lantern panel (shares #minimap with the map) */ retreatArm: boolean; retreatConfirm?: boolean; curioChoice: boolean; suppressAuto: number;
  narrSeen?: Record<string, Set<string>>;
  // --- exploration walk
  partyOff: number; partyOffT: number; doorOff: number; doorRec?: number; approachCam: number; facing: number;
  walking: number; walkPhase: number; stepAlt: boolean; enterT: number; dark: number;
  heartT: number; torchBand?: number | null; /* light band 0..3, see torchBand() */ levelPulse?: boolean; /* camp track flashes a new camp level once */
  // --- exterior 2.5D perspective
  extZ?: number; extCurve?: number; extTurn?: number;
  /** a blocked way (scene-block.js): how far it has come down 0..1, how far it is dug away 0..4 */
  blockFall?: number; blockOpen?: number;
  /** sleepers getting up (scene-asleep.js): 0 asleep .. 1 on their guard */ sleepUp?: number;
  extRoadObj?: { kind: string; name: string; p: number } | null; flareT?: number;
  // --- hit-testing / hover
  doors: any[]; objectRect: SceneRect | null; hoverUid: string | null; press?: any; hoverDoor: any; wayLit?: boolean; hoverObj?: boolean; onwardRect?: SceneRect | null; hoverOnward?: boolean; selTargetUid: string | null;
  /** The hero whose nameplate the mouse is on; where the nameplates stood when last drawn on the walk (explorePlates). */
  hoverPlate?: string | null; heroPlates?: Array<SceneRect & { id: string }>;
  doorLabelBottom?: number | null;
  signBox?: {x: number, r: number, y: number} | null; /* the boards of the signpost: left, right, top */
  // --- plates / draw bookkeeping
  explorePlateA?: number; standBlend?: number; _plateQ?: Array<() => void>;
  /** light holes queued this frame for the darkness mask, flat [x,y,rx,ry,alpha,...]; offscreen mask canvas */
  _lightQ?: number[]; _darkCv?: HTMLCanvasElement;
  /** per side (0 heroes, 1 enemies) figure bounds this frame: [minX,maxX,top,bottom] ×2, NaN = none */
  _figB?: number[];
  raf: number; lastT: number; frameMs?: number; _drawErrs?: number; _badSizeSince?: number;
}

/** A hero in the campaign (saved). */
interface Hero {
  id: string; name: string; cls: string; level: number; xp: number; hp: number; stress: number;
  quirks: string[]; affliction: string | null; virtue: string | null;
  weapon: number; armor: number; skill: number; trinkets: string[]; resting: boolean; resolved: boolean;
  /** Crossed TUNE.stress.resolve outside a fight: the breaking point is rolled on the next arrival (settleBreaks). */
  breaking?: boolean;
  /** The skill in the fourth place, an index of CLASSES[cls].skills (heroPlaces, js/skills.js). */
  pick: number;
  /** The skill in the third place (unset = the class's own, HeroClass.swap); heroPlaces puts right what does not fit. */
  third?: number;
  /** Bought back from Death once (js/village-visit-cause.js): never again. */ back?: boolean;
  /** Where a resting hero is: 'abbey', 'sanitarium', 'chase' (after the thief, js/village-visit.js) or 'grave' (back from Death); absent in old saves. */
  restAt?: string | null;
  /** Tavern visited this week (one drink per hero per week; reset on return from an expedition). */
  tavernUsed?: boolean;
  /** Worksite id the hero works at (a G.works.sites key); null/absent = not working. */
  work?: string | null;
}

/** A worksite beside the road (docs/RULES.md 5). */
interface WorkSite {
  plot: number; plan: string; weeks: number; stop: string; left: number | null;
  total: { gold: number; goods: number; xp: number }; worked: number;
  last?: { week: number; gold?: number; goods?: Record<string, number>; xp?: number; who?: string; idle?: boolean;
    home?: { id: string; name: string; stress: number; why: 'stop' | 'weeks' | 'taught' } };
}

/** A language pack, js/lang/<code>.js (see js/i18n.js, docs/TEXTS.md). */
interface LangPack { plurals: string[]; words: Record<string, string | string[]>; forms?: Record<string, Record<string, string>> }
/** An entry of a names table (quirks, afflictions, virtues): `key` = the stable English name saves and rules use, `n` = on screen. */
interface Named { key?: string; n: string; d: string; mod: Record<string, number>; refuse?: number; barks?: string[] }
/** A skill of a hero class or an enemy (`key` as in Named). */
interface Skill { key?: string; n: string; from: number[]; to: any; acc: number; crit?: number; mult?: number; fx?: any; desc?: string; stress?: number;
  /** rounds of rest after use; times per fight; hits every rank in `to`; [state, bonus] combos; what flies: a key of FXSHOT (none: he goes up to them) */
  cd?: number; uses?: number; sweep?: number; vs?: [string, number][]; look?: string }
interface HeroClass { name: string; img: string; hp: number; dmg: number[]; spd: number; dodge: number; prot: number; crit: number;
  desc: string; skills: Skill[];
  /** What this hero does best: index of the skill (0-2) and one sentence. */ special: { i: number; say: string };
  /** The one of the first three skills that may be left at home (0-2). */ swap: number }
/** A curio (`key` as in Named); outcome rows are [kind, weight, text]. */
interface Curio { key?: string; n: string; d: string; item?: string; itemLabel?: string; beacon?: number; bare: any[]; withItem?: any[] }

/** A fighter during combat (hero or enemy). */
interface Unit {
  uid: string; /** its number for the whole fight: heroes 0-3, foes from 10 (js/record.js) */ no: number; side: string; /* 'hero' | 'enemy' */ name: string; img: string; hero?: Hero; key?: string;
  hp: number; maxHp: number; dispHp: number; buffs: any[]; dots: Record<string, any>; stun: boolean; mark: number; dd: boolean; dead: boolean;
  x: number; y: number; homeX: number; homeY: number; scale: number; alpha: number; phase: number;
  recoil: number; flash: number; lean: number; deathP: number;
  /** 1..0 after a blow: the flinch pose. poseQ / poseT: breath 0..1 and its last scene time (scene-poses.js). */
  hurt?: number; poseQ?: number; poseT?: number; /** the breath he was at when the fight was won */ winQ?: number;
  /** the strike he is at: how far, 0..3 (scene-paint-strike.js), its style + his breath as it began, and which strikeTo moves it */
  act?: { at: number; part: number; flip: boolean; turn?: number; /** legs under the strike: a walkPose and its weight */ on?: any } | null;
  /** he runs from the fight (fleeStep, scene-poses.js): his legs, and whether his back is to the foes */
  flee?: { flip: boolean; pose: any; lastStep?: number | null; puff?: boolean } | null;
  /** how far he has stepped out of the line because it is his turn, px */ stepD?: number;
  /** Skill rules (js/combat-rules.js): rounds of rest left and uses spent by skill key; blows to halve; rounds of: no death, taunt, no
      new stun; strike back {m: damage share, r: rounds}; guarded by a unit for r rounds. */
  cd?: Record<string, number>; used?: Record<string, number>; block?: number; ward?: number; taunt?: number; dazed?: number;
  /** Has just made a big attack or lost one: no shadow on its next turn. */ omenRest?: boolean;
  /** Its big attack was spoiled: the next hero's blow that lands on it is a sure crit. */ open?: boolean;
  riposte?: { m: number; r: number } | null; guard?: { by: string; r: number } | null;
  /** Rank at the start of the fight: how near the lantern he is lit (figureRim, scene-sprites.js). */ rimRank?: number;
  // optional combat / render bookkeeping
  big?: boolean; small?: boolean; /** a superior (supMake) */ sup?: boolean; tint?: number; nextSkill?: string | null; lastSkill?: string | null; phase2?: boolean;
  crouch?: number; lunging?: boolean; glowT?: number; dispStress?: number; trailHp?: number; trailHold?: number;
  deathT?: number | null; plateA?: number;
  /** The size of its rank (layoutCombat); `scale` and `plateX`, where its plate hangs, go there with the figure (unitSmoothState). */
  homeScale?: number; plateX?: number;
  /** It is on the last target of its skill; its way back into line, once it has set out (strikeHome). */
  lastBlow?: boolean; homing?: Promise<void> | null;
  /** js/scene-footwork.js. going: on his way to a new place in the row; coming: on his way home from a blow; dragged: he does not
   *  walk there; foot: his footfalls */
  going?: { from: number; to: number; y: number; D: number; p: number; ms: number; pose: any; scale: number; plate: number } | null;
  coming?: boolean; dragged?: boolean; foot?: { lastStep?: number | null; puff?: boolean };
  _hpPrev?: number; _leanD?: number; _crouchD?: number; _dAcc?: number;
  _pred?: any; _plate?: any; _intent?: any; _intentKey?: string;
}

interface Provision {
  n: string; price: number; d: string; p: string; max?: number;
}

interface Mission {
  id: string; n: string; tier: number; rooms: number; objective: string; need: number; reward: number; d: string;
  mode?: 'interior' | 'exterior';
  /** Its foes are asleep until struck or woken (js/expedition-asleep.js). */ asleep?: boolean;
  /** Set-piece fight of the mission's last room: enemy keys, banner title, banner line, button label (default: the Steward). */
  foes?: string[]; foeMix?: string[][]; foeName?: string; foeLine?: string; foeShort?: string;
  /** The summary's line when this rescue is won (default: the prison's). */ freed?: string;
}

/** The words of one location (PLACES, js/data-places.js). */
interface Place { rooms: Record<string, string>; flavor: Record<string, string>; narr: string; [k: string]: any }

/** What a walk between two crossroads may bring (roadEvent); all but a trap stop the party on the way (RoadLeg). */
type RoadEvent = 'ambush' | 'curio' | 'blocked' | 'trap';
interface RoadLeg {
  from: number; to: number; branchIdx: number; splitP: number;
  eventKind: 'ambush' | 'curio' | 'blocked'; curioName?: string; resolved: boolean;
}

/** One message of the panel (scene-message.js). ms: how long it is read once shown; until: when that ends (set on first show). */
interface Msg { kind: 'line'|'event'|'gain'|'tip'; tone: string; ms: number; html: string; until?: number; at?: number; note?: boolean; here?: boolean | 'pick'; /** a tip that stood on the panel long enough */ read?: boolean; /** a fight or scene is currently paused in msgHold() waiting for this event */ hold?: boolean }
/** One thing won or found: k its kind, n how many, t the words on its chip. */
interface GainChip { k: 'gold'|'crest'|'bust'|'trinket'|'relic'; n: number; t: string; id?: string }

/** A shadow: cast by foe `by` for hero `to` (null = whoever stands in reach), dest = rank a dragged hero lands on; acts = hero turns since
    it fell; age = seconds it has been drawn (scene-omens.js), fast = not the first of the fight. */
interface Omen { by: string; kind: string; to: string | null; dest: number; acts: number; age: number; fast: boolean }

interface Combat {
  heroes: Unit[]; enemies: Unit[]; round: number; queue: string[]; order: string[]; /* unit uids */ activeUid: string | null;
  phase: 'anim' | 'player' | 'enemy' | string; selSkill: number | null; roomId: number;
  provUsed: boolean; ending: boolean; /** a hero fell in this fight */ lost?: boolean; hoverSkill?: number | null; threat?: any; roadAmbush?: boolean;
  /** The announced big attack (js/combat-foes.js), what is left of the last one while it fades, and whether this fight has shown one. */
  omen?: Omen | null; omenGone?: (Omen & { how: string; off: number }) | null; omenSeen?: boolean; omenF?: Unit;
  /** The side that has just lost somebody and has yet to close its ranks (ranksWait). */ closing?: string | null;
  /** The unit whose borrowed (extra) turn comes next (grantTurn). */
  extra?: string | null;
  /** The kind of the superior this fight began with, dead or alive (supBeaten). */ sup?: string | null;
}

interface Room {
  id: number; x: number; y: number; type: string; visited: boolean; scouted: boolean; cleared: boolean; curio: any;
  /** Its foes sleep (js/expedition-asleep.js): who they are; they have been struck or have woken; the party got past them. */
  asleep?: Array<{ key: string; hp: number; sup?: boolean }> | null; awake?: boolean; slept?: boolean;
  /** What blocked the way to it has been cleared (js/expedition-block.js). */ dug?: boolean;
  fled?: Array<{ key: string; hp: number; sup?: boolean }> | null;
  /** Entered, but its foes still stand: it counts as explored once they are beaten. */ owed?: boolean;
  /** What a soldier gone ahead left of these foes' HP and damage (foesEase). */ eased?: number;
  depth?: number; roadName?: string; expanded?: boolean; branchIdx?: number; /** the room it was last entered from */ parent?: number;
  /** The road (js/expedition-paths.js): one stop off a way; what the light has shown of it (1 = its kind, 2 = all). */
  turning?: boolean; known?: number;
  /** Who stands here ('person', js/expedition-people.js); a camp a smuggler's path leads to; what the messenger paid, until it is told. */
  who?: string; path?: number; escorted?: { gold: number; light: number } | null;
  /** Camp number on 'milestone' rooms (internal type string kept for save compatibility). */
  camp?: number;
  /** Location id whose discovery board hangs on this camp's signpost (set on the first arrival beyond best). */
  loc?: string;
  /** Fight difficulty 1..3 on exterior battle rooms (see TUNE.exterior.threat). */
  threat?: number;
  /** Camp rest taken this visit. */
  rested?: boolean;
  /** What this camp's fire offers after the rest; how the wager that ended here went, until it is told. */
  wager?: Wager; wagerDone?: { won: boolean; w: Wager } | null;
  /** Summit quests (js/expedition-summit.js): the summit cross of an ascent; a room where the White Alpha waits (hunt). */
  peak?: boolean; alpha?: boolean;
}

/** A wager by the camp fire (js/expedition-wager.js): n = its rounds or % HP; once taken: the camp's room, the heroes then alive. */
interface Wager { kind: 'quick' | 'hard' | 'whole'; camp: number; stake: number; prize: 'crest' | 'bust'; n: number;
  heroes?: number; /** A fight has been won since. */ won?: boolean }

/** Somebody met on the road (js/expedition-people.js). */
interface PersonChoice { t: string; fx: any[]; alt?: boolean; side?: boolean; why?: string; run: () => string }
interface Person { n: string; say: string; about?: () => string; weight?: number; ok?: (at: { map: any; room: Room; st: number; foes: boolean; legs: number }) => boolean; opts: () => PersonChoice[] }

interface Expedition {
  missionId: string; tier: number;
  /** Foe/loot scale of a location mission fixed at departure (see missionScale); null/absent = mission-tier rules. */
  locScale?: { camp: number; hp: number; dmg: number; loot: number } | null;
  party: string[]; prov: Record<string, number>; torch: number; room: number;
  /** The order they set out in, rank 1 first: after every fight the living go back to it (syncHeroesFromCombat; absent on older saves). */ march?: string[];
  map: { rooms: Room[]; [k: string]: any }; loot: any[]; gold: number; crests: number; busts: number; relics: number;
  /** The hero this rescue frees, once the last cell is opened (freedHero, js/locations.js). */ freed?: Hero;
  /** Its recorded fights and the stops of its way so far (js/record.js). */ fights?: FightLine[]; route?: RouteStop[];
  /** What the last won fight, chest or find gave, for the Bag (absent until something was won). */
  lastGain?: { title: string; chips: GainChip[] };
  /** picks the estate rooms' decoration for this run (cosmetic; absent on older saves) */
  lookSeed?: number;
  explored: number; objectiveDone: boolean; log: any[]; over: boolean; combat: Combat | null; turns: number; prevRoom: number;
  start: Record<string, { stress: number; xp: number; level: number }>; combatState?: any;
  mode?: 'interior' | 'exterior'; depth?: number; maxDepth?: number;
  /** Camp the run started from (0 = village edge) and highest camp reached this run; newBest = it beat G.path.best. */
  /** The wager that runs. */ wager?: Wager | null;
  /** The old messenger walks along until the next camp; a soldier went ahead of the next fight (js/expedition-people.js). */
  escort?: { gold: number; light: number } | null; vanguard?: boolean;
  startCamp?: number; camp?: number; newBest?: boolean; /** Gold the camps paid this run (campPay). */ campGold?: number;
  /** The party marched out of its starting place. */
  departed?: boolean;
  /** The estate was discovered during this run (it does not count towards the next quest post). */
  foundHere?: boolean;
  /** Absolute depth the current fight scales by (road ambush = depth + 1); unset = depth. */
  foeDepth?: number;
  /** In a place: what blocks the way to room `to`; done: cleared, the party is about to walk on (js/expedition-block.js). */
  block?: { to: number; done?: boolean } | null;
  roadLeg?: RoadLeg | null; extractedBy?: 'milestone' | 'flare' | 'retreat' | null;
  /** Summit quests: progress (ascent 0/1, beacons lit, the Alpha beaten) and the storm of a race (+1 per room walked). */
  goal?: number; storm?: number;
  /** Battles won this run (road ambushes included); a flare or a retreat pays XP for these only. */
  wins?: number;
  /** XP the battles won this run teach (TUNE.expedition.xpPerWin x each fight's pay), paid on return (expeditionXp). */
  winXp?: number;
  /** A battle was started this run (won, lost or fled): the trip counts, so the week passes on the way home. */
  fought?: boolean;
  /** The kept departure signpost spent when the party marched out; an idle trip (no fight, no spoils) gives it back. */
  keptMap?: any;
}

/** A bug reported in the Dev menu with the moment it was seen (js/dev-bugs.js); localStorage, never the save. */
interface DevBug {
  id: string; /** the number it is called by */ no: number; /** handed over already */ sent?: boolean; at: string; text: string; screen: string; where: string; version: string; lang: string;
  /** the saved state is the last safe point before the moment (a fight: the start of that turn) */ safe: boolean;
  view: { w: number; h: number; dpr: number; touch: boolean };
  /** the campaign and the run in words, as they were at the moment */ facts: string[];
  state: { save: any; ui: any; settings: any; panel: string | null; skill: number | null;
    win: { kind: string; ch?: string; title: string; text: string; scroll: number } | null };
}

/** The campaign (this is the save file; `v` is the save version). */
interface Game {
  v: number; gold: number; crests: number; busts: number; week: number; roster: Hero[]; coach: Hero[]; graveyard: any[];
  trinkets: string[]; upgrades: Record<string, number>; missionsDone: number; bossUnlocked: boolean; campaignWon: boolean;
  stats: { expeditions: number; goldEarned: number; retreats: number; wipes: number; [k: string]: number };
  reliefUsed: Record<string, number>; expedition: any; seenIntro: boolean;
  /** Endless Path progress: furthest camp ever reached (never decreases). */
  path: { best: number; fights?: Record<number, number[]>; ambush?: Record<number, number>;
    /** Kept start map per departure camp (0 = village edge) until a party marches out of it (departureMap). */
    depart?: Record<number, any> };
  /** Discoverable locations by id: 'hidden' until found on a camp signpost (see LOCATIONS). */
  locations: Record<string, 'hidden' | 'discovered'>;
  /** Estate quests posted over time (see QUEST_SCHEDULE): posted ids, expeditions since the last post, estate missions done, ids already viewed. */
  quests: { revealed: string[]; sinceReveal: number; estateDone: number; done: Record<string, number>; seen: string[]; cleared: string[];
    freed: string[]; /** who is held in each posted rescue: mission id -> class */ captives: Record<string, string> };
  // optional, set lazily
  /** Map village layout: top-left grid cell [x,y] of each standing 2x2 house (a demolished house is absent).
      owned = buildings paid for once (the charter is kept on demolish, so raising it again is free);
      job = what the builders are on until the week turns; done = what they finished, until the village has shown it (js/village-job.js). */
  village?: { houses: Record<string, number[]>; grid?: number; owned?: string[]; job?: BuildJob; done?: { id: string; up?: boolean; now?: boolean } };
  /** Supplies storehouse: provisions bought and waiting at home, by PROVISIONS key (each up to storeCap). */
  store: Record<string, number>;
  /** Week the Stagecoach arrivals were last rolled (so raising it again the same week does not reroll them). */
  coachWeek?: number;
  /** G.week right after a week at home (homeWeek, hub-works.js): the next week must be a march. */
  homeWeek?: number;
  /** How the last expedition ended: decides the mood of the village in week `week` (js/village-mood.js). `met` = the greeting was played. */
  homecoming?: { week: number; won: boolean; boss: boolean; met?: boolean; ash?: boolean };
  /** The campaign's own id: its records in the browser's store (js/record-store.js). */ cid?: string;
  /** Which order the weekly things of the village come in (js/village-weekly.js); set by newGame, absent on old saves. */
  salt?: number;
  /** Highest village stage already announced (0 Hamlet, 1 Village, 2 Town); absent on old saves (taken silently). */
  stageSeen?: number;
  /** Paid arrival shuffles bought this week (the price rises with each). */
  coachRolls?: number;
  /** Supplies: trinket ids offered for sale this week (rerolled on every return). */
  shopStock?: string[];
  /** Worksites beside the road (docs/RULES.md 5): cleared plot indices and each standing worksite by id. */
  works?: { cleared: number[]; sites: Record<string, WorkSite> };
  /** Who waits in the village, whose turn it was and the favours still open (js/village-visit.js). */
  visit?: VisitState;
  /** The archivist's records (js/archive.js). */
  book: Book;
  settings?: Record<string, any>; muted?: boolean; last?: any; /** The line-up kept at the Road Gate (front first, null = an empty place). */ party?: (string | null)[]; tut?: any; tutDone?: any; seenCombat?: boolean; seenCurio?: boolean; seenVictory?: boolean; sealsSeen?: number;
}

/** The archivist's records: a page a week (ev = notes in the order they happened, trip = the expedition), pages paid for (read), foes met
    (w = first week, n = slain) and foes whose notes are paid for (known). */
interface Book { weeks: Record<number, BookWeek>; read: number[]; foes: Record<string, { w: number; n: number }>; known: string[] }
interface BookWeek { ev: Array<{ k: string; [x: string]: any }>; trip?: BookTrip }
/** m = quest id, at = place id (none = the road), how = lost | flare | foot | camp | back | done | boss, who = who marched (name, class). */
interface BookTrip {
  m: string; at?: string; how: string; who: { n: string; c: string }[]; from?: number; camp?: number; best?: boolean; seal?: boolean;
  gold?: number; crests?: number; busts?: number; finds?: string[]; freed?: { n: string; c: string }; /** its recorded fights */ fights?: FightLine[];
}
/** A recorded fight in one line: number in its week, how it ended (won | fled | lost), rounds, foes, party HP left in %, who fell; an ambush. */
interface FightLine { n: number; how: string; r: number; foes: string[]; left: number; fell?: string[]; boss?: boolean; road?: boolean }
/** A stop of the way: room, light, gold, the party (name, HP, max HP, stress), and what happened there or on the way on (routeNote). */
interface RouteStop { r: number; l: number; g: number; h: [string, number, number, number][]; e: { k: string; [x: string]: any }[] }
/** The way of an expedition, kept as number 0 of its week (routeEnd): rooms walked (on) or seen from there, road: d = depths of the camps. */
interface WayRecord {
  v: number; w: number; m: string; how: string; from: number; d?: number[]; stops: RouteStop[]; /** gold at the very end */ g?: number;
  rooms: { no: number; x?: number; y?: number; type: string; depth?: number; camp?: number; on?: boolean; to?: number[]; peak?: boolean }[];
}
/** One entry of a fight's record: a round (r, st) or a turn (u and what was done); f = the fates. All in js/record.js. */
interface FightAct {
  f: [string, any, number?][]; r?: number; st?: any; u?: number; s?: string; t?: number[]; i?: string[]; m?: number; p?: number; x?: number;
}
interface FightRecord {
  v: number; w: number; n: number; start: { exp: any; heroes: Hero[]; foes: string[]; st: any }; acts: FightAct[];
  end?: { how: string; r: number; fell: string[] }; /** goes on from here once the part before is read back */ wait?: number;
}
/** A fight that is played again (js/replay.js): i = the act that comes next, act = the one going on, f = its fates not used yet,
    lost / drift = how often the rules of now no longer matched, G = the real campaign, put back at the end. */
interface Replay {
  /** its week; mini = in the Archive's window (js/replay-mini.js) */ w: number; mini: boolean; /** how far its page was scrolled */ top?: number; /** the window's size as it opened */ at?: string;
  rec: FightRecord; i: number; act: FightAct | null; f: FightAct['f']; lost: number; drift: number; paused: boolean; over: boolean; speed: number; G: Game;
  /** the preview of skill i of a hero (js/skill-show.js), not a record */ show?: { id: string; i: number };
}

/** The builders' job: a paid house on its site (x, y = top-left grid cell), `up` = the next level of a standing house, or a worksite on `plot`. */
interface BuildJob { id: string; up?: boolean; x?: number; y?: number; plot?: number; /** Paid at the carpenter's lower price. */ cut?: boolean }

/** Visits (js/village-visit.js). now: who waits (k = VISITORS key), `told` once the village announced them, and what came with them.
    seen: who has been here this round, last: week of the last visit. Favours: job = the next paid job stands at once / is cheaper,
    mass, smith = the week they count in, heir = the week the family's eldest arrives, heirLv = the level they were promised with (0-based), gift = weapon level for the next recruit,
    came = id of the eldest who has just joined, until the village has said so. */
interface VisitState {
  now?: { k: string; told?: boolean; goods?: Record<string, number>; wares?: string[]; fallen?: string; weapon?: number; gear?: number; /** Death's or the tax collector's price, named as they came */ price?: number; /** What Death asks for, and which house or hero */ ask?: string; want?: string; quest?: string };
  /** The week of the last boss the pilgrims gave thanks for. */ thanked?: number; /** Quests a deserter came for. */ failed?: string[];
  /** The first week the hunter / the tax collector may come again. */ hunter?: number; tax?: number;
  /** The hunter's bet: a new camp by this week. */ hunt?: { until: number; camp: number }; /** A bet that is over, until the village has told it. */ bet?: { won: boolean; trinket?: string };
  /** The quartermaster's stores: the last week they are open, and up to which +level gear is cheaper. */ help?: { until: number; gear: number };
  seen: string[]; last: number; job?: 'now' | 'cheap'; mass?: number; smith?: number; heir?: number; heirLv?: number; gift?: number; came?: string;
}
interface VisitRow { arg: string; hero?: Hero; t?: string; d?: string; after?: number; xp?: number; btn: string; why?: string }
interface VisitOpt { id: string; t: string; fx: string[][]; why?: string; run: (arg?: any) => string; ask?: string; rows?: () => VisitRow[] }
interface Visitor {
  n: string; s?: string; sure?: boolean; cause?: boolean; gone?: (now: any) => void; came: (at: string) => string; ok: () => boolean; come?: () => Record<string, any>;
  say: (now: any) => string; about?: (now: any) => string; opts: (now: any) => VisitOpt[];
}

/** Screen / menu state (not saved). */
interface UIState {
  /** The quest picked in the chooser at a place's sign (expedition-gate.js). */
  gateMission?: string;
  /** Set between "go in" at a sign and the start of that run (the road summary offers the way in). */
  gateGo?: { mission: string; party: string[]; prov: Record<string, number> } | null;
  screen: string; selHero: string | null; party: Array<string | null>; mission: string; sort: string;
  prov: Record<string, number>; place?: string | null; pop?: any;
  /** Endless Path start-from picker: 0 = village edge, N = camp N (clamped to G.path.best; unset = best). */
  startCamp?: number;
  /** Map village: build mode on, selected house id, plan being placed, saved scroll [left, top], optional test box [w, h]. */
  /** Roster dialog: on a phone, true = the hero page shows instead of the list; the hero id asked to be dismissed. */
  rosOpen?: boolean; heroAsk?: string | null;
  /** Expedition read-only hero view: id of the party hero currently shown. */
  expHero?: string | null;
  /** Stagecoach: the arrival whose page is open; on a phone, true = that page shows instead of the list. */
  coachHero?: string; coachOpen?: boolean;
  /** Hero page: the open place of the four skills (0-3; unset = skillPlaceAt picks it). */
  skillAt?: number;
  /** Hero page: the trinket picked from the spare ones while both slots are full; the list of those other heroes wear is unfolded. */
  trkPick?: string | null; trkAway?: boolean;
  /** Map village: ids of the party just back from the road (walk home once through the gate, then cleared). */
  vReturn?: string[] | null;
  /** Worker walks still to play on the village map (docs/RULES.md 5): out = to the site, else home to the gate; t0 = ms start. */
  vWork?: { id: string; plot: number; out: boolean; t0: number }[];
  /** The house being built after an upgrade gave it a new picture: old picture `from`, start/until in performance.now() ms. */
  vGrow?: { id: string; from: string; start: number; until: number } | null;
  /** performance.now() when the builders were given their job in this session (the scaffold rises once). */
  vJobT?: number;
  /** The visit window: the choice whose rows are shown ('' = the two choices); the visitor just answered, on the way out. */
  visitStep?: string; visitGo?: { k: string; at: number[]; board: boolean } | null;
  /** The Archive: which book, the page open in each, and on a phone whether the page shows instead of the list. */
  archTab?: string; archWeek?: number; archFoe?: string; archOpen?: boolean; /** the week whose fights are all shown */ archFights?: number;
  /** the stop of the way that is open, and whether the lantern walks on by itself (js/village-archive-way.js) */ archStop?: number; archWalk?: boolean;
  vBuild?: boolean; vSel?: string | null; vPlace?: string | null; vTray?: boolean; vScroll?: number[]; /** How close the map is looked at (js/zoom.js), 1 = all of it; vScroll is in px of the map itself. */ vZoom?: number; vBox?: number[] | null; vBoardOpen?: boolean; pgIdle?: string | null; vBoardNew?: string[]; /** Phones: the Notice Board a window was opened from (its scroll, the tile). */ vBoardBack?: { top: number; act: string; a1?: string } | null; /** Road Gate: the chosen rank (0 = front), or the chosen hero who waits for a place. */ embSlot?: number | null; embHero?: string | null; /** Road Gate: the ready-made party tapped last. */ embPreset?: string;
}
