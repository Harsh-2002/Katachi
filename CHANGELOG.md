# Changelog

## 0.7.0 — 2026-12-20

- Added `references/offline-pwa.md`: complete Tier-2 offline PWA architecture for explicit verified downloads, IndexedDB schemas/migrations/owner scoping, outbox idempotency/conflict resolution/sync UX, quota/eviction/logout purge, service-worker/update interactions, offline testing matrix and checklist.
- Added `references/security-hardening.md`: auth/session security baseline (HttpOnly+Secure+SameSite server cookies — never tokens in localStorage/sessionStorage/IndexedDB), cookie/session rotation/logout/CSRF/CORS/OIDC/passkeys/rate limits, client storage threat table, CSP/headers/XSS/Trusted Types, uploads/SSRF/injection, PWA/offline security, supply chain/privacy, major/minor checklist and verification evidence.
- Routed both guides through `SKILL.md`, `GUIDE.md`, `README.md`, `pwa.md`, `security.md`, `pwa-mobile-native.md`, `scenarios.md`, `verification.md` and the design-profile template; added required-file validation and coverage tests.

## 0.6.0 — 2026-12-20

- Added `references/pwa-mobile-native.md`: a full guide for building app-like mobile PWA UI/UX that also works on desktop — phone/tablet/desktop shells and navigation, touch/gestures/keyboard/safe areas, paint/theme/motion, PWA manifest/install/launch/offline/update UX, platform-specific iOS/Android/desktop notes, component pattern mapping, verification matrix and anti-patterns.
- Routed the new reference through `SKILL.md`, `GUIDE.md`, `README.md`, `platforms.md`, `pwa.md`, `native-platforms.md`, `screens.md`, `scenarios.md`, `verification.md`, `starter-profile.md` and the design-profile template; added required-file validation and coverage tests.

## 0.5.2 — 2026-12-20

- Closed the starter PWA update-flow gap: added an update-ready banner with manual “Reload for update” button and `SKIP_WAITING`/`controllerchange` registration flow; clarified `references/pwa.md` for minimal apps without Settings/About.
- Capability harness now honors prompt `timeout_seconds` (capped by CLI timeout), surfaces `timeout_seconds`/`max_turns` in dry-run plans, records grader process failures as evidence, and documents that OpenCode CLI does not enforce `max_turns`; test/docs updated.

## 0.5.1 — 2026-12-20

- Added `quick-reading-list` empty-workspace capability case (quick self-contained static reading-list PWA) with five outcome graders covering tokens/themes, accessibility/keyboard, behavior/responsive/states, PWA shell safety and verification/docs.
- Capability harness now snapshots changed/created workspace file text into grader evidence for build cases, and documents the new case in GUIDE/EVALUATION docs with dry-run test coverage.
- Recorded completed GPT 6.2 Sol Medium implementer / DeepSeek High grader comparison: with_skill 5/5 vs baseline 4/5, with `audit-ui`/`check-pwa`/browser verification details and timeout-run limits in `docs/EVALUATION_LOG.md`.

## 0.5.0 — 2026-12-20

- Closed design-system coverage gaps from the skill audit: added `references/design-scales.md` (token layers, type/measure, spacing/sizing/density, radius/elevation/z-index, color/data-viz palette, motion, icon/asset scales and parameter checklist).
- Added `references/components.md` covering action/navigation controls, forms/inputs, overlays/feedback, data tables/charts/content, media/chat components, layout primitives, component contract and acceptance checklist.
- Added `references/scenarios.md` with the scenario parameter model, 12 archetype parameter matrices, modifiers, selection/gap-audit procedure and verification choices for new and existing projects.
- Updated audit rubric/template, design-profile template, screens/UX/verification/house rules, `SKILL.md` routing, `GUIDE.md` and `README.md`; added required-file validation, coverage test and `docs/GAP_AUDIT.md` recording gaps and closure.

## 0.4.2 — 2026-12-20

- Split documentation into a short, scannable `README.md` for newcomers and a complete `GUIDE.md` for people and AI agents covering install options, agent-driven workflows, new and existing projects, every script and flag, references, verification, evolution and troubleshooting.
- Added `GUIDE.md` to required-file validation, package payloads and npm files; added the hosted GitHub install command to the README and guide.
- Fixed Node 24 test discovery in `npm test`/evolution checks and in the `SKILL.md` command (`node --test`), verified on Node 20, 24 and 26 and on the CI matrix.

