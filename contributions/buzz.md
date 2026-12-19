## 1. Scope

Buzz’s Katachi profile should own the **Buzz workspace UI and PWA**: the SvelteKit frontend at `frontend/**`, its shared shell/player, responsive layouts, themes/palettes, accessibility, install/update/offline UX, and the user-facing sign-in/linking/settings surfaces. It should not own Buzz’s Go backend, API contract, SQLite schema, Jellyfin integration, Radio engine, or production deployment operations except where UI behavior depends on their contracts.

**Screens and surfaces in scope**

- **Sign-in:** `/setup` — password, Quick Connect, and conditional external OIDC provider button; callback error state and inline validation (`frontend/src/routes/setup/+page.svelte`, `frontend/src/lib/components/SignInPanel.svelte`).
- **Library and discovery:** `/`, `/search`, `/library/{albums,artists,genres,songs,playlists,liked,downloads}`, `/album/[id]`, `/artist/[id]`, `/genre/[id]`, `/playlist/[id]`.
- **Playback:** persistent player bar and `/queue`, `/now-playing` with Up next / Related panels, cover-tone backdrop, sheet/dialog flows (`frontend/src/lib/components/PlayerBar.svelte`, `frontend/src/routes/now-playing/*`).
- **Listening together and radio:** `/party` (member room, public guest flow, invite/settings dialogs, transport, joined list, guest end states) and `/radio` (`frontend/src/routes/party/*`, `frontend/src/routes/radio/+page.svelte`).
- **Settings:** `/settings` — Account (profile name and OIDC account link/unlink), Appearance, Playback, Devices (“Play on”), Library refresh, App install/update, Offline, Downloads, About; plus the admin-only Sign-in card inserted after Account (`frontend/src/routes/settings/+page.svelte`, `frontend/src/lib/auth/OidcSettings.svelte`, `frontend/src/lib/auth/OidcLinkSetting.svelte`; commit `9d32fc1`).
- **Errors and shell states:** `frontend/src/routes/+error.svelte`, `+layout.svelte`, boot splash in `frontend/src/app.html`.

**Stack/design corrections**

- Actual stack: **SvelteKit 3.2.x + Svelte 5.57.x + TypeScript 6 + Vite 8 + `adapter-static`**, CSS custom properties, no Tailwind (`frontend/package.json`). It is embedded in the Go binary through `backend/internal/web`; static fallback is `200.html`.
- Buzz uses the package-import alias **`#lib`**, configured in `frontend/package.json` (`"#lib": "./src/lib"`, `"#lib/*": "./src/lib/*"`), not SvelteKit’s `$lib`. Katachi’s `references/stacks/sveltekit.md` currently says “Buzz’s `$lib` convention”; that is incorrect.
- There is no `DESIGN.md` today. The authoritative live token file is `frontend/src/lib/styles/global.css`; palette roles are in `frontend/src/lib/state/theme-palettes.ts`; product rationale is in `docs/research/design-rationale.md` and `docs/research/frontend.md`.
- The app name is **Buzz** throughout runtime/manifests (`frontend/static/manifest.webmanifest`, `frontend/src/lib/state/app-icon-spec.ts`). Some docs/test names still say “Music”; those are stale naming, not a second brand.

## 2. Corrections and additions to `references/apps/buzz.md`

### Identity and palettes

