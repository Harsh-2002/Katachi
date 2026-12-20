# Resolved decisions and profile exceptions

Decisions confirmed through session handoffs and owner instructions. App-specific details live in `references/apps/`; this log records conflicts resolved during merges so later edits don't silently flatten an app's identity.

## Scope, ownership and stacks

- **Katachi is a fully standalone skill (owner decision, 2026-12-20).** It does not invoke, bundle or require Impeccable or any other design skill/engine at runtime. Katachi owns its design workflow, craft floor, audit/critique rubric, UX/accessibility/platform/browser/performance/security/PWA/testing references, scripts and installer. Impeccable was consulted only as inspiration (Apache-2.0, Paul Bakaus); no external engine/binary is a dependency.
- SvelteKit 3 + Svelte 5 + TypeScript is the default for **new** web apps only; other stacks are supported via recipes/generic rules and user preference. Existing apps keep their stacks: Reader/Buzz SvelteKit, Speak vanilla Go-embed, Orva Vue/Vite/Tailwind, Cairn React 19/Vite/Tailwind/Radix embedded in Rust, firstfinger Hugo/Pagefind/Cloudflare Pages.
- Cross-repo work requires an explicit boundary; app sessions don't edit other repos or Homelab from a UI task.
- Provider-native UIs (Home Assistant, Immich) are not reskinned; configuration/deploy tasks stay with provider tooling. A Homelab portal replacement is a future idea only.
- Ask Lab UI/PWA is a future owned surface in Speak/new repo TBD; it is blocked on owner authentication plus a read/status API (only the POST relay exists today). Its eval case is provisional; do not build UI from internal relay queues.
- Katachi stays local with no remote/push unless the owner explicitly configures one. App production pushes/deploys require explicit owner approval (firstfinger `main` push triggers Cloudflare Pages; Reader production deployment was already completed separately). OpenViking/shared publication needs explicit owner approval after validation.

## Installation, independence and tooling (v0.2)

- Canonical install path is `<scope>/.agents/skills/katachi` (user `~/.agents/skills/katachi`, project `.agents/skills/katachi`), read by OpenCode, Codex CLI, Cursor, Copilot, Gemini and Agent Skills-compatible tools. Claude Code requires `~/.claude/skills/katachi`, installed as a symlink to the canonical path. Optional compatibility symlinks: `.cursor/skills`, `.gemini/skills`, `.copilot/skills` (user) / `.github/skills` (project for Copilot).
- `install.sh` → `scripts/install.mjs` is the one-line installer (`--all`, `--agent`, `--scope`, `--copy`, `--symlink`, `--dest`, `--dry-run`, `--check`, `--uninstall`, `--force` with timestamped backup). Copy mode excludes `.git`, `evals/results`, `evals/workspaces`, node_modules and temp artifacts and writes a managed marker `.katachi-install.json`; symlink mode leaves the repo untouched.
- All CLI scripts resolve real paths so invocation through installed symlinks is not a silent no-op; CLIs use strict argument parsing (missing/unknown option exit 2) and support `--json`/`--help` where appropriate.
- Static UI auditing is an explicit tripwire (`scripts/audit-ui.mjs`) alongside `scripts/check-pwa.mjs`; neither replaces browser/axe/screen-reader/performance/security verification. Reference libraries cover UX, accessibility (WCAG 2.2/ARIA APG), Apple HIG/Android Material 3/macOS/desktop/browser compatibility, Core Web Vitals, OWASP security and test matrices.
- Observed repo artifacts like `.impeccable/design.json` in existing apps are treated only as stale/optional repo sidecars, not a runtime dependency of Katachi.

## Starter, verification tools and eval harnesses (v0.3)

