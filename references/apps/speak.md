---
app: speak
name: Speak / STT
status: seed (pending STT/session review)
workspace: Speak
stack: Go backend + embedded vanilla HTML/CSS/JS (no framework)
pwa_tier: shell target (no PWA yet)
sources:
  - Speak/AGENTS.md
  - Speak/README.md
  - Speak/docs/RUNBOOK.md
  - Speak/frontend/app.css
  - Speak/frontend/theme.js
  - Speak/frontend/index.html
  - Speak/frontend/stats.css
---

# Speak / STT profile

Private/local speech-to-text web app: one focused voice-notes screen plus a stats page. **Operate** mode, single-task mobile-first. UI is embedded into the Go binary from `frontend/` (`embed.go`); no Node build chain currently.

## Identity

- Fonts: Inter variable + Noto Sans Devanagari (unicode-range for Devanagari), bundled locally as woff2. No webfont CDN.
- Light: bg `#f7f7f4`, surface `#ffffff`, ink `#111110`, muted `#63635f`, faint `#8b8b85`, line `#e3e3dc`, fill `#efefe9`, hover `#e6e6df`, inverse `#ffffff`; danger ink `#111110` (semantic tokens). Dark: bg `#0b0b0a`, surface `#121211`, ink `#f3f3ef`, muted `#a3a39d`, faint `#777771`, line `#242422`, fill `#1a1a18`, hover `#232320`.
- Ink-forward single-accent feel: selection is ink/bg; focus outline 2px solid ink offset 3px; no extra accent palette.
- `theme.js` runs pre-paint: `localStorage['asr-theme']` (`light|dark|system`) → `data-theme` light/dark + `data-theme-pref`; updates `<meta name="theme-color">` (`#f7f7f4`/`#0b0b0a`).
- Layout max width 780px, full-height grid `100svh/100dvh` with feed scroll + bottom controls; safe-area padding on app; body overflow hidden; no native select; shadows/radii light and consistent (see `app.css`).
- Motion uses ease `cubic-bezier(0.16, 1, 0.3, 1)`, short intro/rise; respect reduced motion when editing. Stats page duplicates minimal tokens in `stats.css`; keep in sync with `app.css`.

## Surfaces and states

- `index.html`/`app.js`: record/stop, transcription queue/result, language choice, theme chips, status messages; offline message explicitly states transcription needs connection. Keep primary record action dominant; error/empty/recording/transcribing states inline.
- `stats.html`/`stats.js`/`stats.css`: aggregate usage stats, same visual tokens; verify light/dark and narrow width.
- Ask Lab: backend `POST /v1/voice/requests` relay plus Shortcut/push notification flow; no dedicated UI yet. See `Speak/docs/ASK-LAB.md`; coordinate with Lab session before adding a UI.
- Icons are inline SVG sprite (`frontend/index.html`) with consistent stroke; no emoji chrome.

## PWA target

Currently explicitly no PWA, service worker, install prompt or manifest (`docs/RUNBOOK.md`). Target **Tier 1 shell**: manifest + icons + theme-color; navigation fallback/offline page; shell cache only; never cache transcripts/recordings/API or service-worker-driven audio. Because assets are Go-embedded, use a build-time manifest/precache script or content-hashed asset names; serve SW with no-cache headers; test production binary/build. Do not add offline transcript queue without idempotent server design.

## Checks and limits

Go tests/build (`go test ./...`, build), frontend static/headless asset checks; manual/browser verification at 320/390/mobile, desktop width, both themes, reduced motion, keyboard/focus, contrast. Physical iPhone/microphone behavior requires hardware verification; do not claim it from emulation.

## Session contributions to merge

Confirm frontend/theme rules, latest voice/UI controls, any new Ask Lab/VoxNexus UI states, whether Svelte adoption is planned for any surface, and PWA implementation preferences for Go embed.
