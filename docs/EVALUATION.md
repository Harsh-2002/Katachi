# Evaluation and scale-testing protocol

Katachi must be proven by repeated, observable results — not one confident run. This protocol combines deterministic gates, model-in-the-loop evals (with/without skill), trigger evals, and human visual review.

## Layer 1 — deterministic gates (every change)

```bash
node scripts/validate-skill.mjs
node scripts/validate-evals.mjs
npm test
```

- Skill structure: frontmatter allowed keys, name, description triggers, body <400 lines, required references present, links resolve, no secret patterns/machine-specific absolute paths in runtime files, standalone independence (no mandatory external design skill).
- Eval structure: case folders/prompts/graders + trigger set present and well formed.
- Validator tests: node:test unit tests cover pass/fail paths.
- App checks when the target is an app: build/typecheck/lint/unit/integration/Playwright suites per stack (see `references/verification.md`).

These are necessary, not sufficient: they cannot judge visual quality, runtime offline behavior or whether a model actually applies the skill.

## Layer 2 — capability evals (with skill vs baseline)

Follow the skill-creator case format (already validated by `scripts/validate-evals.mjs`):

- `evals/cases/<case>/prompt.md` — settings block + realistic user prompt
- `case.yaml` — `schema_version: "1.1"`, name, expected outcome
- `graders/NN-*.md` — one verifiable statement each with frontmatter (`type: llm`, `focus: trace`, `weight`)

Run in disposable isolated workspaces (fresh copy/worktree of the target app at the recorded commit, synthetic fixtures only). Do not run evals against production/household data or live services.

Runners:

```bash
node scripts/run-trigger-evals.mjs --trials 3 --out evals/results/trigger
node scripts/run-evals.mjs --case standalone-ui-audit --configs with_skill,baseline --trials 3 --out evals/results/capability
node scripts/run-evals.mjs --case <app-case> --workspace <app-case>=<disposable-copy> --model <provider/model#variant> --grader-model <provider/model#variant>
```

- `run-trigger-evals.mjs` isolates the description+query classifier in temp HOME/config, uses the host OpenCode auth data read-only, and deletes temporary sessions.
- `run-evals.mjs` runs implementer sessions in temp workspace copies, records transcripts/manifests/changed files, deletes sessions, and grades criteria with an independent classifier prompt. For build cases, changed/created workspace file contents are included in the grader evidence; diagnostic changed-files are saved under ignored results. `--dry-run` validates plans without API calls and reports prompt timeout/max-turn metadata; the runner caps its implementer timeout by the prompt's `timeout_seconds` when present (OpenCode CLI does not enforce `max_turns`, so that remains guidance metadata). Grader failures record the process exit/error in evidence rather than a silent blank verdict. `lab-ask-status` is provisional/skipped; `new-svelte-pwa-status` and `quick-reading-list` use empty workspaces; app cases require `--workspace case=<disposable-copy>`. Raw results stay ignored under `evals/results/`.
- Use `--grader-model` different from the implementer model when available; if the same model grades, record this as a threat to validity. Graders are still LLM trace criteria — add executable assertions (build/tests/Playwright) for hard gates in future cases.

