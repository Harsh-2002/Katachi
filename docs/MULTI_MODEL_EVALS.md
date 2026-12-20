# Multi-model evaluations

Date: 2026-12-20. Purpose: test whether Katachi's trigger description and audit guidance hold across model families and whether using the skill improves audit quality.

## Models

Selected at owner request (three model families):

| Role | Model | Variant | Notes |
| --- | --- | --- | --- |
| Implementer / trigger | `opencode-go/deepseek-v4.1-flash` | trigger `#max`; capability `#high` | DeepSeek `#max` was too slow for time-boxed capability audit runs (see below) |
| Implementer / trigger | `claude-agent/claude-opus-5-5` | `#medium` | Claude CLI login via linked temp credential file; no account switching |
| Implementer / trigger | `openai/gpt-6.3-astra` | `#medium` | Premium Astra used because the owner explicitly named it; normally escalation-only per model catalog |
| Cross-family grader | `claude-agent/claude-sonnet-5-5` | `#high` | Graded DeepSeek and Astra runs |
| Cross-family grader | `openai/gpt-6.2-sol` | `#high` | Graded Opus runs |

Trigger runs used each implementer model itself as classifier (no separate grader). Capability runs used separate grader models as listed, with grader prompts isolated from tools.

## Trigger evaluation (26 queries × 3 trials = 78 runs per model)

Fresh isolated temp HOME/config (providers/model only; no plugins/MCP/skills/memories), classifier agent with all tools denied, exact `SKILL.md` description + query, temporary sessions deleted after each run. Raw results: `evals/results/trigger/{deepseek,opus,astra}/`.

| Model | Positives | False positives | Unknown | Gate | Avg latency |
| --- | --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash `#max` | 39/39 (100%) | 0/39 (0%) | 0 | PASS | ~6.3 s |
| Claude Opus 5.5 `#medium` | 39/39 (100%) | 0/39 (0%) | 0 | PASS | ~6.3 s |
| GPT 6.3 Astra `#medium` | 39/39 (100%) | 0/39 (0%) | 0 | PASS | ~6.5 s |

All 26 queries matched the expected yes/no trigger decision in all 3 trials for every model.

## Capability pilot — `standalone-ui-audit` (1 trial, fixture, with_skill vs baseline)

- Fixture: synthetic intentionally flawed checkout page (`evals/cases/standalone-ui-audit/fixture/`), no real data/services.
- Implementers received the task read-only in isolated temp workspaces/HOMEs; with_skill had `-/.agents/skills/katachi` linked; baseline had no Katachi skill. Prompt restricted work to the workspace (except the loaded skill package).
- Grading: four trace/LLM criteria (accessibility, platforms/browsers, performance/security, report/evidence), cross-family grader models. Raw logs/grades under ignored `evals/results/capability-multimodel/`.
- **Calibration note (transparent):** the first grading pass truncated long reports at 9,000 chars and used over-broad criteria that demanded every possible audit topic even when absent from the fixture. The harness now passes up to 30,000 chars of final answer and the fixture-scoped criteria (revised in `evals/cases/standalone-ui-audit/graders/`) grade concrete fixture findings + honest limits. The **same saved implementer outputs** were regraded via `scripts/run-evals.mjs --regrade`; no implementer run was rerun to improve scores.

| Implementer | Grader | Baseline | With Katachi | Lift |
| --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash `#high` | Claude Sonnet 5.5 `#high` | Timed out twice (300 s, then 480 s; no final report) — baseline unavailable | 3/4 (250 s) | N/A for pair; with-skill 3/4 |

- **DeepSeek baseline reliability:** two time-boxed attempts (300 s and 480 s) ended with no final report because the baseline agent kept installing browser/Playwright/Lighthouse tooling instead of producing an audit. This is a timeout/usage failure, not a quality measurement; it is not counted as a valid 0/4 baseline.
- Completed pairs (Opus + Astra): baseline **2/8 (25%)** → with Katachi **5/8 (62.5%)**, no model regressed.
- If DeepSeek with-skill is included despite missing baseline: completed/successful with-skill outputs are 8/12 (66.7%); baseline valid scores remain 2/8, with one model timed out twice.
- Per-criterion patterns: with-skill runs consistently identified concrete fixture issues (missing `html lang`, labels/names/alt, focus outline/zoom, fixed-width 320px overflow, remote fonts, unsafe `innerHTML`, inline `onclick`, missing CSP/headers) and gave P0–P3 evidence; remaining failures were usually criteria where the report omitted a requested verification limit or a secondary platform/security item (e.g. exact LSS/INP measurement guidance or some device/browser specifics). Baselines often used non-P0–P3 severity and omitted Katachi scripts/more systematic evidence.
- DeepSeek baseline retry (480 s timeout): **timed out again with no final report** (browser/tool-setup loop); baseline unavailable, not a quality score.

## Limits

- One trial per config/model on one fixture case only — this is a cross-model **pilot**, not the full 3-trial multi-case release gate.
- LLM trace graders are model judgments; saved outputs were regraded once after harness/rubric calibration, so this is exploratory evidence, not blind pre-registered evaluation.
- DeepSeek `#max` capability runs were too slow for the time box; trigger evaluation used `#max`, capability used `#high`. Variant differences are explicit.
- No human visual review or physical-device/scenario testing was performed for these runs.
- Raw results are ignored local evidence (`evals/results/`), not committed; reproduce with the committed runners and model flags.
