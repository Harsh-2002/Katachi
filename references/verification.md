# Verification contract

The rendered result is the evidence. Tests, types and lint are necessary gates but not proof that a UI works or fits. Use with `references/testing.md` (runnable layers/matrix/evidence hygiene), `scenarios.md`, `design-scales.md`, `components.md`, `accessibility.md`, `platforms.md`, `pwa-mobile-native.md`, `browsers.md`, `performance.md`, `security.md`, `security-hardening.md`, `offline-pwa.md` and `pwa.md`. Skill scripts live under `$SKILL_DIR/scripts/` (resolve the installed skill directory, or run from this checkout); app commands run in the target repo.

## Batched workflow (default)

1. Build the complete slice first.
2. Inspect desktop + mobile together and both themes in one batched QA pass; fix all findings in one batch.
3. Allow at most one confirmation pass, then stop polishing and report.

Screenshots must use synthetic fixtures; never real household data, documents, files, credentials or tokens. Use the target repo's browser harness (Playwright/Playwright CLI/Puppeteer/Cypress/WebDriver or existing tests); no particular MCP is required. Close test browser sessions and remove temporary artifacts when done.

## Viewport and theme matrix

Unless an app profile defines stricter sizes, inspect:

- 320×568 and 390×844 (mobile / narrow touch)
- 768×1024 (tablet)
- 1024×768 (compact desktop)
- 1440×900 (desktop)
- Both themes (Daylight/Lamplight, day/night, palettes as app supports) and system preference pre-paint behavior
- 200% text zoom (or browser text zoom) with reflow, no clipping/overlap; page still scrolls vertically

For every changed screen/state check:

- No horizontal document overflow at 320px; wide tables/code scroll inside own container.
- Scroll containers and selectors (shell panes, sidebars, menus/listboxes, drawers, dialogs, tables, code blocks, artifact/site panels) hide scrollbar chrome (`scrollbar-width: none` / `::-webkit-scrollbar` hidden) while wheel/touch/keyboard/programmatic scrolling still works and overflow is not hidden to fake it.
- Safe-area padding and `dvh`/`svh` behavior; mobile bottom navigation/sheet not covered.
- Touch targets ≥44px effective hit area on coarse pointers (WCAG 2.2 2.5.8 AA minimum 24×24 CSS px with spacing/exceptions; WCAG 2.5.5 AAA/Apple 44pt; Material/Android 48dp per `platforms.md`); hover effects only on fine pointers.
- Keyboard order logical, visible focus ring, dialogs trap/restore focus, Escape closes, skip link if shell complex.
- Text/placeholder/status contrast meets app floor (WCAG 2.2 AA: 4.5:1 text, 3:1 large/non-text; AAA target where app requires); status not color-only.
- Reduced motion disables/shortens transitions and smooth scrolling.
- Loading preserves layout (no CLS), skeletons match loaded geometry, refresh keeps content visible, errors are inline and recoverable.
- Icons labelled (icon-only has accessible name); one `main`; headings semantic; forms labels/errors linked.
- Scales/components/scenario coverage: token parity and contrast checks pass; chosen type/spacing/density/radius/elevation/z-index/motion/data-viz parameters are recorded; changed components check their variants/states/keyboard/ARIA/content-extremes checklist (`design-scales.md`, `components.md`, `scenarios.md`).
- Mobile-native PWA/desktop shell: phone bottom tabs/sheets/safe areas/back, tablet rail/split, desktop sidebar/dialog/keyboard/hover, install/launch/offline/update UX and physical-device limits checked per `pwa-mobile-native.md`; desktop emulation is not claim of native install/launch/safe-area behavior.
- Offline PWA/security: Tier-2 offline reads/writes/outbox/conflicts/retry, quota/eviction/logout/account purge, Cache Storage/IndexedDB/localStorage/cookie audit; session tokens in HttpOnly/Secure/SameSite cookies (never JS-readable storage), CSRF/CORS/CSP/header/uploads/SSRF negative checks and `check-headers` evidence per `offline-pwa.md`/`security-hardening.md`.
- Screen-reader-likely structure and platform/browser behavior checked per `accessibility.md`/`platforms.md`/`browsers.md`; report emulation vs physical device honestly.

## PWA checks

When the task touches PWA/offline/update/install or the app has a PWA:

- `node scripts/check-pwa.mjs --root <app-dir> --tier <shell|full>` exits 0; when an app ships multiple manifests (Buzz) all are validated, and profile-specific browser suites remain authoritative for generated icons/precache content.
- Production build served (not dev): service worker registers with no console errors; manifest/icons/theme-color load; app installable baseline (manifest/display/icons/SW). Native/embedded builds (Go/Rust) verify SW/manifest headers and base path in the served binary.
- Offline navigation returns app offline page/shell; API/private routes are not served from shell cache; no `/api/*`, auth HTML, document streams or credentials in Cache Storage.
- If Tier 2: explicit download verify, offline read/playback, queued progress/outbox sync, clear/remove and logout purge work.
- Update waiting: new version installs without interrupting active upload/download/playback/recording/annotations; explicit update control or idle-hidden apply works.
- Verify no real private data appears in screenshots/offline caches/logs.

