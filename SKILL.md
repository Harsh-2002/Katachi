---
name: katachi
description: "Standalone UI/UX design, accessibility, multi-device, performance, security, PWA and UI-verification skill for building, auditing, fixing and testing apps and sites. Use whenever creating a new app or screen from an idea, redesigning or polishing UI, improving UX or copy, auditing UI quality, fixing accessibility/keyboard/contrast/responsive issues, designing for iPhone/iPad/Android/Mac/desktop browsers including Safari/WebKit and Chrome, implementing an installable PWA/offline shell, or measuring/checking performance and front-end security. Covers design systems/tokens, light and dark themes, responsive shells, Apple HIG and Material 3 conventions, WCAG 2.2/ARIA patterns, browser compatibility, Core Web Vitals, CSP/XSS/session safety, testing scripts and evidence. Works independently with any coding agent; do not use for backend-only work such as API contracts, database migrations, queues or prose writing."
---

# Katachi

Katachi (`形` — form, shape, appearance) is a **fully independent** house UI/UX/design/PWA/quality skill. It owns its complete workflow, design floor, references, audit tools and tests; it does **not** invoke, bundle or require Impeccable or another design skill. Use it for any project, with any agent (OpenCode, Codex, Claude Code, Cursor, Copilot, Gemini, or Agent Skills-compatible tools). For the complete manual (install options, new/existing project workflows, every script), read `GUIDE.md`.

## If the user gives you an idea

1. Read the target repo context: `PRODUCT.md`/README, `DESIGN.md`, token CSS/theme files, routes/components, platform and stack. If an app profile matches (table below), read it; otherwise use `references/starter-profile.md`.
2. Load `references/house-rules.md` and `references/craft.md` (design thesis + craft floor + audit rubric). Load `references/scenarios.md` (scenario parameters/modifiers), `references/design-scales.md` (type/spacing/density/radius/elevation/z-index/motion/icon/data-viz scales) and `references/components.md` (component variants/states/keyboard/ARIA/responsive acceptance) before specifying or auditing UI. Load `references/accessibility.md` for every UI task; `references/ux.md` for flows/copy; `references/platforms.md`, `references/pwa-mobile-native.md` and `references/browsers.md` for multi-device/Apple/Android/desktop/mobile-native PWA shell/Safari-Chrome concerns; `references/performance.md`/`references/security.md` when relevant; `references/security-hardening.md` for auth/session/cookie/storage/CSRF/PWA security; `references/pwa.md` for install/offline/service-worker and `references/offline-pwa.md` for Tier-2 offline data/outbox/sync/conflicts; stack recipe in `references/stacks/`; `references/testing.md` + `references/verification.md` before claiming done.
3. Define a 3–6 line design thesis and create/update `PRODUCT.md`/`DESIGN.md`/tokens before components if the project has no visual system. Use `assets/design-profile.template.md`.
4. Build the responsive shell first, then the task surface and states, then PWA/offline behavior per tier, then verify with real rendered evidence.
5. Don't stop for non-blocking decisions: make reasonable in-scope choices and record them. Ask only when missing credentials/owner decisions or a destructive action blocks you.

## Context and source-of-truth rules

- **Live tokens, tests and rendered behavior win** over stale docs/sidecars. If `DESIGN.md` disagrees with live CSS or tests, treat docs as debt and reconcile them in the same follow-up; never author new UI from stale prose.
- A repo with no design system gets a neutral standalone starter identity (`references/starter-profile.md`) or an identity specified by the user; don't paste one app's skin onto another.
- Existing app repositories keep their framework and identity. Never rewrite an app's stack just to match a default.
- Work only in the target repository unless the request explicitly includes another repo; provider-native UIs (Home Assistant, Immich) keep native styling. Never put secrets, credentials, private bucket URLs, household/personal data or private files in code, fixtures, screenshots or logs—use synthetic fixtures.

## Modes and task routing

