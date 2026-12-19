# Resolved decisions and profile exceptions

Decisions confirmed through session handoffs and owner instructions. App-specific details live in `references/apps/`; this log records conflicts resolved during merges so later edits don't silently flatten an app's identity.

## Scope, ownership and stacks

- Katachi composes with the installed Impeccable skill; Impeccable owns per-surface art direction/craft-floor, Katachi owns house rules, app identity, PWA architecture and evidence.
- SvelteKit 3 + Svelte 5 + TypeScript is the default for **new** apps only. Existing apps keep their stacks: Reader/Buzz SvelteKit, Speak vanilla Go-embed, Orva Vue/Vite/Tailwind, Cairn React 19/Vite/Tailwind/Radix embedded in Rust, firstfinger Hugo/Pagefind/Cloudflare Pages.
- Cross-repo work requires an explicit boundary; app sessions don't edit other repos or Homelab from a UI task.
- Provider-native UIs (Home Assistant, Immich) are not reskinned; configuration/deploy tasks stay with provider tooling. A Homelab portal replacement is a future idea only.
- Ask Lab UI/PWA is a future owned surface in Speak/new repo TBD; it is blocked on owner authentication plus a read/status API (only the POST relay exists today). Its v0.1 eval case is provisional; do not build UI from internal relay queues.
- Katachi stays local at `/home/dev/Katachi` with no remote/push. App production pushes/deploys require explicit owner approval (firstfinger `main` push triggers Cloudflare Pages; Reader production deployment was already completed separately). OpenViking shared publication needs explicit owner approval after validation.

## Tokens, themes and typography

- Live token CSS + rendered behavior + scoped theme tests override stale `DESIGN.md` or `.impeccable/design.json` prose. Known drift is recorded debt, not compliance, and should be reconciled in the same follow-up.
  - Orva: live `frontend/src/style.css` + `themeContrast.test.js` override stale `DESIGN.md` §2/§5; fonts are currently loaded from Google Fonts (not bundled) and control borders are below 3:1 — both recorded debt.
  - Cairn: live `web/src/globals.css` uses a **neutral** `--ring` and live muted/input values, overriding stale “Focus Blue”/muted prose in `docs/design.md` and `.impeccable/design.json`.
- Both light and dark themes must be complete; explicit theme choice resolves pre-paint where provided. firstfinger is system-only (no toggle) and that is a valid profile contract; a future toggle must add selectors/persistence/pre-paint and CSP review.
- CSP decides pre-paint implementation: Cairn's `script-src 'self'` forbids inline theme scripts, so any pre-paint theme init must be an external same-origin script; its current post-mount `.dark` application is recorded debt. Profiles with inline pre-paint scripts (Buzz, Orva, firstfinger) require CSP/drift checks.
- Fonts must be bundled locally; no CDN runtime fonts. Orva's current Google Fonts link is explicitly debt, not an exception to copy.
- Fluid `clamp()` type is forbidden in profiles that specify a fixed scale (Cairn, firstfinger uses `clamp()` only as an intentional profile exception for titles/mobile labels).

## Controls, touch, pickers and confirmation

- Touch floor is **effective hit area** ≥44×44px on coarse pointers, not uniform 44px boxes. Visually compact controls may use a centered bounded target/pseudo-element with overlap tests (Orva 32/36/40px controls with ≤6px `::after` extension, real 44px stacked rows, label-target checkboxes). Inflating every control into heavy slabs is not required; profile-named exceptions (Buzz/Orva) stand.
- One picker interaction model per app. Orva uses `FilterSelect` (popover/drawer) only; `responsive.test.js` bans native `<select>` elsewhere. Native `<select>` (Buzz `.select-pill`) and native `<dialog>` are allowed only as profile-documented tested exceptions; never native `alert()`.
- Legacy `window.confirm` is allowed only as a profile-documented exception (Buzz download actions); prefer accessible custom dialogs/inline confirmation.
- High-gravity destructive actions use the app's confirmation ladder (Cairn `ConfirmDialog` → `TypedConfirmDialog` with exact-name gate, target-change reset, busy blocks dismissal, close after completion). Parameterized views key/reset state by route param and capture exact target identity.
- Cairn's `backdrop-blur` mobile shell header and existing resting shadows (Orva) are profile-specific functional/current exceptions, not a house-wide license for decorative glass/shadow.

## Storage, offline and PWA tiers

- PWA tiers: Reader/Buzz remain full-offline (Tier 2) with explicit owner-scoped downloads/queued sync; Speak, Orva, Cairn are Tier-1 shell targets (no data caching); firstfinger currently has only a partial manifest/icons and no service worker, so its Tier-1 shell is a separately owner-approved target, not current capability.
- Never cache `/api/*`, authenticated HTML, credentials, object previews/streams, share/SSO/OIDC callbacks or private responses in Cache Storage. Tier-1 console offline states must not pretend the user is authenticated.
- Do not silently rename/wipe existing storage keys: Speak `asr-*` and Buzz legacy `music-theme` must keep backward reads.
- Buzz retains downloads/offline audio account-namespaced across sign-out/account switch as a documented exception (inaccessible to other accounts, removable in Settings); default logout clears offline stores.
- Embedded apps must respect served bases: Orva under `/web/` (Go embed, verify production binary), Cairn `base: "./"`/hash routing/`rust_embed` (unknown paths 404, no history SPA fallback; files must exist in `web/dist` and pass the embed test). firstfinger stays on Cloudflare Pages/Pages Functions; `_routes.json` covers `/artifact/media`, `_redirects` stays edge-handled.
- Offline fallback may be a cached public shell/static asset where no offline route exists (Cairn); don't assume `/offline` exists everywhere.

## Verification and release

- Screenshots and browser runs use synthetic fixtures; live/production verification is owner-only, protected/ignored, never shared or committed. Browser harnesses that log in/mutate (Orva, Cairn e2e) run only against disposable scratch instances.
- App suites are recorded with their real limits: Orva runner lacks 320/1024/1440/200-zoom/System pre-paint; Cairn e2e is default/light at 1440×1000/390×844 with no PWA/offline/dark/zoom coverage; firstfinger has static checks plus manual Playwright, no unit/Playwright suite; Speak `Makefile VERSION` is stale; Buzz has pre-existing test failures documented in its profile.
- `check-pwa.mjs` is a static tripwire, not proof of installability/offline behavior; pair it with production embedded-binary smoke and browser tests once a PWA exists.
- Release gate requires static gates plus repeated capability/trigger evaluations and human visual review per `docs/EVALUATION.md`; partial evidence is reported as pending, never as a passed release gate.
