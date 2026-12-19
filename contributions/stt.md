## 1. Scope

`references/apps/speak.md` should own the **Speak** repository at `/home/dev/Speak` and its two browser surfaces:

- **Voice notes UI**: `frontend/index.html`, `frontend/app.css`, `frontend/app.js`, `frontend/theme.js` at `/`
- **Service stats dashboard**: `frontend/stats.html`, `frontend/stats.css`, `frontend/stats.js` at `/stats`
- **Embedded asset/runtime contract**: `frontend/embed.go`, static serving and security headers in `backend/main.go`, fonts/icons/OG assets, and the Go-embed stack recipe
- **Docs that define UI/service behavior**: `README.md`, `docs/RUNBOOK.md`, `docs/ASK-LAB.md`, `AGENTS.md`

It should **not** own Homelab infrastructure, Caddy/DNS, the Homelab/Lab OpenCode session, or Lab dashboard surfaces.

**Ask Lab split:** Ask Lab currently has **no web UI**. Its backend relay (`backend/voice.go`, `backend/voice_session.go`, `backend/notification.go`), Shortcut flow, and push notifications are documented in `docs/ASK-LAB.md`, but there are no Ask Lab screens in `frontend/`. `references/apps/lab.md` should own Ask Lab product/UI/PWA scope; the Speak profile owns the existing Speak UI and shared Go-embed/token implementation only if an Ask Lab screen is later placed inside Speak. Confirm that ownership before adding Ask Lab UI. Do not treat the Shortcut/notification flow as a Katachi UI surface.

**VoxNexus:** There is no VoxNexus UI, backend route, model chip, or test. That request was dropped after the gated checkpoint returned 401; current Speak exposes only **Cohere Nano** and **Maya**. Remove VoxNexus from Speak UI-state assumptions.

Review reference commit: `9cf8d122b50619b9edbdb57ef0db2d2eca310f80` (`main`, 2026-12-15).

## 2. Corrections and additions to `references/apps/speak.md`

The seed is mostly accurate. Update it with the following.

### Identity and naming

- The app/repository/container is **Speak**. The empty-state headline says `Speak. It becomes text.`, while browser `<title>`, OG metadata, and stats page use the product copy **“Voice notes”**.
- Historical internal names remain `asr-*` and must not be renamed casually: localStorage keys, IndexedDB database `asr-history`, and the legacy language key. Deployment stack/data paths also remain historical in Homelab; container/runtime paths are Speak.
- Static canonical/OG URLs are generic placeholders (`https://speak.example.com/`) in `frontend/index.html`; deployment hostnames are outside the repo.

### Tokens, typography, and visual identity

- `frontend/app.css` tokens include `--line-strong` and `--danger`, which the seed omitted:
  - Light: `--bg #f7f7f4`, `--surface #ffffff`, `--ink #111110`, `--muted #63635f`, `--faint #8b8b85`, `--line #e3e3dc`, `--line-strong #c9c9c1`, `--fill #efefe9`, `--fill-hover #e6e6df`, `--inverse #ffffff`, `--danger #111110`
  - Dark: `--bg #0b0b0a`, `--surface #121211`, `--ink #f3f3ef`, `--muted #a3a39d`, `--faint #777771`, `--line #242422`, `--line-strong #3a3a36`, `--fill #1a1a18`, `--fill-hover #232320`, `--inverse #0b0b0a`, `--danger #f3f3ef`
- `--danger` is currently defined but unused. `.sheet::backdrop` uses hard-coded `rgb(0 0 0 / 0.38)`.
- `stats.css` duplicates the token block but omits `--danger` and the Devanagari family; keep the shared values synchronized.
- Typography: local Inter variable (`100 900`) and Noto Sans Devanagari (`400 700`, explicit unicode-range) in `frontend/`, no CDN. Body is 16px / 1.5 / `-0.011em`; empty title is `clamp(2rem, 5.5vw, 3.25rem)`, weight 600, tight `-0.038em`; transcript text is 16px / 1.65 with 68ch max measure; stats/durations use tabular numerals. Noto is not preloaded; Inter is.
- No `box-shadow` system is used today; structure comes from borders, fills, and surfaces. Radii are pill chips, composer 24px desktop / 22px mobile, sheet 20px, toast/confirm 12px, empty-state/mic circular controls.
- `frontend/favicon.svg` is a dark rounded square with an off-white mic mark. Its stroke is hard-coded `#f7f7f3`, slightly off from `--bg #f7f7f4`; PWA icons will need a deliberate light/dark-safe choice.

