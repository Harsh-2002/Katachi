# Evaluations

This directory follows the skill-creator eval format and adds the Katachi release process.

- `cases/` — realistic task cases (`prompt.md`, `case.yaml`, `graders/NN-*.md`). Each grader is one verifiable statement used by the evaluator/reviewer.
- `trigger-evals.json` — balanced should-trigger / should-not-trigger query set for description testing.
- `results/` — ignored local run outputs/screenshots/manifests.

The full pass criteria, trial counts, baselines, trigger thresholds, cost budget and hygiene rules are in `docs/EVALUATION.md`.

## Current status

- Seed suite: 9 capability cases (8 active; `lab-ask-status` provisional/blocked) + 26 trigger queries (13 positive / 13 negative).
- **Trigger eval:** current 26-query suite (13 positive / 13 negative) passed 39/39 positive, 0/39 false-positive across 3 trials; earlier 22-query suite also passed (second consecutive qualifying trigger iteration). See `docs/EVALUATION_LOG.md`. Full capability/visual release gate remains open.
- **Capability evals:** not yet executed against the skill; release gate remains open. Added `standalone-ui-audit` (accessibility/platforms/performance/security evidence) to the active suite.
- `lab-ask-status` is provisional/blocked until the Lab session's owner-confirmed scope, browser owner-auth and a read/status API exist; do not build UI from the relay's internal queue.
- Graders use `type: llm`, `focus: trace`, `weight: 1` per the skill-creator schema; deterministic/executable checks should be added as the harness matures (build/tests, manifest/service-worker cache assertions, Playwright overflow/keyboard/contrast checks).

## Running

Trigger evaluation is reproducible:

```bash
node scripts/run-trigger-evals.mjs --dry-run
node scripts/run-trigger-evals.mjs --trials 3 --out evals/results/trigger
```

Capability evaluation harness:

```bash
# Built-in fixture case (synthetic intentionally-flawed checkout page)
node scripts/run-evals.mjs --case standalone-ui-audit --dry-run
node scripts/run-evals.mjs --case standalone-ui-audit --configs with_skill,baseline --trials 3 --out evals/results/capability
# App cases require a disposable copy (never a live/production repo):
node scripts/run-evals.mjs --case buzz-queue-sheet --workspace buzz-queue-sheet=/tmp/scratch-buzz --trials 3
```

- The harness creates temp workspaces/HOMEs, copies only providers/model config, links the skill only for `with_skill`, records raw transcripts/manifests/changed files under ignored `evals/results/capability/`, deletes temporary OpenCode sessions, and grades each criterion with an independent classifier prompt (`--grader-model` for a different model). `--grader-model` defaults to the same model; record that limitation when interpreting results.
- Harness dry-run/workspace safety tests pass, and a starter/browser/header tool pass is logged; no full capability model runs have been completed yet.
- `lab-ask-status` is provisional/blocked and skipped by `--all`. `new-svelte-pwa-status` uses an empty workspace. External app cases require explicit `--workspace case=<disposable-copy>`; the harness copies the workspace into a temp dir before running.
- Graders are trace/LLM criteria; pair with deterministic checks from the target app, screenshots and human visual review. Full 3-trial capability runs are not yet executed — see `docs/EVALUATION_LOG.md`.

Model runs must use fresh isolated workspaces, synthetic fixtures and pinned model/commit; never run against live app data or production services. Clean up sessions/worktrees/screenshots when done.
