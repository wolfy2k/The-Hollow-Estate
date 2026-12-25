# Deploy and version numbers

Every push to `main` runs `.github/workflows/deploy.yml` and goes to https://wolfy2k.github.io/The-Hollow-Estate (opened with a key: `docs/GATE.md`).
Repository setting it needs, once: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

1. `npm run check`. When it fails, nothing is deployed and the last good version stays online. Smoke suites do not run here (`npm run verify`, by hand).
2. `node tools/site.mjs <version>` copies the tracked files to `.tmp/site` and changes only that copy. No commit is made, `main` stays as it is.
   - `<meta name="game-version">` in `index.html` gets the number (in the repository it says `dev`), `game-built` the time of the deploy in UTC.
   - Every `<script src>` and `<link rel="stylesheet">` gets `?v=<print of its content>`: a new page never runs an old script, and only changed files
     download again. Pictures and fonts have no print; they follow the host's 10 minutes, or Settings → Update.
3. The copy is published.

## The number
`<major>.<minor>`, e.g. `1.122`. Minor = `VERSION_OFFSET` + the run number of the workflow, so it only grows; a failed run leaves a gap.
Major = `VERSION_MAJOR`, raised by hand in `deploy.yml` at a milestone (to start again at `2.0`, set the offset to minus the next run number).
Which commit is in a version: the repository's Actions → Deploy, the run's summary shows the number.

The game reads them with `gameVersion()` and `gameBuilt()` (`js/ui.js`; the time in the player's own zone) and shows both on the title and in Settings.
Opening Settings asks the server for the page once (`checkVersion`) and compares the numbers: "Up to date", or a button "Update to 1.125"; offline neither. Saves do not depend on it.
A script loaded in another way than a tag in `index.html` (a future language pack, `js/i18n.js`) gets no print.

Try it here: `node tools/site.mjs 9.9`, then serve `.tmp/site`.
