## 1. Scope and corrections

**Scope.** Read-only review of Orva `main` at `548352b2` (`v2026.12.18`, clean), including the OIDC UI work in `d1954ef5` and dependency merges `fe4a8733` / `ab8a30b0`. Reviewed `DESIGN.md`, `PRODUCT.md`, `frontend/src/style.css`, `frontend/src/composables/useTheme.js`, `frontend/index.html`, `frontend/vite.config.js`, `frontend/package.json`, `frontend/AGENTS.md`, shared components and views, `frontend/test/*.test.js`, `test/browser/`, `backend/internal/server/ui.go`, and `docs/TESTING.md`. No Orva or Katachi files were changed; no builds, tests, or mutating commands were run.

**Corrections to the current seed profile and Vue recipe:**

- **Fonts are not bundled locally.** `frontend/index.html` loads Inter (300–600) and JetBrains Mono (400/500) from Google Fonts via preconnect plus a stylesheet link; `DESIGN.md` §3 documents this. `frontend/package.json` has no local font package. This conflicts with the Katachi local-font rule. The seed `apps/orva.md` claim “bundled locally” is false.
- **There is no native `<select>` pattern.** `frontend/src/components/common/FilterSelect.vue` is the only picker, built on `Popover` (teleported menu on desktop, `Drawer` bottom sheet below `sm`, type-ahead above eight options). `responsive.test.js` explicitly bans `<select>` in every view/component except `FilterSelect.vue`. The stale CSS `select` rules remain in `style.css`, but views do not use them.
- **Browser suites are at repo-root `test/browser/`, not `frontend/test/browser/`.** They use `playwright-core` and a live Orva instance, are not part of `npm test`, default to both themes, and obtain/onboard a harness session, so they must run against a disposable instance, never production. Core viewports are 375×812 coarse, 768×1024 coarse, and 1280×800 fine; `--full` adds 390×844, 430×932, 820×1180, and 1920×1080.
- **Touch targets are effective hit areas, not uniform 44px boxes.** Under `pointer: coarse`, compact controls keep real heights of 32px (`xs`), 36px (`sm`), 40px (`md`/`iconbtn`) and buy a centered 44px `::after` target with at most 6px outward extension; stacked rows use real `min-height: 44px` (`touch-expand-row`), never an extending pseudo-element. Checkboxes/radios are 20×20 and get their target from a wrapping label. `touchTargets.test.js` asserts geometry and overlap bounds. `DESIGN.md` §2c/§6 is internally inconsistent here: its “Don’t size under 44px by growing real box” wording predates the current implementation, and `frontend/AGENTS.md` plus `style.css` are the accurate explanation.
- **PWA status:** no manifest, manifest link, service worker, registration, precache build plugin, PNG/maskable icons, Apple touch icon, or offline page exists. `index.html` already has a pre-paint theme script and two media-scoped `theme-color` metas (`#F8F7F4` light, `#0E0D09` dark), which `useTheme()` replaces with a single unscoped tag on explicit preference. The viewport meta lacks `viewport-fit=cover`, and the only icon is `frontend/public/favicon.svg`, which hardcodes `#7C3AED` rather than the live `--color-primary` `#553F83`.
- **Live code/tests override several stale `DESIGN.md` statements.** §2 still describes the retired cool graphite palette and old neutrals; frontmatter still lists stale secondary colors (`#282E36`/`#353D47`) versus live `#322D24`/`#423B30`. It also says dialog focus traps are not implemented, while `Modal`, `ConfirmDialog`, `Drawer`, and `CommandPalette` all use `useFocusTrap` with `inert` on `#app`. `Input.vue` now uses `h-10`, mobile `text-base`, and coarse-pointer 16px sizing. For status, `StatusBadge.vue` (icon + word + semantic `-fg`/`-ring`) is widely used for operational status, while `Badge.vue` handles tinted metadata pills; the seed’s single “status through Badge.vue” statement is too broad.
- **View inventory is 33 `.vue` views, but not every file is an active route.** Router truth is `frontend/src/router.js`. Recent UI work adds the OIDC settings card (`frontend/src/components/settings/OIDCSettingsCard.vue`) and Login SSO flow/error states (`frontend/src/views/Login.vue`, `frontend/src/utils/authRedirect.js`), with component tests for write-only secret handling, draft reload/CAS conflict, loading/disabled states, and redirect safety.

