# Changelog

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
