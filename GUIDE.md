# Katachi — Full Guide

This is the complete manual for Katachi, written for both people and AI agents.
If you are new, start with the [README](README.md). If you are an agent using the
installed skill, start with [SKILL.md](SKILL.md); this guide explains the full
workflow, all scripts and how to use Katachi with new and existing projects.

## Contents

- [What Katachi is](#what-katachi-is)
- [Install](#install)
- [Use with AI agents](#use-with-ai-agents)
- [New projects](#new-projects)
- [Existing projects](#existing-projects)
- [Modes and rules](#modes-and-rules)
- [Scripts](#scripts)
- [Verification and evidence](#verification-and-evidence)
- [References and profiles](#references-and-profiles)
- [Evolution and evaluation](#evolution-and-evaluation)
- [Repository layout and docs](#repository-layout-and-docs)
- [Troubleshooting](#troubleshooting)
- [Boundaries and standards](#boundaries-and-standards)

## What Katachi is

Katachi (`形`) is a standalone UI/UX design and verification skill for coding
agents. It gives an agent:

- a design workflow and quality floor for new interfaces, screens and sites;
- an audit, fix and refinement workflow for existing projects;
- references for UX, accessibility, responsive and platform conventions,
  browsers, performance, security, PWAs, stacks and app profiles;
- executable checks for static UI issues, PWA rules, security headers and real
  browser runs;
- an evolution and evaluation harness for keeping the skill reliable.

It works with any Agent Skills-compatible agent and has no external design-skill
dependency. See [NOTICE.md](NOTICE.md) for provenance.

How the pieces fit together:

| Path | Role |
| --- | --- |
| `SKILL.md` | Agent entrypoint loaded when the skill triggers; routes modes and rules |
| `GUIDE.md` | This full manual for people and agents |
| `README.md` | Short overview and quick start |
| `references/` | Detailed guidance: design, UX, accessibility, platforms, browsers, performance, security, PWA, testing, verification, stacks, app profiles |
| `assets/` | Design profile/audit report templates and the neutral starter |
| `scripts/` | Installer, scaffold, audit/PWA/header/browser checks, validators, evals, evolution and packaging |
| `tests/` and `evals/` | Node tests, trigger queries, capability fixtures and graders |
| `docs/` | Research, decisions, evaluation and evolution logs |

**Source-of-truth rule:** live tokens, tests and rendered behavior win over stale
docs or sidecars. Existing apps keep their framework and identity; a repo with no
design system gets the neutral starter identity or the user's brand. Never paste
one app's skin onto another project.

## Install

Requirements: Node.js 20+; `git` only for remote installs. Playwright and
axe-core are optional and used only for browser verification when available.

### All agents (recommended)

From a clone:

```bash
./install.sh --all
```

From anywhere (clones to a temporary directory, then installs a self-contained
copy so no links dangle):

```bash
curl -fsSL https://raw.githubusercontent.com/Harsh-2002/Katachi/main/install.sh \
  | KATACHI_GIT_URL=https://github.com/Harsh-2002/Katachi.git sh -s -- --all
```

`--all` creates the canonical install at `~/.agents/skills/katachi` and
compatibility links for Claude Code (`.claude/skills/katachi`), Cursor
(`.cursor/skills/katachi`), Gemini CLI (`.gemini/skills/katachi`) and Copilot
(`.copilot/skills/katachi`). The default `auto` mode only adds compatibility
links when an agent directory already exists. `~/.agents/skills` is read by
OpenCode, Codex CLI, Cursor, Copilot, Gemini CLI and other Agent Skills tools.

### Options and project installs

```bash
./install.sh --all --dry-run                 # preview, writes nothing
node scripts/install.mjs --check --all       # verify installed targets
./install.sh --all --copy                    # self-contained copy
./install.sh --all --uninstall               # remove managed installs only
./install.sh --scope project --project-dir /path/to/repo --all
./install.sh --dest /path/to/katachi --copy
```

- **Project install:** puts the skill in `.agents/skills/katachi` plus
  compatibility links inside that project. Useful when a team wants the skill
  available only in one repository.
- **Custom location:** `--dest` installs at an exact directory with no agent
  mapping.
- **Agents:** `--agent claude,cursor` or repeated `--agent` selects specific
  agents; `--all` selects every supported agent.
- **Safety:** existing unrelated targets are never overwritten unless `--force`
  is passed, and `--force` backs them up first. `--uninstall` removes only
  managed symlinks/copies. `--json` and `--quiet` are available for automation.

### Windows PowerShell

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1 --all
```

Remote install with the PowerShell wrapper:

```powershell
$env:KATACHI_GIT_URL = 'https://github.com/Harsh-2002/Katachi.git'
irm https://raw.githubusercontent.com/Harsh-2002/Katachi/main/install.ps1 | iex
```

The PowerShell wrapper mirrors the POSIX installer, but this repository's CI
runs Linux and macOS only; verify `install.ps1` on a Windows host before relying
on it.

## Use with AI agents

Once installed, an agent that supports Agent Skills discovers Katachi from its
description. A user does not need to repeat “use Katachi” for every UI request:
natural requests about building, redesigning, fixing, auditing or testing a UI
trigger the skill. Explicit wording works too: “Use Katachi to audit this
screen.”

If an agent does not auto-discover skills, point it at the entrypoint:

- `~/.agents/skills/katachi/SKILL.md`
- `~/.claude/skills/katachi/SKILL.md` (Claude Code)
- `.agents/skills/katachi/SKILL.md` (project-scoped install)
- `/path/to/Katachi/SKILL.md` (source checkout)

### Agent-driven workflow

An agent should be able to drive Katachi itself after loading `SKILL.md`:

1. **Resolve the skill directory** once. Installed scripts work through symlinks
   and from any working directory:
   ```bash
   SKILL_DIR="${SKILL_DIR:-$HOME/.agents/skills/katachi}"
   ```
2. **Read the target repo context:** `PRODUCT.md` or README, `DESIGN.md`, live
   token CSS/theme files, routes/components, framework and platforms. If the
   repo matches an app profile, read it; otherwise use
   `references/starter-profile.md`. Record scenario parameters/modifiers
   (`scenarios.md`), chosen design scales (`design-scales.md`) and the component
   inventory (`components.md`).
3. **Choose the mode** from the routing table in `SKILL.md`: build, fix/refine,
   audit (read-only unless asked to fix), test/verify, scenario/scale/component
   gap audit, UX/copy, native, accessibility, multi-device,
   performance/security, PWA, design system or install/verify.
4. **Load the relevant references** before working: `house-rules.md` and
   `craft.md` for design work, `scenarios.md`, `design-scales.md`,
   `components.md` for scenario/scale/component parameters, `accessibility.md`
   for every UI task, plus the relevant stack/platform/browser/performance/
   security/PWA references (including `pwa-mobile-native.md` for mobile-native
   PWA UI/UX that must also work on desktop, `offline-pwa.md` for Tier-2 offline
   data/sync/conflicts and `security-hardening.md` for auth/cookies/storage/
   CSRF/PWA security) and `testing.md` + `verification.md` before claiming
   completion.
5. **Do the work in scope:** create/update profile and tokens if the project has
   no visual system, build the responsive shell and task states, or make scoped
   fixes in an existing app. Don't stop for non-blocking decisions; ask only
   when missing credentials, owner decisions or a destructive action blocks you.
6. **Run checks and inspect evidence:** target app tests/build/lint plus the
   relevant Katachi scripts, browser checks where Playwright is available, and
   desktop/mobile, both themes, keyboard/focus and 320px/200% reflow checks.
7. **Report honestly:** commands run, routes/viewports/themes/states checked and
   remaining limitations. Never present emulation as physical-device testing or
   static tripwires as complete accessibility proof.

Example requests:

- “Use Katachi to build my backup dashboard — installable on iPhone and Android, light/dark themes, accessible confirmations.”
- “Audit the settings screen with Katachi: Safari/Chrome, keyboard/focus, contrast, 320px, Core Web Vitals and security.”
- “Fix the mobile overflow and VoiceOver labels in this app using Katachi.”
- “Review this existing repo's UI for Apple HIG/Material 3 conventions, performance and front-end security.”

### Using Katachi inside another repository

- **Global install:** works in every repo, including old and new projects. No
  changes to the target repo are needed.
- **Project install:** run `./install.sh --scope project --project-dir <repo> --all`
  to keep the skill inside that repo.
- **Source checkout:** point `SKILL_DIR` at the checkout when developing the
  skill itself or trying changes before installing.

## New projects

### Start from the neutral starter

```bash
node scripts/scaffold.mjs --root ./my-app --name "My App"
```

The scaffold refuses to overwrite existing files unless `--force` is passed.
Options: `--slug <slug>` for a stable manifest slug, `--dry-run` to preview and
`--json` for machine-readable output. It creates:

- `DESIGN.md` and starter `README.md`
- `index.html`, `offline.html`, `tokens.css`, `app.css`, `app.js`, `register.js`
- `manifest.webmanifest`, `sw.js` and 192/512/maskable/Apple PNG icons

It includes light/dark token roles, a semantic shell and skip link,
`aria-current`, labelled form/status/empty/offline states, mobile-first layout
and a Tier-1 installable PWA baseline. Run it locally with
`python3 -m http.server 4173` (service workers need `localhost` or HTTPS), then
check it immediately:

```bash
node scripts/audit-ui.mjs --root ./my-app --strict
node scripts/check-pwa.mjs --root ./my-app --tier shell
```

### Build a full app

1. Choose the stack that owns the UI. For a new standalone web app, default to
   SvelteKit 3 + Svelte 5 with custom token CSS unless the user chooses another
   stack. Recipes exist for SvelteKit, vanilla HTML/CSS/JS embedded in Go,
   Vue 3 + Tailwind v4, React 19 + Tailwind v4/Radix/shadcn and Hugo + Pagefind.
   For any other framework, apply the shared rules with idiomatic patterns.
2. Write a short design thesis and `PRODUCT.md`/`DESIGN.md` or token file before
   components. Start from `assets/design-profile.template.md` or
   `references/starter-profile.md`; never paste one of the house app skins onto
   a new project.
3. Build the adaptive shell first, then the task surface and required states,
   then PWA/offline behavior for the chosen tier, then verify on real rendered
   evidence.
4. Use `references/stacks/` for framework-specific rules and
   `references/platforms.md`/`native-platforms.md` for iOS, Android, macOS,
   Windows/Linux and native SwiftUI/UIKit/Compose guidance.

## Existing projects

Katachi is designed to be useful in an existing codebase without forcing a
rewrite.

- **Keep the stack and identity.** Read the repo's `PRODUCT.md`/README,
  `DESIGN.md` and live token CSS. Treat stale docs as debt to reconcile, not as
  authority over live tokens or tests. Existing app repositories keep their
  framework; never migrate stacks just to match a default.
- **Use app profiles when they match.** `references/apps/` has focused profiles
  for Reader, Buzz, Speak, Lab / Ask Lab, Orva, Cairn and firstfinger. Any other
  project uses `references/starter-profile.md` plus the general rules.
- **Audit read-only first when asked.** Inspect source and rendered evidence,
  report P0–P3 severity, concrete evidence, scores/findings and a prioritized
  fix plan; do not edit files unless the user asks for fixes.
- **Fix at the right level.** Change tokens, components or the shell rather than
  patching symptoms. Batch verification after changes.

Typical sequence for an existing app:

```bash
SKILL_DIR="${SKILL_DIR:-$HOME/.agents/skills/katachi}"

# 1. Static tripwires
node "$SKILL_DIR/scripts/audit-ui.mjs" --root . --strict
node "$SKILL_DIR/scripts/check-pwa.mjs" --root . --tier shell   # or full

# 2. Run the app's own checks
npm run build && npm test

# 3. Start the app, then check live headers and browsers
node "$SKILL_DIR/scripts/check-headers.mjs" --url http://localhost:4173/
node "$SKILL_DIR/scripts/verify-web.mjs" --url http://localhost:4173/ \
  --browsers chromium,webkit --screenshots /tmp/katachi-shots
```

Use `check-pwa.mjs --tier full` for a full installable/offline PWA; use `shell`
for a shell-only PWA baseline. `verify-web.mjs` needs Playwright installed in
the target app (`npm i -D playwright`) or passed with `--playwright`/
`KATACHI_PLAYWRIGHT`. Optional axe-core comes from an app dependency or
`KATACHI_AXE_CORE`.

## Modes and rules

| Mode / request | What the agent does | Key references |
| --- | --- | --- |
| Build new app/screen/site | Choose scenario/identity, write profile/tokens/scales, build adaptive shell + components/states, test | `craft.md`, `screens.md`, `scenarios.md`, `design-scales.md`, `components.md`, `starter-profile.md`, `platforms.md`, `accessibility.md`, stack recipe |
| Fix/refine existing UI | Read context + rendered evidence, change at token/scale/component/shell level, batch verification | `house-rules.md`, `craft.md`, `design-scales.md`, `components.md`, `testing.md`, app profile |
| Audit/review | Read-only unless asked to fix; inspect evidence/source; report P0–P3 severity + scores + fix plan | `craft.md` (§4), `scenarios.md`, `design-scales.md`, `components.md`, `accessibility.md`, `platforms.md`, `browsers.md`, `performance.md`, `security.md`, `testing.md` |
| Scenario/scale/component gap audit | Classify scenario + modifiers; check token/scale parameters, component inventory/states, content extremes and responsive/locale coverage; report gaps | `scenarios.md`, `design-scales.md`, `components.md`, `craft.md` (§4), `verification.md` |
| Test/verify | Run skill checks + app checks + browser/a11y/perf/security evidence; report limits honestly | `testing.md`, `verification.md`, scripts |
| UX/copy/flow improvement | Map job/flows, reduce friction, tighten states/errors/permissions/IA/copy, test with tasks | `ux.md`, `screens.md`, `craft.md` |
| Native SwiftUI/UIKit, Compose or Windows UI | Platform-native controls, semantic text/accessibility, adaptive navigation/insets, native testing | `platforms.md`, `native-platforms.md`, `accessibility.md` |
| Accessibility remediation | WCAG 2.2 AA pass, semantic/keyboard/focus/labels/contrast/motion/screen-reader protocol | `accessibility.md`, `platforms.md` |
| Multi-device/platform adaptation | iPhone/iPad/Android/Mac/desktop adaptive layouts, safe areas, gestures, dynamic type, shortcuts | `platforms.md`, `browsers.md`, `screens.md` |
| Performance/security review | Measure CWV/perf budgets; CSP/XSS/auth/cookies/storage/CSRF/SW/cache checks | `performance.md`, `security.md`, `security-hardening.md`, `pwa.md`, `offline-pwa.md` |
| PWA implement/harden | Tier shell/full, manifest/icons/theme-color, SW cache/update/offline, production-binary check | `pwa.md`, `pwa-mobile-native.md`, `offline-pwa.md`, `security-hardening.md`, stack recipe, `check-pwa.mjs` |
| Offline PWA app (Tier 2) | Owner-scoped downloads/IndexedDB, outbox/idempotency/conflicts/sync UX, quota/eviction/logout purge, HttpOnly session cookies, offline tests | `offline-pwa.md`, `pwa.md`, `security-hardening.md`, `components.md`, `verification.md` |
| Mobile-native PWA + desktop | App-like phone shell (tabs/sheets/safe areas/back), desktop rail/split/hover/keyboard, install/launch/offline/update UX, device limits | `pwa-mobile-native.md`, `platforms.md`, `pwa.md`, `components.md`, `browsers.md`, `verification.md` |
| Design system/profile | Create/tighten `PRODUCT.md`, `DESIGN.md`, tokens/scales, themes, component/state inventory and scenario parameters | `assets/design-profile.template.md`, `starter-profile.md`, `house-rules.md`, `design-scales.md`, `components.md`, `scenarios.md` |
| Find/install/verify skill | Installer/check; scripts resolve through symlinks; no external skill dependency | `README.md`, `scripts/install.mjs`, `testing.md` |

Key operating rules (full details in `SKILL.md` and `references/`):

- **Tokens only:** colors, spacing, radii, shadows, type and motion come from
  the app's live token source/`DESIGN.md`; no ad-hoc component palette values.
  Design light and dark themes together.
- **Specify before building:** choose scenario parameters/modifiers, record
  type/spacing/density/sizing/radius/elevation/z-index/motion/icon/data-viz
  scales, and list component variants/states with keyboard/ARIA/responsive
  behavior (`scenarios.md`, `design-scales.md`, `components.md`). Missing
  parameters are findings, not implicit decisions.
- **Accessibility is non-negotiable:** semantic HTML/landmarks, keyboard
  operation, visible focus/restore, accessible names/labels, effective ≥44px
  touch targets on coarse pointers (WCAG 2.2 minimum 24×24 with exceptions),
  WCAG 2.2 AA contrast (4.5:1 text, 3:1 large/non-text), reduced
  motion/transparency, reflow at 320px/200% zoom, screen-reader-friendly states.
- **Multi-device by default:** compact/medium/expanded layout classes, safe
  areas, dynamic viewport, pointer vs touch, keyboard shortcuts, dynamic type,
  software keyboards and Apple HIG/Material 3/desktop conventions.
- **Performance and security are part of UI:** guard LCP/INP/CLS, avoid blocking
  third-party scripts/fonts, sanitize untrusted HTML/Markdown, safe URLs/CSP/
  headers/storage/CSRF. Session/auth tokens use HttpOnly+Secure+SameSite server
  cookies — never `localStorage`/`sessionStorage`/IndexedDB; no secrets or
  private data in browser storage/logs/caches.
- **PWA safety:** cache only public shell/hashed static assets; never cache
  `/api/*`, auth HTML, document/object streams, private responses or credentials.
  Tier-2 offline data is explicit, owner-scoped IndexedDB/outbox with
  sync/conflict/idempotency/logout-purge and honest states (`offline-pwa.md`).
- **House rules:** no decorative gradients, gradient text, glassmorphism,
  marketing hero sections/card dashboards, nested cards, fake status metrics or
  emoji-as-chrome. Use inline recoverable states (loading/empty/error/offline),
  labelled forms, focus-trapped/restored dialogs, stable busy submits and
  120–220ms motion that respects `prefers-reduced-motion`.
- **Honest verification:** report what was actually run; desktop emulation is
  not physical-device testing; static checks are tripwires, not full proofs.

## Scripts

All scripts resolve relative to `$SKILL_DIR` and work through installed
symlinks from any working directory. They have no bundled runtime dependencies.
Optional Playwright/axe-core are used only when present.

### `install.mjs` / `install.sh` / `install.ps1`

Install, verify, update or uninstall the skill for one or more agents.

```bash
node scripts/install.mjs --all
node scripts/install.mjs --all --copy --dry-run
node scripts/install.mjs --check --all
node scripts/install.mjs --scope project --project-dir ./my-app --all
node scripts/install.mjs --dest ~/.my-skills/katachi --copy
node scripts/install.mjs --all --uninstall
```

Options: `--agent <list>` (`auto`, `all`, `agents`, `opencode`, `codex`,
`claude`, `cursor`, `gemini`, `copilot`), `--all`, `--scope user|project`,
`--project-dir <dir>`, `--dest <path>`, `--copy`, `--symlink`,
`--mode symlink|copy`, `--force`, `--dry-run`, `--check`, `--uninstall`,
`--json`, `--no-verify`, `--quiet`, `--version`, `--help`.

### `scaffold.mjs`

Create a neutral accessible starter app.

```bash
node scripts/scaffold.mjs --root ./my-app --name "My App"
node scripts/scaffold.mjs --root ./my-app --name "My App" --slug my-app --dry-run
```

Options: `--root <dir>` (default cwd), `--name <name>` (max 48 chars, default
`New App`), `--slug <slug>`, `--force`, `--dry-run`/`-n`, `--json`, `--help`.
Other existing files in the target directory are left untouched; scaffold files
are refused unless `--force` is given.

### `audit-ui.mjs`

Zero-dependency static UI tripwire for accessibility, responsive, performance,
security and token hygiene risks.

```bash
node scripts/audit-ui.mjs --root <app-dir> --strict
node scripts/audit-ui.mjs --root <app-dir> --format json
node scripts/audit-ui.mjs --root <app-dir> --categories a11y,responsive
node scripts/audit-ui.mjs --root <app-dir> --ignore vendor --include-tests
```

Options: `--root <dir>` (default cwd), `--format text|json` (or `--json`),
`--categories a11y,responsive,perf,security,tokens`, repeatable `--ignore`,
`--include-tests`, `--strict`, `--help`. It checks labels/alt/landmarks/headings,
target/zoom hints, inline handlers, `javascript:`/unsafe sinks, mixed content,
weak CSP meta, remote fonts, image dimensions, raw colors, `100vh`/fixed widths,
inline script/style blocks and comment/string-aware JS lexing. `--strict` fails
on warnings. It is a heuristic static check; pair it with browser/manual review.

### `check-pwa.mjs`

Static PWA gate for shell or full tiers.

```bash
node scripts/check-pwa.mjs --root <app-dir> --tier shell
node scripts/check-pwa.mjs --root <app-dir> --tier full --json
```

Options: `--root <dir>`, `--tier shell|full` (default `shell`), `--manifest
<path>`, `--service-worker <path>`, `--json`, `--help`. It discovers or validates
manifests (relative `./`, containment/traversal, real PNG CRC/dimensions, BOM),
service-worker cache/cleanup/fetch/skipWaiting/registration heuristics and PWA
HTML meta. Pair with production-build browser checks; static checks cannot prove
offline behavior on real devices.

### `check-headers.mjs`

Live security header and cookie check.

```bash
node scripts/check-headers.mjs --url http://localhost:4173/ --json
node scripts/check-headers.mjs --url https://app.example --strict --timeout 10000
```

Options: `--url <url>` (required), `--strict`, `--timeout <ms>`, `--json`,
`--help`. Checks CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP,
CORP and cookie flags, and requires HTTPS for non-localhost production URLs.
It is a header tripwire, not a penetration test.

### `verify-web.mjs`

Real browser verification using an existing Playwright installation.

```bash
node scripts/verify-web.mjs --url http://localhost:4173/ \
  --browsers chromium,webkit --themes light,dark \
  --viewports 320x568,390x844,1440x900 \
  --screenshots /tmp/katachi-shots --strict
```

Playwright resolution: install it in the target app (`npm i -D playwright`),
pass `--playwright <module-path>` or set `KATACHI_PLAYWRIGHT`. Optional axe-core:
install it in the app, set `KATACHI_AXE_CORE`, or disable with `--no-axe`.
Options: `--url`, `--paths a,b`, `--browsers` (default `chromium,webkit`),
`--viewports` (default `320x568,390x844,768x1024,1440x900`), `--themes` (default
`light,dark`), `--timeout`, `--wait <ms>`, `--reduced-motion`,
`--screenshots <dir>`, `--playwright <path>`, `--no-axe`, `--json`, `--strict`,
`--help`.

It checks horizontal overflow, visible main/heading structure, duplicate IDs,
labels/accessible names, image alt, target-size warnings, console/page errors
and optional axe WCAG rules across browsers, viewports and themes. `--strict`
fails on warnings. Emulation is not physical iPhone/Android/iPad acceptance.

### `validate-skill.mjs` and `validate-evals.mjs`

Validate the skill package and evaluation data.

```bash
node scripts/validate-skill.mjs [--root <dir>] [--json]
node scripts/validate-evals.mjs [--root <dir>] [--json]
```

`validate-skill` checks required files, frontmatter/trigger description,
`SKILL.md` size, relative links, runtime portability and standalone rules,
secret patterns and machine-specific path leaks. `validate-evals` checks trigger
queries, capability case definitions, graders and regex/metachar safety.

### `run-trigger-evals.mjs`

Reproducible trigger evaluation for the skill description.

```bash
node scripts/run-trigger-evals.mjs --dry-run
node scripts/run-trigger-evals.mjs --trials 3 --out evals/results/trigger
node scripts/run-trigger-evals.mjs --model <provider/model#variant> --json
```

Options: `--trials N` (default 3), `--concurrency N` (default 3), `--queries
<json>`, `--out <dir>`, `--config <opencode.json>`, `--model
<provider/model#variant>`, `--timeout <ms>`, `--dry-run`, `--json`. Requires
`opencode` and login data on PATH; runs in a temporary HOME/config containing
only providers/model (no plugins, memories or tools), asks YES/NO for each query
and deletes temporary sessions. Output goes under ignored `evals/results/`.
You only need this when changing the trigger description.

### `run-evals.mjs`

Capability evaluation harness comparing `with_skill` and `baseline` runs.

```bash
node scripts/run-evals.mjs --case standalone-ui-audit --dry-run
node scripts/run-evals.mjs --case standalone-ui-audit --configs with_skill,baseline --trials 1
node scripts/run-evals.mjs --regrade <runRoot> --grader-model <model>
```

Options: `--case <name|all>`; `--configs with_skill,baseline`; `--trials N`
(default 3); repeatable `--workspace case=/dir` for app cases (disposable copy,
never production); `--out <dir>`; `--model <provider/model#variant>`;
`--grader-model <model>`; `--timeout <ms>`; `--concurrency N`; `--no-grade`;
`--keep-workspaces`; `--regrade <dir>`; `--dry-run`; `--json`. Built-in cases
include `standalone-ui-audit` (synthetic flawed checkout fixture) and empty
`new-svelte-pwa-status` and `quick-reading-list`; `lab-ask-status` is provisional
and skipped by `--all`. For build cases, changed/created workspace files are
saved under ignored results and included in grader evidence. The implementer
timeout is capped by the case's `prompt.md` `timeout_seconds` when present
(`max_turns` is validated/planned metadata; the OpenCode CLI does not enforce
it). Requires OpenCode + login data; results/transcripts are saved under ignored
`evals/results/`. See [docs/EVALUATION.md](docs/EVALUATION.md) and
[docs/MULTI_MODEL_EVALS.md](docs/MULTI_MODEL_EVALS.md).

### `evolve.mjs`

Capability self-check and regression gate.

```bash
node scripts/evolve.mjs                       # standard self-check
node scripts/evolve.mjs --strict              # warnings fail
node scripts/evolve.mjs --with-browser        # needs KATACHI_PLAYWRIGHT
node scripts/evolve.mjs --with-trigger --trigger-trials 3
node scripts/evolve.mjs --update-baseline --record
```

Options: `--with-browser` (set `KATACHI_PLAYWRIGHT`), `--with-trigger`
(`--trigger-trials 1..5`), `--strict`, `--dry-run`, `--json`,
`--update-baseline`, `--record`, `--out <dir>`, `--baseline <file>`, `--log
<file>`, `--stale-days 180`, `--help`. It runs validators, tests, starter
audit/PWA, header check, installer dry-run, package dry-run, baseline compare
and staleness checks; reports are written under ignored
`evals/results/evolution/`. `--update-baseline` is explicit and should be used
only after reviewing results.

### `package-skill.mjs`

Build a deterministic skill payload archive.

```bash
node scripts/package-skill.mjs
node scripts/package-skill.mjs --out dist --json --dry-run
```

Creates `katachi-<version>.tgz` and `.sha256` in `dist/` (includes `SKILL.md`,
`README.md`, `GUIDE.md`, `CHANGELOG.md`, `NOTICE.md`, installers, `package.json`,
`references/`, `assets/`, `scripts/`, `tests/`, `evals/`, `docs/`; excludes
`.git`, `node_modules`, results/workspaces, `contributions/`, `dist/`). Requires
`tar`. Options: `--out <dir>`, `--json`, `--dry-run`, `--help`.

### npm scripts

```bash
npm run verify          # validate-skill + validate-evals + tests
npm test                # Node test suite
npm run validate        # validate-skill
npm run validate:evals  # validate-evals
npm run audit:ui        # audit-ui
npm run check:pwa       # check-pwa
npm run audit:headers   # check-headers
npm run verify:web      # verify-web
npm run scaffold        # scaffold
npm run install:skill   # install
npm run eval:trigger    # trigger evals
npm run eval:capability # capability evals
npm run evolve          # evolution self-check
npm run package:skill   # build .tgz + .sha256
```

## Verification and evidence

### Definition of done

A UI task is complete only when:

1. The target app's relevant build/typecheck/lint/unit/integration/e2e checks
   pass (or unavailable suites are explicitly reported).
2. Changed routes/states have been inspected in a batched pass at 320/390 mobile,
   tablet and desktop widths, both themes, 200% text zoom/reflow, reduced motion,
   keyboard/focus and screen-reader-relevant structure.
3. No horizontal overflow, clipped controls/text, console errors, missing
   labels, keyboard traps, contrast failures, focus loss or
   architecture/platform violations remain.
4. Performance and security checks relevant to the change are measured/verified;
   PWA tier rules hold when applicable; no secrets/private data in UI, storage,
   logs, caches or screenshots.
5. The result uses the app's tokens/profile identity, respects platform/browser
   conventions and is documented with commands run, evidence and remaining
   limitations.
6. Scenario parameters, token scales and component inventory/states are recorded
   in `DESIGN.md`/profile or explicitly reported as gaps with a fix plan.

### Evidence layers

1. **Package checks:** `npm run verify` — validators + Node test suite.
2. **Starter checks:** scaffold, then `audit-ui` and `check-pwa` on the starter.
3. **Browser checks:** `verify-web` with Playwright (Chromium/WebKit) and
   optional axe-core; inspect screenshots yourself.
4. **Live header checks:** `check-headers` against the served app.
5. **App checks:** the target repository's typecheck/lint/tests/build/e2e.
6. **Evolution gate:** `npm run evolve` compares results with
   `evals/evolution-baseline.json`.
7. **Capability/trigger evidence:** eval harnesses and recorded results in
   `docs/EVALUATION_LOG.md` and `docs/MULTI_MODEL_EVALS.md`.

### CI

The GitHub Actions workflow in `.github/workflows/validate.yml` runs on push,
pull requests, manual dispatch and a weekly schedule across Ubuntu and macOS ×
Node 20 and 24. It runs `npm run verify`, `npm run evolve` and an installer
dry-run. CI covers the static/validator/test/evolution/installer layers; it does
not install Playwright or run live browser/axe checks. Check local browser
results and document gaps before making visual or device claims.

### How to know Katachi is working

| What you want to know | Check / evidence | Pass means |
| --- | --- | --- |
| Skill package is structurally valid | `npm run verify` | Validator finds required files/links/frontmatter/standalone rules; evals validate; all Node tests pass |
| Skill hasn't regressed | `npm run evolve` (or `--strict`) | Same checks plus starter audit/PWA, headers, installer/package dry-runs and baseline comparison pass |
| Static checks catch real bugs | `tests/audit-ui.test.mjs` / `node scripts/audit-ui.mjs` on a fixture | Bad fixture fails with expected rules; starter passes `--strict` |
| Browser checks work on the starter | `KATACHI_PLAYWRIGHT=<path> npm run evolve -- --with-browser` | Chromium/WebKit runs finish with zero errors (warnings reported honestly) |
| Skill triggers for UI requests | `node scripts/run-trigger-evals.mjs --dry-run` or recorded results in `docs/EVALUATION_LOG.md`/`docs/MULTI_MODEL_EVALS.md` | Exact description + queries classify positives/negatives as expected (re-run when description changes) |
| Skill improves an agent's work vs no skill | `run-evals.mjs --case standalone-ui-audit` or `--case quick-reading-list` (costs model calls) or recorded results | With-skill score exceeds baseline on the fixture/project; read limits before generalizing |
| It works on your existing app | `audit-ui`, `check-pwa`, `check-headers`, `verify-web` + app tests on the target; inspect screenshots | No overflow/console errors, checks pass or gaps are explained, findings cite files/states; limitations recorded |
| It works on a new app | `scaffold` → serve → `audit-ui --strict`, `check-pwa --tier shell`, `verify-web` | Starter checks pass; replace demo content and re-run checks |
| CI is healthy | GitHub Actions run on push/PR/weekly | Ubuntu/macOS × Node 20/24 `verify`, `evolve`, installer dry-run all green |

No single command proves every UI is perfect: static tripwires, tests, browser
checks, model evaluations and human review are separate evidence layers. Record
actual commands/results and untested devices/assistive tech honestly.

### Limits to report honestly

- Static scripts (`audit-ui`, `check-pwa`, `check-headers`, validators) are
  tripwires, not complete proofs of accessibility, security or runtime quality.
- Desktop WebKit/Chromium emulation is not physical iPhone/iPad/Android testing;
  screen readers, real devices, Windows/Linux native behavior and performance on
  target hardware need their own evidence when relevant.
- Playwright and axe-core are optional external tools and are not bundled.
- Current evaluation status is recorded in [docs/EVALUATION_LOG.md](docs/EVALUATION_LOG.md):
  full 3-trial multi-case capability runs and independent human visual review
  are still tracked as pending rather than claimed.
- `install.ps1` mirrors the POSIX installer but has not been executed on a
  Windows host.

## References and profiles

| Area | Reference |
| --- | --- |
| Design workflow, art direction, craft floor, audit rubric/severity | `references/craft.md` |
| Shared design law (tokens, themes, typography, layout, controls, states, motion, privacy) | `references/house-rules.md` |
| Design scales and parameters: token layers, type scale/measure, spacing/sizing/density, radius/elevation/z-index, data-viz palette, motion, icon/asset sizes | `references/design-scales.md` |
| Component inventory: actions, links, forms/inputs, overlays/feedback, data tables/charts/content, media/chat, layout primitives, states/keyboard/ARIA/responsive acceptance | `references/components.md` |
| Scenario parameters: archetypes (console, reading, editor, chat/assistant, media, settings/security, auth, wizard/import, analytics, marketing, offline, embedded/native), modifiers and gap audit procedure | `references/scenarios.md` |
| UX, flows, IA, forms, feedback, onboarding, permissions, content strategy/microcopy, i18n, usability | `references/ux.md` |
| Screen/state recipes (shells, auth, lists, detail/editor/player/recorder, settings, dialogs, tables, PWA) | `references/screens.md` |
| Accessibility: WCAG 2.2 AA, WAI-ARIA APG, keyboard/focus, contrast/targets, forms/errors, motion, screen readers | `references/accessibility.md` |
| Multi-device/platform design: Apple HIG (iOS/iPadOS/macOS), Material 3/Android, adaptive classes/desktop web | `references/platforms.md` |
| Native implementation notes: SwiftUI/UIKit, Jetpack Compose/Material 3, Windows/Fluent/GTK | `references/native-platforms.md` |
| Mobile-native PWA UI/UX + desktop compatibility: app shell/navigation, touch/gestures/keyboard/safe areas, sheets/pickers, install/launch/offline/update UX, desktop rail/split/hover/keyboard, verification and anti-patterns | `references/pwa-mobile-native.md` |
| Browser compatibility/verification: Safari/WebKit, Chrome/Chromium, Firefox, iOS web caveats | `references/browsers.md` |
| Performance: Core Web Vitals LCP/INP/CLS, fonts/images/JS/animation/network/measurement | `references/performance.md` |
| Security: XSS/sanitization, CSP/headers, CSRF/OIDC/secrets, uploads, third-party/SRI, service-worker/cache safety | `references/security.md` |
| Testing playbook: layers, matrices, Playwright/axe/Lighthouse recipes, evidence hygiene | `references/testing.md`, `references/verification.md` |
| PWA tiers, manifest/SW/offline/update/security rules | `references/pwa.md` |
| Offline PWA apps (Tier 2): explicit downloads, IndexedDB schema/owner scoping, outbox/idempotency/conflicts/sync UX, quota/eviction/logout, offline testing | `references/offline-pwa.md` |
| Security hardening: HttpOnly/Secure/SameSite cookies vs localStorage tokens, CSRF/CORS/OIDC, storage rules, CSP/headers, uploads/SSRF, PWA security, major/minor checklist | `references/security-hardening.md` |
| Neutral starter identity/tokens | `references/starter-profile.md`, `assets/starter/` |
| Stack recipes: SvelteKit, Go-embedded vanilla, Vue/Tailwind, React/Tailwind/Radix, Hugo/Pagefind | `references/stacks/` |
| House app profiles: Reader, Buzz, Speak, Lab, Orva, Cairn, firstfinger | `references/apps/` |
| Templates: design profile/DESIGN.md, UI audit report, starter app | `assets/` |

Stack rules live in `references/stacks/README.md`; app profile notes include
known identity, platform, PWA status and recorded drift/debt.

## Evolution and evaluation

Katachi is evidence-gated: changes should be tested and compared with the stored
baseline instead of silently changing behavior.

```bash
npm run evolve
npm run evolve -- --strict
KATACHI_PLAYWRIGHT=/path/to/playwright npm run evolve -- --with-browser
node scripts/evolve.mjs --record
node scripts/evolve.mjs --update-baseline
```

- `evals/evolution-baseline.json` stores minimum tests, file/size limits and
  starter checks; `--update-baseline` refreshes it only after review.
- [docs/EVOLUTION.md](docs/EVOLUTION.md) describes the evidence ladder, update
  loop, cadence and safe self-update boundaries.
- [docs/EVOLUTION_LOG.md](docs/EVOLUTION_LOG.md) and
  [docs/EVALUATION_LOG.md](docs/EVALUATION_LOG.md) record runs and limits.
- [docs/EVALUATION.md](docs/EVALUATION.md) describes trigger/capability
  evaluation; [docs/MULTI_MODEL_EVALS.md](docs/MULTI_MODEL_EVALS.md) records
  DeepSeek/Claude/GPT cross-model runs.
- Evolution does not autonomously push, publish, deploy or rewrite history.
  Hosting/publication and baseline refreshes remain explicit owner actions.

## Repository layout and docs

```text
SKILL.md                 # agent entrypoint (<400 lines, progressive disclosure)
GUIDE.md                 # this full manual
README.md                # short overview and quick start
install.sh/install.ps1   # cross-agent installer wrappers
references/              # design scales, components, scenarios, platform/browser/testing rules
  stacks/                # framework recipes
  apps/                  # focused app profiles
assets/                  # profile/audit templates + starter app
scripts/                 # installer, scaffold, checks, evals, evolution, packaging
tests/                   # Node tests for scripts/validators
evals/                   # trigger queries, capability cases/fixtures/graders
docs/                    # research, decisions, evaluation/evolution logs, handoff
contributions/           # historical review notes (non-runtime)
CHANGELOG.md / NOTICE.md
```

Docs: [RESEARCH.md](docs/RESEARCH.md) (background and standards),
[DECISIONS.md](docs/DECISIONS.md) (locked decisions and rationale),
[HANDOFF.md](docs/HANDOFF.md) (history), [GAP_AUDIT.md](docs/GAP_AUDIT.md)
(scale/component/scenario coverage audit), [EVALUATION.md](docs/EVALUATION.md),
[EVOLUTION.md](docs/EVOLUTION.md), [MULTI_MODEL_EVALS.md](docs/MULTI_MODEL_EVALS.md).

## Troubleshooting

- **Agent doesn't pick up the skill:** start a new session or list available
  skills. Confirm `~/.agents/skills/katachi/SKILL.md` exists
  (`node scripts/install.mjs --check --all`). Explicitly say “Use Katachi” or
  point the agent at `SKILL.md`.
- **Need it only in one project:** install with
  `./install.sh --scope project --project-dir <repo> --all`; no global install
  is required.
- **Node errors:** use Node.js 20 or newer. Run `npm run verify` from the
  repository root; tests are discovered from `tests/`.
- **Browser check skipped:** install Playwright in the app (`npm i -D
  playwright`) or pass `--playwright <path>` / set `KATACHI_PLAYWRIGHT`.
  Install axe-core in the app or set `KATACHI_AXE_CORE` for accessibility rules;
  otherwise it is skipped without failing.
- **PWA check fails:** confirm the tier (`shell` vs `full`), manifest path and
  service-worker path; use `--manifest`/`--service-worker` for non-standard
  layouts and pair with production browser checks.
- **Existing app has no profile:** use `references/starter-profile.md` and the
  app's own tokens/docs; profiles are not required for support.
- **Installer conflict:** run `--dry-run` first. Existing unmanaged files require
  `--force`, which creates a backup before replacing; `--uninstall` removes only
  managed entries.
- **Windows install:** use `install.ps1`; note it has not been verified on a
  Windows host in this repository.

## Boundaries and standards

- Never store secrets, credentials, real personal data, private URLs or private
  screenshots in the skill, fixtures, logs or commits; use synthetic fixtures.
- Destructive actions and installer backups are explicit; no silent data loss.
- Report untested devices, screen readers, performance and platform behavior
  honestly; browser emulation is not physical-device acceptance.
- Katachi ships no external runtime binary and composes with no other design
  skill. Optional app/browser tools are used only for evidence when available.
- Standards referenced: Apple HIG/Accessibility, Material Design 3/Android
  adaptive/accessibility guidance, W3C WCAG 2.2/WAI-ARIA APG, MDN/Web Platform
  Baseline, web.dev Core Web Vitals, OWASP Cheat Sheets/ASVS and Agent Skills
  conventions.
- The repository is maintained as an independent skill; see [NOTICE.md](NOTICE.md)
  for provenance and independence notes.
