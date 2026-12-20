# PWA architecture and rules

Katachi treats PWA as a safety-critical layer: cache only public shell assets; never leak private data into Cache Storage. App profiles define the PWA tier and identity; stack recipes give implementation notes. Use with `pwa-mobile-native.md` (app-like mobile phone UX + desktop compatibility, install/launch/update UX), `offline-pwa.md` (Tier-2 offline data/downloads/outbox/sync/conflicts), `security-hardening.md` (HttpOnly session cookies, storage/CSRF/PWA security), `platforms.md` (iOS/Android install differences), `browsers.md` (Safari/Chrome support), `security.md` (service-worker/CSP/cache security) and `testing.md`. Run the checker as `node "$SKILL_DIR/scripts/check-pwa.mjs" ...` from the Katachi installed directory (or from this checkout).

## Tiers

| Tier | Apps | Contract |
| --- | --- | --- |
| **Full offline (Tier 2)** | Reader, Buzz | Installable shell + versioned shell cache + explicit owner-scoped offline downloads and offline reading/playback; queued progress/annotation writes sync idempotently when online; logout clears offline stores by default (profile-documented account-scoped retention exception: Buzz downloads/offline audio invisible to other accounts and removable in Settings). |
| **Shell offline (Tier 1)** | Speak/STT, Orva, Cairn; Lab/Ask Lab only if a UI is built | Installable shell + manifest/icons + shell precache + offline fallback page + clear offline states. No application/private data caching; all API/data requests network-only. Optional explicit draft save only if app requires it. |

Partial manifests are not a completed tier: firstfinger has only a basic manifest/icons and no service worker/offline page; its Tier-1 shell remains a separately owner-approved target.

Do not downgrade Tier 2 when touching Reader/Buzz; do not introduce document/data caching into Tier 1 apps.

## Manifest baseline

