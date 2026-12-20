# Katachi

**Standalone UI/UX, design, accessibility, multi-device, performance, security, PWA and UI-verification skill.**

Katachi (`形` — form, shape, appearance) is a complete, independent design skill for coding agents. Give an agent an idea, an existing screen, or a UI audit request; Katachi supplies the design workflow, app profiles, platform/browser rules, quality floor, starter kit, audit scripts and verification gates. It does **not** require Impeccable or any other design skill/engine at runtime. (Inspired in part by the Impeccable skill, Apache-2.0, Paul Bakaus; all Katachi text/scripts are self-contained — see `NOTICE.md`.)

## Install (one line, any agent)

From this checkout:

```bash
./install.sh --all
```

Or from any directory: `bash /path/to/Katachi/install.sh --all`

Windows PowerShell (wrapper mirrors the POSIX installer; verify on a Windows host before relying on it — CI here runs Linux/macOS):

```powershell
powershell -ExecutionPolicy Bypass -File .\install.ps1 --all
```

- **Canonical cross-agent path:** `~/.agents/skills/katachi` — read by OpenCode, Codex CLI, Cursor, GitHub Copilot, Gemini CLI and other Agent Skills-compatible tools.
- **Claude Code:** `~/.claude/skills/katachi` links to the canonical path. `--all` also creates compatibility links for Cursor, Gemini CLI and Copilot (`~/.cursor/skills`, `~/.gemini/skills`, `~/.copilot/skills`); default `auto` only links compatibility dirs that already exist.
- **Self-contained copy:** `./install.sh --all --copy` · **Preview:** `--dry-run` writes nothing · **Check installed copy:** `node scripts/install.mjs --check --all` · **Uninstall:** `./install.sh --all --uninstall` removes canonical + all managed links.
- **Project install:** `./install.sh --scope project --project-dir /path/to/repo --all` → `.agents/skills/katachi` + `.claude/skills/katachi` link.
- **Custom location:** `./install.sh --dest /path/to/katachi --copy`.

The installer never clobbers unrelated files: conflicts require `--force`, which backs up the old target first. Requires Node.js 20+ (and `git` only for remote install).

When this repository is hosted, the same wrapper works over curl (it clones to a temp dir and installs a self-contained **copy** so no links dangle):

```bash
curl -fsSL <raw-url>/install.sh | KATACHI_GIT_URL=<repo-url> sh -s -- --all
```

Local package artifact (`.tgz` + `.sha256`, excludes local artifacts/history) can be built with `npm run package:skill` → `dist/katachi-0.4.1.tgz`.

## Verify the skill

```bash
npm run verify
```

Runs `validate-skill.mjs`, `validate-evals.mjs` and the Node test suite (validators, PWA checker, static UI audit, headers, installer in temp homes, symlink CLI execution, scaffold, eval harness dry-runs, package builder). Individual checks:

```bash
node scripts/validate-skill.mjs
node scripts/validate-evals.mjs
npm test
./install.sh --all --dry-run
./install.sh --all && node scripts/install.mjs --check --all
```

## Start a new project

```bash
node scripts/scaffold.mjs --root ./my-app --name "My App"
```

Creates a neutral accessible starter (refuses to overwrite unless `--force`): token-based light/dark CSS, semantic shell, skip link, `aria-current`, accessible labelled form/status/empty/offline states, responsive mobile-first layout, `DESIGN.md`, starter README, Tier-1 `manifest.webmanifest`, versioned service worker, registration and 192/512/maskable/Apple PNG icons. Run audit/PWA checks on it immediately:

```bash
node scripts/audit-ui.mjs --root ./my-app --strict
node scripts/check-pwa.mjs --root ./my-app --tier shell
```

## Use it with an agent

Once installed, describe the work naturally — the skill description triggers for UI/UX/design requests:

- “Use Katachi to build my private backup dashboard from this idea — installable on iPhone and Android, light/dark themes, accessible confirmations.”
- “Audit the settings screen with Katachi: Safari/Chrome, keyboard/focus, contrast, 320px, Core Web Vitals and security.”
- “Fix the mobile overflow and VoiceOver labels on the Reader library using Katachi.”
- “Review this repo's UI for Apple HIG/Material 3 conventions, performance and front-end security.”