## 2. Additions and corrections to `references/apps/orva.md`

**Frontmatter**

- Change `status` to reviewed state, e.g. `reviewed (2026-12-20, main@548352b2)`.
- Keep `pwa_tier: shell target`, but clarify `no PWA artifacts implemented yet`.
- Add sources: `Orva/frontend/AGENTS.md`, `Orva/frontend/index.html`, `Orva/frontend/vite.config.js`, `Orva/test/browser/AGENTS.md`, `Orva/docs/TESTING.md`, `Orva/backend/internal/server/ui.go`.

**Identity edits**

- Replace the bundled-font claim with: “Fonts are Inter (300–600) and JetBrains Mono (400/500), **currently loaded from Google Fonts via `<link>` in `index.html`**, not self-hosted. Katachi requires local bundling; remediation is an open item.” Include `@font-face`/fontsource as the intended direction if implemented later.
- Add: “Live token source is `frontend/src/style.css` plus `frontend/test/themeContrast.test.js`; `DESIGN.md` has stale prose/values in §2 and §5 and must not override rendered tokens.”
- Expand identity with live contract details:
  - Night `@theme`: background `#0E0D09`, surface `#1B1712`, hover `#2B261F`, border `#3F392E`, foreground `#F7F6F3`, muted `#B9B2A8`, secondary `#322D24`/hover `#423B30`, primary `#553F83`/hover `#684D9E`, link `#8b7bd8`.
  - Day overrides: paper `#F8F7F4`, surface `#EFEDE8`, hover `#E2DED6`, border `#B9B6AF`, foreground `#191713`, muted `#5D5B57`, link `#684D9E`, with status/source/runtime foregrounds re-authored for AA rather than inverted.
  - Distinguish canvas foreground (`foreground-strong` flips) from text on saturated fills (`primary-foreground`, `status-foreground`) and filled danger (`danger-solid #c62828`, not `danger #ef4444`). Never fade muted tokens or placeholders with alpha; both source bans exist in `responsive.test.js`.
  - Actual resting shadows exist on buttons/cards/floating bars despite the flat-by-default prose; record the current shadow-vs-flat discrepancy as an open cleanup decision rather than claiming “no shadows.”
- Add theme-color behavior: pre-paint inline script sets concrete `data-theme` (`day`/`night`) and `data-theme-pref` (`system`/`day`/`night`); `useTheme()` owns `localStorage['orva:theme']`, live OS changes, and swapping the two media-scoped theme-color metas to one unscoped tag on explicit choice. Root is `font-size: 95%`, so reason in computed pixels. The code editor and diff remain dark in both themes.

**Control ladder and responsive contract edits**

