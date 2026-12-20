# Evaluation run log

Raw run data and screenshots stay under ignored `evals/results/`; this log records reproducible summaries and pending gates. A partial run is never a passed release gate.

## 2026-12-20 — v0.5.2 follow-up gaps from quick-project comparison

- **Skill version:** `0.5.2`.
- **Starter/PWA update gap:** the quick with-skill project still got a PWA warning for missing explicit update flow. Closed by adding a persistent hidden-by-default `#update-banner` with a manual “Reload for update” control to the starter HTML/CSS/registration (`SKIP_WAITING` only on user action, reload only after `controllerchange`), and clarifying `references/pwa.md` that minimal apps without Settings/About must still show an inline update banner/footer action. Starter scaffold, `audit-ui --strict`, `check-pwa --tier shell` and browser verification rechecked.
- **Harness gap:** capability cases declared `timeout_seconds`/`max_turns` in prompt frontmatter but the runner ignored them. `run-evals.mjs` now parses both, caps implementer timeouts by prompt `timeout_seconds` (and `--timeout`), shows effective timeout/max turn metadata in dry-run plans, records grader process failures as evidence, and documents that OpenCode CLI does not enforce `max_turns`. Dry-run test updated.
- **Limits unchanged:** the v0.5.1 comparison remains one trial/one case/LLM cross-family grading; no human visual review or physical-device/screen-reader/offline-install proof. `main` remains the single local/remote branch.

## 2026-12-20 — v0.5.1 quick-project comparison (with skill vs baseline)

- **Skill version:** `0.5.1`.
- **Case/harness:** added empty-workspace `quick-reading-list` case (self-contained plain HTML/CSS/JS reading-list PWA with add/validate/toggle/filter/delete-confirm, states, themes, offline status, manifest/SW, README). Build cases now include a changed/created-file snapshot in grader evidence (capped text) so graders can inspect actual output rather than only the final answer.
- **Completed pair:** 1 trial each in independent isolated temp workspaces/HOMEs/sessions; implementer `openai/gpt-6.2-sol#medium`; cross-family grader `opencode-go/deepseek-v4.1-flash#high`; timeout 600s. Raw results in ignored `evals/results/capability/quick-reading-list/`.
  - **with_skill:** 5/5 graders, completed in 398s, 12 files; `audit-ui --strict` 0 errors/0 warnings; `check-pwa --tier shell` ok (0 errors, 2 warnings: `/api/` exclusion mention, no explicit update/message flow); `verify-web` Chromium at 320/390/1440 × light/dark: 0 errors (axe-core unavailable warning).
  - **baseline:** 4/5 graders (failed design-system/themes: light/dark custom properties existed, but typography, spacing, radii were hard-coded), completed in 258s, 9 files; `audit-ui --strict` 0 errors/1 warning (raw color in styles.css); `check-pwa --tier shell` FAIL (2 errors: fetch handler not same-origin restricted and not excluding API/auth/private routes; 3 warnings incl. combined `any maskable`, no update flow, missing `viewport-fit=cover`); `verify-web` Chromium at same matrix: 0 errors (axe unavailable warning).
- **Timeout attempts (not counted as completed evidence):** earlier DeepSeek implementer attempts with `#max` (600s), `#high` (780s) and `#low` (720s) all hit the timeout while still working, leaving incomplete files; a Claude grader attempt failed because the local Claude CLI login was expired. Those runs were discarded from the comparison and are not counted as quality results.
- **Limits:** one trial, one quick-project case, LLM grader readings of saved files/final answer/trace (cross-family); no physical device/screen-reader/browser offline-install testing and no independent human visual review of the generated projects. Full 3-trial multi-case release gate remains pending.

## 2026-12-20 — v0.4.1 cross-model trigger + capability pilot

- **Skill version:** `0.4.1`.
- **Trigger eval across 3 models:** exact 26-query suite × 3 trials (78 runs/model) passed for DeepSeek V4.1 Flash `#max` (39/39, 0/39 FP), Claude Opus 5.5 `#medium` (39/39, 0/39 FP), GPT 6.3 Astra `#medium` (39/39, 0/39 FP); isolated temp HOME/config + clean session deletion; raw results in ignored `evals/results/trigger/{deepseek,opus,astra}/`.
- **Capability pilot (`standalone-ui-audit`, 1 trial with_skill/baseline per model, cross-family graders):** Opus 5.5 baseline 1/4 → with Katachi 2/4; GPT 6.3 Astra baseline 1/4 → with Katachi 3/4; DeepSeek `#high` with Katachi 3/4, baseline timed out twice (300 s, 480 s; no report, N/A baseline). Completed pairs: baseline 2/8 (25%) → with Katachi 5/8 (62.5%), no regression (see `docs/MULTI_MODEL_EVALS.md`).
- **Methodology/harness fixes:** isolated HOME links only the Claude CLI credential file so Claude Agent models work without copying/printing credentials; grading prompt now includes full final answers (up to 30k chars); `--regrade` re-grades saved outputs; `standalone-ui-audit` graders revised to concrete fixture findings/honest limits after calibration; same saved outputs regraded (no implementer reruns).
- **Limits:** one trial on one case is a cross-model pilot, not the full 3-trial multi-case release gate; LLM trace grading/regrade is exploratory; DeepSeek `#max` trigger vs `#high` capability variant differs; no human visual review. Premium Astra used at explicit owner request.