- **Palette roles:** ten roles in `theme-palettes.ts` — `bg`, `ink`, `muted`, `faint`, `surface`, `surface-hover`, `surface-raised`, `accent`, `accent-hover`, `accent-ink`. Default is **Mono in both day and night slots**; Classic, Ocean, and Lilac are explicit opt-ins. All eight palette/slot pairs are fully defined in `PALETTES` (`frontend/src/lib/state/theme-palettes.ts`).
- **Mono defaults:** day `#f4f4f4` canvas / `#191919` ink; night `#141414` canvas / `#f5f5f5` ink; every Mono token is neutral (`R=G=B`), enforced by `frontend/tests/app-icons.unit.ts`.
- **Derived tokens:** `--line` and `--line-strong` are `color-mix` from live ink at 14% / 25%; `--wash` is ink at 6%; `--danger` is mixed with live ink; day shadows are ink-tinted, not black (`frontend/src/lib/styles/global.css`, `docs/ARCHITECTURE.md` “Appearance”).
- **Theme model:** account-scoped `mode: system|light|dark` plus a day/night palette pair; default `System+Mono`; server records `modeSet`; legacy `music-theme` is a one-time migration seed only; per-account cache key is `music.appearance.<accountKey>`; account pointer is `music.account.v1`; signed-out and guest pages are always **System+Mono**, ignoring stale cache (`frontend/src/lib/state/theme.svelte.ts`, `frontend/src/app.html`; initial launch commit `01c7736`).
- **Pre-paint:** `app.html` contains an inline boot-script palette map to set theme, `theme-color`, splash, boot assets, manifest, and Apple touch icon before hydration. `app-icons.unit.ts` guards drift against `theme-palettes.ts` and `app-icon-spec.ts`. Cross-tab updates apply from the storage event before a server refresh finishes (`appearance.spec.ts`, `theme.spec.ts`).
- **Icons and manifests:** eight palette manifests (`manifests/<palette>-<slot>.webmanifest`) plus default `manifest.webmanifest`; the default manifest is Mono-night canvas `#141414`. Default favicon/Apple artwork is Mono-day `#2d2d2d` tile with white glyph. `app-icons.ts` swaps favicon SVG/PNG/ICO, Apple touch icon, and manifest links on every palette/system change. The Apple touch icons use a deeper saturated tile with a near-white glyph, opaque full-bleed square, no baked corners, ≥7:1 contrast and tinted/clear polarity rules (`frontend/src/lib/state/app-icon-spec.ts`, `frontend/tests/app-icons.unit.ts`; commit `01c7736`).
- **Re-add banner:** `ICON_VERSION = 3`; iOS standalone shows a one-time “re-add Home Screen” banner when the installed icon version is older (`appearance.spec.ts`, `app-icon-spec.ts`). OS launch images were removed in v3; `frontend/scripts/README.md` still claims launch images and `/splash/` assets, but current `static/` has no `/splash/` and the release test asserts they are absent. That README needs correction.
- **Brand mark:** beamed eighth notes, single filled silhouette (`APP_GLYPH_PATH` / `APP_GLYPH_STROKE` / `APP_TILE_RADIUS`), shared with `AppLogo.svelte`, favicon, boot splash, and unit tests. The old “Music” wordmark references in `docs/ARCHITECTURE.md` are stale.

### Typography, tokens, and layout rhythm

- System font stack only, no webfont; `font-synthesis: none`; h1/h2/h3 weight `720`, `letter-spacing: -0.03em`, balanced headings (`global.css`).
- **Correct the type scale:** `--text-h1` is responsive — `1.75rem` base, `2.25rem` ≥600px, `2.5rem` ≥1024px. The rest: `--text-h2 1.25rem`, `--text-body 1rem`, `--text-meta .8125rem`, `--text-caption .75rem`; minimum caption.
- Spacing is the 4/8/12/16/24/32/48 scale (`--space-1…7`), radii `8/12/16/999px`, `--control: 44px`. Gutter steps are **430, 600, 1280, 1920** (not just 430/1280/1440); section gap steps at 600, 1024, 1440; content frame cap `1920px`.
- Fixed chrome is px so 200% text cannot consume the viewport: `--tabs 60px`, `--mini-player 64px`, `--rail 72px`, `--sidebar 232px`, `--player-height 64px` (`calc(64px + safe-bottom)` ≥600px, `calc(96px + safe-bottom)` ≥1024px). Short landscape phone (`width < 600px`, `height < 500px`) uses `--tabs 48px`, `--mini-player 52px`. `html.player-idle` collapses `--mini-player` to `0px` on phones (`global.css`, `PlayerBar.svelte`).

### Shell and player geometry — important corrections

- **Breakpoints and defaults:**
  - `<600px`: bottom phone tabs are the navigation; app nav is fixed bottom, height `--tabs` plus safe-area.
  - `600–1023px`: 72px icon rail; sidebar not expanded.
  - `≥1024px`: desktop sidebar; expanded width `232px`, collapsed rail `72px`.
  - **1024–1151px is a compact default rail:** `compactSidebarQuery = '(1024px <= width < 1152px)'` in `frontend/src/lib/state/sidebar.svelte.ts`; with no explicit preference, the sidebar defaults to collapsed 72px there. An explicit `music.sidebar.collapsed` of `'0'` keeps it expanded. This was introduced in commit `394167c` (“Polish player spacing, navigation and empty states”) and is missing from the seed profile.
  - Several existing tests still assert 232px at 1024px (`desktop-shell.spec.ts:272`, `playlists.spec.ts:1204`, `shell.spec.ts:208`, `interaction.spec.ts:671`); those are the pre-existing baseline failures observed on clean `9e97013` and should be reconciled in tests/docs, not “fixed” by changing the live compact behavior.
