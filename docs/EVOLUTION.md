# Verification and evolution

Katachi (`形`) stays alive by being reshaped from evidence. Katachi is not a one-time document: every evaluation failure, app change, design-system correction, standards update or owner feedback should become a versioned change with a regression test or fixture.

## 1. How capability is verified (evidence ladder)

| Layer | What it proves | Command / artifact | Frequency |
| --- | --- | --- | --- |
| **1. Structural integrity** | SKILL frontmatter/body/size, required files, links, portability, standalone independence, secret scanning; eval schema | `node scripts/validate-skill.mjs`, `node scripts/validate-evals.mjs` | Every edit |
| **2. Script/tool capability** | Validators, PWA scanner, static UI audit, header checker, installer edge cases, scaffold, eval dry-runs, package builder, docs tests | `npm test` (currently 45+ tests) | Every edit |
| **3. Starter generation** | Generated starter passes `audit-ui --strict`, `check-pwa --tier shell`, header fixture and optional real browser/axe runs | `npm run evolve`; `node scripts/scaffold.mjs …` + `verify-web.mjs` | Every edit / weekly |
| **4. Live browser verification (optional)** | Actual Chromium/WebKit/Firefox layout, overflow, names/labels, heading/landmark structure, target sizes, console errors and optional axe-core on a served app | `KATACHI_PLAYWRIGHT=<playwright-module> KATACHI_AXE_CORE=<axe.min.js> node scripts/verify-web.mjs --url <served-url> --browsers chromium,webkit --strict` | Every UI PR on real apps |
| **5. Installation/distribution** | Cross-agent links, copy/symlink switch, dry-run no-write, conflict backup, uninstall, packaging checksum | `npm run verify`; `./install.sh --all --check`; `node scripts/package-skill.mjs --dry-run` | Before every commit/release |
| **6. Trigger description** | The skill description selects relevant UI/UX/accessibility/multi-device/security tasks and rejects backend/prose noise | `node scripts/run-trigger-evals.mjs --trials 3` (26 queries × 3) | After any description change; weekly/monthly evolution |
| **7. Agent capability (with vs without Katachi)** | A real agent using the skill produces better, verifiable UI work than baseline on representative cases | `node scripts/run-evals.mjs --case … --configs with_skill,baseline --trials 3 --grader-model <independent>` plus deterministic build/browser assertions and screenshots | Milestones/model changes; continuous evolution evidence |
| **8. Human visual/product review** | Taste, identity fit, real task clarity, device/screen-reader believability | Batched desktop/mobile + light/dark screenshot review; owner signoff | Release gate and high-risk redesigns |

**Ground rules:**
- Static scans are tripwires, not proof. A passing `audit-ui`/`check-pwa`/test suite never means "accessible", "performant" or "installable" without the evidence at layers 4/7/8.
- Never claim a layer ran if tools/devices were unavailable. `verify-web` missing Playwright, missing axe-core, unexecuted model trials, physical-device gaps and unrun trigger/capability suites must be explicitly reported.
- Capability evals require isolated temporary workspaces/HOMEs, synthetic fixtures, pinned model(s), raw transcripts/manifests in ignored `evals/results/`, session cleanup, and an independent grader model when possible. Model self-grading is a threat to validity.
- Current status is recorded in `docs/EVALUATION_LOG.md` and `docs/EVOLUTION_LOG.md`; a draft that has not completed the model/visual layers is still a draft even if layers 1–6 pass.

## 2. The evolution loop

1. **Collect signals**
   - Owner feedback/decisions, app-session contributions, repo drift (new tokens/components/screens/platform changes), stale profiles (status dates), script false positives/negatives, failed tests/audits, standards updates (Apple HIG, Material 3, WCAG/ARIA, browsers, OWASP, Core Web Vitals), model/eval regressions.
2. **Turn every lesson into a durable artifact**
   - Fix the rule/reference or script.
   - Add or update a synthetic fixture + regression test (never just a prose reminder).
   - Update app profile/stack recipe and record exceptions/debt in `docs/DECISIONS.md`.
   - For volatile app-specific facts, prefer commands/checklists or cite the live source of truth rather than copying tables.
3. **Version and describe**
   - Bump `package.json` semver (patch = fixes/tests/docs, minor = new capability/reference/tool, major = breaking skill contract/install layout).
   - Add a `CHANGELOG.md` section and update `README.md`/affected references.
   - Record resolved conflicts in `docs/DECISIONS.md`; append eval evidence to `docs/EVALUATION_LOG.md`.