## 2026-12-20 — v0.4 evolution gate + capability verification tooling

- **Skill version:** `0.4.0`.
- **Evolution gate:** `node scripts/evolve.mjs --with-browser --update-baseline --record` PASS — 47/47 tests, 138 files scanned, starter audit 0e/0w, starter PWA 0e/1 expected `/api/` warning, Playwright browser check 4 runs (390/1440 × light/dark × Chromium) 0 errors/1 expected axe-unavailable warning, header fixture pass/bad, installer dry-run/copy/check/uninstall, package dry-run; baseline recorded in `evals/evolution-baseline.json`, row appended to `docs/EVOLUTION_LOG.md`, report under ignored `evals/results/evolution/`.
- **Capability ladder documented:** `docs/EVOLUTION.md` defines structural, script/tool, starter, live-browser, install/package, trigger, model-capability and human-review layers; `npm run evolve` rechecks the deterministic layers against baseline and supports optional `--with-browser`/`--with-trigger`; `--update-baseline` is explicit and reviewed.
- **Still pending (honest):** full 3-trial with_skill/baseline capability runs across app cases and independent human visual review remain open; capability harness dry-run/workspace safety tests pass and a short pilot run hit the local model-latency timeout and was discarded without recording a result. Release gate remains open for those layers; model capabilities/evals are tracked as a continuous evolution activity.
- **Cleanup:** no leftover eval sessions or temporary workspaces from this change.

## 2026-12-20 — v0.3 starter + real-browser/security tooling + eval harnesses

- **Skill version:** `0.3.0` (see `git log` / `CHANGELOG.md`).
- **Automated gates:** `npm run verify` PASS — `validate-skill.mjs` 0 errors/0 warnings (122-line body, 133 files scanned), `validate-evals.mjs` 0/0, **45/45 Node tests** across validators, PWA checker, static UI audit, live security-header checker, installer (9 tests), starter scaffold, trigger/capability eval harness dry-runs, Playwright verifier CLI and package builder.
- **Starter scaffold:** `scripts/scaffold.mjs --root <tmp> --name "Verify Demo"` generated 14 files; `audit-ui --strict` PASS (0 errors/0 warnings); `check-pwa --tier shell` PASS (0 errors, only expected `/api/` exclusion warning). `verify-web.mjs` against the served starter: PASS across Chromium 161.0.8219.4 + WebKit 27.2, 390×844 + 1440×900, light/dark (8 runs) with axe-core loaded (0 errors/warnings); live local `check-headers` fixture also PASS in tests.
- **Negative checks:** `verify-web.mjs` on the intentionally flawed `standalone-ui-audit` fixture at 320×568 reported 6 errors + 1 warning (missing html lang, 320px horizontal overflow with offenders, no visible `<main>`, missing img alt, unlabeled input/icon button, expected 404 console error, small targets warning); `audit-ui`/`check-pwa`/evidence unit tests likewise cover bad fixtures.
- **Trigger runner:** `scripts/run-trigger-evals.mjs` committed (isolated temp HOME/config, exact description+query, session cleanup, JSON summary). Dry-run tests PASS; a 1-trial smoke run across the 26-query suite passed 13/13 positive and 0/13 false positive (26 runs). The earlier full 3-trial 39/39 + 0/39 result was collected with an equivalent temporary runner before this script was committed; rerun `node scripts/run-trigger-evals.mjs --trials 3` to regenerate raw 3-trial evidence with the committed script.
- **Capability harness:** `scripts/run-evals.mjs` + `evals/cases/standalone-ui-audit/fixture/` committed; dry-run/argument/workspace-safety tests PASS. A trial pilot timed out under a short local timeout and was discarded/cleaned (no sessions/artifacts kept); **full model-in-the-loop capability runs (3 trials × with_skill/baseline, independent grader model, visual review) are still NOT executed**. The release gate remains open; `lab-ask-status` remains provisional.
- **Packaging/install:** `npm run package:skill` produces a `.tgz` + `.sha256` excluding local artifacts; Windows `install.ps1` wrapper added (not executed on Windows in this Linux session); local POSIX install/check still passes with all compatibility links.