## App quality gates (run as applicable)

| Stack | Typical checks |
| --- | --- |
| Reader | `npm run check`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e` (Chromium + WebKit), `ael check --strict --depth` |
| Buzz | `npm run check`, `npm run test:unit`, `npm run build`, `npm test`, `npm run test:preview`, `npm run test:release`, targeted OIDC/login/settings suites; baseline drift is recorded in profile |
| Speak | `go test ./...`, `go vet ./...`, `node --check frontend/{app,stats,theme}.js`, `bash -n single/run.sh`, `docker build --network host -t speak:1.7.8 .`; `Makefile VERSION` stale (1.7.4) — don’t use `make build` until fixed; `check-pwa` is a gate only after PWA is implemented |
| Orva | `frontend`: `npm ci`, `npm audit --audit-level=moderate`, `npm test`, `npm run lint`, `npm run build`; root `make embed && make lint && make test` (embed required before binary tests); `test/browser/run.mjs` against scratch instance; known baseline: control borders <3:1, Google Fonts CDN; manual gaps 320/1024/1440/200% zoom/System pre-paint/reduced motion |
| Cairn | `web`: `npm ci`, `npm run lint` (eslint + browser-path regression + node tests, not typecheck), `npm run build` (tsc -b + Vite; required before Rust tests), both `npm audit` gates, `npm run e2e` / `scripts/console-e2e.mjs` against disposable Cairn node (15 routes, 1440×1000 + 390×844, axe/overflow/console/share isolation; default/light only), optional mocked `npm run test:performance`; Rust gate when touched (`cargo fmt/clippy/test` incl. `cairn-web` embed test); `check-pwa` only after PWA implemented; manual 320/tablet/dark/zoom/reduced-motion gaps and documented token/touch drift |
| Lab / Ask Lab | No Ask Lab UI yet (future: Speak embedded vanilla or standalone SvelteKit); Homelab Homepage/HA are provider/config surfaces. Verify after prerequisites: Speak Go checks/smoke; Homelab `scripts/stack config/ps dashboard`, browser checks; `verify-homepage.py` is stale, `verify-homelab.py` has stale sensor caveats |
| firstfinger | Hugo 0.161.1 + Pagefind + Cloudflare Pages: `npm ci && npm run build`, `scripts/check-{site,post-rendering,links}.py public`, `html-validate`; no unit/Playwright suite; manual Playwright QA 320/390/768/1440; `check-pwa` only after SW approved/implemented |

- Provider-native UIs (Home Assistant, Immich) keep native themes/cards; verify configuration/deploy with provider tooling and browser checks, do not apply Katachi token tests to upstream skins.
- `check-pwa.mjs` does not verify Go/Rust embed allowlists/routes/headers/CSP or non-root base path/SPA fallback for embedded apps (Orva `/web/`, Speak, Cairn hash router/rust_embed with no history fallback); pair it with production embedded-binary smoke checks. It is a static gate only, not installability/runtime proof.
- Browser suites that log in/onboard or mutate data (Orva, Cairn e2e) run only against disposable scratch instances with synthetic fixtures and never production; report default/light or partial viewport coverage honestly.
- Shared artifacts/screenshots use synthetic fixtures; owner-only local live verification is allowed only under protected/ignored paths and never committed or shared.

Do not skip a suite because it is slow if your change touches that area. Do not mutate production data or services during UI verification; use disposable fixtures/data dirs/ports.

For integrated apps, run the profile's real browser suites in addition to static checks. Record pre-existing baseline failures separately: rerun failed specs on a fresh fixture state and compare with the clean baseline commit before calling something a regression (shared mutable fixtures can cascade failures).

## Pass/fail criteria for a UI change

**Must pass (hard gate):**
- Build/typecheck/lint/tests pass.
- No horizontal overflow at 320px; no clipped controls/text; no console errors.
- Both themes verified; text/UI contrast floor satisfied; focus visible/restored; labels present.
- No secrets/real data in UI, fixtures, screenshots or caches.
- PWA rules met for touched app/tier; no private/API data cached.
- Respects the app profile identity (tokens, fonts, palette, shell, copy).

**Should pass (fix or document):**
- 200% text zoom reflow, reduced-motion behavior, skeleton geometry, offline/error state clarity, mobile action parity, tabular numerals for data.
- Scale/component/scenario parameters documented or gaps recorded (type/spacing/density, component states/variants, scenario states/modifiers, data-viz palette/accessible table alternative, i18n/RTL/print where relevant).

**Report:**
- Routes/state/themes/viewports checked, commands run/results, screenshots inspected (where stored/removed), limitations (e.g., no physical iPhone test) and any residual risk.
