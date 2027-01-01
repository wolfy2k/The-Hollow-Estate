// Dev-only type declarations (not shipped). Vendor-prefixed / ad-hoc browser properties the game relies on.
interface Window {
  webkitAudioContext: typeof AudioContext;
  _set: any;
  HOLLOW_DEV: any;
  DEV?: any;
  __dev?: any;
  __fixtureReady?: boolean;
  /** the note `npm run shot -- --note=` opens (?fixture=note) */ __devNote?: any;
  __smoke?: any;
  __compare?: any;
  __baseline?: string[];
  __fxRandom?: () => number;
  drawScene?: (now: number, dt: number) => void;
}
interface Document { webkitFullscreenElement?: Element | null; webkitFullscreenEnabled?: boolean; webkitExitFullscreen?: () => any }
interface HTMLElement { webkitRequestFullscreen?: () => any }
interface HTMLImageElement { _bad?: boolean; _in?: Promise<void> }
// Event targets are Elements in every handler this game registers.
interface EventTarget { closest?: (s: string) => any; tagName?: string }
/** What dev/measure_sound.py read out of recordings (assets/snd/players.js). */
declare var PLAYERS: any;
