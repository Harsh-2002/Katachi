---
app: speak
name: Speak
status: reviewed (STT session, 2026-12-20; reviewed commit 9cf8d12)
workspace: Speak
stack: Go backend + embedded vanilla HTML/CSS/JS (no framework, no Node runtime)
pwa_tier: shell target (no PWA yet)
sources:
  - Speak/AGENTS.md
  - Speak/README.md
  - Speak/docs/RUNBOOK.md
  - Speak/docs/ASK-LAB.md
  - Speak/frontend/app.css
  - Speak/frontend/stats.css
  - Speak/frontend/theme.js
  - Speak/frontend/index.html
  - Speak/frontend/app.js
  - Speak/frontend/embed.go
  - Speak/backend/main.go
  - contributions/stt.md
---

# Speak profile

Private/local speech-to-text web app: two browser surfaces — **Voice notes** at `/` and service **stats** at `/stats`. **Operate** mode, single-task mobile-first. The Go binary embeds `frontend/` (`embed.go`) and serves exact files/extension allowlists in `backend/main.go`. Profile reviewed with the STT session on 2026-12-20 (full details/provenance in `contributions/stt.md`).

## Product and naming

- Repo/app/container name is **Speak**; UI copy says `Speak. It becomes text.` and `<title>`/OG/stats use “Voice notes”. Historical internal names stay **`asr-*`** (localStorage keys, IndexedDB `asr-history`, legacy `asr-language`, deployment stack paths) — do not rename persisted keys without migration.
- **VoxNexus was dropped** (no UI, route, chip or test); current Speak exposes only **Cohere Nano** (`cohere`, default, Auto + 14 languages) and **Maya** (`maya`, Hinglish/Hindi with Roman output). Do not add VoxNexus to Speak UI-state assumptions.
- Ask Lab has **no web UI** in Speak today (backend relay + Shortcut + pushes); Ask Lab UI/PWA scope belongs in `references/apps/lab.md` pending confirmation. Speak profile only owns existing frontend + embed/static contract; an Ask Lab screen added inside Speak must follow the Go-embed stack recipe.
- Review provenance: `9cf8d12` (runtime rename), UI commits `d580f80`, `5d05d67`, `1c5a20f`; Ask Lab backend/docs commits `44715c8`, `03167a3`, `873696d`. Ask Lab docs contain stale request/format details in places; don't infer UI from them.

## Identity and tokens

- Local fonts only: Inter variable (`100 900`) and Noto Sans Devanagari (`400 700`, explicit unicode-range); Inter preloaded, Noto not yet. No CDN.
- `frontend/app.css` = canonical token block. Light: `--bg #f7f7f4`, `--surface #ffffff`, `--ink #111110`, `--muted #63635f`, `--faint #8b8b85`, `--line #e3e3dc`, `--line-strong #c9c9c1`, `--fill #efefe9`, `--fill-hover #e6e6df`, `--inverse #ffffff`, `--danger #111110`. Dark: `--bg #0b0b0a`, `--surface #121211`, `--ink #f3f3ef`, `--muted #a3a39d`, `--faint #777771`, `--line #242422`, `--line-strong #3a3a36`, `--fill #1a1a18`, `--fill-hover #232320`, `--inverse #0b0b0a`, `--danger #f3f3ef`.
- Known drift: `--danger` unused; `.sheet::backdrop` hard-coded `rgb(0 0 0 / 0.38)`; `stats.css` duplicates tokens but omits `--danger` and Devanagari family; favicon stroke `#f7f7f3` vs `--bg #f7f7f4`; no shadow system (borders/fills/surfaces). Keep token mirrors synchronized and add small drift checks when PWA/theme tests are added.
- Typography: body 16px/1.5 `-0.011em`; empty headline `clamp(2rem, 5.5vw, 3.25rem)` weight 600 `-0.038em`; transcript 16px/1.65, 68ch measure; stats/durations tabular numerals. Radii: pill chips, composer 24px desktop/22px mobile, sheet 20px, toast/confirm 12px, circular controls.
- `theme.js` runs synchronously in `<head>` of both HTML pages: `asr-theme` (`light|dark|system`) → `data-theme` + `data-theme-pref` + `<meta name=theme-color>` (`#f7f7f4`/`#0b0b0a`); fallback light/system. `app.js` mirrors + listens for OS preference changes; `stats.js` does not yet listen to OS/storage events while open (gap).

## Layout, shell and components

- `.app` max-width 780px, `100svh` fallback + `100dvh`, grid `minmax(0,1fr) auto`; feed scroll + bottom composer; body overflow hidden; safe-area padding on app/composer; 16px min text; body line-height 1.5; `text-size-adjust:100%`.
- At `max-width:680px` settings `<dialog>` becomes bottom sheet (88dvh, 20px top radii), composer/mic tighten. At `max-width:380px`, `.status-sub` and quick-search are hidden and icon buttons shrink to 38–40px. **Existing debt:** `.status-sub` can hide essential offline/privacy copy; several controls fall below the 44px coarse-pointer floor (icons 40/38px, entry actions 42px, chips 36px, switch 46×28). Do not claim Speak meets the touch floor today; fix these rather than treating them as desired exceptions.
- Focus ring 2px solid `--ink`, offset 3px; selection ink/bg; hidden global scrollbars; sheet/feed scrollable. Motion uses `cubic-bezier(0.16,1,0.3,1)`; existing intro entrances (empty title/copy 0.55s, new entry 0.34s) exceed the general 120–220ms target but are short identity moments — keep or tighten deliberately with reduced-motion respected.
- Native `<dialog>` settings sheet (`#sheet`) with accessible tablist (Preferences/History/About, arrow keys), separate `<dialog id="confirm">` for delete-all; no native `<select>`, `window.confirm` or `alert()`.
- Inline icons are inline SVG sprite; consistent stroke; no emoji chrome. Favicon is dark rounded square with off-white mic; icon design should stay light/dark-safe.

