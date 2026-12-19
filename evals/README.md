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

## Running (future harness)

Model runs must use fresh isolated workspaces (disposable copy/worktree), synthetic fixtures and pinned model/commit; never run against live app data or production services. Record `with_skill` vs `baseline` over at least 3 trials, grade objectively first, then do one batched human visual review. Clean up sessions/worktrees/screenshots when done.

For trigger checks, isolate the harness from project instructions/memories/other skills and fresh-session every query; keep raw outputs in ignored `evals/results/` and summarize results in `docs/EVALUATION_LOG.md`.