- Collapse animation: width and main `margin-left` animate `var(--motion-route)` = **180ms** only on user action via `html.sidebar-animating`, and are disabled on first load and under `prefers-reduced-motion: reduce` (`AppNav.svelte`, `+layout.svelte`, `sidebar.svelte.ts`). This intentionally animates layout width/margin-left and is an exception to Katachi’s “never animate width” house rule.
- Collapsed rail: 44×44 account row with accessible name/title `Settings`; icon-only nav items use labels; no duplicate Settings upper item on desktop. `music.sidebar.collapsed` is device-local (`desktop-shell.spec.ts`, `sidebar-rhythm.spec.ts`).
- **Player bar:** phone player is fixed above bottom tabs, height `--mini-player`, hidden when idle; ≥600px it spans from the rail/left edge, sits at bottom `0`, height `--player-height`; ≥1024px it drops the duplicate elapsed time at 1024–1279px and shows a 16px seek strip above an 80px row with 48px cover (`PlayerBar.svelte`, commit `01c7736`, polish `394167c`).
- **Now Playing ≥1024px:** fixed-height `100dvh` two-pane layout; top bar 48px; grid height `100dvh - var(--player-height) - 48px`; panel width 400/384/360px at 1440/1280/1024; art column max 520/480/360px; right-panel controls were kept inside the panel in commit `687f686`. It uses a cover-tone gradient backdrop (`NowPlayingBackdrop.svelte`, `now-playing/cover-palette.ts`, `docs/ARCHITECTURE.md` “Now Playing two-pane”).
- **Interaction rules:** no automatic input focus; text inputs/selects keep a 1px line border without focus ring, while buttons/links/switches/tabs keep visible focus rings; hover styles are gated by `(hover: hover) and (pointer: fine)`; coarse-pointer controls are 44px minimum; safe-area padding and `100svh`/`100dvh` are used throughout; reduced-motion is tested (`global.css`, `input-focus.spec.ts`, `hover-touch.spec.ts`, `touch-targets.spec.ts`, `interaction.spec.ts`).

### Screens and states — corrections/additions

- Seed “~32 route files” is low: current tree has **47 files under `frontend/src/routes`**, including **19 `+page.svelte` pages**, `+layout.svelte`, `+error.svelte`, and co-located Now Playing/Party/queue components. Route list is in `find frontend/src/routes -type f`.
- Add to the screen inventory:
  - **Downloads** page `/library/downloads` with active queue, pause/resume/cancel, partial/complete albums, ordered disc/track rows, missing rows disabled, local art/play, offline playable count (`frontend/src/routes/library/downloads/+page.svelte`).
  - **Devices / Play on** (`DevicePicker.svelte`, Settings → Devices, player device line, native `<dialog>`).
  - **Radio** member/public station layout and waveform (`frontend/src/routes/radio/*`, `frontend/src/lib/radio/*`; commits `6329138`, `dde9b11`, `8d8a810`, `8ddcb6f`).
  - **OIDC authentication surfaces** added in `9d32fc1`: provider-first button and error alert on `/setup`; Account link status, Link/Reconnect, inline Unlink confirmation, and callback notices in `OidcLinkSetting.svelte`; admin-only **Sign-in** card after Account in `OidcSettings.svelte` with enable switch, provider name, issuer, client ID, write-only secret with `Secret set`/`No secret stored`/`Clear stored secret` states, scopes, email/group allowlists, callback copy, Quick Connect warning, and 403 hiding for non-admins. Use of Settings sections in live order: Account (with OIDC link), Sign-in (admin, conditional), Appearance, Playback, Devices, Library, App (conditional), Offline, Downloads, About.
