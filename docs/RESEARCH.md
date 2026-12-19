# Research — Katachi design skill

Research date: 2026-12-20. Scope: create a private, cross-app UI + PWA design skill for the owner's agent sessions (`Reader`/this session, `Buzz`, `STT`, `Lab`, `Orva`, `Cairn`) and new projects. Findings below come from read-only inspection of local skills/docs and app repositories before creating this repo.

## 1. What already exists

### Authoring and distribution

- **skill-creator** (installed under `~/.agents/skills/synced/.../skill-creator`) defines the working method: skill folder with `SKILL.md` frontmatter (`name`, `description`), progressive disclosure (short entrypoint + references/assets/scripts), eval cases under `evals/` with `prompt.md` / `case.yaml` / `graders/`, baseline-vs-skill runs, benchmark/timing data, trigger evals, and iterative human review. It warns against overfitting and suggests moving repeated helper code into scripts.
- **Impeccable 4.9.1** is already installed globally (`~/.agents/skills/impeccable`). It is a deep single-surface design workflow with `context`, `new-work`, `audit`, `critique`, `document`, `extract`, `live`, agents and a large reference library. Orva and Cairn already have `.impeccable/design.json` (schema 2); Reader has `DESIGN.md` but no `.impeccable` directory. Katachi should compose with Impeccable rather than duplicate it.
- **OpenCode skill discovery** is configured in `~/.config/opencode/opencode.json` with `skills` paths `/home/dev/.agents/skills` and the OpenViking plugin's bundled skills directory. Existing skills are directories or symlinks under `~/.agents/skills` (e.g. `ael -> Homelab/.agents/skills/ael`). A symlink `/home/dev/.agents/skills/katachi -> /home/dev/Katachi` makes the skill available to all local sessions.
- **OpenViking skills** supports `viking://agent/skills/<name>` (account-wide shared) and `viking://~/skills/<name>` (user). Current shared root contains `daily-report`, `knowledge-distillation`, `knowledge-graph`, `llm-wiki`, `os-desktop-qa` — no `katachi`. Frontmatter supports only `name`, `description`, `allowed-tools`, `tags`, `metadata`; folders with helpers need zip upload/`add_skill`, and account-wide publication should happen only after validation/approval.
- **OpenCode sessions** are stored in `~/.local/share/opencode/opencode.db` with top-level sessions named `Reader` (this session, `/home/dev/Reader`), `Buzz` (`/home/dev/Buzz`), `STT` (`/home/dev/Homelab` workspace, Speak work), `Lab` (`/home/dev/Homelab`, Homelab/Ask Lab work), `Orva` (`/home/dev/Orva`), `Cairn` (`/home/dev/Cairn`). This session has not modified or messaged them.

### App design systems and PWA status

| App | Stack | Existing design assets | PWA state |
| --- | --- | --- | --- |
| Reader | SvelteKit 3 / Svelte 5, custom CSS tokens | `DESIGN.md` (18.8 KB, YAML tokens + rules), `src/lib/styles/tokens.css`, local Geist/Literata/Newsreader fonts, AGENTS + E2E checks | **Full**: manifest/icons, SvelteKit service worker shell precache, `/offline`, explicit owner-scoped IndexedDB downloads, outbox sync, update idle/hidden gating |
| Buzz | SvelteKit 3 / Svelte 5, CSS variables, adapter-static | `global.css` tokens, Mono default + Classic/Ocean/Lilac day/night palettes (`theme-palettes.ts`), research docs; no `DESIGN.md` | **Full**: per-palette manifests, build-embedded precache + `sw.js`, offline downloads/caches, update blocked during play/download/party |
| Speak / STT | Go embedded vanilla HTML/CSS/JS | `app.css` tokens, Inter + Noto Devanagari, pre-paint `theme.js`, mobile max-width shell; no `DESIGN.md` | **None** (explicitly no manifest/SW/install prompt in RUNBOOK) |
| Lab / Ask Lab | Depends on confirmed scope | Ask Lab relay/Shortcut/push only; Homelab `.impeccable` config/surfaces; no dedicated Ask Lab UI | **None / no dedicated UI** |
| Orva | Vue 3 + Vite + Tailwind v4 CSS-first + Go | `DESIGN.md` (45 KB), `.impeccable/design.json` (schema 2), `@theme` tokens, Inter/JetBrains Mono, contrast/responsive/touch tests | **None** found (only PWA-safe-area comments) |
| Cairn | React 19 + Vite + Tailwind v4 + Radix/shadcn inside Rust | `docs/design.md` (17.5 KB), `.impeccable/design.json` (schema 2), `globals.css` OKLCH tokens, Geist Sans/Mono, component vocabulary, console/e2e checks | **None** found |
| firstfinger (added by owner request) | Hugo 0.161.1 + local theme + Pagefind + Cloudflare Pages/R2 | `main.css`/`monochrome.css` tokens (warm-paper/charcoal monochrome brand), Geist/Geist Mono self-hosted, theme docs/release checklist, inline OS theme script, `.impeccable/audit` | **Partial**: `site.webmanifest` + icons/minimal-ui, but no SW/offline, manifest lacks 512/maskable/scope/id |

