# Vanilla HTML/CSS/JS embedded in Go

Used by Speak/STT (and likely Ask Lab surfaces in Speak). Keep it lightweight: no frontend framework or Node runtime is required unless the project explicitly adopts Svelte.

## Defaults

- Static files live under `frontend/` and are embedded via Go `embed` (`frontend/embed.go`); server serves them from the `speak`/`speak`-derived binary.
- One global token block in `frontend/app.css` (and matching `stats.css`) with light + dark complete sets; `frontend/theme.js` pre-paint resolves `localStorage` preference (`asr-theme` in Speak) to `data-theme` and `data-theme-pref` and updates `meta[name=theme-color]`.
- Local fonts (`inter.woff2`, `noto-devanagari.woff2`) with proper unicode-range for Devanagari; no CDN.
- Mobile-first layout using `100svh`/`100dvh`, safe-area insets, max content width; one clear primary action (record) and inline state messaging.
- Icons are an inline SVG sprite or authored SVG with consistent stroke; no emoji chrome.

## Adding PWA (target Tier 1 shell)

1. Add `manifest.webmanifest` + 192/512/maskable icons + apple-touch icon; link from `index.html` and `stats.html` if they are standalone entry points; include theme-color meta managed by `theme.js`.
2. Generate a build/version fingerprint and precache list at build time (e.g. Node script run from Makefile) or maintain a small hand-authored shell list with content-hashed assets; avoid a stale hand list that references removed files.
3. Serve `service-worker.js` from root scope with `Cache-Control: no-cache`; register in production only, after page load. Do not cache API calls (`/api/*`, `/v1/*`), transcripts, recordings, or private responses; offline navigation returns an offline shell/page with identity and reconnect action.
4. Offline state in UI must be explicit ("Offline · transcription needs a connection."), not silent failure. Don't queue recordings/transcripts unless a safe idempotent outbox is designed and tested.
5. Verify with Go tests/build, static asset size/headers, Chromium/WebKit service worker + offline fallback; physical iOS standalone behavior remains a separate hardware check.

## Ask Lab/Lab surfaces

Ask Lab currently has a relay API, Shortcut flow and push notifications, not a dedicated UI. Any new Ask Lab screen should live in Speak's existing frontend/Go embed unless ownership is confirmed otherwise; show request accepted/pending/result/unreachable states honestly and never claim instant completion.