- **Error/empty/offline states:** `+error.svelte` keeps the app shell/player and offers Reload/Home; offline line/status dock is inline; Home shelves honestly show empty/continue states; Library tabs include Downloads icon and Liked Songs; Downloads page has unsupported/empty/partial states; Party guest has end states. No layout-changing spinners for load; `StatusDock` reserves space via measured custom properties.
- **No virtualization:** `package.json` has no virtualization library and there is no windowing code. Library/search lists use `Pager.svelte` (Songs, Albums, Artists, Genres, Liked, Search), Home shelves are horizontally scrollable and capped; do not claim virtualized lists in the profile.
- **Native semantics exceptions:** Buzz uses native `<dialog>` with `showModal()` and top-layer stacking in `DevicePicker.svelte`, `PlaylistDialogHost.svelte`, `PlaylistPicker.svelte`, `TrackActions.svelte`, and `PartyRoom.svelte`; uses styled native `<select class="select-pill">` for Albums/Playlists sorting (`global.css`, `select-pill.spec.ts`, owner rule: no focus border, platform picker/keyboard retained); uses `window.confirm` for destructive download removal/purge in `album/[id]/+page.svelte`, `library/downloads/+page.svelte`, and `settings/+page.svelte`. Custom menus/popovers use `use:portal` and fixed `.popover-layer`; no native `alert()` found.
- **Gradients:** not absent. Decorative panels/glass are avoided, but functional/art-derived gradients exist: Now Playing cover-tone backdrop (`NowPlayingBackdrop.svelte`, `now-playing/+page.svelte`), player/volume/party progress fills (`PlayerBar.svelte`, `VolumeControl.svelte`, `PartyTransport.svelte`), and edge fades/masks (`AppNav.svelte`, `LibraryTabs.svelte`, `Shelf.svelte`, `search/+page.svelte`, `global.css`). Update the profile from “no gradients” to “no decorative gradient panels/glass; cover-tone backdrop, progress meters, and mask fades are allowed.”

### PWA and offline corrections/additions

- **Manifests:** eight per-palette/slot manifests plus default `manifest.webmanifest`; all have `id`, `name: Buzz`, `short_name`, description, `start_url: /`, `scope: /`, `display: standalone`, orientation, categories, 192/512 `any` PNGs, 512 `maskable` PNG, SVG any icon, and shortcuts **Search** and **Liked Songs**. Palette manifests differ in `theme_color`/`background_color` **and palette-specific icon `src` paths** — compare `app-icons.unit.ts`; Katachi’s pwa.md line about keeping icons identical needs clarification (same sizes/purpose/geometry; palette srcs change).
- **Default shell assets:** `build-precache.mjs` precaches default icons/manifest plus all built routes/assets and `200.html`; per-palette manifests/icons are excluded and cached lazily by `sw.js`. Release build embeds `__MUSIC_PRECACHE_MANIFEST__` into `sw.js` with a 20-hex content version; preview copy is written too. Default fallback list is in `sw.js: FALLBACK_SHELL`.
- **Service worker:** same-origin GET only; network-first navigations with fallback `/200.html` → `/` → `/offline.html`; cache-first for `/_app/immutable/*`, `/icons/*`, `/manifests/*`, `/manifest.webmanifest`, `/offline.html`, `/precache-manifest.json`; **network-only** for `/api/*`, `/radio/live/*`, `/healthz`, `/readyz`; no cross-origin caching; guest API and guest navigation are never stored (pinned by `party-guest-sw.unit.ts`); activate deletes only old `music-shell-*` caches and maintains `music-active-cache`/`music-pending-cache` pointers; `skipWaiting` only via `SKIP_WAITING` message.
- **Update flow:** `pwa.svelte.ts` registers `/sw.js` only in PROD; `updateReady` marks waiting worker; `applyUpdateWhenIdle` is called **when the document becomes hidden** in `+layout.svelte` and only applies if none of: music/radio playing, `downloads.activeJobs.length > 0`, or `partySession.room` is active; then posts `SKIP_WAITING` and reloads only after `controllerchange` when `reloading` is set. Settings shows “Reload for update” in the **App** section (not About); install prompt is shown when available. Guest pages do not run `startMember()`/`pwa.init()`, so guest-only sessions do not register a new SW.
- **Offline data model:**
  - Catalog responses and artwork are in IndexedDB `music-cache` (stores `responses`, `art`, plus download stores), keyed per account; art TTL 30 days; read fallback when offline; `purgeCatalog`/`purgeArt` on account switch/sign-out; 403 purges catalog; 404 drops only that key; no API/art in Cache Storage (`cache/catalog.ts`, `art/cache.ts`, `cache/idb.ts`; commit `01c7736`).
  - Downloads use OPFS under `music-downloads/<safeAccountName>/audio/<renditionId>.bin` with `.part` checkpoints; manifests/jobs/metadata in IndexedDB; SHA-256 validation; `Range` + `If-Range`; 2 MiB checkpoints; Web Locks; bounded sweep ≤500 removals; shared rendition blobs reused by album/track manifests; album state derived `complete|partial` with missing rows; **client account cap is hard-coded 2 GiB** (`ACCOUNT_CAP_BYTES`, `manager.svelte.ts`) plus 90% browser quota check and `navigator.storage.persist()` request. Note: `docs/ARCHITECTURE.md` still says “8 GB, user-adjustable” and older OPFS path `/users/<userId>/renditions/...`; those docs are stale vs live code.
  - **Offline likes are not read-only anymore** (contradicts the seed profile): likes made offline queue in `localStorage` under `music.likes-outbox.<accountKey>`, show immediately, last choice wins, and flush once online; known states under `music.liked-known.<accountKey>` (cap 1000) (`favorites.svelte.ts`, `offline-polish.spec.ts`). Server remains authoritative.
  - **Downloads deliberately survive sign-out/account switch, namespaced and inaccessible to other accounts** (`docs/ARCHITECTURE.md` “Account switch / logout”, `downloads.spec.ts:464`); catalog/art caches do not. This conflicts with Katachi’s current “clear on logout” wording.
  - Partial albums are playable; missing tracks stay visible/disabled; offline advance skips unavailable rows and announces the skip; local art/album order must survive cold relaunch (`downloads-offline.spec.ts`).