### Layout and mobile shell

- `frontend/app.css`: `.app` is max-width 780px, full-height `100svh` fallback + `100dvh`, grid rows `minmax(0, 1fr) auto`; feed scrolls, composer bottom-pinned; `body` overflow hidden; safe-area padding on app and composer.
- At `max-width: 680px`, the settings `<dialog>` becomes a fixed bottom sheet (88dvh, 20px top radii), composer/mic sizes tighten, and icon buttons shrink.
- At `max-width: 380px`, `.status-sub` is hidden and quick-search is removed; composer icon buttons shrink to 38px. That has accessibility/offline-copy consequences — see §3.
- Global scrollbars are hidden; `.sheet` is text/focus scrollable, feed is scrollable. Focus ring is 2px solid ink with 3px offset; selection is ink-on-bg.
- Motion uses `--ease: cubic-bezier(0.16, 1, 0.3, 1)`, short state/intro transitions, and a `prefers-reduced-motion` kill switch. Some intro entrances are longer than the general 120–220ms house target (empty title/copy 0.55s, new entry 0.34s); profile should record that existing identity or tighten later.
- Settings uses a native `<dialog>` (`#sheet`) with a tablist (Preferences / History / About) and arrow-key tab handling; delete-all uses a separate `<dialog id="confirm">`; there is no native `<select>`, `window.confirm`, or `alert`.

### Recording, queue, and inline states

- `frontend/app.js` drives `document.body.dataset.state` through: `idle`, `permission`, `recording`, `paused`, `finalizing`, `uploading`, `transcribing`.
- `#mic` is 52px desktop / 50px mobile; recording toggles pause/stop icons, timer (`0:00`, tabular numerals), inline 10-bar waveform, screen wake-lock request, 10-minute auto-stop, and `beforeunload` warning for active work.
- Upload uses XHR with progress bar; after upload the app polls `/api/queue/{job}` (initial 700ms, then 1.2s) and shows `Waiting in queue` with position/elapsed or `Transcribing`. Cancel button aborts the request.
- Accessibility is split correctly: `#live` and `#queue-live` are separate `.sr-only` polite regions; queue state transitions are announced once (`Waiting in queue.` / `Transcribing now.`) while per-second timers are not live regions. `#error` is `role="alert"` with inline Retry/Dismiss; banner is `role="status"`; toast is `role="status"`.
- Offline state is driven by `/api/health` (`cache: "no-store"`) on load, visibility return, every 30s, and on failures; idle copy reads `Offline · transcription needs a connection.`. No offline transcription queue exists.
- Browser history is IndexedDB `asr-history` / store `entries`; chronological oldest-to-newest feed with day group headings, auto-follow latest, `Latest` pill, search, copy with check feedback, download, delete with undo, export/import JSON, export text. No server transcript storage.
- Upload/recording limits in UI copy: 64MB and 10 minutes; supported inputs WebM, M4A/MP4, MP3, WAV, OGG, FLAC.

### Settings, persistence, theme, stats

- Model chips: `Cohere Nano` (`cohere`, default; Auto + 14 languages) and `Maya` (`maya`; only `hinglish`/`hi`). Model note currently says: `Cohere is the fast multilingual default. Maya is for Hindi and Hinglish.`
- Settings state persists in: `asr-theme`, `asr-model`, `asr-vad`, per-model `asr-language-cohere` / `asr-language-maya`, plus legacy `asr-language` migration, `asr-empty-seen`, and `asr-empty-variant`. Theme/model/language/VAD are validated on load.
- `theme.js` runs synchronously in `<head>` before CSS on both `index.html` and `stats.html`: `asr-theme` (`light|dark|system`) → `data-theme` + `data-theme-pref`, updates `meta[name="theme-color"]` (`#f7f7f4` / `#0b0b0a`), catch fallback light/system. `app.js` mirrors this and listens for system-preference changes.
- `stats.js` polls `/api/stats` every 5s only while visible, stops on `pagehide`/hidden, and renders KPI cards, CPU/memory meters, traffic, latency, audio stats, and a 30-minute bar chart. It only announces errors to a screen-reader-only `#error-live`; there is no visible inline error/retry on the stats page.
- `frontend/embed.go` embeds `*.html *.css *.js *.svg *.woff2 *.txt *.png`; `backend/main.go` static serving allows only `contentTypes` extensions (`.html .css .js .json .svg .png .woff2 .txt`) and returns 404 for unknown extensions. CSP is `'self'` only with no inline scripts/styles (`backend/main.go`), and `Perm` policy allows microphone for self.
- Commit provenance: the full current UI arrived in `d580f80` (`Initial Speak STT service`, under `ui/static/`), with a small copy/docs update in `5d05d67`; `1c5a20f` moved it to `frontend/` + `embed.go`. `44715c8`, `03167a3`, and `873696d` added/hardened Ask Lab backend/docs without frontend files. `9cf8d12` renamed container/runtime paths without changing frontend assets. There is no later UI redesign commit in current history.

