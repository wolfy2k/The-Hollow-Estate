# Deploy and version numbers

Every push to `main` runs `.github/workflows/deploy.yml` and goes to https://wolfy2k.github.io/The-Hollow-Estate (opened with a key: `docs/GATE.md`).
Repository setting it needs, once: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

1. `npm run check`. When it fails, nothing is deployed and the last good version stays online. Smoke suites do not run here (`npm run verify`, by hand).
2. `node tools/site.mjs <version>` copies the tracked files to `.tmp/site` and changes only that copy. No commit is made, `main` stays as it is.
   - `<meta name="game-version">` in `index.html` gets the number (in the repository it says `dev`), `game-built` the time of the deploy in UTC.
   - Every `<script src>` and `<link rel="stylesheet">` gets `?v=<print of its content>`: a new page never runs an old script, and only changed files
     download again. Pictures and fonts have no print; they follow the host's 10 minutes, or Settings → Update (with the kept copy: below).
   - `sw.js` gets the list of every file of the game with its print (`const FILES`).
3. The copy is published. GitHub sometimes lists the uploaded package only after some seconds, and `deploy-pages` looks once and gives up ("No artifacts named ...", every
   push of the evening of 2026-12-28), so the workflow waits until it is listed and tries twice. Each attempt gives its package its own name: **Re-run** works.

## Installing and playing offline
`manifest.webmanifest` (name, icons `assets/app/`, fullscreen) makes the page installable. `sw.js`, registered by `offlineCopy` (`js/ui.js`) on a
deployed page only, downloads the whole game (~16 MB) in the background after the first start and keeps it by print, so a new version downloads
only what changed.
- The page always comes from the server first: a deploy shows at the next start. No connection, or no answer within 3 s: the kept copy.
- Is the page the very one kept here (its print tells, `openedOurs`), all its pictures and fonts come from the device and the server is not asked. Is it a newer one, they
  come from the server until the new copy is complete.
- The kept copy is always one complete version: a new one replaces it only when every file has arrived and its print is right.
- Update (`askFile`) goes past it to the server.
- Android sometimes leaves an empty band beside the camera over the installed app: `fsCloseBand` (`js/ui.js`) asks for real fullscreen at the next tap.

## The number
`<major>.<minor>`, e.g. `1.122`. Minor = `VERSION_OFFSET` + the run number of the workflow, so it only grows; a failed run leaves a gap.
Major = `VERSION_MAJOR`, raised by hand in `deploy.yml` at a milestone (to start again at `2.0`, set the offset to minus the next run number).
Which commit is in a version: the repository's Actions → Deploy, the run's summary shows the number.

The game reads them with `gameVersion()` and `gameBuilt()` (`js/ui.js`; the time in the player's own zone) and shows both on the title and in Settings.
Opening Settings asks the server for the page once (`checkVersion`) and compares the numbers: "Up to date", or a button "Update to 1.125"; offline neither. Saves do not depend on it.
A script loaded in another way than a tag in `index.html` (a future language pack, `js/i18n.js`) gets no print.

Try it here: `node tools/site.mjs 9.9`, then serve `.tmp/site`.