- **PWA tests added/relevant:** `release-shell.preview.downloads-offline.spec.ts` (release boot, no duplicate shell/player, bounded recovery, cold-route CLS ≤ 0.05, precache has routes/assets/`200.html`, no `/api/*` in Cache Storage, offline unvisited routes mount without 500), `downloads-offline.spec.ts` (cold offline relaunch/art/order/remaining track), `downloads.spec.ts` (dedupe, ranges, checksum retry, resume, privacy), `offline-polish.spec.ts` (offline likes, no install nags), `party-guest-sw.unit.ts`, `app-icons.unit.ts`, `app-icons.spec.ts`, `theme.spec.ts`, `appearance.spec.ts`, `desktop-shell.spec.ts`, `sidebar-rhythm.spec.ts`, `select-pill.spec.ts`, `oidc.spec.ts`.

## 3. Hard-won lessons and edge cases

1. **Reactive store updates should touch the leaf, not replace the shared root.** In `session.svelte.ts:setOidc()` we mutate `this.auth.oidc` instead of replacing `this.auth` with a spread. An immutable replacement retriggered page effects keyed on `accountKey`/`signedIn`, clearing the Settings “Sign-in settings saved.” status and reloading OIDC components. Svelte 5 effect granularity is part of UI correctness; document this pattern in the SvelteKit stack note.

2. **Sign-out must be local-first, then rehydrate public auth capabilities.** `session.logout()` clears local state even if `/auth/logout` fails, then fetches `/auth/state` so `/setup` sees current OIDC/Quick Connect availability. Without that refresh, an in-app sign-out left the setup page without the newly enabled SSO button. Auth callbacks need the same care: return to `/setup?oidc_error=…` or `/settings?oidc=…`, map safe error codes to copy, consume/strip the query string, and keep focus on the inline alert even after the shell’s heading autofocus (`setup/+page.svelte`, `OidcLinkSetting.svelte`, `oidc.ts`).

3. **Write-only secrets and permission-gated sections need explicit UI states.** `OidcSettings.svelte` never displays the stored secret; it shows `Secret set` / `No secret stored` / clear-on-save, a new secret overrides, the checkbox disables while a new secret is typed, and the PUT response can omit the secret. 401/403/404 hide the admin section entirely instead of showing a misleading Retry error; only transport failures show Retry. Dependency warnings (Quick Connect off) must be visible before save. Do not model secret state as an empty password field with no state indicator.

4. **Shared mutable fixtures create cascading failures; triage with fresh state and a clean baseline.** On the full Buzz suite, an early appearance/theme failure left shared fixture account preferences changed, causing later palette/theme failures; rerunning the 19 failures on a fresh fixture server passed 8, while 11 failed identically on clean `9e97013`. House/verification rule: mutable fixture state should reset per test/file or specs should use isolated accounts; never classify a full-suite run as an OIDC regression without a fresh-state rerun and baseline comparison. Also, mocked OIDC routes are not enough for SSO—real provider/Jellyfin Quick Connect browser validation is required.