## 3. Hard-won lessons for shared house/stack rules

1. **Rename the product, not persisted storage.** Speak kept `asr-*` localStorage keys, IndexedDB `asr-history`, and legacy `asr-language` migration while container/runtime paths became Speak. Before any app or route rename, inventory localStorage/IndexedDB/SW cache keys and provide forward migration or backward reads; never silently reset history/preferences.
2. **Keep live announcements separate from ticking timers.** Per-second recording/queue timers must not sit in an `aria-live` region. Use distinct polite regions for state transitions, `role="alert"` for inline errors, and update timers in non-live text only. Also ensure queue state transitions are announced exactly once.
3. **Centralize a real `busy` predicate for unload guards and PWA updates.** Speak's active states include `recording`, `paused`, `uploading`, `transcribing`, and `finalizing`; the current `beforeunload` guard checks the first four but omits `finalizing`. Any shell update/reload gate must cover all active recording/upload/queue/finalizing states and never reload mid-work.
4. **Responsive hiding must not remove essential offline/error/privacy copy.** Speak hides `.status-sub` at ≤380px, which hides the offline/privacy subline along with ordinary hints. When compacting narrow screens, move essential state into the main label or a live region instead of `display:none`.
5. **Separate visual compactness from touch hit area.** Speak's max-width rules shrink icon buttons to 40px/38px, entry actions to 42px, chips to 36px, and the switch is visually 46×28px. Those violate the ≥44px coarse-pointer floor; use a larger pseudo-element/hit box or keep ≥44px when pointer is coarse rather than baking target size into visual width.
6. **Go-embed assets need allowlists updated in two places.** Adding PWA manifest icons/manifest files requires both `frontend/embed.go` patterns and `backend/main.go` `contentTypes` + explicit root routes; there is no SPA fallback or generic static file server. Keep CSP `'self'`/no-inline intact, serve new assets from Go, and avoid adding an external CDN or inline service-worker registration script.

## 4. Current PWA status/gaps and safe shell-only model

**Current status:** No PWA. `docs/RUNBOOK.md` explicitly records no service worker, manifest, install prompt, or offline page. `frontend/index.html` and `stats.html` have `viewport-fit=cover`, `theme-color` meta, and `favicon.svg`; `og.png` is only link-preview art. There are no 192/512/maskable icons, no Apple touch icon, no web manifest link, and no SW registration. Offline means the Go server is unreachable and `/api/health` sets inline copy; the page itself is not guaranteed offline.

**Safe Tier 1 shell-only target for Speak:**