## 0.4.1 — 2026-12-20

- Added cross-model evaluation support: isolated temp HOME now links only the Claude CLI credential file (no copy/print) so Claude Agent models run in trigger/capability harnesses; added `--regrade <dir>` to re-grade saved outputs without re-running implementers; summaries now include the model dimension.
- Added `docs/MULTI_MODEL_EVALS.md` with trigger results across DeepSeek V4.1 Flash `#max`, Claude Opus 5.5 `#medium` and GPT 6.3 Astra `#medium` (39/39 positive, 0/39 false positives each) and the cross-family graded `standalone-ui-audit` capability pilot.
- Revised `standalone-ui-audit` graders to judge concrete fixture findings and honest limits, fixed grading prompt truncation (final answer up to 30k chars), and documented post-hoc calibration/regrade limits.
- Updated evolution baseline and evidence logs.

## 0.4.0 — 2026-12-20

- Added the evolution/self-check system: `docs/EVOLUTION.md`, `docs/EVOLUTION_LOG.md`, `scripts/evolve.mjs`, `evals/evolution-baseline.json`, weekly/scheduled CI evolution run, and version/changelog/staleness/baseline regression checks.
- `npm run evolve` re-verifies validators, tests, generated starter audit/PWA, security header fixture, cross-agent installer dry-run/copy/check/uninstall, and package dry-run; `--with-browser` adds real Playwright starter checks, `--with-trigger` runs trigger evaluation, `--update-baseline` explicitly refreshes regression thresholds, `--record` appends evidence to the evolution log.
- Closed reproducibility gaps: added the reproducible trigger runner (previously recorded with a temporary harness), capability eval harness + synthetic audit fixture, and documented capability levels/remaining model-run limits in `docs/EVOLUTION.md`.
- Fixed cache-cleanup detection for multiline `.keys()` service-worker chains and expanded starter/security/browser verification.

## 0.3.0 — 2026-12-20

- Added a neutral accessible starter scaffold: `scripts/scaffold.mjs` + `assets/starter/` (semantic HTML shell, token light/dark CSS, system text, accessible form/empty/status/offline states, Tier-1 PWA manifest/service worker/icons/offline page, starter DESIGN.md). Generated starter passes `audit-ui --strict` and `check-pwa --tier shell`.
- Added real browser verification: `scripts/verify-web.mjs` (Playwright Chromium/WebKit/Firefox; viewports/themes; overflow, landmark/heading/name/alt/duplicate-id/target-size checks; optional axe-core via `KATACHI_AXE_CORE`; screenshots).
- Added security header checker: `scripts/check-headers.mjs` (CSP/script/style/frame/form/worker directives, HSTS, nosniff, referrer/permissions policy, COOP/CORP, cookie flags) with live URL CLI and tests.
- Added reproducible trigger evaluation: `scripts/run-trigger-evals.mjs` (isolated HOME/config, exact description + query, session cleanup, JSON summary/gate).
- Added capability eval harness + synthetic audit fixture: `scripts/run-evals.mjs`, `evals/cases/standalone-ui-audit/fixture/` (with_skill/baseline, temp workspaces, manifests/transcripts, independent grader prompts, dry-run, workspace mapping).
- Added Windows PowerShell installer wrapper `install.ps1` and packaging script `scripts/package-skill.mjs` (`.tgz` + `.sha256`).
- Added changelog/notice and expanded automated test coverage.

## 0.2.0 — 2026-12-20

- Rebuilt Katachi as a fully standalone skill (removed mandatory Impeccable/design-skill runtime dependency; self-owned craft/audit/UX/accessibility/platform/browser/performance/security/testing references).
- Added cross-agent installer (`install.sh` + `scripts/install.mjs`: canonical `~/.agents/skills/katachi`, Claude/Cursor/Gemini/Copilot compatibility links, copy/symlink, forced backups, dry-run, check, uninstall, source-tree/unmanaged-target guards).
- Added `audit-ui.mjs` and hardened `check-pwa.mjs` (all manifests, valid PNG dimensions/CRC, relative scope containment, service-worker guards/cleanup/registration, comment/regex-safe JS lexer).
- Expanded validators/tests; trigger evaluation 26 queries × 3 trials passed (39/39 positive, 0/39 false positive) with evaluation log.

## 0.1.0 — 2026-12-20

- Initial private foundation: seven app profiles, stack recipes, PWA/verification references, validators, PWA checker, 22-query trigger set, capability seed cases, first trigger run.