| Mode / request | What to do | Key references |
| --- | --- | --- |
| **Build new app/screen/site** | Choose scenario/identity, write profile/tokens/scales, build adaptive shell + components/states, test | `craft.md`, `screens.md`, `scenarios.md`, `design-scales.md`, `components.md`, `starter-profile.md`, `platforms.md`, `pwa-mobile-native.md`, `accessibility.md`, stack recipe |
| **Fix/refine existing UI** | Read context + rendered evidence, change at token/scale/component/shell level, batch verification | `house-rules.md`, `craft.md`, `design-scales.md`, `components.md`, `testing.md`, app profile |
| **Audit/review** | Read-only unless asked to fix; inspect rendered evidence/source; report P0–P3 severity + scores + fix plan | `craft.md` (§4), `scenarios.md`, `design-scales.md`, `components.md`, `accessibility.md`, `platforms.md`, `browsers.md`, `performance.md`, `security.md`, `testing.md` |
| **Scenario / scale / component gap audit** | Classify scenario + modifiers; check token/size scales, component inventory/states, content extremes and responsive/locale coverage; report gaps as findings | `scenarios.md`, `design-scales.md`, `components.md`, `craft.md` (§4), `verification.md` |
| **Test/verify** | Run skill checks + app checks + browser/a11y/perf/security evidence; report limits honestly | `testing.md`, `verification.md`, scripts below |
| **UX/copy/flow improvement** | Map job/flows, reduce friction, tighten states/errors/permissions/IA/copy, test with tasks | `ux.md`, `screens.md`, `craft.md` |
| **Native SwiftUI/UIKit, Compose or Windows UI** | Platform-native controls, semantic text/accessibility, adaptive navigation/insets, native testing | `platforms.md`, `native-platforms.md`, `accessibility.md` |
| **Accessibility remediation** | WCAG 2.2 AA pass, semantic/keyboard/focus/labels/contrast/motion/screen-reader protocol | `accessibility.md`, `platforms.md` |
| **Multi-device/platform adaptation** | iPhone/iPad/Android/Mac/desktop adaptive layouts, safe areas, gestures, dynamic type, shortcuts | `platforms.md`, `browsers.md`, `screens.md` |
| **Performance/security review** | Measure CWV/perf budgets; CSP/XSS/auth/session cookies/storage/CSRF/SW/cache checks | `performance.md`, `security.md`, `security-hardening.md`, `pwa.md`, `offline-pwa.md` |
| **PWA implement/harden** | Tier shell/full, manifest/icons/theme-color, SW cache/update/offline, production-binary check | `pwa.md`, `pwa-mobile-native.md`, `offline-pwa.md`, `security-hardening.md`, stack recipe, `check-pwa.mjs` |
| **Offline PWA app (Tier 2)** | Owner-scoped downloads/IndexedDB, outbox/idempotency/conflicts/sync UX, quota/eviction/logout purge, HttpOnly session cookies, offline tests | `offline-pwa.md`, `pwa.md`, `security-hardening.md`, `components.md`, `verification.md` |
| **Mobile-native PWA + desktop** | App-like phone shell (tabs/sheets/safe areas/back), desktop rail/split/hover/keyboard adaptation, install/launch/offline/update UX, physical-device limits | `pwa-mobile-native.md`, `platforms.md`, `pwa.md`, `components.md`, `browsers.md`, `verification.md` |
| **Design system/profile** | Create/tighten `PRODUCT.md`, `DESIGN.md`, tokens/scales, themes, component/state inventory and scenario parameters | `assets/design-profile.template.md`, `starter-profile.md`, `house-rules.md`, `design-scales.md`, `components.md`, `scenarios.md` |
| **Find/install/verify skill** | Use README/GUIDE installer/check; scripts resolve through symlinks; no external skill dependency | `README.md`, `GUIDE.md`, `scripts/install.mjs`, `testing.md` |

## Operating contract