### Shared rules vs per-app identity

Common across apps: tokens-first colors, both light/dark themes at parity, local fonts, no gradients/glass/generic SaaS card dashboards/hero-metric templates/emoji chrome, hairline/border structure, inline feedback, keyboard/focus/touch requirements, 320px no-overflow checks, reduced motion, synthetic fixtures, Playwright/axe/check gates, and privacy/no-secret UI boundaries.

Do **not** flatten:
- typography (Reader mixes Geist/Literata/Newsreader; Buzz system stack; Speak Inter + Devanagari; Orva Inter/JetBrains Mono; Cairn Geist Sans/Mono);
- palette/identity (Daylight/Lamplight, Mono/Classic/Ocean/Lilac, Speak ink, Orva warm violet/paper, Cairn neutral utility);
- theme mechanism (`data-theme`, `data-palette`, palettes stored in account for Buzz, `data-theme-pref` for Orva/Speak);
- radii/density/shells (Reader responsive 4-tab mobile + sidebar; Buzz persistent player; Speak single-task recorder; Orva/Cairn desktop consoles);
- PWA tier (Reader/Buzz full offline vs shell-only targets for the rest).

### Naming research

Owner preference: distinctive, creative names with Japanese or Greek roots; strong recommendations rather than generic options; likes Nivra and Kiroku.

- **Katachi (`形`)** — Japanese: *form, shape, figure, appearance*. Directly describes visible UI form and the installed shell. Short, ownable, no existing collision in local/OpenViking skills. **Selected.**
- **Kata (`型`)** — mold/model/pattern, a practiced form. Strong meaning but heavily overloaded in software (code kata, Kata Containers) and leans toward training patterns rather than output.
- **Techne (`τέχνη`)** — Greek: craft, skill, art (root of technique). Conceptually exact for design engineering, but spelling is less effortless and it is already a common design-theory term.
- Rejected: `Kanso` (simplifies to minimalism only), `Ma` (ambiguous/search noise), `Enso` (overused).

## 2. Skill architecture decision

Katachi is a **thin orchestrator + reference library**, not a monolithic design prompt:

- `SKILL.md` < 500 lines: triggers, modes, framework selection, hard rules, links to references/scripts, definition of done.
- `references/house-rules.md`: shared laws derived from the six apps/Impeccable craft-floor.
- `references/apps/*.md`: per-app identity/invariants, linked to live `DESIGN.md`/tokens as the source of truth; avoid copying every token value into the skill (drift risk).
- `references/pwa.md` + stack recipes: tiered PWA rules and implementation routes for SvelteKit, vanilla Go embed, Vue/Tailwind, React/Tailwind.
- `references/screens.md`/`verification.md`: screen/state recipes and batched QA contract (owner prefers build-first, one batched visual pass, one confirmation max).
- `scripts/`: deterministic tripwires (`validate-skill.mjs`, `validate-evals.mjs`, `check-pwa.mjs`) with unit tests; richer app checks stay in each repo.
- `evals/`: realistic prompts and graders + trigger set, designed for OpenCode-run evaluation and human review; baseline vs with-skill comparison, multiple runs.

## 3. Testing research (summary; details in `EVALUATION.md`)

A single "looks good" run is not evidence. Use layers: deterministic static gates → objective code/browser graders → baseline vs with-skill model runs repeated across trials → held-out trigger eval → human visual review (batched) → app-level regressions. Record per-run pass rates, timing, token usage and model/commit config; use confidence/spread rather than one headline number. Hard gates (build/tests, private-data/cache safety, a11y/overflow) are pass/fail; taste is reviewed visually with blind pairwise comparisons where possible. Test sessions/worktrees must be cleaned up after runs.

## 4. Open scope and limits

- **Lab** scope resolved by its session: Ask Lab UI/PWA is a future owned surface that needs first an owner-authenticated read/status API (only POST relay exists today); Homelab portal replacement is a future idea only; Home Assistant and Immich provider-native UIs are excluded from Katachi reskinning. No Lab repo/design identity exists yet.
- Buzz/Speak lack a formal `DESIGN.md`; this is an opportunity for their sessions to contribute one via Katachi/Impeccable conventions.
- PWA capability claims from desktop emulation are not physical-device acceptance (especially iOS standalone/background audio).
- The initial validators cannot judge visual quality or actual runtime installability; browser and model evals must back them.

- Firstfinger was added to the participant list on owner request after the initial six; its Hugo/monochrome signal-index profile and partial-PWA review are complete and merged (`contributions/firstfinger.md`).
- The canonical skill is local at `/home/dev/Katachi`, symlinked into `~/.agents/skills/katachi`; no GitHub remote/push or account-wide OpenViking publication has been created.

## 5. Current status

Research was read-only. This repository now holds the v0.1 foundation. All named session handoffs are complete and merged (`contributions/{buzz,stt,lab,orva,cairn,firstfinger}.md` → profiles and shared rule/script corrections); `Reader` is maintained as the seed profile. Resolved profile exceptions live in `docs/DECISIONS.md`. Next are the model-in-the-loop/trigger evaluations and human review in `docs/EVALUATION.md`; OpenViking shared publication remains pending explicit owner approval.