5. **Allow proven native semantics; don’t force custom widgets everywhere.** Buzz’s native `<dialog>` top-layer, styled native `<select class="select-pill">` (44px, chevron contrast and keyboard/platform picker tested), and `window.confirm` for destructive download actions are deliberate and pinned by tests. Katachi should distinguish native `<dialog>` with focus management from generic custom modals, and narrow the “never native select/confirm” rule to a preference unless the profile forbids them. Inline confirmation (as in OIDC unlink) remains the better pattern for account/auth actions.

6. **Derived visual assets drift unless tested against one source.** Buzz derives favicon/touch/manifest variants, splash colors, and boot-shell constants from `theme-palettes.ts` and `app-icon-spec.ts` into generated PNG/ICO/SVG/manifests and an inline `app.html` copy. `app-icons.unit.ts` catches glyph, luminance, contrast, dimension, maskable safe-circle, and manifest drift; backend CSP tests hash every inline script. Stack note: when pre-paint HTML cannot import tokens, duplicate minimally, add a source-of-truth drift test, and include the inline boot script hashes in CSP verification.

## 4. Current PWA tier, gaps, and safe offline/update model

**Current tier:** Buzz is intended as **Tier 2 / full offline**, and substantial Tier 2 implementation exists: installable multi-palette manifest, versioned shell precache, offline app shell, explicit owner-scoped OPFS/IDB audio downloads with checksums/resume/partial albums, cached library/art per account, queued offline likes, and manual/idle update control.

**Gaps/limits to record honestly**

- **Physical iOS/standalone and background audio are not verified**; Buzz’s Playwright projects are Chromium only (no WebKit project). Offline research documents Safari/iOS caveats and iOS 26 reopen risk (`docs/research/offline.md`). Do not claim background audio or durable iOS storage from emulation.
- **Logout policy differs from Katachi:** downloads and offline audio/art remain namespaced on the device after sign-out; only catalog/art caches are purged there. Decide whether to update Katachi’s Tier 2 logout rule or add a Buzz-specific exception; current behavior is deliberately tested.
- **`static/offline.html` is a hard-coded dark Mono fallback** (inline `#141414/#f5f5f5` colors, no light/palette adaptation). It is only shown when neither `/200.html` nor `/` is cached, but it does not follow the token/palette system.
- **Update auto-apply is conservative:** only when hidden and no `player.playing || radio.player.playing`, no `downloads.activeJobs` (which includes non-complete paused/failed jobs), and no Party room. A paused/failed job can therefore block automatic updates until removed or completed; manual “Reload for update” in Settings → App is the escape hatch.
- **Guest-only sessions do not call `pwa.init()`**, so they do not register a service worker on a fresh device; an existing worker can still serve shell navigation network-first.
- **Per-account download cap** is hard-coded 2 GiB in `manager.svelte.ts`; docs claim 8 GiB/user-adjustable. Resolve code vs docs before stating a cap in the profile.
- **`docs/ARCHITECTURE.md` has drift** for offline hearts, OPFS path layout, cap, and some route/inventory wording; treat live code/tests as truth and correct the profile/docs together.

**What must never be cached**

- Service worker Cache Storage: never `/api/*` (auth, catalog, search, favorites, playback progress, party, radio state, download manifests/file routes), `/radio/live/*`, `/healthz`, `/readyz`, cross-origin, non-GET, Range/partial media, or any response containing credentials/private account data.
- Browser metadata caches: catalog/art caches are **app-level IndexedDB, owner-scoped**, not SW caches; no shared/unscoped caches; guest navigation responses are not stored.
- Account data stays keyed by `accountKey`/Jellyfin user; auth/session tokens never live in JS-readable storage; downloads are explicit user actions only, never ambient media caching.

**What must never interrupt playback/download/Party**

- No reload on route changes or background data refresh; the single `<audio>` element, queue, player, and shell stay persistent.
- New SW waits; `SKIP_WAITING` only from manual user action or hidden idle application after the busy check. Never auto-reload while audio/radio is playing, a download job is active, or a Party room is open; `controllerchange` must not reload unless update application was intentionally requested.
- Do not invalidate/fetch over loaded content on background reconciliation; preserve current route, covers, search results, queue, and focused forms. Now Playing view transition is short and reduced-motion aware.
- Offline progress/favorite writes are optimistic/queued or idempotent and reconcile on reconnect; download transfer uses locks/checkpoints and must survive reload/weak network; Party guest events/API bypass the SW and stay network-only.
- Service worker updates must cover the built route modules and CSS together (`200.html` + immutable assets), and `install`/`activate` must never touch unrelated caches or delete offline downloads.