- **Configurations:** `with_skill` (Katachi loaded) vs `baseline` (no Katachi; a realistic counterfactual with the repo's existing tools/context but no mandatory external design skill).
- **Trials:** minimum 3 independent runs per configuration/case for a release decision (temperature/settings recorded). Never select the best run; report mean/median and spread.
- **Model:** pin provider/model/variant and harness version in the run manifest; do not mix models inside one comparison.
- **Multi-model verification:** run trigger evals and representative capability cases across model families (DeepSeek, Claude Opus/Sonnet, GPT Sol/Astra) with cross-family graders where available. Record variant, grader model, completion/timeouts and token/latency caveats per model; do not hide timeout failures. Premium models (e.g. GPT Astra) are used only when the owner explicitly authorizes them. See `docs/MULTI_MODEL_EVALS.md`.
- **Prompt set:** each app has a realistic task; include a greenfield new-app task and at least one negative-trigger task. Hold out some cases/prompts that were not used while writing profiles to detect overfit.
- **Metrics:** per-grader pass/fail, case pass rate, hard-gate violations, wall-clock time, token usage, tool calls/errors.
- **Grading:** prefer executable checks (Playwright assertions, build/tests, static checks) where possible. For visual/UX statements, use an independent grader prompt/model that sees the diff/rendered output (not the author's reasoning), plus screenshots for human review. Do not let the implementing agent self-grade its own taste claims.

### Capability case suite (v0.2)

| Case | Tests |
| --- | --- |
| `standalone-ui-audit` | Read-only audit: WCAG 2.2/ARIA/keyboard/focus/zoom, Apple/Android/desktop/Safari-Chromium, CWV/performance, XSS/CSP/security, P0–P3 evidence and limits |
| `new-svelte-pwa-status` | Svelte-first choice for a new app, token/theme bootstrap, accessible action, PWA shell safety |
| `quick-reading-list` | Self-contained static reading-list project with tokens/themes, accessible add/toggle/filter/delete, responsive/states/persistence, PWA shell safety, docs/verification |
| `reader-offline-sync-state` | Reader profile, reader tone tokens, inline offline sync state, PWA data/sync boundaries |
| `buzz-queue-sheet` | Buzz palette/profile, player/shell consistency, accessible sheet on mobile |
| `speak-shell-pwa` | Tier-1 PWA in Go-embedded vanilla UI; no transcript/API caching; update safety during recording |
| `orva-settings-panel` | Orva theme/contrast/control-ladder/responsive contract |
| `cairn-empty-confirm` | Cairn neutral utility, operator copy, safe destructive confirmation |
| `lab-ask-status` | Honest Ask Lab lifecycle/copy/retry/offline; validate after Lab scope confirmed |
| `firstfinger-mobile-index` | Hugo monochrome signal/index identity, mobile index bar contract, content/release safety, structural + manual verification |

## Layer 3 — trigger evaluation

`evals/trigger-evals.json` holds 26 balanced queries (13 should-trigger, 13 should-not-trigger). Triggering is tested on a fresh session with only the skill description available (no codebase hints that force the choice).

- Run each query 3 times; positives: 13×3 = 39 runs; negatives: 13×3 = 39 runs.
- Record: true positives, false negatives, false positives, true negatives.
- Use a held-out split when running description optimization (e.g. 60% train/40% test) so tuning doesn't overfit; verify the final description on the held-out split.
- A description change must not be accepted on a single run; compare before/after trigger rates over all trials.

## Layer 4 — human visual + product review

Matches the owner's workflow preference:

1. One batched QA pass per case: desktop + mobile together, both themes; screenshots captured with synthetic fixtures.
2. Owner/independent reviewer gives consolidated feedback.
3. Implementers fix in one batch; one confirmation pass maximum.
4. Optional blind pairwise comparison: two randomized outputs (with/without skill) without labels, reviewer states preference + reason.

Product correctness/regression check (owner or app session) signs off that the change fits that app's identity and doesn't remove existing functionality.

## Passing criteria (release gate v0.1)

A release candidate is accepted only when **all** are true:

### Static/structural (hard)
- `validate-skill.mjs`: 0 errors.
- `validate-evals.mjs`: 0 errors.
- `npm test`: all tests pass.
- No secrets/real household data in skill/evals/fixtures/screenshots.
- Skill files portable (no `/home/dev/...` absolute dependencies) and symlink loads as `katachi`.

### Capability / integration (hard gates + score)
- Every case's build/typecheck/lint/tests pass with the skill; no console errors on changed routes.
- Hard-gate violations = 0 across all runs: horizontal overflow at 320px, clipped controls, missing accessible labels, keyboard trap/focus loss, inaccessible dialog, text contrast failure, private/API response cached by SW, unconfirmed destructive action, secrets/PII in UI/logs.
- Per-case grader pass rate ≥ **0.85** (85%) on the with-skill median across 3 runs, and the overall with-skill mean ≥ **0.90**.
- Improvement check: with-skill beats baseline by ≥ **0.15** absolute mean grader pass rate across the suite (or baseline already ≥0.95 and with-skill ≥ baseline — no regression); no case may regress by >0.05 mean.
- All P0 hard-gate criteria in `references/verification.md` pass for PWA/full-tier cases (manifest, shell-only cache, offline fallback, update safety).
- Human visual review accepts both desktop and mobile, light and dark for each eval output (or residual issues are documented and explicitly accepted by owner).

### Triggering
- Positive triggers: ≥ **90%** across 39 runs (≥36/39) for should-trigger queries.
- Negative false triggers: ≤ **10%** across 39 runs (≤3/39) for should-not-trigger queries.
- No single query fails all 3 runs in a way that indicates a systematic description gap (fix description rather than accepting).

### Cost/time budget
- Record tokens/time per case/config. Provisional ceiling: no more than **1.35× baseline** median tokens or wall time on the same task; anything higher needs review and justification (reference loading should save repeated work, not inflate every task). Recalibrate thresholds from a pilot and record the decision.

### Release hygiene
- Two consecutive evaluation iterations meet the criteria (no single-run pass).
- Each app profile reviewed by its contributing session or explicitly marked pending; Lab scope resolved or explicitly excluded from v0.1.
- `docs/HANDOFF.md` status updated with actual contributions and provenance; no claim that a session contributed before its response is received and reviewed.
- All test sessions, worktrees, browser sessions and temp artifacts cleaned up.
- Private local repo commits clean; no remote/push unless the owner asks. OpenViking shared publication only after approval.

## Run manifest template

```json
{
  "skillVersion": "0.1.0",
  "commit": "<git sha>",
  "harness": "opencode",
  "model": "provider/model#variant",
  "configs": ["with_skill", "baseline"],
  "case": "<case-name>",
  "trial": 1,
  "workspace": "disposable path/copy id",
  "startedAt": "ISO time",
  "durationMs": 0,
  "tokens": {"input": 0, "output": 0, "total": 0},
  "hardGateViolations": [],
  "graders": [{"text": "...", "passed": true, "evidence": "..."}],
  "screenshots": ["paths in ignored results dir"],
  "notes": ""
}
```

Store raw results/screenshots under ignored `evals/results/`; never commit private screenshots or run transcripts containing sensitive data.
