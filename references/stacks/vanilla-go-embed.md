# Vanilla HTML/CSS/JS embedded in Go (Speak / STT)

Used by Speak's two browser surfaces: **Voice notes** (`/`) and **stats** (`/stats`). Keep it lightweight: no frontend framework or Node runtime is required. Ask Lab has no web UI yet; don't add its screens here without Lab scope confirmation.

## Defaults (reviewed with STT session 2026-12-20)

- Static files live in `frontend/` and are embedded through `frontend/embed.go` (patterns list exact extensions: `*.html *.css *.js *.svg *.woff2 *.txt *.png`). `backend/main.go` serves an explicit extension allowlist/contentTypes and explicit routes; there is no SPA fallback or generic static file server. Adding manifest/PWA assets requires updating **both** embed patterns and backend contentTypes/routes.
- One canonical token block in `frontend/app.css`; `frontend/stats.css` duplicates it today and omits `--danger`/Devanagari — keep synchronized or generate shared tokens. `theme.js` runs pre-paint on both pages: `asr-theme` (`light|dark|system`) → `data-theme` + `data-theme-pref` + `<meta name=theme-color>` (`#f7f7f4`/`#0b0b0a`); `app.js` mirrors and listens to OS changes, but `stats.js` currently lacks storage/matchMedia listeners.
- Local fonts: Inter variable + Noto Sans Devanagari (with unicode-range), no CDN. Favicon is a rounded dark tile with mic glyph; keep a consistent mark for PWA icons.
- Layout: max width 780px, full-height grid with `100svh`/`100dvh`; feed scrolls, composer bottom-pinned; safe-area padding; body overflow hidden. `@media (max-width:680px)` turns Settings `<dialog>` into an 88dvh bottom sheet. At ≤380px Speak currently hides `.status-sub` and shrinks controls below 44px — treat as debt, not a pattern: never hide essential offline/privacy/error copy and keep coarse-pointer hit boxes ≥44px while visuals can shrink.
- Settings uses native `<dialog>`/tablist with arrow keys + separate confirm dialog; CSP in `backend/main.go` is `'self'` with no inline scripts/styles. Any inline pre-paint mirror of tokens (`theme.js` constants, theme-color meta, favicon color) needs a drift test and CSP compatibility check.
- Voice states: `document.body.dataset.state` = `idle|permission|recording|paused|finalizing|uploading|transcribing`; keep polite live regions separate from ticking timers, error `role=alert` inline with Retry/Dismiss. Centralize a single `busy` predicate (`recording/paused/uploading/transcribing/finalizing`) for `beforeunload` and PWA update gating — Speak's current guard omits `finalizing`.
- Product rename rule: "Speak" is current name, but `asr-*` storage keys and IndexedDB `asr-history` are persisted user data — never rename/reset without migration/backward reads.

## Adding a Tier-1 shell PWA in a Go-embedded UI

1. Create `manifest.webmanifest` + 192/512 any PNG + 512 maskable PNG + Apple touch icon based on the mic mark; link from `index.html` (and `stats.html` if standalone entry); keep `theme-color` updated by theme script.
2. Extend both `frontend/embed.go` patterns and `backend/main.go` extension/contentType allowlists (`.webmanifest`, icon extensions) and add explicit root routes for `/manifest.webmanifest`, `/service-worker.js` (or chosen root scope), `/offline.html` with no-cache headers for SW/manifest. Keep CSP `'self'`, no inline registration scripts.
3. Generate a versioned precache/asset manifest using **Go** or the Go build stage (e.g. `golang:1.27-alpine`); do not add a Node runtime dependency just to generate shell lists. Alternatively use stable static list with content-hashed filenames.
4. Service worker: cache name `speak-shell-<version>`; install precaches shell/public assets/offline fallback; activate deletes only Speak's old caches; navigation network-first with offline fallback; static assets cache-first; same-origin GET only. **Never cache** `/api/*`, `/v1/*`, `/healthz`, `/readyz` if present, audio blobs, recordings, transcripts, IndexedDB entries, private responses or cross-origin/range requests.
5. Registration only in production from external JS; update waits; “Reload for update” in Settings/About with no auto-apply while recording/paused/uploading/transcribing/queued/finalizing; first install is not update. Verify the production binary, not dev asset serving.
6. Offline UI states must be explicit (`Offline · transcription needs a connection.`); do not queue recordings/transcripts unless an idempotent server design exists. Stats page should show visible inline errors/retry and react to theme changes if it remains a first-class screen.

## Checks

`go test ./...`, `go vet ./...`, `node --check frontend/app.js`, `node --check frontend/stats.js`, `node --check frontend/theme.js`, `bash -n single/run.sh`, `git diff --check`; production binary/Docker smoke at `/`, `/stats`, `/api/health`, `/api/stats`; keyed API boundaries and browser QA matrix in `references/verification.md`. Note Speak `make test` does not yet run stats/theme checks, and `Makefile VERSION` is stale vs Dockerfile/compose.