- **Craft and UX first:** every screen has a clear job, hierarchy, readable typography, bounded feedback and the required states (loading, empty, error, offline, unauth/expired, success, destructive confirm). Fix causes, not symptoms.
- **Tokens only:** colors, spacing, radii, shadows, type and motion come from the app's live token source/`DESIGN.md`; no ad-hoc component palette values. Complete light and dark themes, designed together.
- **Accessibility is non-negotiable:** semantic HTML/landmarks, accessible `aria-current` on active destinations, keyboard operation, visible focus/restore, accessible names/labels, effective ≥44px touch targets on coarse pointers (24×24 WCAG 2.2 AA minimum with spacing exceptions; 48dp Material/44pt Apple targets), WCAG 2.2 AA contrast (4.5:1 text, 3:1 large/non-text), reduced motion/transparency, reflow at 320px/200% zoom, screen-reader-friendly states. See `accessibility.md`.
- **Multi-device by default:** adapt content to compact/medium/expanded classes, respect iOS/Android/macOS/desktop conventions, safe areas/dynamic viewport, pointer vs touch, keyboard shortcuts, dynamic type and software keyboards. Chrome/Chromium, Safari/WebKit and Firefox support follow `platforms.md`/`browsers.md`.
- **Performance and security are part of UI:** guard Core Web Vitals (font/image/layout/JS/animation budgets), no blocking third-party scripts/fonts, sanitize untrusted HTML/Markdown, safe URL/CSP/header/storage/CSRF practices. Session/auth tokens use HttpOnly+Secure+SameSite server cookies — never `localStorage`/`sessionStorage`/IndexedDB/JS-readable storage; no secrets/private data in browser storage/logs/cache. See `performance.md`/`security.md`/`security-hardening.md`.
- **PWA safety:** cache only public shell/hashed static assets; never cache `/api/*`, auth HTML, document/object streams, private responses or credentials. Tier-2 offline data is explicit, owner-scoped IndexedDB/outbox with conflict/idempotency/logout-purge rules and honest sync states (`offline-pwa.md`). Installable shell must still degrade honestly offline. See `pwa.md`.
- **Hidden scrollbar chrome, preserved scrolling:** app UI scroll containers and artifact/site scroll panels (shell panes, sidebars, menus/listboxes, drawers, dialogs, tables, code blocks, horizontal scrollers) hide scrollbar tracks with `scrollbar-width: none`, `-ms-overflow-style: none`, and `::-webkit-scrollbar { display: none; width: 0; height: 0; }` while keeping wheel/touch/keyboard/programmatic scrolling intact. Never use `overflow: hidden` to fake it; keep scrollable regions discoverable.
- **Honest verification:** desktop emulation is not physical iPhone/Android; static scripts are tripwires, not proof of contrast/keyboard/ARIAs/layout. Report commands, routes/viewports/themes/states checked, and limitations.
- **No external design-skill dependency:** do not tell the user to install or invoke Impeccable/another engine. Katachi's references and scripts stand alone; if a tool like Playwright/axe/Lighthouse is unavailable, use the repo's existing suite and record the gap.

## Non-negotiable house rules

- No decorative gradients, gradient text, glassmorphism, marketing hero sections/card dashboards/hero-metric tiles, nested cards, fake status metrics, emoji-as-chrome, or bouncy motion. Profile-documented functional/art-derived gradients (e.g. cover/progress/masks) are the only exceptions.
- No horizontal page overflow at 320px; use `dvh`/`svh` with fallbacks, `env(safe-area-inset-*)` with `viewport-fit=cover`, and real scroll containers for wide tables/code.
- Forms: persistent labels (not placeholder-only), constraints before errors, inline linked errors with recovery, preserve input on failure, 16px+ computed font on coarse pointers, no paste blocking.
- Dialogs/sheets/menus: labelled, focus trap/restore, Escape close, mobile-safe sheet layout, no keyboard trap; destructive actions name exact target + consequence; typed confirmation gates reset on target change, avoid accidental backdrop dismissal while busy, and keep an explicit Escape/cancel path or bounded timeout/error exit so a hung operation never traps keyboard users.
- Busy submits keep focus stable (`aria-disabled` + guard and inline status/`aria-busy` preferred; if native `disabled` is used, move focus to an announced status and restore/recover on failure).
- Preferred accessible inputs: native labelled controls (`<select>`, `<dialog>`, inputs) first; custom comboboxes/widgets only for a real need and full WAI-ARIA APG keyboard/screen-reader/mobile testing.
- Motion 120–220ms, state/opacity/transform; respect `prefers-reduced-motion` across every utility; never animate layout width/height/padding or reload mid-work.
- Skeleton geometry matches loaded content; refreshes preserve content; loading/empty/error/offline states are inline and recoverable; use dedicated transient toasts only when the app already does and never for sole errors.
- All app builds pass their real typecheck/lint/tests; all UI changes pass the relevant browser/a11y/performance/security checks and are inspected in a batched pass (desktop + mobile, both themes).
- Skill/package validation: keep `SKILL.md` <400 lines, all referenced files present, links resolve, portable paths (no host-specific absolute paths in runtime files), no secrets/private data in any committed artifact, and no runtime dependency on another design skill/engine.

## App profiles and generic starter

