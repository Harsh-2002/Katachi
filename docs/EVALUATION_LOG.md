# Evaluation run log

Raw run data and screenshots stay under ignored `evals/results/`; this log records the reproducible summary and what remains pending. Never treat a partial run as a passed release gate.

## 2026-12-20 — static gates + trigger evaluation

- **Skill commit:** `1b54b50` (triggered description identical to `5feda86`; checker-only changes after handoffs).
- **Harness:** OpenCode `2.5.1`.
- **Model:** `opencode-go/deepseek-v4.1-flash#max` (copied provider/model selection only; no config expansion printed).
- **Isolation:** temporary neutral `HOME`/config with providers+model only (no plugins, MCP servers, memories, project instructions, or other skills); neutral empty cwd; `--standalone`; fresh archived session per query; tool permissions denied all; temp sessions deleted after runs; temp HOME removed after evaluation.
- **Trigger method:** Each fresh session received the exact `katachi` description from `SKILL.md` plus one query from `evals/trigger-evals.json` and was asked to answer `YES`/`NO` for whether the skill should load. 22 queries (11 should-trigger, 11 should-not-trigger) × 3 trials = 66 runs. Raw results: `evals/results/trigger/raw-results.json`, summary: `evals/results/trigger/summary.json` (ignored).

### Trigger result — PASS

| Metric | Result | Gate |
| --- | --- | --- |
| True positives / positive runs | 33 / 33 | ≥ 90% (30/33) |
| False negatives | 0 | — |
| False positives / negative runs | 0 / 33 | ≤ 10% (≤ 3/33) |
| True negatives | 33 | — |
| Unknown/unparseable answers | 0 | — |

All 22 queries matched expected classification in all 3 trials. Trigger iterations: **1** of required 2 consecutive qualifying iterations (second iteration pending after any subsequent description/config change).

### Static and app checks

- `node scripts/validate-skill.mjs`: PASS — 0 errors, 0 warnings (117-line body, 34 files).
- `node scripts/validate-evals.mjs`: PASS — 0 errors, 0 warnings (8 cases, 22 trigger queries).
- `npm test`: PASS — 6/6 tests.
- `check-pwa.mjs --root Reader --tier full`: PASS — 1 error-free manifest, 1 expected `/api/` mention warning.
- `check-pwa.mjs --root Buzz --tier full`: PASS — 9 manifests, 1 expected `/api/` mention warning.
- `check-pwa.mjs --root Speak|Orva|Cairn --tier shell`: expected FAIL baseline — no manifest/service worker yet (shell PWA is a target, not current capability).
- `check-pwa.mjs --root firstfinger --tier shell`: expected FAIL baseline — discovers `static/site.webmanifest`; missing `scope`, 512 icon/maskable icon, service worker. No PWA created during review.

### Capability evaluation — NOT YET RUN (release blocker)

The capability protocol in `docs/EVALUATION.md` (3 trials × with-skill/baseline for the active cases, independent grading, hard-gate assertions, screenshots, compact visual review, cost/time budget and two consecutive passing iterations) has **not** been executed. `lab-ask-status` remains provisional/blocked on owner auth + read/status API. v0.1 is therefore a validated draft with its trigger description passing, **not** a release-gate-passing publication; OpenViking shared publication remains pending explicit owner approval.