Agents that do not auto-load skills can be pointed at `~/.agents/skills/katachi/SKILL.md` (Claude Code: `~/.claude/skills/katachi/SKILL.md`). Katachi resolves the target app profile or uses the neutral starter identity, follows the repo's tokens/design docs, chooses the right workflow, and records evidence/limits.

## Audit and verify any web UI

Use the skill checkout or installed path:

```bash
SKILL_DIR="${SKILL_DIR:-$HOME/.agents/skills/katachi}"
node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir> [--strict] [--format json]
node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app-dir> --tier shell|full [--json]
node "$SKILL_DIR/scripts/check-headers.mjs" --url https://app.example [--strict] [--json]
node "$SKILL_DIR/scripts/verify-web.mjs" --url http://localhost:4173/ --browsers chromium,webkit [--screenshots dir] [--strict]
```

- `audit-ui.mjs` — zero-dependency static tripwire (semantic labels/alt/landmarks/headings, target/zoom hints, inline handlers, `javascript:`/unsafe sinks, mixed content, weak CSP meta, remote fonts, image dimensions, raw colors, 100vh/fixed widths, inline script/style blocks, comment/string-aware JS lexing).
- `check-pwa.mjs` — validates every `.webmanifest` (relative `./`, containment/traversal, real PNG CRC/dimensions, BOM), service-worker cache/cleanup/fetch/skipWaiting/registration heuristics, PWA HTML meta.
- `check-headers.mjs` — live fetch of CSP/HSTS/nosniff/Referrer-Policy/Permissions-Policy/COOP/CORP and cookie flags.
- `verify-web.mjs` — real browser runs via an existing Playwright installation (`npm i -D playwright` in the app, or `--playwright`/`KATACHI_PLAYWRIGHT`): browsers × viewports × themes, horizontal overflow, visible main, H1/heading jumps, duplicate IDs, accessible names, image alt, target-size warnings, console/page errors, optional axe-core (`KATACHI_AXE_CORE`/app dependency), screenshots. Use `--strict` to fail on warnings.

**These are tripwires and targeted checks, not complete proof of visual/assistive/runtime quality.** Pair them with the browser, accessibility, performance, security and PWA verification in the references and the target app's real test suite. Playwright/axe are optional external tools and not bundled.

## Evolution and continuous verification

```bash
npm run evolve                 # deterministic capability self-check + baseline diff
npm run evolve -- --strict     # warnings fail
KATACHI_PLAYWRIGHT=<playwright-module> npm run evolve -- --with-browser
node scripts/evolve.mjs --record   # append evidence to docs/EVOLUTION_LOG.md
node scripts/evolve.mjs --update-baseline   # explicit baseline refresh after reviewing results
```

See `docs/EVOLUTION.md` for the evidence ladder (structure → scripts/tests → starter audit/PWA → live browser → install/package → trigger descriptions → with/baseline capability eval → human visual review), the update loop, cadence and self-update boundaries. Current evidence is in `docs/EVALUATION_LOG.md`, `docs/EVOLUTION_LOG.md` and `docs/MULTI_MODEL_EVALS.md`; full 3-trial capability runs and independent visual review are still tracked as pending rather than claimed.

## Evaluation tools

```bash
node "$SKILL_DIR/scripts/run-trigger-evals.mjs" --dry-run
node "$SKILL_DIR/scripts/run-trigger-evals.mjs" --trials 3 --out evals/results/trigger
node "$SKILL_DIR/scripts/run-evals.mjs" --case standalone-ui-audit --dry-run
```

- Trigger evaluation isolates model calls in a temp HOME/config (providers/model only, no plugins/memories/tools), asks exact description + query YES/NO, cleans up temporary sessions, writes ignored `evals/results/trigger/`. Requires OpenCode login data + `opencode` on PATH.
- Capability harness runs eval cases in temporary workspaces (fixture/empty cases built in; app cases require `--workspace case=<disposable-copy>`), saves raw transcripts/manifests/changed files under ignored `evals/results/capability/`, and can grade criteria via a separate classifier prompt. `--grader-model` allows an independent model; `lab-ask-status` is provisional and skipped. Full release-gate suites are still pending; see `docs/EVALUATION_LOG.md`.

## What Katachi covers