## 5. Exact verification commands and pass criteria

**Baseline repo gates**

```sh
# From repository root
make test
# = backend with fixture seed + fixture contract + frontend svelte-check
make build
# = frontend build + 200.html presence + embed into backend/internal/web/dist + Go binary
```

```sh
# Backend (also included in the Makefile path)
cd backend
gofmt -l .
go vet ./...
MUSIC_REQUIRE_FIXTURE_SEED=1 go test ./...
go test -race ./...
```

Pass criteria: `gofmt -l` empty, vet clean, all packages `ok`, race suite exits 0. `make test` also requires `node fixtures/app/test/contract.mjs` to print `fixture contract ok` (it imports the party-guest and devices contract checks). **Observed caveat:** `TestHome20kBudget` flaked once under load (p95 40.7ms vs 30ms) and passed alone; treat as timing-sensitive, not a UI gate.

```sh
cd frontend
npm ci
npm run check          # svelte-kit sync + svelte-check; pass = 0 errors, 0 warnings
npm run build          # vite build + build-precache.mjs; pass = build/200.html + precache manifest
npm run test:unit      # node --test tests/*.unit.ts; all pass
```

**Targeted and browser suites**

```sh
cd frontend

# OIDC/login/settings regression set (observed: 34 passed)
npx playwright test tests/oidc.spec.ts tests/login-page.spec.ts tests/settings-layout.spec.ts --reporter=line

# Default fixture suite (Chromium, workers:1; fixture server 4310 + Vite 4174)
npm test
# or: npx playwright test --reporter=line

# Production-build preview PWA/offline + guest preview set
npm run test:preview
# build + preview 4175 + fixture 4310; matches downloads-offline + release-shell preview + party-guest.preview

# Release-shell offline/PWA gate only
npm run test:release

# Specialized suites ignored by the default config
npx playwright test -c playwright.credit.config.ts
npx playwright test -c playwright.formats.config.ts
npx playwright test -c playwright.wide.config.ts
```

Important config facts:

- `playwright.config.ts` **ignores** `downloads-offline.spec.ts`, `downloads-formats.spec.ts`, `artists-credit.spec.ts`, `wide-shelves.spec.ts`, and `party-guest.preview.spec.ts`; use `test:preview`, `test:credit`, and the explicit format/wide configs above for those.
- `test:preview`/`test:release` run against a production build, which is required for `import.meta.env.PROD` SW registration and embedded precache checks.
- **Observed full-suite baseline on 2026-12-17/18 at this tree:** 80 spec files / 636 tests: **584 passed, 33 skipped, 19 failed**. Fresh-state rerun of those 19 passed 8; the remaining 11 reproduced identically on clean baseline `9e97013` (compact-sidebar 1024px geometry/layout and Party tests). So full `npm test` is **not currently all-green**; gate on targeted suites + baseline-aware triage until those pre-existing tests are updated/fixed.
- Relevant pass assertions:
  - `tests/oidc.spec.ts`: provider button/visibility, callback error copy + focus, link/unlink/conflict states, admin load/retry/403 hiding, write-only secret submission/redaction.
  - `tests/login-page.spec.ts` / `settings-layout.spec.ts`: no horizontal overflow at 320px, reserved error slot/button stability, 44px targets, Settings one/two-column and upper-menu/account-row behavior at 1024.
  - `release-shell.preview.downloads-offline.spec.ts`: no duplicate shell/player, bounded hydration recovery, cold-route CLS ≤ 0.05, precache includes `200.html` + built route nodes/assets, default icons/manifest only, `/api/*` absent from build and Cache Storage, cold offline navigation to unvisited Library routes renders route UI (not 500).
  - `downloads-offline.spec.ts` / `downloads.spec.ts`: cold offline relaunch plays downloaded album with local art/order, partial missing tracks are honest, checksum/range/resume/retry and account isolation.
  - `app-icons.unit.ts`: every palette contrast ≥3:1, Mono neutral, 8 manifests match palette tokens/Buzz name, icon dimensions/geometry/Apple touch contrast and tinted/clear deltas, maskable safe circle, boot/logo drift.
