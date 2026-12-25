# Soft paywall (web build)

The public web build (GitHub Pages) only boots when opened as `…/The-Hollow-Estate/?k=<secret>`.
Without it the page shows "Available on Google Play" and `window.stop()` halts loading, so no game script runs.
This is **not security**, only a speed bump against casually shared links: anyone with the APK, or the full link, can play.

- Gate: the inline script in `index.html` right before the game scripts. It stores only the SHA-256 of each accepted secret (`HASHES`, newest first).
  The secret is never committed. The key is kept in `sessionStorage` (`he-k`) and stripped from the address bar.
- Only hosts ending in `github.io` are gated. Everything else (`file://`, `localhost`, LAN IPs, other domains) skips it, so smoke tests
  and local dev work. `?dev=`/`?seed=` do **not** bypass it on github.io. A different domain later needs the regex in `index.html` updated.
- Rotate the secret: `S=$(openssl rand -hex 24); echo $S; printf %s "$S" | sha256sum`, **add** the hash at the top of `HASHES`,
  ship the Android update with the new key, and delete the old hash only once that update is live on Play.
  Use long random keys: a short or human-style key can be cracked offline from its hash.
- After a deploy a browser may keep the old page for 10 minutes (GitHub Pages' `max-age=600`). Settings → **Update** (`updateGame`, `js/ui.js`; offered when the server has a newer version)
  asks the server about every file, then reloads. Hidden on `file://`, which has no such cache. Versions and deploys: `docs/DEPLOY.md`.
- Playwright note: a blocked page never fires `DOMContentLoaded`/`load`; wait with `waitUntil:'commit'`.
