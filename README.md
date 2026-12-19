# Katachi

**Private house UI + PWA design skill for the owner's apps.**

Katachi (`形` — form, shape, appearance) is a skill for OpenCode agents: it encodes the owner's UI preferences, framework choices, design-system rules, responsive/mobile behavior, accessibility, and PWA architecture so any session can build consistent screens without restating everything. It is intentionally private and local-first.

Katachi **composes with** the installed Impeccable skill: Impeccable handles per-surface art direction and craft-floor; Katachi adds the shared house rules, per-app identity profiles, PWA rules/recipes, and verification contract.

## Status

- `0.1.0` draft foundation: seven app profiles (all session-reviewed/merged or maintained seed; see `docs/HANDOFF.md`), eight eval cases (seven active, one provisional), static validators, research/evaluation docs, handoff briefs, and resolved decisions in `docs/DECISIONS.md`. Static gates + first trigger evaluation pass (`docs/EVALUATION_LOG.md`).
- Not yet completed: full model-in-the-loop capability evaluations, independent visual review (second trigger iteration + no release-gate pass yet), and account-wide OpenViking publication.
- Local only: no Git remote configured, no push.

## Layout

```
SKILL.md                       # skill entrypoint (frontmatter + workflow)
references/
  house-rules.md               # shared design law
  screens.md                   # shells, lists, forms, dialogs, states, PWA surfaces
  pwa.md                       # tiers, manifest, service worker, offline/update rules
  verification.md              # batched QA + pass criteria
  stacks/                      # sveltekit, vanilla-go-embed, vue-tailwind, react-tailwind, hugo
  apps/                        # reader, buzz, speak, lab, orva, cairn, firstfinger
assets/design-profile.template.md
contributions/                 # raw reviewed session handoff replies (e.g. buzz.md)
scripts/
  validate-skill.mjs           # structure/frontmatter/links/secrets validator
  validate-evals.mjs           # eval case + trigger set validator
  check-pwa.mjs                # static PWA/manifest/SW audit for an app
tests/validators.test.mjs      # tests for the validator scripts
evals/                         # case prompts/graders + trigger-evals.json + protocol
docs/
  RESEARCH.md                  # research findings and naming decision
  EVALUATION.md                # how to test the skill rigorously at scale
  DECISIONS.md                 # resolved profile exceptions and cross-session decisions
  EVALUATION_LOG.md            # static + trigger run summaries and pending gates
  HANDOFF.md                   # per-session contribution briefs and merge protocol
```

## Install for OpenCode

OpenCode is configured to discover skills from `~/.agents/skills`. The repository is intended to be linked as the `katachi` skill:

```bash
ln -s /home/dev/Katachi /home/dev/.agents/skills/katachi
```

This makes the skill available on session start/tool discovery in every project on this host. After validation, a copy may be shared via OpenViking's shared skill root (`viking://agent/skills`); that is a separate, explicit publication step.

## Validate

```bash
node scripts/validate-skill.mjs
node scripts/validate-evals.mjs
npm test
node scripts/check-pwa.mjs --root ../Reader --tier full
node scripts/check-pwa.mjs --root ../Buzz --tier full
```

`check-pwa` is a static gate and tripwire; it does not prove installability, offline behavior, or visual quality. Those require real browser tests and the verification matrix in `references/verification.md`.

## Contributing workflow

1. Each named session contributes a focused review of its own app profile and design/PWA experience (see `docs/HANDOFF.md`). Contributions are returned as text and merged by the maintainer session; app repos remain untouched during profile research.
2. The maintainer reviews, merges and records provenance, then runs skill/trigger/capability evaluations from `evals/`.
3. Changes are validated with the scripts, tests, and the criteria in `docs/EVALUATION.md` before release/publication.

## Boundaries

- Never store secrets, credentials, household data, private URLs or personal documents in this repo, its fixtures, screenshots or logs.
- Skill files use repo-relative paths and synthetic examples.
- No app framework rewrite is driven by Katachi without explicit owner approval; existing apps keep their stacks.