- Add `manifest.webmanifest` with name/short_name/description/id/start_url/scope/display standalone/background/theme colors and real 192/512 `any` + 512 maskable icons + Apple touch icon based on the Speak mic mark; link it from `index.html` and from `stats.html` if stats remains a standalone entry point; keep theme-color meta (already updated by `theme.js`).
- Since Speak has no Node runtime and the Docker build stage is `golang:1.27-alpine`, generate any versioned precache manifest/asset hashes with Go or a build-stage tool instead of depending on Node at runtime; add `.webmanifest` to `frontend/embed.go` and `backend/main.go` `contentTypes` (and any icon extensions needed).
- Serve `/manifest.webmanifest` and `/service-worker.js` from Go at root scope with explicit no-cache headers (and `Service-Worker-Allowed: /` if the SW path ever moves); register only in production after page load from external JS (CSP forbids inline scripts).
- Version the cache as `speak-shell-<version>`; `activate` removes only Speak's old caches. Precache only public shell/static assets and an offline fallback page (plus `/stats` shell only if deliberately cached). Navigation should be network-first with offline fallback; static assets cache-first.
- **Never cache** `/api/*` (including `/api/transcribe`, `/api/queue/*`, `/api/health`, `/api/stats`), `/v1/*` (including `/v1/transcribe` and `/v1/voice/requests`), audio blobs, recordings, transcripts, IndexedDB entries, private responses, or cross-origin requests. Cache only same-origin GET requests within scope; guard range/partial requests.
- Do not queue recordings/transcripts offline unless an idempotent server design exists. Offline state must say transcription needs a connection and offer reconnect; no fake success.
- Update flow: install waits; explicit “Reload for update” in Settings/About, with reload only after user intent/controllerchange; no automatic reload while recording, paused, uploading, transcribing, queued, or finalizing. First install is not an update.
- Verify with the production Go binary, not `go run`/dev assets: no console/SW errors, manifest/icons load, offline navigation returns shell fallback, API calls fail cleanly and never appear in Cache Storage, update does not interrupt active work, no private data in caches/logs/screenshots. Physical iPhone standalone/microphone/wake-lock behavior remains a hardware check.

`node scripts/check-pwa.mjs --root /home/dev/Speak --tier shell` should currently be expected to fail (no manifest/SW/icons); it becomes a gate only when PWA work is implemented.

## 5. Verification commands and pass criteria

Repo gates are defined in `Makefile`, `AGENTS.md`, and `README.md`:

```bash
cd /home/dev/Speak
go test ./...
go vet ./...
node --check frontend/app.js
node --check frontend/stats.js
node --check frontend/theme.js
bash -n single/run.sh
git diff --check
docker build --network host -t speak:1.7.8 .
```

`make test` currently runs the first four checks (`go test`, `go vet`, `node --check frontend/app.js`, `bash -n single/run.sh`); `make check` adds `git diff --check`. Note: `frontend/stats.js` and `theme.js` syntax checks are not wired into the Makefile yet. Also `Makefile` has stale `VERSION ?= 1.7.4` while `Dockerfile`/`compose.yaml` use `1.7.8`; use the explicit Docker tag command above (or fix Makefile) rather than `make build` until fixed.

**Pass criteria:**

- `go test ./...` passes: Maya romanization, `resolveMayaMode` fallback behavior, Cohere language validation (`main_test.go`); Ask Lab persistence/restart/notification plain-text stripping (`voice_test.go`, `notification_test.go`); Ask Lab session recreation idempotence, operator override, no replay after uncertain submission, authoritative 404-only recreation, full reply retention (`voice_session_test.go`). `go vet ./...` clean; JS syntax and shell checks exit 0; `git diff --check` clean.
- Docker build succeeds with external `crispasr:0.8.57-cpu` base and produces one Speak binary; runtime is read-only non-root with both engines loopback-only.
- Isolated container smoke with synthetic/public audio only: `/` 200, `/stats` 200, `/api/health` 200 with both engines healthy, `/api/stats` 200; browser `POST /api/transcribe` works for Cohere English and Maya Hinglish; recording/upload/queue/error/delete flows behave; no server transcript storage.
- Keyed API: `POST /v1/transcribe` Cohere English 200; Maya Hinglish JSON and text 200 with Roman output; Maya `language=en` rejected 400; missing/wrong Bearer 401; GET 405; other `/v1/*` paths not exposed; `/v1/models`, `/backends`, `/health`, `/inference*`, `/load` unavailable through public ingress.
- Ask Lab: unauthenticated `/v1/voice/requests` 401; authenticated `{id,text}` returns `202` only after durable save and notification remains plain text; use isolated temporary state/OpenCode sessions and delete only sessions created by the test. Do not test with live production state.
- UI browser QA via Playwright CLI against a disposable fixture/port, synthetic content only: viewports 320×568, 390×844, 768×1024, 1024×768, 1440×900; both themes plus system preference and pre-paint; 200% text zoom; states empty, permission, recording, paused, finalizing, uploading, queued, processing, error/retry, offline, settings tabs, confirm delete, toast/undo, search/no results; no horizontal overflow at 320px; focus visible/logical/restorable; labels and ≥44px coarse targets; reduced motion; no console errors; no external asset requests. Close test browser sessions and remove temporary artifacts.
- PWA gates once implemented: `node /home/dev/Katachi/scripts/check-pwa.mjs --root /home/dev/Speak --tier shell` exits 0; production binary offline/update/cache checks pass; physical iPhone standalone/mic is separately verified or explicitly reported untested.