- Replace “native `<select>` styled/controlled” with **`FilterSelect` only**: Popover on desktop, bottom-sheet Drawer below `sm`, type-ahead when options exceed eight; no native selects; `SegmentedControl` is a keyboard radiogroup with roving tabindex.
- Replace vague touch-floor wording with the bounded-hit-area model above, including real box sizes, 44px effective target via centered `::after`, max 6px extension, real 44px stacked rows, wrapped-label targets for 20×20 checkboxes/radios, and inline controls exempt only where documented. Named exceptions: the Firewall switch track and DNS-chip remove “x” reach a real 44px target through geometry/bounded extension; `KVStore.vue` inline “Load more” is the inline-prose exemption.
- Keep breakpoints `sm` 640, `md` 768, `lg` 1024; note `xl` is used for extra table columns and Dashboard grid, never `2xl`. Keep `dvh`-only rule, `overflow-x: hidden` wrapper contract, `.scrollable`/.swipe-x` overscroll handling, and dual mobile-card/desktop-table branches with action parity. Add `rowNav.js` whole-row click behavior alongside real focusable links/buttons.
- Note heading exceptions: most list/detail pages use the standard `text-xl` H1, while Login/NotFound/Docs use intentional display/custom headings and Editor/AI use visually hidden semantic H1s. Do not claim every view shares one literal heading class.
- Add `measure`/`measure-long` copy convention and the no-em-dash source ban.

**Surfaces additions**

- List active routed views plus the staged/legacy view files from `frontend/src/views/` without implying all are routed.
- Add Settings sections: Build info, Appearance (System/Day/Night radiogroup), AI assistant, Storage, SSO (`OIDCSettingsCard`), account/sessions/connected apps.
- Add Login OIDC: SSO link shown when enabled, password fallback separator, preserved safe redirect, and mapped `oidc_error` alert.
- Record OIDC card pattern: stored secret is write-only and never rendered; explicit hints/states (“A client secret is stored”/“No client secret is stored yet”), inline `role="alert"`/`role="status"`, disabled actions during save/test, revision-conflict reload, callback URL copy.

**PWA target replacement**

Replace with: “No manifest, service worker, icons, offline page, or `viewport-fit=cover` exists yet. Existing theme-color metas and pre-paint theme resolution are reusable. Target Tier 1 shell-only: installable `/web/`-scoped manifest/icons, Vite-build versioned precache, dedicated offline page, network-only API/auth, no offline data/actions/control queue. Verify the served Go-embedded binary, not Vite dev or a stale `ui_dist`.”

**Verification replacement**

- Add exact commands from section 5 below (`npm test`, `npm run lint`, `npm run build`, `npm audit`, `make embed`, `go test`/`go vet`, root `test/browser/run.mjs`, Katachi `check-pwa.mjs` after PWA work).
- Point to `test/browser/AGENTS.md`, not a nonexistent `frontend/test/browser/`.
- State manual gaps in the automated suite: 320×568, 1024×768, 1440×900, 200% text zoom, System-preference pre-paint/live OS switch, reduced motion, placeholder/non-text contrast, and physical device checks.
- Record the known `docs/TESTING.md` baseline: control borders are 1.70:1 night / 1.89:1 day, below WCAG 1.4.11 3:1; the browser contrast walk does not measure non-text contrast. Do not claim full Katachi contrast compliance while this remains.

**Session contributions to merge**

Replace resolved questions with current open items: localize fonts, fix `DESIGN.md` drift, implement Tier-1 PWA, and decide/fix control-border contrast baseline.

## 3. Shared lessons for Katachi

1. **Effective target size is not box height.** Separate desktop density from coarse-pointer hit area with bounded, centered hit extensions and real-height stacked rows; test the geometry and non-overlap arithmetic. Inflating every control to 44px created slabs, while unbounded pseudo-elements overlapped neighbours. Require wrapping labels for replaced controls such as checkboxes, and document bounded inline exceptions.
2. **One interaction model for pickers.** Mixing native `<select>` OS wheels with custom sheets creates two behaviours for one job. Adopt one app-wide picker with keyboard/menu semantics, mobile sheet mode, and type-ahead, and enforce the ban at source so a native control cannot creep back. A stack recipe must never recommend both patterns for the same app.
3. **Theme parity belongs in scoped source tests, not prose.** Parse night and day token blocks separately, require paired values or an explicit reasoned shared list, and test solid-fill labels separately from canvas text. Ban faded muted tokens (including placeholder classes) and theme-specific literals such as `text-white`/`ring-white` at source. This catches vacuous tests and drift that rendered contrast walks miss.
4. **Geometry claims need a real browser and a shipped artifact.** A 95% root changes nominal sizes, and `overflow-x: hidden` hides clipping. Browser suites must measure computed boxes, effective target union, console errors, accessibility/contrast, and flows against the built embedded binary, in both themes. Source tests are essential but cannot prove fit or geometry.
5. **Embedded SPAs need base-path and fallback-aware PWA verification.** A Go SPA fallback can return `200 index.html` for a missing `/web/sw.js`, manifest, or icon, so registration fails misleadingly; verify the production binary, MIME types, SW scope `/web/`, cache headers, and real files under `ui_dist`. Generate SW version/hash and precache lists from the build so byte-identical SW scripts do not mask new releases.
6. **Treat stale design docs as a defect with an explicit live-source order.** Code/tokens/tests/current rendered behavior win over outdated prose; update `DESIGN.md` and the profile in the same follow-up commit. Also separate static manifest colors from dynamic runtime `<meta name="theme-color">` behavior, documenting the chosen default.

## 4. PWA status and Tier-1 shell model

**Current status (`548352b2`)**

- No PWA installation layer exists: no manifest, service-worker registration, `vite-plugin-pwa`/Workbox, PNG icons, maskable icon, Apple touch icon, or offline page. `frontend/public/` contains only API/docs markdown and `favicon.svg`.
- `index.html` already resolves theme pre-paint and publishes an initial media-scoped `theme-color` pair; `useTheme()` keeps browser chrome in step. `viewport` meta has no `viewport-fit=cover`, so `env(safe-area-inset-*)` utilities used by the shell/drawers cannot be relied on in installed iOS standalone mode.
- `vite.config.js` uses `base: '/web/'`; `make embed` copies `frontend/dist` to `backend/internal/server/ui_dist`, embedded via `//go:embed all:ui_dist`. `uiHandler` serves `/web/assets/...`, existing files under `/web/...`, and otherwise returns the SPA `index.html` with status 200. Missing non-asset PWA files would therefore be swallowed as HTML.
- No PWA-related CSP is set by the dashboard server; Google Fonts remains a cross-origin dependency until fonts are localized.