## 2026-12-20 — v0.2 standalone rebuild: static gates + trigger evaluation

- **Skill version:** `0.2.0` (full standalone rebuild; see `git log`). Replaces the earlier 22-query first trigger run with the current 26-query suite after the description was rewritten for standalone UI/UX/accessibility/multi-device/performance/security coverage.
- **Harness:** OpenCode `2.5.1`.
- **Model:** `opencode-go/deepseek-v4.1-flash#max` (only provider/model selection copied into an isolated temp config; no secrets printed).
- **Isolation:** temporary neutral `HOME`/config with providers+model only (no plugins, MCP servers, memories, project instructions, or other skills); neutral empty cwd; `--standalone`; fresh archived session per query; tool permissions denied all; each temp session deleted after its run; temp HOME removed after evaluation.
- **Trigger method:** each fresh session received the exact `katachi` description from `SKILL.md` plus one query from `evals/trigger-evals.json` and was asked to answer `YES`/`NO` on whether the skill should load. 26 queries (13 should-trigger, 13 should-not-trigger) × 3 trials = 78 runs. Raw results: `evals/results/trigger/raw-results.json`; summary: `evals/results/trigger/summary.json` (ignored).

### Trigger result — PASS

| Metric | Result | Gate |
| --- | --- | --- |
| True positives / positive runs | 39 / 39 | ≥ 90% (≥ 36/39) |
| False negatives | 0 | — |
| False positives / negative runs | 0 / 39 | ≤ 10% (≤ 3/39) |
| True negatives | 39 | — |
| Unknown/unparseable answers | 0 | — |

All 26 queries matched expected classification in all 3 trials. Earlier v0.1 trigger run (22-query suite) also passed 33/33 positive and 0/33 false positives, so this is the **second consecutive qualifying trigger iteration**; any later description change requires a fresh run.

### Static and app checks

- `npm run verify` (v0.2.0): PASS — `validate-skill.mjs` 0 errors/0 warnings (114-line body, 104 files scanned), `validate-evals.mjs` 0/0, **34/34 Node tests**.
- Installer tests (9): fresh/idempotent installs, all compatibility links, copy/symlink mode switch, `--dry-run` no-write, quoted-name verification, source-tree/self-install guards, forced backup/conflict safety, piped/remote clone install, shell-wrapper symlinks, unmanaged content refusal, dry-run uninstall, non-symlink compatibility target handling.
- PWA/validator tests (20 tests in `tests/validators.test.mjs`, 9 PWA-specific): relative `./` and mixed URLs, scope containment/traversal, real PNG CRC/dimensions, BOMs, nested/theme manifest discovery, explicit path isolation, comment/regex-literal-safe service-worker lexing, skipWaiting/cleanup/fetch guards, registration discovery, HTML link mismatch, frontmatter/queue YAML edge cases, secret/runtime scanning, link validation and symlink CLI invocation.
- UI audit tests (5): clean/edge fixtures, comments/strings false-positive guards, inline script/style scanning, 17+ accessibility/responsive/performance/security/token tripwire rules, CLI/symlink/JSON/exit codes.
- Real app checks: `check-pwa --root Reader --tier full` PASS (1 expected `/api/` exclusion warning); `--root Buzz --tier full` PASS (9 manifests, 1 expected warning); Speak/Orva/Cairn fail as expected (no manifest/SW yet); firstfinger discovers both existing `site.webmanifest` copies and fails expected PWA baseline (missing SW/id/scope/description/512/maskable).
- Independent parallel review passes (documentation/independence, accessibility/platform standards, performance/security/testing/scripts, adversarial QA) were run; actionable findings were fixed in the same v0.2 batch (remote installer copy semantics, source-tree/self-install guards, dry-run, lexer/PWA hardening, YAML/frontmatter/scan coverage, accessibility/platform/token corrections, doc/flag alignment).

### Capability evaluation — NOT YET RUN (release blocker)

The full capability protocol in `docs/EVALUATION.md` (3 trials × with-skill/baseline across active cases including the new `standalone-ui-audit`, independent grading, executable hard gates, screenshots/human visual review, cost/time budget and two consecutive passing full iterations) has **not** been executed. `lab-ask-status` remains provisional/blocked on owner auth + read/status API. v0.2 is a validated standalone draft whose static gates and trigger description pass; it is **not** a release-gate-passing publication. OpenViking/shared publication and remote push remain pending explicit owner approval.
