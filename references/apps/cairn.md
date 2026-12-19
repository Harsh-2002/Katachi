---
app: cairn
name: Cairn Console
status: reviewed (Cairn session, 2026-12-20; main@f961e6e / PR #256)
workspace: Cairn
stack: React 19.3.1 / TypeScript 6 strict / Vite 8 (base "./") / React Router 8 createHashRouter / Tailwind v4 @theme inline / unified radix-ui 1.8 / Rust rust_embed
pwa_tier: shell target (no PWA yet)
sources:
  - Cairn/docs/design.md
  - Cairn/AGENTS.md
  - Cairn/web/AGENTS.md
  - Cairn/crates/cairn-web/AGENTS.md
  - Cairn/web/src/globals.css
  - Cairn/web/src/components/
  - Cairn/web/src/components/primitives/
  - Cairn/web/src/views/
  - Cairn/web/src/routes.tsx
  - Cairn/web/src/providers/theme-provider.tsx
  - Cairn/web/src/components/permission-builder.tsx
  - Cairn/web/src/components/confirm-dialog.tsx
  - Cairn/web/src/components/typed-confirm-dialog.tsx
  - Cairn/crates/cairn-server/src/adapter.rs
  - Cairn/crates/cairn-web/src/lib.rs
  - Cairn/web/scripts/console-e2e.mjs
  - contributions/cairn.md
---

# Cairn Console profile

"**The Plain-Spoken Utility**": admin console for a self-hosted S3-compatible object store. **Operate** mode, neutral Vercel/Geist restraint, clear operator language. Trustworthy and calm, not consumer-cute or MinIO-dense. Reviewed with the Cairn session on 2026-12-20 (`contributions/cairn.md`).

## Scope and live source-of-truth warning

- Owns the `Cairn` repo's **web console source in `web/`** only; `crates/cairn-web` embeds `web/dist` via `rust_embed`, and `crates/cairn-server` serves the console listener (`CAIRN_CONSOLE_ADDR`, default `:7374`) at `/` plus concrete embedded asset paths. The S3 data plane is a separate origin/listener; console is presentation over `/api/v1`. A web build is required before Rust binary/tests (the checked-in fallback fails the embed test). Root credentials are bootstrapped by the Rust CLI.
- **Live CSS wins over stale prose/sidecar:** `web/src/globals.css` is authoritative. `docs/design.md` and the stale design sidecar (generated 2026-08-09) still claim “Focus Blue” and stale muted values (`0.51` / 5.7:1) while live CSS uses a **neutral focus ring** (`--ring: oklch(0.45 0 0)` light / `oklch(0.65 0 0)` dark; consumed by one global `:focus-visible` 2px ring/offset) and live muted `0.45` / `0.74` (~7:1 AAA). Blue is **links only** (`--link oklch(0.5 0.2 255)` light / `0.68 0.15 252` dark). Dark `--input` was raised to `0.5` for ≥3:1 component contrast in commit `1d4cb0f` while `--border` stays `0.31`. Record this drift as debt to reconcile in docs/sidecar; never author new UI from stale prose.
- **Stack facts:** React `19.3.1`, React Router `8.5.1` using `createHashRouter`, TypeScript `6.0.3` strict (`tsc -b`; `noUnusedLocals`/`noUnusedParameters`), Vite `8.3.8` with **`base: "./"`** (load-bearing for arbitrary-origin embedding and `cairn-web`'s `index_referenced_bundles_are_embedded` test), Tailwind `4.3.5` via `@tailwindcss/vite` + `@theme inline`, unified `radix-ui` `1.8.1`, `lucide-react`, `recharts`, `sonner`, CVA/tailwind-merge/clsx, `@fontsource/geist-sans` + `geist-mono` `5.3.0`. Node engine `>=26.13.0`. No runtime CDN.

## Identity, tokens and typography

- Pure-neutral surfaces + hairline borders; depth from 1px borders, not stacked shadows. Cards use `shadow-none`; shadows are reserved for floating layers (dialog/popover/dropdown/sheet/command palette, skip link). Neutral primary (near-black on white light; downward-inverted in dark). Semantic `success`/`warning`/`destructive`, `chart-1..5`, `sidebar-*`; `--radius: 0.5rem` mapping 4/6/8/12px. No decorative gradients/glass/gradient text/hero metrics/emoji console/mascots/bouncy motion/colored stripes >1px/nested cards.
- Typography: Geist Sans 400/500/600 + Geist Mono 400, self-hosted via `@fontsource`; global `font-feature-settings: "tnum"`. Fixed scale intended 12/13-mono/14/16/20/24, **no fluid `clamp()` type**. Live exceptions to know: Overview compression metric uses `text-3xl` (30px), login `h1` `text-lg`, wordmark `text-[15px]`, kbd hint `text-[11px]`; `clamp()` only as Tags layout geometry. Record Overview 30px as drift, not a new ceiling.
- **Theme behavior:** `ThemeProvider` supports `light|dark|system`, stores only the choice in `localStorage['cairn.theme']`, removes the key for system, toggles `.dark` on `<html>` and sets `colorScheme`. It applies the class in `useEffect` **after mount**; `index.html` has `<meta name="color-scheme" content="light dark">` but no pre-paint script, so the house pre-paint rule is not met today. CSP `script-src 'self'` forbids inline scripts: any future pre-paint init must be a tiny external same-origin script referenced before the module bundle, with static media-aware `theme-color` metas updated at runtime; test against CSP in the served binary.

## Screens and routes

16 user-facing screens across 18 view files (`bucket-detail.tsx` is a redirect layout; `metrics-route.tsx` lazy/Suspense-wraps `metrics.tsx`). All routes are lazy.

- Standalone `/login` (`views/login.tsx`). `/` and `*` redirect to `/overview`; `/buckets/:name` redirects to `/browser`.
- Protected AppShell: `/overview`, `/metrics`, `/buckets`, `/buckets/:name/browser`, `/buckets/:name/uploads`, `/buckets/:name/settings`, `/users`, `/users/:id`, `/credentials`, `/tags`, `/activity`, `/replication`, `/imports`, `/system/network`, `/system/authentication`.
- Sidebar groups: Insights (Overview, Metrics, Activity), Storage (Buckets with lazy accordion, Tags, Replication, Import), Access (Users, Credentials), System (Network & Access, Authentication). Command palette mirrors pages + bucket navigation, Create bucket and Sign out.
- No setup/first-run/admin-creation screen, no About/Settings route, no dedicated offline route. Do not imply a Settings page exists; choose profile-documented locations (sidebar footer/System card) for install/update UI.

## Component and interaction contracts

- Shared vocabulary lives in `components/`: `Page`/`PageHeader` (`page-header.tsx`), `Card`, `DataTable`/`SkeletonRows`, `StatCard`, `StatusBadge` (semantic tone dot + text), `TextLink`, `FieldError` (`role="alert"`), `EmptyState`, `ErrorAlert` (kept above retained content, optional retry), `RefreshButton`, `CopyField` (copy live region; `secret` reveal/mask), `JsonEditor` (mono textarea + polite validity), `ConfirmDialog`, `TypedConfirmDialog`, `InfoHint` (click/keyboard Popover), `UsageBar` (`role="progressbar"`), `BulkBar`, `PermissionBuilder`, `CommandPalette`, `ThemeToggle`, `RouteError` (`Page unavailable` boundary), `ObjectPreview`, plus `CorsCard`, `LifecycleCard`, `NotificationsCard`, `ObjectLockCard`, `ObjectTtlCard`, `ShareDialog`, `ManageSharesDialog`, `ObjectLockDialog`, `ObjectTagsDialog`, `CredentialsPanel`. Reuse before inventing variants.
- Vendored primitives in `components/primitives/` (25 files) wrap unified `radix-ui`: alert-dialog, alert, badge, breadcrumb, button, card, checkbox, collapsible, dialog, dropdown-menu, input, label, popover, progress, radio-group, select, separator, sheet, sidebar, skeleton, sonner, table, tabs, textarea, tooltip. `Button` variants: `default`, `destructive`, `outline`, `destructive-outline`, `secondary`, `ghost`, `link`; sizes default h-9, xs h-6, sm h-8, lg h-10, `icon` `size-11 sm:size-9`, `icon-xs` 24, `icon-sm` 32, `icon-lg` 40.
- **PermissionBuilder is the signature pattern:** Builder/Split/Code modes, presets + plain-language action groups, custom docs (`Condition`/`Sid`/extra keys) emitted verbatim and never widened; route-parameter views are keyed so target changes reset state (`99acf3a`, `b305d92`).
- **Destructive ladder:** Radix `AlertDialog` `ConfirmDialog` for named actions; `TypedConfirmDialog` for high-gravity bucket operations requiring exact resource name, Enter only when matched, gate reset on open/target change, busy disables dismissal, caller closes after completion. No `window.confirm`/native `alert()` in `web/src`. Route-parameter views (`BucketBrowser`, `MultipartUploads`, `UserDetail`) are keyed by param; pending confirmations capture exact target identity (`{bucket,key}`, `{bucket,prefix}`, `{bucket,version}`, `{bucket,upload}`, `{kind,userId}`) and stale upload completions are ignored (`mountedRef`/`seqRef`; pinned by `console-state-regression.mjs`).
- **Auth/OIDC UI:** login has calm local break-glass form + SSO as secondary full-width outline `<a href="/api/v1/session/oidc/login">` (full-page redirect, never XHR); status fetch failure silently hides SSO and never blocks local login; callback errors read fixed `oidc_error` through `Object.hasOwn` static mapping (unknown/prototype keys fall back to generic), raw query/provider text never rendered; Caps Lock status, show/hide secret `aria-pressed`, inline `FieldError`. `/system/authentication` (`views/authentication.tsx`, PR #256) uses `ErrorAlert`/retry, env-managed read-only alert (Save hidden, fields disabled, Test connection still usable), write-only secret status (`Secret saved`/`No secret saved`; blank preserves; non-empty sent only on save; never prefilled/returned), revision CAS + conflict `Load latest`, bounded Test summary (`role="status"` + `boundedText`), disable via `ConfirmDialog` confirming SSO sessions sign out and local recovery is unaffected, callback URL `CopyField`. Console auth uses only server httpOnly `cairn_session`; management calls `credentials: "same-origin"`, no bearer token in browser storage. 401 expiry toasts + stop live + best-effort DELETE session.
- **Responsive/table contract:** Tailwind defaults `sm` 640, `md` 768, `lg` 1024; `useIsMobile` 768. Desktop rail 16rem expanded / 3rem icon, cookie `sidebar_state`; mobile off-canvas Sheet (18rem, max `calc(100vw - 3rem)`) from sticky `h-14` top bar, no bottom tab bar. `DataTable` (`stacked=true` default, `minWidth=560` inline) converts real `<table>` below `md` into stacked cards, hides `thead`; **every metadata cell needs `data-label`**, but CSS `attr(data-label)` prefixes are only a visual cue and not a guaranteed accessible name — verify DOM/table semantics with VoiceOver/TalkBack/NVDA and prefer DOM labels if stacking weakens accessibility. Used by 8 views (`activity`, `bucket-browser`, `buckets`, `credentials`, `imports`, `multipart-uploads`, `replication`, `users`); `tags` follows the same convention in its custom table. `ObjectPreview` sizes inline dialog geometry against `100dvh`/`100vw`; CommandPalette capped `top-[12vh]`/`max-h-[60vh]`.
- **A11y/motion:** skip-to-content link, one visible `main` (`tabIndex=-1`), focus move + polite route announcement, per-route title, `aria-current="page"`, uniquely labelled nav groups, Radix focus trap/restore, icon-button labels, `FieldError`/`ErrorAlert`/copy/editor live statuses, `UsageBar` semantics, status text+icon, keyboard `InfoHint`, command palette combobox semantics, `aria-busy` on save/test/refresh, humanized `errorMessage` (never raw server strings), no secrets in UI. Motion uses one restrained ease-out vocabulary (150ms state / 200ms overlays / 240ms route entrance, children capped 175ms); `.animate-enter` defaults to final state; reduced-motion disables entrance/stagger/dialog/sheet/menu/popover/tooltip animations + smooth scroll. **Debt:** reduced-motion block misses some utilities (e.g. `animate-spin`, sidebar width); raw `text-amber-600 dark:text-amber-500` in object-lock card/dialog, raw `bg-black/50` command overlay, mobile shell header functional `backdrop-blur` exception, `Select` `text-sm` on mobile, some 32px `icon-sm` controls without 44px target, no `viewport-fit=cover`/safe-area insets. Don't claim full house compliance; fix drift via tokens or document exceptions.

## PWA status and Tier-1 target (not implemented)

- **Today:** no manifest, service worker/plugin, PNG/maskable icons (only `web/public/favicon.svg`), theme-color meta, viewport-fit, Apple touch icon, offline page/state, update UI, or centralized busy predicate. `web/dist` has only `assets/`, `favicon.svg`, `index.html`. `AuthProvider` probe/401/offline currently falls back to login/FieldError; offline consoles must not pretend authenticated.
- **Embed contract:** `web/vite.config.ts` `base: "./"`; `crates/cairn-web` `rust_embed` serves `/` + concrete assets; unknown paths 404, no SPA history fallback; hash routing (`createHashRouter`) means navigation requests target `/`. CSP from `adapter.rs` is `script-src 'self'` (no inline scripts), `style-src 'self' 'unsafe-inline'`, `form-action 'self'`, plus COOP/COEP `credentialless`/CORP/HSTS/nosniff/no-referrer. New manifest/SW/offline files must exist in `web/dist` and be served by concrete embedded asset route; verify served production binary MIME/headers/CSP and keep the embed test passing.
- **Safe Tier-1 model:** add `web/public/manifest.webmanifest` with name/short_name/description/`id`/`start_url:"./"`/`scope:"./"`/`display:"standalone"`, brand colors, `./`-relative icons 192/512 `any` + 512 maskable + Apple touch 180 derived from the monochrome rounded-square Cairn mark; link manifest/meta in `index.html`. Generate a build-versioned `sw.js` + precache manifest in `web/dist` (never dev registration/caching); cache `<cairn>-shell-<build>`, activate deletes only own old caches; precache hashed JS/CSS/fonts/icons/manifest + static offline fallback asset. Never cache or intercept `/api/*`, `/share/*`, `/events/*`, auth/session/OIDC login or callback navigations (SSO is a top-level full-page redirect), object previews/streams, cross-origin/range/non-GET; API/network failures stay inline via `ErrorAlert`/`FieldError`. Hash-router navigation is network-first → cached offline shell/fallback (public shell only; no private/auth content), while `/api`/`share`/`events` fail cleanly. Install waits; no auto-apply during upload/import polling/download/share mint/SSE/dialog save/dirty form/JSON edit; add one centralized busy predicate before any auto-apply and place manual “Reload for update” in sidebar footer or a System card (no Settings/About route), wired via `postMessage` + `controllerchange` only after user intent. Run `check-pwa --tier shell` only after these artifacts exist.

## Verification

```bash
cd web
npm ci
npm run lint          # eslint + browser-path-regression + node --test download-filename/policy/console-state/live-stream-race/markdown-bounds/oidc
npm run build         # tsc -b && vite build → web/dist/index.html referencing ./assets/...
npm audit --omit=dev --audit-level=moderate
npm audit --audit-level=high
# live browser smoke against a disposable Cairn node (synthetic fixtures only; never production)
CAIRN_E2E_CONSOLE_URL=http://127.0.0.1:7374 \
CAIRN_E2E_ACCESS_KEY=<scratch-admin-key> \
CAIRN_E2E_SECRET_KEY=<scratch-secret-key> \
CHROME_BIN=google-chrome \
npm run e2e           # scripts/console-e2e.mjs: all 15 route entries, 1440×1000 + 390×844, axe, overflow, console errors, upload/download/share isolation; default/light only
# optional mocked-API startup/performance suite (Chrome):
npm run test:performance
```

- `npm run build` must run before `cargo test -p cairn-web` or binary tests; `cairn-web`'s `index_referenced_bundles_are_embedded` requires real embedded JS/CSS assets. Rust gate when touched: `cargo fmt --all --check`, clippy default + all-features `-D warnings`, `cargo test --workspace`, `cargo test --workspace --doc`, `cargo test --workspace --all-features`, docs check; `cargo audit` where available. `npm run lint` does not typecheck.
- E2E baseline caveats: not part of lint/build; only default/light theme, 1440×1000 and 390×844, no 320px/tablet/dark/200% zoom/reduced-motion/WebKit/physical devices/PWA/update/offline coverage. Manual matrix after changes: 320/390/768/1024/1440, light+dark+system pre-paint, 200% zoom, keyboard/focus restore, 44px coarse targets, reduced motion; record residual debt above honestly. `check-pwa --tier shell` is a post-implementation gate only.

## Open follow-ups

Reconcile `docs/design.md` + the stale design sidecar with live focus/muted/input tokens; fix raw amber/overlay utilities and motion/touch/safe-area gaps if touching those surfaces; implement Tier-1 PWA with embedded-build verification and centralized busy predicate; revisit pre-paint theme script as external CSP-safe asset; add broader dark/mobile/320/zoom/reduced-motion coverage to e2e or manual QA.