**Proposed Tier-1 shell model**

- **Manifest and identity:** add `frontend/public/manifest.webmanifest` served at `/web/manifest.webmanifest`; fields: `name`, `short_name`, product description, stable `id`/`start_url`/`scope` all under `/web/` (`"/web/"`), `display: "standalone"`, background/theme color default matching night `#0E0D09` (document that runtime `<meta name="theme-color">` still swaps day/night), and icons: 192×192 PNG any, 512×512 PNG any, 512×512 PNG maskable, plus 180×180 Apple touch icon and favicon. Use relative manifest icon paths so they resolve under `/web/` and stay checkable. Derive icons from the actual Orva `f(x)` mark in brand primary `#553F83`/white with verified maskable padding, not the hardcoded `#7C3AED` favicon.
- **HTML shell:** link manifest and Apple icon; add `viewport-fit=cover`; retain pre-paint theme script and dynamic theme-color behavior. Serve `/web/offline.html` as a static, token-consistent fallback with neutral copy and retry link; no credentials, user data, or API content.
- **Build/versioning:** generate a build-id/hash-versioned precache manifest at Vite build time (Rollup outputs: hashed `/web/assets/*`, manifest, icons, offline page). Emit `/web/sw.js` with build-derived version so every build changes the SW script. Do not register or cache in dev. Register only in production with scope `/web/`.
- **Worker policy:** versioned cache `orva-shell-<build>`; activate deletes only old `orva-shell-*` caches. Precache public shell/static assets only. Guard GET, same-origin, `/web/` scope; bypass `/api/*`, `/api/v1/auth/*`, `/auth/*`, cross-origin requests, range/partial requests, and auth/login/setup responses. Hashed static assets cache-first; navigations network-first with `/web/offline.html` fallback; all API/data requests network-only. Leave route HTML uncached initially because Orva has no app-wide offline state and serves the same HTML for `/login` and `/onboarding`; if the generic public `index.html` is later precached as app shell, add explicit offline states and never cache route-specific auth HTML.
- **Updates:** install waits; never auto-reload during dirty Editor state, streaming AI, deployments/uploads, active jobs, or other unsaved work. Expose an inline “Reload for update” Affordance in Settings (near Build info/Appearance); post `SKIP_WAITING` only on explicit user action or a centralized hidden+idle busy predicate, then reload on user intent after `controllerchange`. First install is not an update.
- **Go serving/embed checks:** ensure `manifest.webmanifest`, `sw.js`, icons, and `offline.html` are copied into `ui_dist` by `make embed`, return correct MIME types (verify manifest is not HTML/octet-stream), and avoid SPA fallback for missing PWA paths. Set revalidation (`no-cache`) for SW/manifest/offline while allowing immutable caching for hashed assets. SW registration must report scope `/web/`; test against a freshly embedded binary.

