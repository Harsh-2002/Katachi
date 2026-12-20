# Skill gap audit — design scales, components and scenarios

Date: 2026-12-20. Version: `0.5.0`. Scope: audit the standalone Katachi skill for
missing **scenario design parameters**, **design scales/tokens**, and
**component/scenario coverage**, then close the gaps in the skill, docs, templates
and deterministic validation.

## Method

Reviewed `SKILL.md`, `GUIDE.md`, all `references/` files, `assets/` templates,
`scripts/` validators/auditors, `tests/` and `evals/`. Compared the coverage
against the lifecycle of a UI task:

1. classify the product scenario and constraints;
2. choose token scales and layout/density parameters;
3. inventory components and their variants/states/accessibility;
4. cover failure, edge, offline and localization states;
5. audit and verify with evidence.

The review looked for missing **parameters** (what must be decided), missing
**scales** (numeric/visual systems that make decisions reusable) and missing
**components/scenarios** (concrete behaviors/edge cases), not just missing prose.

## Gaps found and closure

| ID | Gap found | Impact | Closure |
| --- | --- | --- | --- |
| G1 | No explicit token/scale reference: typography roles/measure, spacing/sizing/density, radius/elevation/z-index bands, data-viz palette, motion tokens, icon/asset/logo sizes were only implied across rules | Designers/agents could invent ad-hoc values; audits could not check completeness | Added `references/design-scales.md` with defaults, tables, rules, parameter checklist and verification checks; added to required files and `SKILL.md`/`GUIDE.md` routing |
| G2 | Component coverage was fragmented: a short shared-primitives list and some screen recipes, but no per-component contract for variants/sizes/states, keyboard/ARIA, responsive behavior, content extremes or acceptance tests (forms, overlays, tables, charts, media, chat, layout) | Agents could build happy-path components and miss critical states, labels, touch targets or responsive behavior | Added `references/components.md` covering action/navigation controls, forms/inputs, overlays/feedback, data display/charts/content, media/chat/streaming, layout primitives, component contract and acceptance checklist |
| G3 | Scenario coverage only had broad modes (Operate/Read/Persuade/Experience) and screen recipes; no parameter model, archetype matrix, modifiers or scenario-specific verification/offline/security decisions | Agents could apply one dashboard compromise to every product or omit scenario-critical states (e.g. media interruption, settings secrets, offline conflicts, chat streaming) | Added `references/scenarios.md` with a parameter model, 12 scenario archetypes, modifiers (destructive/secrets/live/large data/collaboration/offline/i18n/AT/print/embed) and selection/gap-audit procedure |
| G4 | Audit rubric and templates did not require checking scale/component/scenario coverage; `craft.md` scored 7 dimensions without explicit scale/component/scenario completeness | Missing defaults could pass an otherwise visual audit | Expanded `references/craft.md` to 8 technical dimensions (added **Components & scenario coverage**, expanded visual system to include scales), added coverage checklist/rows to `assets/audit-report.template.md`, expanded `assets/design-profile.template.md`, `house-rules.md`, `screens.md`, `ux.md` and `verification.md` checks |
| G5 | New guidance was not discoverable from the skill entrypoint or protected from removal; GUIDE/README had no scale/component/scenario map | Agents might never load the new references; future edits could delete required files | Routed references in `SKILL.md` (workflow, modes, new gap-audit mode) and `GUIDE.md`/`README.md`; added to `validate-skill.mjs` required files; added deterministic `tests/coverage.test.mjs`; version/changelog updated; existing package/installer copy includes `references/` automatically |
| G6 | No concise explanation of how a user can tell the skill actually works | Users had to infer proof from scattered logs | Added “How to know Katachi is working” table in `GUIDE.md` mapping checks/evidence to pass meanings; this audit records exact validation below |

## Verification run

Filled from the final verification on this revision:

- `npm run verify` — PASS on local Node 26: `validate-skill` 0 errors/0
  warnings (123-line body, 145 files), `validate-evals` 0/0, **52/52 tests**
  pass (including 5 new coverage tests).
- Clean microsandbox checks — PASS on Node 20.20.2 and Node 24.24.0: `npm run
  verify` exits 0; explicit test-file discovery passes 52 tests on both.
- `KATACHI_PLAYWRIGHT=... node scripts/evolve.mjs --with-browser
  --update-baseline --record` — PASS v0.5.0: 52/52 tests, 145 files, starter
  audit 0e/0w, PWA 0e, header check, installer/package dry-runs, 4 browser runs
  with 0 errors and 1 warning; baseline and `docs/EVOLUTION_LOG.md` updated.
- CI workflow — Ubuntu/macOS × Node 20/24 runs `npm run verify`, `npm run
  evolve` and installer dry-run; check the latest GitHub Actions run for the
  result on this revision.
- Existing cross-model evidence remains scoped to earlier revisions:
  trigger evals across DeepSeek/Opus/Astra 39/39 positives + 0/39 false positives;
  `standalone-ui-audit` capability pilot improves over baseline for completed
  pairs. No new paid model capability run was executed for this documentation/
  reference change; that limit is recorded in [EVALUATION_LOG.md](EVALUATION_LOG.md)
  and [MULTI_MODEL_EVALS.md](MULTI_MODEL_EVALS.md).

## Remaining limits

- The new coverage tests prove the references exist, stay routed and contain the
  required sections; they are not a substitute for human visual review or
  empirical model evaluation of prose quality.
- Full 3-trial multi-case capability runs and independent human visual review
  remain pending as recorded in [EVALUATION_LOG.md](EVALUATION_LOG.md).
- Physical iOS/Android devices, screen readers, Windows PowerShell execution and
  target-app-specific behavior still require their own evidence per project.
- Static scripts remain tripwires; pair the guidance with `verify-web` browser
  checks, app tests and manual accessibility review.
