# Testing and verification playbook

Katachi is testable at two levels: **the skill package itself** and **the UI you build with it**. Use both. A passing unit test is not proof of usable UI; a pretty screenshot is not proof of accessibility, performance or security.

## 1. Verify the Katachi skill package

Run the skill scripts from the skill directory or via its installed path (`~/.agents/skills/katachi`; Claude Code `~/.claude/skills/katachi`; or the source checkout). Resolve the path in a portable way (e.g. `SKILL_DIR="$HOME/.agents/skills/katachi"`); avoid `readlink -f` on stock macOS.

```bash
node scripts/validate-skill.mjs
node scripts/validate-evals.mjs
npm test
node scripts/install.mjs --check --all   # or ./scripts/install.mjs --check --all
```

- `validate-skill.mjs`: required files/references, frontmatter/name/description, body length, Markdown links, portability, forbidden runtime dependencies, secret patterns; scans skill, references, evals, tests and scripts (excluding ignored results).
- `validate-evals.mjs`: eval case structure, prompt frontmatter, grader schema (type/focus/weight/order), trigger query balance/schema.
- `npm test`: Node test suite covering validators, CLI invocation through symlinks, PWA checker, UI audit scanner, installer in temp homes, and fixtures.
- Optional static UI audit on app source/build output: `node scripts/audit-ui.mjs --root <app-dir>` (see below).
- Trigger evaluation: see `docs/EVALUATION.md` / `docs/EVALUATION_LOG.md`; capability grading uses rendered evidence, not self-attestation.

## 2. Test layers for a UI change

| Layer | Purpose | Examples |
| --- | --- | --- |
| Static/type/lint | Catch syntax, type, schema, policy, obvious a11y/security/token issues | typecheck, eslint, stylelint, `audit-ui.mjs`, `check-pwa.mjs`, HTML validation |
| Unit/component | Logic, tokens/themes, formatting, validation, state reducers, accessible names | Vitest/Jest/node:test, component tests, token contrast tests |
| Integration | Real routing/data boundaries, API/error/session behavior, server/embed | app test runner, Go/Rust tests, API fixtures, store/sync tests |
| End-to-end/browser | Real rendered flow, responsive layout, keyboard/focus, dialogs, offline/update | Playwright/Cypress/Webdriver, Chromium + WebKit (+ Firefox if supported) |
| Manual/assistive | Screen readers, physical devices, platform chrome, visual judgment | VoiceOver/TalkBack/NVDA smoke, device Safari, zoom/reduced motion |
| Performance | Measured load/interaction/layout stability | Lighthouse/DevTools/WebPageTest, Playwright traces, PerformanceObserver |
| Security | Trust boundaries, headers/CSP, cache/storage, sanitization, auth | `audit-ui.mjs`, header checks, security tests/review |

Follow the target app's existing test commands and profile (`references/verification.md` for app-specific checks). Don't skip a relevant suite because it is slow; if you cannot run it, report exactly what is missing.

## 3. Static UI audit script

`node "$SKILL_DIR/scripts/audit-ui.mjs" --root <dir> [--format text|json] [--categories a11y,responsive,perf,security,tokens] [--ignore path] [--include-tests] [--strict]`

