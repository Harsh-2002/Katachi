# Evaluations

This directory follows the skill-creator eval format and adds the Katachi release process.

- `cases/` — realistic task cases (`prompt.md`, `case.yaml`, `graders/NN-*.md`). Each grader is one verifiable statement used by the evaluator/reviewer.
- `trigger-evals.json` — balanced should-trigger / should-not-trigger query set for description testing.
- `results/` — ignored local run outputs/screenshots/manifests.

The full pass criteria, trial counts, baselines, trigger thresholds, cost budget and hygiene rules are in `docs/EVALUATION.md`.

## Current status

- Seed suite: 8 capability cases (7 active; `lab-ask-status` provisional/blocked) + 22 trigger queries (11 positive / 11 negative).
- **Trigger eval:** first run passed 33/33 positive, 0/33 false positive across 3 trials; see `docs/EVALUATION_LOG.md`. Two-iteration gate still open.
- **Capability evals:** not yet executed against the skill; release gate remains open.
- `lab-ask-status` is provisional/blocked until the Lab session's owner-confirmed scope, browser owner-auth and a read/status API exist; do not build UI from the relay's internal queue.
- Graders use `type: llm`, `focus: trace`, `weight: 1` per the skill-creator schema; deterministic/executable checks should be added as the harness matures (build/tests, manifest/service-worker cache assertions, Playwright overflow/keyboard/contrast checks).

## Running (future harness)

Model runs must use fresh isolated workspaces (disposable copy/worktree), synthetic fixtures and pinned model/commit; never run against live app data or production services. Record `with_skill` vs `baseline` over at least 3 trials, grade objectively first, then do one batched human visual review. Clean up sessions/worktrees/screenshots when done.

For trigger checks, isolate the harness from project instructions/memories/other skills and fresh-session every query; keep raw outputs in ignored `evals/results/` and summarize results in `docs/EVALUATION_LOG.md`.