| Area | Reference |
| --- | --- |
| Design workflow, art direction, craft floor, audit rubric/severity | `references/craft.md` |
| Shared design law (tokens, themes, typography, layout, controls, states, motion, privacy) | `references/house-rules.md` |
| UX, flows, IA, forms, feedback, onboarding, permissions, content strategy/microcopy, i18n, usability | `references/ux.md` |
| Screen/state recipes (shells, auth, lists, detail/editor/player/recorder, settings, dialogs, tables, PWA) | `references/screens.md` |
| Accessibility: WCAG 2.2 AA, WAI-ARIA APG, keyboard/focus, contrast/targets, forms/errors, motion, screen readers | `references/accessibility.md` |
| Multi-device/platform design: Apple HIG (iOS/iPadOS/macOS), Material 3/Android, adaptive classes/desktop web | `references/platforms.md` |
| Native implementation notes: SwiftUI/UIKit, Jetpack Compose/Material 3, Windows/Fluent/GTK | `references/native-platforms.md` |
| Browser compatibility/verification: Safari/WebKit, Chrome/Chromium, Firefox, iOS web caveats | `references/browsers.md` |
| Performance: Core Web Vitals LCP/INP/CLS, fonts/images/JS/animation/network/measurement | `references/performance.md` |
| Security: XSS/sanitization, CSP/headers, CSRF/OIDC/secrets, uploads, third-party/SRI, service-worker/cache safety | `references/security.md` |
| Testing playbook: layers, matrices, Playwright/axe/Lighthouse recipes, evidence hygiene | `references/testing.md`, `references/verification.md` |
| PWA tiers, manifest/SW/offline/update/security rules | `references/pwa.md` |
| Neutral starter identity/tokens | `references/starter-profile.md` + `assets/starter/` |
| Stack recipes: SvelteKit, Go-embedded vanilla, Vue/Tailwind, React/Tailwind/Radix, Hugo/Pagefind | `references/stacks/` |
| House app profiles: Reader, Buzz, Speak, Lab, Orva, Cairn, firstfinger | `references/apps/` |
| Templates: design profile/DESIGN.md, UI audit report, starter app | `assets/` |
| Scripts: installer/scaffold/audit/PWA/headers/browser/evals/package | `scripts/` |

## Layout

```text
SKILL.md                       # standalone agent entrypoint (<400 lines; progressive disclosure)
install.sh / install.ps1       # cross-agent installer wrappers (POSIX / Windows PowerShell)
references/                    # craft, ux, screens, house-rules, accessibility, platforms, native-platforms,
                               # browsers, performance, security, testing, verification, pwa, starter-profile
  stacks/                      # sveltekit, vanilla-go-embed, vue-tailwind, react-tailwind, hugo
  apps/                        # reader, buzz, speak, lab, orva, cairn, firstfinger
assets/                        # design-profile.template.md, audit-report.template.md, starter/
scripts/                       # install, scaffold, validate-skill, validate-evals, audit-ui, check-pwa,
                               # check-headers, verify-web, run-trigger-evals, run-evals, package-skill, evolve
tests/                         # Node tests for every script/validator
evals/                         # trigger queries, capability cases/graders/fixtures
docs/                          # research, decisions, evolution/evaluation protocol+logs, multi-model evals, handoff history
contributions/                 # raw historical session review notes (non-runtime/private history)
CHANGELOG.md / NOTICE.md
```

## Design, standards and independence

- Katachi composes with no other design skill and ships no external runtime binary; optional app/browser tools (app test runner, Playwright, axe, Lighthouse) are only used when available for evidence.
- Standards referenced: Apple HIG/Accessibility, Material Design 3 and Android adaptive/accessibility guidance, W3C WCAG 2.2 / WAI-ARIA APG, MDN/Web Platform Baseline, web.dev Core Web Vitals, OWASP Cheat Sheets/ASVS, Agent Skills conventions.
- Validators enforce standalone runtime behavior: no mandatory external design-skill directives, no machine-specific absolute paths in runtime files, no secret patterns in any included file, CLI scripts resolve through installed symlinks from any working directory. Heuristic checks are documented; human/browser review still matters.

## Boundaries and privacy

- Never store secrets, credentials, real household/personal data, private URLs or private screenshots in the skill, app fixtures, logs or commits; use synthetic fixtures.
- Destructive actions/installer backups are explicit; no silent data loss.
- Browser emulation (desktop WebKit/Chromium) is not physical iPhone/Android/iPad acceptance; report untested devices, screen readers, performance and Windows/Linux native behavior honestly.
- Local/private repository by default: no remote/push or shared publication unless the owner explicitly configures one.