4. **Run the deterministic evolution gate**
   ```bash
   npm run evolve                 # validators + tests + starter audit/PWA + headers + installer + package
   npm run evolve -- --strict     # warnings fail
   npm run evolve -- --with-browser   # also run Playwright starter matrix if KATACHI_PLAYWRIGHT set
   npm run evolve -- --with-trigger   # also run full trigger evaluation (uses host OpenCode auth)
   ```
   - `scripts/evolve.mjs` writes a timestamped JSON report under ignored `evals/results/evolution/`.
   - Compare against `evals/evolution-baseline.json`. Any regression (failed tests, validator errors/warnings, starter audit errors/warnings, installer/package failure, shrinking below baseline) exits nonzero.
   - If checks improved or a deliberate baseline change is required: run `node scripts/evolve.mjs --update-baseline` only after inspecting results; include the baseline diff in the commit.
   - Use `--record` to append a row to `docs/EVOLUTION_LOG.md`.
5. **Refresh model-based evidence when the contract changes**
   - Description change → rerun `run-trigger-evals.mjs --trials 3` and update `docs/EVALUATION_LOG.md`.
   - Skill workflow/reference/grader change → rerun affected capability cases (`run-evals.mjs`), 3 trials, with/without skill and `--grader-model` different when available; keep raw outputs ignored, summarize pass rates/spread and human review.
   - New failure found → add a case/fixture/executable grader before fixing, then rerun.
6. **Ship locally**
   - Commit on `main` with scoped message after `npm run verify`/`npm run evolve` pass.
   - `npm run package:skill` produces `dist/katachi-<version>.tgz` + `.sha256` when a release artifact is needed.
   - Never auto-push, auto-deploy, rewrite history, publish to a shared store or change another app repo without explicit owner instruction; app-specific findings are handed back as scoped tasks.

## 3. Cadence

- **On every Katachi edit:** layers 1–3 + `npm run evolve`.
- **Weekly/biweekly CI (`.github/workflows/validate.yml` schedule):** `npm run verify` + `npm run evolve`; requires hosted repo/runner.
- **Monthly or after app-session updates:** review profile status dates/staleness, collect new lessons, update profiles/stack recipes, run trigger eval if description touched, run one or more capability cases with screenshots/axe where available.
- **Quarterly / standards-change:** recheck Apple HIG, Material 3/android guidance, WCAG/ARIA APG, browser Baseline, Core Web Vitals and OWASP notes in `references/`; record changes.
- **Before sharing/publishing:** complete remaining eval layers, human visual review, security/privacy check, license decision and owner approval.

## 4. Self-updating boundaries (safe evolution)

Katachi is **evidence-updated, not autonomously self-rewriting**:
- No network self-modification, auto-install, silent remote push, telemetry collection, or auto-publishing.
- Scripts/evolve may read local app repos only when explicitly pointed at disposable copies/workspaces; never production data/secrets.
- Automated baseline updates require explicit `--update-baseline`; changelog/version/baseline diffs must be visible in git.
- Backward compatibility: skill folder name `katachi`, install paths and CLI flags stay stable; breaking changes need a migration note/version bump.
- Every new rule should reduce to a test, fixture, rubric or explicit exception, not a growing pile of vague preferences.

## 5. Current capability status (honest snapshot)

- Layers 1–5: passing locally (45+ tests, 133 files, 0 validator errors/warnings, clean generated starter + browser/axe pass, header fixture, installer/package tests).
- Layer 6 trigger: 26-query suite passed 39/39 positive and 0/39 false positive across 3 trials (see `docs/EVALUATION_LOG.md`); runner is now reproducible via `scripts/run-trigger-evals.mjs`.
- Layer 7 capability: harness + fixture + dry-run tests and a 1-trial cross-model pilot on `standalone-ui-audit` (DeepSeek `#high`, Opus 5.5 Medium, GPT 6.3 Astra Medium; cross-family graders) are recorded in `docs/MULTI_MODEL_EVALS.md` (completed pairs baseline 2/8 → with skill 5/8; DeepSeek baseline timed out twice/no baseline). Full 3-trial multi-case suite and independent human visual review remain pending; see `docs/EVALUATION_LOG.md`.
- Layer 8 human visual review: pending owner/independent reviewer.
