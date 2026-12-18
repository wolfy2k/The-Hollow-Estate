# Soft paywall (web build)

The public web build (GitHub Pages) only boots when opened as `…/The-Hollow-Estate/?k=<secret>`.
Without it the page shows "Available on Google Play" and `window.stop()` halts loading, so no game script runs.
This is **not security**, only a speed bump against casually shared links: anyone with the APK, or the full link, can play.

- Gate: the inline script in `index.html` right before the game scripts. It stores only the SHA-256 of the secret (`HASH`).
  The secret is never committed. The key is kept in `sessionStorage` (`he-k`) and stripped from the address bar.
- `file://`, `localhost` and `127.0.0.1` skip the gate, so smoke tests and local dev work. `?dev=`/`?seed=` do **not** bypass it online.
- Change the secret: `S=$(openssl rand -hex 8); echo $S; printf %s "$S" | sha256sum`, put the hash into `HASH`, and update the URL in the Android shell.
- Playwright note: a blocked page never fires `DOMContentLoaded`/`load`; wait with `waitUntil:'commit'`.
