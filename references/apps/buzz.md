---
app: buzz
name: Buzz
status: reviewed (Buzz session, 2026-12-20)
workspace: Buzz
stack: SvelteKit 3.2 / Svelte 5.57 / TypeScript 6 / Vite 8 / adapter-static, Go embed, CSS custom properties
pwa_tier: full
sources:
  - Buzz/frontend/src/lib/styles/global.css
  - Buzz/frontend/src/lib/state/theme-palettes.ts
  - Buzz/frontend/src/lib/state/theme.svelte.ts
  - Buzz/frontend/src/lib/state/app-icon-spec.ts
  - Buzz/frontend/src/app.html
  - Buzz/frontend/static/sw.js
  - Buzz/frontend/scripts/build-precache.mjs
  - Buzz/frontend/src/lib/state/pwa.svelte.ts
  - Buzz/docs/research/{design-rationale,frontend,offline}.md
  - contributions/buzz.md
---

# Buzz profile

Self-hosted music library/player PWA built around Liked Songs and instant similarity, not a generic library browser. **Operate** app with a persistent media shell. Native feel comes from reserved geometry and stable controls, not animation. Profile reviewed with the Buzz session on 2026-12-20 (details and commit/file references in `contributions/buzz.md`).

## Identity and tokens

- Actual stack: SvelteKit 3.2 + Svelte 5.57 + TypeScript 6 + Vite 8 + `adapter-static`, embedded in the Go binary through `backend/internal/web`; fallback `200.html`. Package import alias is **`#lib`**, not `$lib` (`frontend/package.json`). No Tailwind.
- Authoritative live tokens: `frontend/src/lib/styles/global.css`; palette roles/tables in `frontend/src/lib/state/theme-palettes.ts`; icons/manifests derived via `app-icon-spec.ts`/`app-icons.ts`. **No `DESIGN.md` yet**; `docs/research/*` is design evidence and has some stale “Music” naming vs live **Buzz**.
- Ten palette roles: `bg`, `ink`, `muted`, `faint`, `surface`, `surface-hover`, `surface-raised`, `accent`, `accent-hover`, `accent-ink`. Default is **Mono in both day and night slots**; Classic, Ocean, Lilac are opt-in (`PALETTES` defines all eight palette/slot pairs).
- Mono: day `#f4f4f4`/`#191919`, night `#141414`/`#f5f5f5`; all Mono tokens neutral (`R=G=B`, guarded by `app-icons.unit.ts`). Derived tokens: lines ink-mix 14%/25%, wash ink 6%, danger mixed with ink; day shadows ink-tinted.
- Appearance is account-scoped: `mode: system|light|dark` + day/night palette pair, default **System+Mono**; cache `music.appearance.<accountKey>`; legacy `music-theme` is one-time migration; signed-out/guest pages ignore cache and use System+Mono. Pre-paint inline script in `app.html` sets theme, `theme-color`, boot splash, manifest/icon links before hydration (CSP hashes it). Cross-tab updates via storage event.
- Brand mark: beamed eighth-note single silhouette shared by `AppLogo`, favicon, boot splash, tests. Default manifest is Mono-night `#141414`; eight palette manifests in `frontend/static/manifests/<palette>-<slot>.webmanifest` + default `manifest.webmanifest`; palette manifests swap theme/background **and palette-specific icon `src`s** (same sizes/purpose/geometry). iOS standalone shows one-time “re-add Home Screen” banner when `ICON_VERSION=3` changes; launch/splash images removed (old script README stale).

## Typography, layout, shell