## 5. Exact verification commands and pass criteria

**Katachi package contribution (when applying profile edits):**

```bash
cd /home/dev/Katachi
node scripts/validate-skill.mjs
```

**Orva source gates:**

```bash
cd /home/dev/Orva/frontend
npm ci
npm audit --audit-level=moderate
npm test          # node --test test/*.test.js && vitest run test/components/**/*.test.js
npm run lint      # eslint .
npm run build     # vite build
```

```bash
cd /home/dev/Orva
make embed        # rebuild UI into backend/internal/server/ui_dist; required after UI changes
make lint         # go vet ./...
make test         # go test -count=1 ./...
# Alternatively/for binary: make build-all
```

`make lint`/`make test` alone do not refresh an existing `ui_dist`; always run `make embed` or `make build-all` after frontend changes before testing the served binary.

**Orva browser verification (disposable instance only):**

```bash
cd /home/dev/Orva/test/browser
node run.mjs --url <disposable-local-origin> --api-key <synthetic-admin-key>
node run.mjs --url <disposable-local-origin> --api-key <synthetic-admin-key> --full --shots <protected-synthetic-dir>
# Add --destructive only on a fresh scratch fixture. Never point at production.
node --test test/browser/touch-targets.test.mjs   # geometry probe regression from repo root
```

The harness logs in/onboards a harness account and should be run against a scratch or fixture-owned instance. It defaults to both themes; core matrix is 375×812 coarse, 768×1024 coarse, 1280×800 fine; `--full` adds 390×844, 430×932, 820×1180, 1920×1080.

**PWA gates after implementation:**

```bash
node /home/dev/Katachi/scripts/check-pwa.mjs --root /home/dev/Orva/frontend --tier shell
# If manifest/SW live outside default candidate paths, pass --manifest / --service-worker explicitly.
```

Then serve the freshly embedded production binary from a scratch data dir/port and verify manifest/SW/icons/offline behavior in a real browser. Static `check-pwa` does not verify Go embed/routes/headers/base path and currently fails by absence.

**Pass criteria**

- All source/Katachi commands exit 0; frontend suite includes theme token parity/contrast, source bans, row navigation, touch geometry, and component tests. `npm run build` succeeds with no new warnings; Go tests/vet pass if backend changed.
- Browser runner exits 0 with zero failures, both themes, no console/request errors, no horizontal overflow/clipping, accessible names/keyboard paths, AA text/action contrast, effective 44px coarse targets, control-ladder/consistency checks, and synthetic-only screenshots removed/retained only in protected ignored paths.
- `check-pwa.mjs` exits 0 with no errors; treat any 512 maskable or versioned-cache warning as a release blocker because the profile requires it. Production smoke proves: `/web/sw.js` registered with `/web/` scope, manifest/icons correct MIME and paths, offline navigation returns `/web/offline.html`, API/auth requests fail cleanly network-only, Cache Storage contains no `/api/*`, auth HTML, credentials, or private data, and update waiting never interrupts busy work.
- Manual checks required because current automated Orva suites do not cover all Katachi requirements: 320×568, 390×844, 768×1024, 1024×768, 1440×900, both themes plus System preference pre-paint and live OS switch, 200% text zoom reflow, reduced motion, placeholder and non-text contrast, and physical iPhone/Android caveats. Existing known baseline: form-control borders are 1.70:1 night / 1.89:1 day, below 3:1, and Google Fonts CDN violates local-font bundling; record these as residual gaps or fix before claiming full compliance.