- Katachi static gate (read-only check): `node /home/dev/Katachi/scripts/check-pwa.mjs --root /home/dev/Buzz --tier full` — useful as a tripwire, but **not run in this research-only pass** and incomplete for Buzz (see below).

## 6. Conflicts or gaps in Katachi v0.1 relative to Buzz

1. **Dialog rule contradiction:** `house-rules.md` says “Custom accessible dialogs/sheets/menus/popovers,” while `references/stacks/sveltekit.md` allows “native `<dialog>`/popover or a focus-managed Svelte component,” and Buzz uses native `<dialog>` in five production components (seed profile correctly mentions native `<dialog>`). Clarify house rules to permit native `<dialog>` when labelled, Escape-closable, focus-managed/restored, and tested.

2. **Blanket no-native-`<select>`/`confirm` conflicts with live Buzz:** `.select-pill` native `<select>` and destructive `window.confirm` are deliberate, tested behaviors; seed profile doesn’t mention them. Add a profile exception or narrow the house rule (e.g., no `alert()`, no unstyled native select, prefer inline confirm for auth/account actions). Mention `OidcLinkSetting`’s inline confirmation as the preferred pattern.

3. **Gradient/token rule needs exceptions:** “No gradients” and “never hard-code palette values” conflict with Buzz’s cover-tone Now Playing gradient, progress fills, mask fades, and the CSP-hashed inline boot-palette mirror in `app.html`. Profile should explicitly allow cover-derived backdrop, meter fills, fade masks, and pre-paint boot mirror while banning decorative gradient panels/glass and requiring drift tests for mirrored values. `offline.html` with hard-coded colors is a real gap to either tokenize or document as an emergency exception.

4. **Motion rule vs sidebar collapse:** house rule says never animate width/height/padding; Buzz intentionally animates sidebar `width` and main `margin-left` 180ms on user collapse (disabled under reduced motion and first load). Add a sidebar-layout exception to the profile/house rules.

5. **Logout/offline rule vs Buzz:** `pwa.md` and `house-rules.md` say offline downloads/records must be cleared on sign-out; Buzz deliberately keeps downloaded audio/manifests/art namespaced per account across sign-out/account switch (tested in `downloads.spec.ts`; user can remove them explicitly in Settings). Either update Katachi’s Tier 2 contract to allow owner-scoped retained downloads with strict account isolation, or make it an explicit Buzz profile deviation requiring a product decision.

6. **Palette manifest icon wording:** `pwa.md` says keep manifest icons identical and only theme/background/identity differ; Buzz swaps palette-specific icon `src` paths per manifest (same sizes/purpose/geometry, tested). Clarify the rule accordingly.

7. **SvelteKit stack note has incorrect/overbroad facts:** `$lib` → `#lib`; “sensitive data in localStorage/IndexedDB except downloads” → Buzz uses owner-scoped IndexedDB catalog/art caches and localStorage preferences/likes outbox (no tokens/credentials); Settings update control is in the **App** card, not About; note Buzz’s `adapter-static` embedded Go build + `build-precache.mjs` + CSP-hashed inline boot script, which differ from Reader’s `$service-worker` setup.

8. **PWA static checker misses Buzz structure:** `check-pwa.mjs` only checks the default manifest and `HTML_CANDIDATES` misses `frontend/src/app.html`, so it misses the manifest link check and all eight palette manifests; it does not validate embedded precache content, dynamic icon/manifest swaps, or real browser offline/update behavior. Add `frontend/src/app.html` and multi-manifest support, and keep Buzz’s preview release tests as the authoritative PWA gate.

9. **Missing profile facts:** OIDC UI surfaces and recent commits are absent (`9d32fc1`); Radio, Party guest/transport, Downloads, Devices, and error-page states are under-described; compact 1024–1151 sidebar default is missing; actual 19 page routes/47 route files and no virtualization should replace “~32 route files / virtualized”; offline likes are queued, not read-only; download cap is hard-coded 2 GiB in code vs 8 GiB docs; per-palette manifests/icons are lazy-cached; `frontend/scripts/README.md` still describes removed iOS launch images; and several docs/tests still use “Music” where runtime uses “Buzz.” A formal `DESIGN.md` is still missing and would be a reasonable follow-up after reconciling these facts.