- System font stack only (`-apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', sans-serif`), `font-synthesis: none`; h1/h2/h3 weight 720, negative tracking on headings. Type: h1 1.75rem base, 2.25rem ≥600px, 2.5rem ≥1024px; h2 1.25rem; body 1rem; meta .8125rem; caption .75rem.
- Spacing 4/8/12/16/24/32/48; radii 8/12/16/pill; control 44px; gutter steps 430/600/1280/1920; section gaps 600/1024/1440; frame cap 1920px. Fixed chrome px: tabs 60, mini-player 64, rail 72, sidebar 232, player-height 64 (`calc(64px + safe-bottom)` ≥600, `calc(96px + safe-bottom)` ≥1024); short landscape phone (<600px & <500px) uses smaller tabs/mini-player; `html.player-idle` collapses phone mini-player to 0.
- Breakpoints: <600 phone bottom tabs; 600–1023 icon rail 72px; ≥1024 sidebar expanded 232/collapsed 72. **1024–1151px defaults to collapsed 72px rail** unless explicit `music.sidebar.collapsed='0'` (`sidebar.svelte.ts`, commit `394167c`). Collapse animates width/margin-left 180ms only on user action (`html.sidebar-animating`), disabled on first load/reduced motion — documented exception to the no-layout-animation rule. Some older tests assert expanded 232px at 1024 (pre-existing baseline drift; reconcile tests/docs, don't regress the intentional compact behavior).
- Player: phone fixed above tabs, hidden idle; ≥600 spans from rail/left edge at bottom, ≥1024 drops duplicate elapsed at 1024–1279 and shows 16px seek strip above 80px row/48px cover. Now Playing ≥1024 is fixed-height `100dvh` two-pane with 48px top bar, right panel width 400/384/360 at 1440/1280/1024, art max 520/480/360; uses cover-tone backdrop (`NowPlayingBackdrop.svelte`).
- No automatic input focus; inputs/selects use 1px line border without a clear focus ring while buttons/links/switches/tabs keep visible focus rings. **Record this as accessibility debt/exception to fix (WCAG 2.4.7/1.4.11 likely concern), not a rule to copy.** Hover is gated on `(hover:hover) and (pointer:fine)`; coarse controls ≥44px; safe-area + `svh`/`dvh`; reduced-motion tested.

## Screens and states

19 `+page.svelte` pages / 47 files under `frontend/src/routes`: setup sign-in (password, Quick Connect, conditional external OIDC button, callback errors); library home/search, albums/artists/genres/songs/playlists/liked/downloads, album/artist/genre/playlist detail; queue + now-playing panels (Up next/Related); party member/public guest/invite/settings/transport/joined/end states; radio; settings sections in order Account (with OIDC link/unlink inline confirm), admin-only Sign-in (write-only secret states, provider/issuer/client/scopes/allowlists/callback/Quick Connect warning, 403 hides section), Appearance, Playback, Devices/“Play on” picker, Library refresh, App (install/update), Offline, Downloads, About; errors screen preserves shell/player with Reload/Home.

Downloads page has queue pause/resume/cancel, partial/complete albums, ordered rows, missing tracks disabled, local art/play; `Pager.svelte` paginates (no virtualization). Native semantics are deliberate and tested: native `<dialog>` with `showModal()` in pickers/playlists/track actions/party, styled native `<select class="select-pill">` for sorting (44px, tested), `window.confirm` for destructive download removal/purge; OIDC unlink uses inline confirmation. Allow these as profile exceptions; use native `<dialog>` labels/focus; don't force custom widgets where profile already uses native semantics. Functional/art-derived gradients (cover-tone backdrop, progress/volume/party meters, edge masks) are allowed; decorative gradient panels/glass stay banned.

## PWA and offline (Tier 2)

- 8 palette manifests + default; default shell/precache assets built by `build-precache.mjs` (embedded `__MUSIC_PRECACHE_MANIFEST__` with content version; `200.html` + built routes/assets + default icons/manifest; per-palette manifests/icons lazily cached). Legacy `music-shell-*` cache prefix is live technical identity; don’t rename casually.
- `static/sw.js`: same-origin GET only; network-first navigations fallback `200.html` → `/` → `/offline.html`; cache-first immutable assets/icons/manifests/offline; **network-only** `/api/*`, `/radio/live/*`, `/healthz`, `/readyz`, cross-origin, non-GET, range/media; guest/party API and guest navigation never cached (`party-guest-sw.unit.ts`); activate deletes old `music-shell-*` caches; `skipWaiting` only via message; cache pointers active/pending.
- Registration in PROD; guest pages do not call `pwa.init()` or register a worker. Waiting update applied when hidden/idle only if nothing is playing/radio, no active download jobs, no Party room; manual “Reload for update” in Settings → **App**. `controllerchange` reload only if update was intentionally requested.
- Catalog/art caches in owner-scoped IndexedDB `music-cache` (responses/art, TTL 30 days; purge on account change/sign-out; 403 purge; no API/art in Cache Storage). Downloads use OPFS `music-downloads/<safeAccountName>/audio/<renditionId>.bin` with `.part` checkpoints + IDB manifests/jobs/metadata, SHA-256, `Range`/`If-Range`, 2 MiB checkpoints, Web Locks, shared rendition blobs. Client cap **2 GiB per account** (`ACCOUNT_CAP_BYTES` in `manager.svelte.ts`) plus 90% quota check; `docs/ARCHITECTURE.md` “8 GB user-adjustable” is stale.
- Offline likes are **not read-only**: queued in localStorage `music.likes-outbox.<accountKey>`, optimistic display, last choice wins, flush on reconnect; server authoritative. Downloads deliberately **survive sign-out/account switch**, namespaced and inaccessible to other accounts; this is a documented exception to Katachi's default clear-offline-data-on-logout rule (must remain owner-scoped and removable in Settings). `offline.html` is currently hard-coded dark Mono fallback (a known token gap); update policy may be blocked by paused/failed download jobs until removed (manual reload escape available).
- PWA tests: `release-shell.preview.downloads-offline.spec.ts` (shell precache/no API in Cache Storage/no duplicate shell/cold-route CLS ≤0.05), `downloads-offline.spec.ts`, `downloads.spec.ts` (checksum/range/resume/account isolation), `offline-polish.spec.ts`, `party-guest-sw.unit.ts`, `app-icons.unit.ts`, `theme.spec.ts`, `appearance.spec.ts`, `desktop-shell.spec.ts`, `sidebar-rhythm.spec.ts`, `select-pill.spec.ts`, `oidc.spec.ts`.

## Verification commands and baseline

```bash
make test && make build
cd backend && gofmt -l . && go vet ./... && MUSIC_REQUIRE_FIXTURE_SEED=1 go test ./...
cd frontend && npm ci && npm run check && npm run build && npm run test:unit
npx playwright test tests/oidc.spec.ts tests/login-page.spec.ts tests/settings-layout.spec.ts --reporter=line
npm test                 # default fixture Chromium suite
npm run test:preview     # production-build PWA/offline + guest preview
npm run test:release     # release-shell PWA gate only
```

Baseline caveat observed by Buzz session on 2026-12-17/18 (clean `9e97013`): default full suite 80 files/636 tests = 584 passed, 33 skipped, 19 failed; fresh fixture rerun of the 19 passed 8, remaining 11 pre-existing baseline failures (compact 232px tests and Party tests). Treat full `npm test` as not currently all-green; compare baseline/fresh state and use targeted + preview/release PWA gates. Ignored specialized suites (credit/formats/wide/party guest preview) have explicit configs. Physical iOS/standalone/background audio is **not** verified (Chromium-only Playwright config).

## Open follow-ups

Fix stale Buzz docs/tests/scripts (`docs/ARCHITECTURE.md` offline cap/paths/likes, `frontend/scripts/README.md` launch images, “Music” naming drift); add formal `DESIGN.md` via Katachi conventions; update `check-pwa.mjs` for multi-manifest/app.html (done in Katachi with Buzz review); reconcile baseline test drift separately from current work.
