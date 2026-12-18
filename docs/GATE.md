# Soft paywall (web build)

The public web build (GitHub Pages) only boots when opened as `…/The-Hollow-Estate/?k=<secret>`.
Without it the page shows "Available on Google Play" and `window.stop()` halts loading, so no game script runs.
This is **not security**, only a speed bump against casually shared links: anyone with the APK, or the full link, can play.

- Gate: the inline script in `index.html` right before the game scripts. It stores only the SHA-256 of each accepted secret (`HASHES`, newest first).
  The secret is never committed. The key is kept in `sessionStorage` (`he-k`) and stripped from the address bar.
- `file://`, `localhost` and `127.0.0.1` skip the gate, so smoke tests and local dev work. `?dev=`/`?seed=` do **not** bypass it online.
- Rotate the secret: `S=$(openssl rand -hex 24); echo $S; printf %s "$S" | sha256sum`, **add** the hash at the top of `HASHES`,
  ship the Android update with the new key, and delete the old hash only once that update is live on Play.
  Use long random keys: a short or human-style key can be cracked offline from its hash.
- Playwright note: a blocked page never fires `DOMContentLoaded`/`load`; wait with `waitUntil:'commit'`.