- `scripts/scaffold.mjs` + `assets/starter/` provide a neutral accessible starter (tokens, shell, labelled form/status/offline states, Tier-1 PWA, icons, DESIGN.md/README); generation refuses overwrite unless `--force`; generated output must pass `audit-ui --strict` and `check-pwa --tier shell`.
- `scripts/verify-web.mjs` uses an existing Playwright install (optional `--playwright`/`KATACHI_PLAYWRIGHT`, optional `axe-core` via `KATACHI_AXE_CORE`/app dependency) for Chromium/WebKit/Firefox × viewports × themes, overflow/landmark/name/alt/duplicate-id/target/console checks. Playwright/axe are optional external tools, not bundled; unavailable tools are reported honestly.
- `scripts/check-headers.mjs` audits live CSP/security headers/cookies; `scripts/audit-ui.mjs` stays static; neither is a penetration test.
- `scripts/run-trigger-evals.mjs` is the reproducible trigger-description harness (isolated temp HOME/config using host OpenCode auth data read-only; temporary sessions deleted). `scripts/run-evals.mjs` is the capability harness with fixture/empty/app workspace modes, raw transcripts/manifests, optional independent grader prompt (`--grader-model`), and dry-run; `lab-ask-status` remains provisional.
- Distribution: `install.ps1` mirrors `install.sh` on Windows PowerShell (local/remote clone copy install); `scripts/package-skill.mjs` emits `.tgz` + `.sha256`; `CHANGELOG.md`/`NOTICE.md` added; Katachi itself is `UNLICENSED`/private with no remote configured.

## Tokens, themes and typography

- Live token CSS + rendered behavior + scoped theme tests override stale `DESIGN.md` or design-sidecar prose. Known drift is recorded debt, not compliance, and should be reconciled in the same follow-up.
  - Orva: live `frontend/src/style.css` + `themeContrast.test.js` override stale `DESIGN.md` §2/§5; fonts are currently loaded from Google Fonts (not bundled) and control borders are below 3:1 — both recorded debt.
  - Cairn: live `web/src/globals.css` uses a **neutral** `--ring` and live muted/input values, overriding stale “Focus Blue”/muted prose in `docs/design.md` and the stale design sidecar JSON.
- Both light and dark themes must be complete; explicit theme choice resolves pre-paint where provided. firstfinger is system-only (no toggle) and that is a valid profile contract; a future toggle must add selectors/persistence/pre-paint and CSP review.
- CSP decides pre-paint implementation: Cairn's `script-src 'self'` forbids inline theme scripts, so any pre-paint theme init must be an external same-origin script; its current post-mount `.dark` application is recorded debt. Profiles with inline pre-paint scripts (Buzz, Orva, firstfinger) require CSP/drift checks.
- Fonts must be bundled locally; no CDN runtime fonts. Orva's current Google Fonts link is explicitly debt, not an exception to copy.
- Fluid `clamp()` type is forbidden in profiles that specify a fixed scale (Cairn, firstfinger uses `clamp()` only as an intentional profile exception for titles/mobile labels).

## Controls, touch, pickers and confirmation

- Touch floor is **effective hit area** ≥44×44px on coarse pointers, not uniform 44px boxes. Visually compact controls may use a centered bounded target/pseudo-element with overlap tests (Orva 32/36/40px controls with ≤6px `::after` extension, real 44px stacked rows, label-target checkboxes). Inflating every control into heavy slabs is not required; profile-named exceptions (Buzz/Orva) stand.
- One picker interaction model per app. Orva uses `FilterSelect` (popover/drawer) only; `responsive.test.js` bans native `<select>` elsewhere. Native `<select>` (Buzz `.select-pill`) and native `<dialog>` are allowed only as profile-documented tested exceptions; never native `alert()`.
- Legacy `window.confirm` is allowed only as a profile-documented exception (Buzz download actions); prefer accessible custom dialogs/inline confirmation.
- High-gravity destructive actions use the app's confirmation ladder (Cairn `ConfirmDialog` → `TypedConfirmDialog` with exact-name gate, target-change reset, busy blocks dismissal, close after completion). Parameterized views key/reset state by route param and capture exact target identity.
- Cairn's `backdrop-blur` mobile shell header and existing resting shadows (Orva) are profile-specific functional/current exceptions, not a house-wide license for decorative glass/shadow. Buzz's input/select controls currently have no clear focus ring beyond a 1px line border — recorded accessibility debt (WCAG 2.4.7/1.4.11 concern) to fix, not an approved exception to copy.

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