During this read-only handoff I only executed the non-mutating static checks (`node --check` on `app.js`, `stats.js`, `theme.js`, `bash -n single/run.sh`, `git diff --check`), all exit 0; I did not rerun Go tests or Docker build to keep the request read-only.

## 6. Conflicts or missing pieces in Katachi v0.1

- **Naming/status drift:** `references/apps/speak.md` and the app table in `SKILL.md` still say `Speak / STT` and “seed (pending review).” Update to Speak / reviewed-at-`9cf8d12`; keep historical `asr-*` keys documented as internals. Remove “VoxNexus” from any Speak UI-state assumptions in the profile/session briefs.
- **44px touch target rule vs live Speak CSS:** Katachi requires ≥44px on coarse pointers, but Speak currently shrinks `.icon-button` to 40px (≤680px) and 38px (≤380px), `.entry-action` to 42px, chips to 36px, and the switch is 46×28px. Record this as existing technical debt / explicit exception until fixed; don't claim Speak meets the house floor today.
- **Essential status hidden on narrow screens:** `.status-sub { display: none }` at ≤380px also hides the offline/privacy guidance. A future profile rule should forbid hiding offline/error/essential copy responsively; either move essential state into the status main line or keep an accessible alternative.
- **Node build-script assumption in `references/stacks/vanilla-go-embed.md`:** It suggests a Node script run from Makefile to generate a precache manifest, but Speak has no Node runtime and its Docker build stage is `golang:1.27-alpine` without Node. Prefer a Go generator or explicitly add Node only to the build stage; do not introduce a runtime dependency.
- **Embed/content-type allowlists are a trap:** Both `frontend/embed.go` and `backend/main.go` `contentTypes` list exact extensions today; `.webmanifest` and any new icon extension are missing. The vanilla Go-embed stack note should require updating both places and adding explicit root routes for SW/offline assets.
- **Pre-paint theme drift test:** House rules permit theme pre-paint mirrors only with a drift test/CSP check, but Speak currently hard-codes light/dark colors in `theme.js`, `index.html`/`stats.html` meta, and `favicon.svg` (with a small `#f7f7f3` vs `#f7f7f4` drift) without a drift test. Add this to the profile/stack notes or add a small Go/JS consistency test.
- **Stats page error state gap:** `stats.js` reports failure only to an `.sr-only` live region; visible content stays stale/dashes with no inline recovery. Katachi's visible inline error rule is not met there if stats is treated as a first-class screen.
- **Stats theme runtime gap:** `stats.html` runs `theme.js` at load, but `stats.js` has no `matchMedia`/storage listener, unlike `app.js`; system theme changes while stats is open do not update until reload. Note if standardizing shared theme behavior.
- **PWA update wording:** `references/pwa.md` says auto-apply only if idle with “Speak: no recording/upload”; extend the Speak rule to include paused, queued, uploading, transcribing, and finalizing states (and treat any future Ask Lab pending/unsent form state similarly).
- **Lab/Ask Lab ownership is still unresolved:** `references/apps/lab.md` correctly says scope is pending. Keep Ask Lab out of the Speak profile until the Lab session/owner confirms whether any upcoming UI in Speak gets a dedicated Ask Lab surface; do not silently assume Svelte for it.
- **Speak checks in Katachi are incomplete:** `references/verification.md` lists only Go tests/build and generic frontend checks. Add Speak's actual static checks (`node --check` for `app.js`, `stats.js`, `theme.js`, `bash -n single/run.sh`, `git diff --check`), the stale `Makefile VERSION` note, and the production-binary PWA verification once implemented.
- **PWA gap is expected, not a regression:** `references/apps/speak.md` accurately says no PWA yet; keep that status explicit and do not run `check-pwa.mjs` as a passing gate until manifest/icons/SW actually exist.