- Scans source/build files (`.html`, `.htm`, `.css`, `.js`, `.mjs`, `.cjs`, `.ts`, `.jsx`, `.tsx`, `.svelte`, `.vue`) with zero runtime dependencies, skipping `node_modules/.git/dist/build/target/.svelte-kit/coverage/test-results/vendor` and (by default) test/fixture paths. `--strict` makes warnings fail; `--ignore path` excludes a repo-relative path/prefix; `--include-tests` scans test/fixture paths too.
- **a11y tripwires:** `html-lang`, non-empty `document-title`, `viewport-meta` (warning), `zoom-disabled` (`user-scalable=no`/`maximum-scale=1`), `main-landmark` (warning), `img-alt` (real `alt` attribute, not `data-alt`/`title`), `button-name`/`link-name` (visible text or `aria-label`/`labelledby`/`title`), `generic-link-text`, `input-label`/`select-label`/`textarea-label` (associated/wrapping label or aria/title; placeholder-only is flagged; JSX/TSX inputs get a missing-name warning), `heading-h1`/`heading-order`/`empty-heading` (warning), duplicate real `id` values, positive `tabindex` (`data-tabindex` ignored), `aria-hidden-focusable` (skips hidden inputs/negative tabindex/no-href anchors), `interactive-div`, and `focus-outline` (CSS removes outline without evident focus replacement).
- **responsive:** `viewport-unit` warning for raw `100vh`, `fixed-wide-width` warning for fixed widths >=400px in non-token CSS.
- **perf:** `remote-fonts`/`remote-css-import` errors for CDN font/font stylesheet URLs (including protocol-relative and `href` before `rel`), `css-import`/`font-display` warnings, `blocking-script` warning for render-blocking `<script src>` in `<head>`, `third-party-script-integrity` warning, `img-dimensions` warning, `lazy-images` warning when 4+ images lack `loading="lazy"`.
- **security:** `inline-event-handler` error (HTML/template attributes; ignored inside JS strings/comments), `javascript-url` error, `target-blank-rel` warning, `mixed-content` warning (localhost exact-host aware), `weak-csp-meta` warning (unsafe-inline/unsafe-eval/wildcard), `unsafe-html` warning (`innerHTML`/`outerHTML`/`dangerouslySetInnerHTML`/`{@html}`/`v-html`), `dynamic-code` error (`eval`/`new Function`), `document-write` warning, `postmessage-wildcard` warning, `potential-secret` error (GitHub/AWS/Slack/OpenAI-style tokens and PEM/PGP private-key markers).
- **tokens:** `raw-color` warning for hard-coded colors in non-token CSS/component `<style>` blocks (custom-property definitions and `var()`/`url(#id)` ignored), `inline-style-color` warning for hard-coded inline style colors.
- Inline `<script>` and `<style>` blocks are audited as JS/CSS; `.svelte`/`.vue` `<script>`/`<style>` blocks are audited separately from templates; JS/CSS comments and strings do not trigger markup/code false positives. Exit code `0` when no errors (warnings allowed), nonzero on errors.
- **Limits:** it does not evaluate layout, computed contrast, ARIA semantics/role correctness, screen-reader speech, hover-only CSS behavior, heavy inline-asset size budgets, token↔DESIGN parity or fixed spacing/radius usage. Treat findings as prompts to inspect; use browser/axe/manual checks (below) for acceptance.

## 3b. Real-browser and live-header checks

```bash
# Serve the production build first (app-specific command; starter: python3 -m http.server 4173)
node "$SKILL_DIR/scripts/check-headers.mjs" --url http://localhost:4173/ --strict
node "$SKILL_DIR/scripts/verify-web.mjs" --url http://localhost:4173/ --browsers chromium,webkit \
  --viewports 320x568,390x844,768x1024,1024x768,1440x900 --themes light,dark [--screenshots dir] [--strict]
```

- **`check-headers.mjs`:** live fetch (no dependencies) checking enforcing CSP (`script-src` unsafe/wildcards, `object-src`, `base-uri`, `frame-ancestors`, `form-action`, style/img/connect/worker risks), HSTS ≥180 days on HTTPS, `X-Content-Type-Options: nosniff`, Referrer-Policy, Permissions-Policy, COOP/CORP and cookie `Secure`/`HttpOnly`/`SameSite` flags. Local HTTP is info-only; production HTTP/non-HTTPS errors. It does not test header behavior under real navigation/CSP violation; pair with `verify-web` console capture and manual checks.
- **`verify-web.mjs`:** uses an existing Playwright package (`npm i -D playwright` in the target app, `--playwright <path>`, or `KATACHI_PLAYWRIGHT` env) to run browsers × paths × viewports × themes (Chromium, WebKit, Firefox). Records overflow offenders, visible `<main>` count, H1/heading jumps, missing image alt, duplicate IDs, interactive elements without accessible names, target-size <24px warnings, console/page errors, HTTP errors; optional `axe-core` runs WCAG 2.x/2.2 tags when resolvable from the app or given via `KATACHI_AXE_CORE` (not bundled). Supports `--reduced-motion`, `--wait`, `--timeout`, `--screenshots`, `--strict`, `--json`. Requires Playwright + installed browser engines; not every browser may be installed on every machine. If Playwright is unavailable it reports that clearly rather than pretending verification ran.
- **`scaffold.mjs`:** can generate a clean synthetic app for smoke/eval fixtures; generated starter is expected to pass `audit-ui --strict` and `check-pwa --tier shell`.
- These scripts still cannot prove contrast for every state, real screen-reader speech, hover/focus reachability, offline/update flows, scroll performance or physical device behavior. Inspect screenshots/DOM/accessibility tree and perform manual protocol below.

## 4. Browser verification matrix

Unless the app profile defines stricter sizes, inspect changed screens/states:

- **Viewports:** 320×568, 390×844, 768×1024, 1024×768, 1440×900 (plus ultrawide only if supported). Test orientation/landscape where mobile layout differs.
- **Themes:** light, dark, system preference pre-paint where theme toggles exist; both themes separately inspected (not assumed inverted).
- **Zoom/reflow:** 200% browser text zoom (and 400% zoom/320px reflow equivalent), no horizontal page scrolling, no clipped text/controls.
- **Input modes:** touch/coarse (tap targets/gestures), fine pointer hover, keyboard-only tab/arrow/Escape/Enter, screen-reader smoke.
- **Settings:** `prefers-reduced-motion`, `prefers-reduced-transparency`/forced colors where relevant, large text/font scale.
- **States:** loading/first load, loading/refresh, empty, error, offline/unavailable, unauth/expired, success, destructive confirm, dialog open/close/focus restore, long content/large counts, slow network if relevant.
- **Browsers/engines:** Chromium (desktop) and WebKit (desktop/iOS-class) at minimum (Reader/Buzz-style apps use Playwright Chromium + WebKit); include Firefox when supported/claimed. Real Safari/iOS/Android device checks are separate from emulation.

Check each changed route/state for horizontal document overflow, clipped/overlapping controls, console errors/warnings, focus visibility/order/restoration, correct accessible names/labels, text/UI contrast, loading skeleton geometry/no CLS, reduced motion, hover-only actions, safe-area/keyboard coverage.

## 5. Automated browser test recipes

- **Playwright (preferred):** use existing repo config; assert `document.documentElement.scrollWidth <= innerWidth` at 320/390, run axe-core on changed routes/states if installed, check focus after dialogs/menus, keyboard flows, offline context with service worker, update waiting without active work. Run Chromium + WebKit; use `--project` selectors. Inspect screenshots/review evidence; use synthetic fixtures and temp storage state only.
- **Playwright CLI / other tools:** if the host provides a Playwright CLI or browser harness, use it for interactive inspection/screenshots; the skill does not require a specific browser MCP. Close browser sessions and delete temporary profiles/files.
- **PWA checks:** serve production build; register SW; verify manifest/icons/theme-color, offline fallback, Cache Storage entries (no `/api`, auth HTML, private data), update flow, service worker errors in console, installed/standalone-like layout. Run `check-pwa.mjs --root <app> --tier shell|full` as a static gate and explain its limits.
- **Performance:** Lighthouse (mobile/desktop) on production build; DevTools performance trace/PerformanceObserver for LCP/INP/CLS; check fonts/images/scripts/lazy loading/CLS; report environment and limits.
- **Security:** verify CSP/headers (`curl -I`), XSS/sanitization cases with synthetic payloads, CSRF/origin where relevant, secrets/private data not in storage/logs/screenshots, SW cache scope.
- **Go/Rust/embedded apps:** rebuild embedded assets (`make embed`/`npm run build` etc.) before binary tests; verify served MIME/headers/SW scope/base path against the built binary, not Vite dev.

## 6. Fixtures and evidence hygiene

- Use synthetic fixtures/documents/accounts; never real household/personal data, private URLs, credentials/tokens, auth stores or production dumps.
- Screenshots/run outputs for audits may live under protected/ignored local paths (`evals/results/`, app test output) and must be removed or kept private; never commit private screenshots/logs.
- Record evidence: commands run/exit results, routes/viewports/themes/states checked, screenshots inspected (or why none), tool/browser versions, residual risks and untested items (physical device, screen reader, WebKit/Safari version). No claim beyond what was actually verified.
- Clean up temporary OpenCode/browser test sessions, worktrees, preview servers, webhook/ngrok tunnels and test artifacts when done.

## 7. Failure triage and pass criteria

- For flaky/pre-existing failures, reproduce on a clean state/fixture, compare with baseline commit, and separate environment artifacts from regressions. Don't hand-wave new console errors or layout overflow.
- **Must pass:** build/typecheck/lint/unit/integration/e2e for touched areas; no console errors; no horizontal overflow at 320px; no clipped controls; both themes inspected; contrast/focus/labels/keyboard/dialog restore; no secrets/private data in UI/logs/caches; PWA rules for the tier; security boundaries.
- **Should pass:** 200% zoom/reflow, reduced motion/transparency, skeleton geometry/no CLS, offline/error clarity, mobile action parity, tabular numerals for data, performance budgets.
- **Report:** what changed, evidence, known debt/baseline failures, limitations. If a hard gate fails, do not call the task complete.