## 6. Katachi v0.1 conflicts and missing items

- **Native select guidance conflicts with Orva.** `references/stacks/vue-tailwind.md` says to keep native `<select>` styled/controlled as the app pattern, and the seed Orva profile repeats it. Orva explicitly bans native selects in `responsive.test.js` and uses `FilterSelect`/`Popover`/`Drawer`. Update the recipe and profile; retain native-select guidance only for apps that document and test that exception.
- **Local-font rule conflicts with the live app and seed profile.** Katachi requires bundled fonts and forbids CDN fonts; Orva still uses Google Fonts and the seed profile falsely says “bundled locally.” Make the profile state current non-compliance honestly, and add a local-asset/no-CDN check to verification rather than treating the seed as fact.
- **Touch-floor wording is incomplete/contradictory.** `SKILL.md`, `house-rules.md`, `vue-tailwind.md`, and `DESIGN.md` use “≥44px” or “touch-expand floors” without consistently distinguishing box size from effective target. Document bounded pseudo-element targets, real-height rows, required wrapping labels, overlap tests, and named inline exceptions; update Orva profile to match `style.css`/`touchTargets.test.js` rather than stale DESIGN/button comments.
- **Verification coverage/path mismatch.** The seed profile references `frontend/test/browser/`, but the harness is `test/browser/` and mutates a live instance. Katachi’s default viewport/zoom/system-preference matrix is not fully automated by Orva’s runner (no 320×568, 1024×768, 1440×900, 200% zoom, reduced-motion, System-mode pre-paint, or non-text contrast checks). Add exact harness commands, scratch-instance warning, and explicit manual/automation gaps.
- **PWA guidance lacks base-path and SPA-fallback specifics.** For Vite base `/web/` embedded in Go, missing files under `/web/...` can return 200 HTML via SPA fallback; generated SW scripts/version hashes and manifest icon paths need explicit guidance. `check-pwa.mjs` candidate discovery does not validate Go embed/headers/scope, and absolute base-prefixed icon paths can trip its icon existence check; document relative manifest icons or explicit CLI paths and require production-binary smoke checks.
- **Tier-1 shell caching ambiguity for SPAs.** `pwa.md` says precache the app shell but never cache auth/login/setup HTML. Orva serves one public SPA shell for `/web/`, `/login`, and `/onboarding`; clarify whether Tier 1 precaches the generic shell or only static assets/offline page, and require network-only route HTML unless the app implements deliberate offline states. Also document static manifest `theme_color` versus dynamic runtime meta theme-color.
- **Contrast wording and baseline gaps.** `house-rules.md` states meaningful UI ≥4.5:1 while WCAG non-text is 3:1 and Orva’s token tests enforce text 4.5 / focus-and-mark 3.0. Orva has a documented pre-existing control-border failure (1.70 night / 1.89 day), and the browser suite explicitly does not measure non-text contrast. Add a profile-level known-deviation/exception policy rather than allowing “all checks pass” to imply full non-text compliance.
- **Design-source drift needs explicit handling.** Katachi names `DESIGN.md` as source of truth, but Orva’s live tokens/tests disagree with stale DESIGN sections (cool palette, secondary colors, focus-trap claim, Input geometry, StatusBadge/Badge wording, shadow history). The profile should declare live `style.css` + tests + `frontend/AGENTS.md` authoritative until DESIGN is corrected, and require doc/.profile updates with the fixing commit.