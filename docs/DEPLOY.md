# Deploy and version numbers

Every push to `main` runs `.github/workflows/deploy.yml` and goes to https://wolfy2k.github.io/The-Hollow-Estate (opened with a key: last chapter). While a deploy runs, only the newest of the pushes that wait goes online.
Repository setting it needs, once: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

1. `npm run check`. When it fails, nothing is deployed and the last good version stays online. Smoke suites do not run here (`npm run verify`, by hand).
2. `node tools/site.mjs <version>` copies the tracked files (not those whose name starts with a dot; `docs/`, `dev/` and `tools/` are published too) to `.tmp/site` and changes only that copy. No commit is made, `main` stays as it is.
   - `<meta name="game-version">` in `index.html` gets the number (in the repository it says `dev`), `game-built` the time of the deploy in UTC.
   - Every `<script src>` and `<link rel="stylesheet">` gets `?v=<print of its content>`: a new page never runs an old script, and only changed files
     download again. Pictures and fonts have no print; they follow the host's 10 minutes, or Settings → Update (with the kept copy: below).
   - `sw.js` gets the list of every file of the game with its print (`const FILES`).
3. The copy is published. GitHub sometimes lists the uploaded package only after some seconds ("No artifacts named ..."), so the workflow waits until it is listed and tries twice. Each attempt gives its package its own name: **Re-run** works.

## Installing and playing offline
`manifest.webmanifest` (name, icons `assets/app/`, fullscreen) makes the page installable. `sw.js`, registered by `offlineCopy` (`js/ui.js`) on a
deployed page only, downloads the whole game (~19 MB) in the background after the first start and keeps it by print, so a new version downloads
only what changed.
- The page always comes from the server first: a deploy shows at the next start, or up to 10 minutes later (GitHub Pages lets the browser keep a file so long: `max-age=600`). No connection, or no answer within 3 s: the kept copy, and then the server is left alone for a minute.
- Is the page the very one kept here (its print tells, `openedOurs`), all its pictures and fonts come from the device and the server is not asked. Is it a newer one, they
  come from the server until the new copy is complete.
- The kept copy is always one complete version: a new one replaces it only when every file has arrived and its print is right.
- Update (`askFile`) goes past it to the server.
- **Update** in Settings (`updateGame`, `js/ui.js`; offered when the server has a newer version) asks the server about every file, then reloads. Hidden on `file://`.
- Android sometimes leaves an empty band beside the camera over the installed app: `fsCloseBand` (`js/ui.js`) asks for real fullscreen at the next tap.

## The number
`<major>.<minor>`, e.g. `1.122`. Minor = `VERSION_OFFSET` + the run number of the workflow, so it only grows; a failed or skipped run leaves a gap.
Major = `VERSION_MAJOR`, raised by hand in `deploy.yml` at a milestone (to start again at `2.0`, set the offset to minus the next run number).
Which commit is in a version: the repository's Actions → Deploy, the run's summary shows the number.

The game reads them with `gameVersion()` and `gameBuilt()` (`js/ui.js`; the time in the player's own zone) and shows both on the title and in Settings.
Opening Settings asks the server for the page once (`checkVersion`) and compares the numbers: "Up to date", or a button "Update to 1.125"; offline neither. Saves do not depend on it.
A script loaded in another way than a tag in `index.html` (a future language pack, `js/i18n.js`) gets no print.

Try it here: `node tools/site.mjs 9.9`, then serve `.tmp/site`.

## The access key (a soft paywall)
The public web build (GitHub Pages) only boots when opened as `…/The-Hollow-Estate/?k=<secret>`.
Without it the page shows "Available on Google Play" and `window.stop()` halts loading, so no game script runs.
This is **not security**, only a speed bump against casually shared links: anyone with the APK, or the full link, can play.

- Gate: the inline script in `index.html` right before the game scripts. It stores only the SHA-256 of each accepted secret (`HASHES`, newest first).
  The secret is never committed. The key is kept in `localStorage` (`he-k`) and stripped from the address bar, so the
  installed web app and later visits start without it. Open the full link once per browser. (An iPhone keeps a home-screen app's storage apart from Safari's: not covered.)
- Only hosts ending in `github.io` are gated. Everything else (`file://`, `localhost`, LAN IPs, other domains) skips it, so smoke tests
  and local dev work. `?dev=`/`?seed=` do **not** bypass it on github.io. A different domain later needs the regex in `index.html` updated.
- Rotate the secret: `S=$(openssl rand -hex 24); echo $S; printf %s "$S" | sha256sum`, **add** the hash at the top of `HASHES`,
  ship the Android update with the new key, and delete the old hash only once that update is live on Play.
  Deleting a hash locks out every browser that only knows that key, from its first start online with the new version (offline it plays on with its copy).
  Use long random keys: a short or human-style key can be cracked offline from its hash.
- Playwright note: a blocked page never fires `DOMContentLoaded`/`load`; wait with `waitUntil:'commit'`.