- Required fields: `name`, `short_name`, `description`, `id`, `start_url`, `scope`, `display: "standalone"` (or minimal-ui where justified), `background_color`, `theme_color`, icons.
- Icons: at least 192×192 and 512×512 PNG `purpose: "any"`, plus 512×512 maskable PNG; matching Apple touch icon/favicon; colors follow app identity (Reader/Buzz dark charcoal etc.). For apps with a non-root base path, use relative icon paths (e.g. Orva under `/web/`) so files resolve inside scope. For an arbitrary-root embedded hash-router app (Cairn `base: "./"`, `rust_embed`), use `./`-relative manifest/start/scope/icon URLs, emit manifest/SW/offline files into the embedded dist, and never assume a history SPA fallback or `/offline` route.
- Link manifest from HTML (`<link rel="manifest" ...>`); set `<meta name="theme-color">` and update it with active theme where supported.
- `viewport-fit=cover` for full-bleed mobile shell; safe-area padding in CSS (`env(safe-area-inset-*)` requires viewport-fit=cover to work in iOS standalone).
- Multi-palette manifests: when the app ships per-palette manifests (e.g. Buzz's eight), keep `id`, name, start/scope, display, icon sizes/purpose/geometry and shortcut structure identical; only theme/background and palette-specific icon `src` paths may differ. Validate every manifest, not just the default.
- Optional shortcuts only for real top-level destinations (e.g. Library, Notes); no fake shortcuts.

## Service worker rules

1. Cache name is versioned (`<app>-shell-<version>` or active cache pointer pattern); `activate` deletes only that app's old caches. Never delete unrelated caches.
2. `install` precaches the app shell and static/hashed assets; handle individual asset failure gracefully (fallback shell), never cache `/api/*`, auth/login/setup HTML, document originals/streams, or responses with auth/private data.
3. Navigation: network-first with offline fallback page (`/offline`, route equivalent, or cached public shell/static fallback asset for hash/embedded apps); static immutable assets: cache-first; APIs/data: always network, never cached by SW. Bypass full-page auth/SSO/OIDC callbacks, share links, live event streams and embedded function paths before any navigation fallback; never intercept `/api/*`.
4. Updates: install waits; `skipWaiting` only via explicit user action or after idle/hidden safety check with no active upload/download/recording/playback/annotation/dirty form; no automatic mid-work reload. Expose inline “Reload for update” in Settings/About.
5. Do not cache third-party/cross-origin requests; guard `event.request.method === 'GET'`, URL origin/scope and path. Ignore range/partial requests or stream responses safely; document offline model.
6. Logging/errors are non-sensitive; service worker checksum/version comes from build, not hard-coded user data.
7. Dev vs production: avoid SW registration/caching in dev unless needed; test production build; stale caches must never mask new code after release.
8. CSP decides theme init: inline pre-paint scripts are forbidden under `script-src 'self'` (e.g. Cairn); use an external same-origin script or record post-mount theme application as debt. SW registration/script must be self-origin and allowed by CSP; `style-src 'unsafe-inline'` does not permit inline scripts.

## Offline datasets (Tier 2)

For comprehensive Tier-2 architecture (storage layers, explicit downloads, IndexedDB schema/migrations, outbox/idempotency/conflicts, sync UX, quota/eviction/logout, testing), see `offline-pwa.md`. Session tokens stay in HttpOnly/Secure/SameSite cookies, never localStorage/IndexedDB (`security-hardening.md`).

- Downloads are explicit user actions (`Keep offline` / download button), not ambient background scraping.
- Store bytes + metadata + checksum + source version in IndexedDB per authenticated owner; verify size/SHA-256; atomic commit after download; show progress/errors inline.
- Offline annotations/progress: owner/document-scoped outbox with timestamps/idempotent server updates; deletion tombstones; sync retries; never overwrite newer server state silently.
- Clearing/removing/sign-out clears offline records and metadata by default. Profile-documented exception: Buzz retains downloads/offline audio namespaced per account across sign-out/account switch (inaccessible to other accounts, removable in Settings) while purging catalog/art caches. Never share/download cache keys across accounts.
- Offline likes/progress writes may be optimistic/queued (idempotent, last-write conflict policy stated); server remains authoritative. Do not call all offline mutations read-only when a profile implements an outbox.
- Aim assisted/static okay; if pwa scope/base path exists (e.g. Orva `/web/` embedded in Go), manifest id/start/scope/relative icons must live under that base; missing PWA files must not be swallowed by SPA fallback returning HTML 200. Verify embedded production binary, MIME types, headers and SW scope, not Vite dev.
- Static manifest `theme_color`/`background_color` are a fixed default; document if runtime `<meta name="theme-color">` swaps day/night. Our generated SW must change with every build (version/hash in script) so browser update detection never sees byte-identical worker code.
- Tier-1 shell caching: precache public static assets/offline fallback; do not cache auth/login/setup/route-specific HTML. If the generic SPA `index.html` is precached as app shell, it must contain no private/auth content and the app must provide explicit offline states; otherwise leave route HTML network-only with offline fallback.
- Offline page lists available downloaded items with remove/read actions, explains when nothing is available; no leaked owner data when signed out; avoid hard-coded fallback colors (tokenize or document emergency fallback).
- Note limits honestly: browser storage eviction, iOS standalone behavior and background audio cannot be certified from desktop emulation.

## Update UX

- First install: do not treat existing active worker as an update.
- Provide inline update ready indicator/button in the profile's documented location (Reader Settings/About; Buzz Settings → App; Cairn sidebar footer or System card where no Settings route exists) and `postMessage({type:'SKIP_WAITING'})`, then reload only after controllerchange/user intent. Minimal/static apps with no Settings/About route should use a persistent inline update banner/footer action (see the starter's `#update-banner` pattern) instead of omitting the update UI.
- Auto-apply only if hidden/idle and a **complete centralized busy predicate** says no active work. Current examples: Reader no upload/export/annotation/offline work; Buzz no audio/radio/download job/Party room; Speak no recording/paused/uploading/transcribing/queued/finalizing; future Ask Lab pending/unsent form state counts as busy. Never reload during an upload/offline download/annotation save/recording/transcription/dirty form.
- A blocked/unfinished job can hold updates; keep a manual “Reload for update” path in Settings/About (location per profile: Reader Settings/About, Buzz Settings → App).

## Stack pointers

- SvelteKit: `references/stacks/sveltekit.md` — Reader's `$service-worker` build assets + `PwaManager`; Buzz's `build-precache` embedded manifest + `static/sw.js`.
- Go embedded vanilla: `references/stacks/vanilla-go-embed.md` — generate versioned shell manifest at build time; keep static handlers and Go embed in sync.
- Vue/Vite: `references/stacks/vue-tailwind.md` — generate precache manifest at Vite build; no dev caching.
- React/Vite: `references/stacks/react-tailwind.md` — same, verify CSP/embedded Rust asset serving and no API caching.

## Static gate and browser validation

Run `node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app> --tier <full|shell>` and follow `references/verification.md`:

- Manifest JSON valid, required icons exist (if icons path checked), scope/start correct.
- Service worker exists, no `/api/`/private cache patterns, cleanup present, update-safe registration.
- Production build served; Chromium/WebKit check: SW registers, `GET /` works offline fallback, API requests fail cleanly online-only, no console/SW errors, private responses not in Cache Storage, update flow doesn't interrupt busy state.
- Installability/Javascript offline tests are proxies only; physical iPhone/Android checks are separate and must be stated as untested when not performed.