## Recording, queue and state model

- `document.body.dataset.state`: `idle | permission | recording | paused | finalizing | uploading | transcribing` (plus toast/undo and queue states).
- 52px desktop / 50px mobile mic; recording toggles pause/stop, timer `0:00` tabular, inline 10-bar waveform, screen wake lock, 10-minute auto-stop, `beforeunload` warning. **Bug/debt:** unload guard covers recording/paused/uploading/transcribing but omits `finalizing`; centralize a complete `busy` predicate used by unload and PWA update gating.
- XHR upload progress; after upload polls `/api/queue/{job}` (700ms then 1.2s), showing `Waiting in queue` with position/elapsed or `Transcribing`; Cancel aborts. Offline state via `/api/health` `cache: "no-store"` on load/visibility/30s/failures; idle copy `Offline · transcription needs a connection.` No offline transcription or queue replay.
- Accessibility: separate visually-hidden polite regions `#live` and `#queue-live` announce state transitions once; per-second timers must not be inside aria-live. `#error` is `role=alert` with inline Retry/Dismiss; banner role=status; toast role=status. Browser history is IndexedDB `asr-history/entries` (oldest→newest, day headings, auto-follow, Latest pill, search, copy, download, delete with undo, JSON import/export, text export); no server transcript storage. Upload limit 64 MB, max 10 minutes; formats WebM, M4A/MP4, MP3, WAV, OGG, FLAC.
- Settings persist in `asr-theme`, `asr-model`, `asr-vad`, per-model `asr-language-cohere`/`asr-language-maya` + legacy `asr-language`, `asr-empty-seen`, `asr-empty-variant`; validate on load. Stats page polls `/api/stats` every 5s only while visible, stops on hidden/pagehide; errors only in `.sr-only` `#error-live` with no visible inline retry (gap); KPI cards, CPU/memory meters, traffic/latency/audio, 30-minute bar chart.

## PWA target (Tier 1 shell — not implemented)

No manifest/service worker/install prompt/offline page today (`docs/RUNBOOK.md` explicit); offline is only server-unreachable copy. Target shell-only PWA:
- Manifest: name/short_name/description/id/start_url/scope/display standalone/theme/background colors; 192/512 any PNG + 512 maskable + Apple touch icon from the mic mark; link in `index.html` (and `stats.html` if standalone entry); keep `theme-color` meta updated by theme script.
- Go build: `frontend/embed.go` embeds `*.html *.css *.js *.svg *.woff2 *.txt *.png`; `backend/main.go` serves explicit extensions/contentTypes + routes, CSP `'self'` no inline scripts/styles. Add `.webmanifest`/icons to **both** allowlists and explicit root routes for manifest/service worker/offline fallback; keep CSP intact (external SW registration JS, no inline). No Node runtime: generate precache/version manifest with Go/build stage (never add runtime dependency); explicit no-cache headers for SW/manifest.
- SW cache name `speak-shell-<version>`; activate deletes only Speak old caches; precache public shell/static/offline fallback only. Navigation network-first → offline fallback; assets cache-first. **Never cache** `/api/*` (`transcribe`, `queue/*`, `health`, `stats`), `/v1/*` (transcribe/voice requests), audio blobs, recordings, transcripts, IndexedDB entries, private responses or cross-origin; guard same-origin GET/scope/range.
- Update: install waits; explicit “Reload for update” in Settings/About; no reload while recording, paused, uploading, transcribing, queued, or finalizing; first install is not update. External JS registration only in production. Verify production binary, not dev assets; physical iPhone standalone/mic/wake-lock remains hardware-only.

## Verification

```bash
cd Speak
go test ./... && go vet ./...
node --check frontend/app.js && node --check frontend/stats.js && node --check frontend/theme.js
bash -n single/run.sh && git diff --check
docker build --network host -t speak:1.7.8 .
```

Note `make test` currently runs go test/vet/app.js/shell checks only; `stats.js`/`theme.js` checks and `Makefile VERSION ?= 1.7.4` (stale vs Dockerfile/compose `1.7.8`) need fixing. Don’t use `make build` for the version until corrected. Pass criteria include Go tests/vet/JS syntax/shell checks, read-only runtime/Docker build, isolated production smoke (`/`, `/stats`, `/api/health`, `/api/stats`), keyed `/v1/transcribe` and Ask Lab API boundaries, browser QA at 320/390/768/1024/1440 both themes/200% zoom/states/keyboard/reduced motion, and `node scripts/check-pwa.mjs --root Speak --tier shell` only after PWA is implemented (expected fail today).

## Open follow-ups

Fix touch targets/status-sub hiding, stats visible error/theme listeners, Makefile version/JS checks, add DESIGN.md/formal identity capture, then implement Tier 1 PWA. Do not add Ask Lab screens without Lab scope confirmation; no VoxNexus state.