| App | Profile | Workspace | Identity / focus |
| --- | --- | --- | --- |
| Reader | `references/apps/reader.md` | `Reader` | Daylight/Lamplight, Geist + Literata/Newsreader, sage/amber; reading library + full offline PWA |
| Buzz | `references/apps/buzz.md` | `Buzz` | Mono default + day/night palettes; music shell/player + full PWA |
| Speak | `references/apps/speak.md` | `Speak` | Voice notes + stats, Inter/Noto Devanagari, warm off-white/near-black; Go-embedded vanilla UI, shell PWA target |
| Lab / Ask Lab | `references/apps/lab.md` | `Speak`/`Homelab`/TBD | Ask Lab UI/PWA future (no UI; needs auth/read API), Homelab portal future idea; HA/Immich excluded |
| Orva | `references/apps/orva.md` | `Orva` | Warm graphite/violet night + paper day, Inter/JetBrains Mono; operator console, shell PWA target (font/contrast debt recorded) |
| Cairn | `references/apps/cairn.md` | `Cairn` | Plain-Spoken Utility: neutral Geist, hairline borders, neutral focus ring; React/rust_embed console, shell PWA target (drift recorded) |
| firstfinger | `references/apps/firstfinger.md` | `firstfinger` | Hugo local theme, Geist/Geist Mono, warm-paper/charcoal monochrome signal/index; reading blog + archive/artefact/search, partial PWA |
| Any other project | `references/starter-profile.md` | current repo | Neutral accessible starter identity; then adapt to user's brand/platform |

For an existing repo with its own `DESIGN.md`/tokens, follow those. Stack recipes in `references/stacks/` cover SvelteKit, vanilla Go-embed, Vue/Tailwind, React/Tailwind/Radix and Hugo; for other stacks apply the same token/shell/accessibility/PWA/testing rules using the framework's idiomatic patterns.

## Scripts and checks

Resolve the skill directory once (works through install symlinks):

```bash
SKILL_DIR="${SKILL_DIR:-$HOME/.agents/skills/katachi}"
# If running inside the source checkout, SKILL_DIR may be the checkout path.
```

```bash
# Validate the Katachi skill package + evals + tests
node "$SKILL_DIR/scripts/validate-skill.mjs"
node "$SKILL_DIR/scripts/validate-evals.mjs"
node --test "$SKILL_DIR"/tests/*.test.mjs

# Install/verify/update Katachi for agents
node "$SKILL_DIR/scripts/install.mjs" --check --all
node "$SKILL_DIR/scripts/install.mjs" --all

# Start a clean neutral starter app (tokens, accessible shell, PWA baseline)
node "$SKILL_DIR/scripts/scaffold.mjs" --root <new-app-dir> --name "App Name"

# Static UI tripwire (a11y, responsive, perf, security, tokens) on an app
node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir> [--format json] [--strict]
# Static PWA gate (shell/full) — pair with production-build browser checks
node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app-dir> --tier shell|full
# Live security headers/cookies (CSP/HSTS/nosniff/referrer/permissions/COOP)
node "$SKILL_DIR/scripts/check-headers.mjs" --url <served-url> [--strict]
# Real browser matrix via an existing Playwright install (optional axe-core)
node "$SKILL_DIR/scripts/verify-web.mjs" --url <served-url> --browsers chromium,webkit
```

- Run target-app commands too (typecheck/lint/unit/integration/build/Playwright/e2e, Go/Rust tests; see `references/verification.md` and app profile).
- `audit-ui.mjs` and `check-pwa.mjs` are zero-dependency static tripwires; `check-headers.mjs` is a header tripwire; `verify-web.mjs` gives real Chromium/WebKit checks with optional axe when Playwright is installed. Physical devices, screen readers, full accessibility, performance and security still require the evidence protocol in `references/testing.md`.
- `install.sh` / `install.ps1` are cross-agent installer wrappers (canonical `~/.agents/skills/katachi` + Claude/Cursor/Gemini/Copilot links; `--copy`, `--dry-run`, `--check`, `--uninstall`). `scripts/run-trigger-evals.mjs` and `scripts/run-evals.mjs` are the reproducible eval harnesses (`docs/EVALUATION.md`).

## Definition of done

A UI task is complete only when:

1. The target app's relevant build/typecheck/lint/unit/integration/e2e checks pass (or unavailable suites are explicitly reported).
2. Changed routes/states have been inspected in a batched pass at 320/390 mobile, tablet and desktop widths, both themes, 200% text zoom/reflow, reduced motion, keyboard/focus and screen-reader-relevant structure.
3. No horizontal overflow, clipped controls/text, console errors, missing labels, keyboard traps, contrast failures, focus loss or architecture/platform violations remain.
4. Performance and security checks relevant to the change are measured/verified; PWA tier rules hold when applicable; no secrets/private data in UI/storage/logs/caches/screenshots.
5. The result uses the app's tokens/profile identity (not another app's skin), respects platform and browser conventions, and is documented with commands run, evidence and remaining limitations.
