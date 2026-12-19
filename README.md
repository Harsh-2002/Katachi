# Katachi

**Standalone UI/UX, design, accessibility, multi-device, performance, security, PWA and UI-verification skill.**

Katachi (`形` — form, shape, appearance) is a complete, independent design skill for coding agents. Give an agent an idea, an existing screen, or a UI audit request; Katachi supplies the design workflow, app profiles, platform/browser rules, quality floor, audit scripts and verification gates. It does **not** require Impeccable or any other design skill/binary at runtime. (Its workflow was inspired in part by the Impeccable skill, Apache-2.0, Paul Bakaus; all Katachi text and scripts are self-contained.)

## Install (one line, any agent)

From this checkout, run:

```bash
./install.sh --all
```

Or from any directory: `bash /path/to/Katachi/install.sh --all`

- **Canonical cross-agent path:** `~/.agents/skills/katachi` — read by OpenCode, Codex CLI, Cursor, GitHub Copilot, Gemini CLI and other Agent Skills-compatible tools.
- **Claude Code:** `~/.claude/skills/katachi` is symlinked to the canonical skill by the installer.
- **`--all`** also creates compatibility links for Cursor, Gemini CLI and Copilot (`~/.cursor/skills`, `~/.gemini/skills`, `~/.copilot/skills`). Default `auto` only links compatibility dirs that already exist.
- **Self-contained copy** (doesn't depend on this checkout): `./install.sh --all --copy`
- **Preview:** `./install.sh --all --dry-run` (writes nothing) · **Check installed copy (after install):** `node scripts/install.mjs --check --all` · **Uninstall:** `./install.sh --all --uninstall` (removes canonical + all managed compatibility links)
- **Project install:** `./install.sh --scope project --project-dir /path/to/repo --all` → `.agents/skills/katachi` + `.claude/skills/katachi` link.
- **Custom location:** `./install.sh --dest /path/to/katachi --copy`

The installer never clobbers unrelated files: conflicting targets fail unless `--force`, which moves the old target to a timestamped backup first. Requires Node.js 20+ (and `git` only for remote install).

When this repository is hosted, the same wrapper works over curl (it clones to a temporary directory and installs a self-contained **copy** so no links dangle):

```bash
curl -fsSL <raw-url>/install.sh | KATACHI_GIT_URL=<repo-url> sh -s -- --all
```

## Verify the skill (one line)

```bash
npm run verify
```

That runs `validate-skill.mjs`, `validate-evals.mjs` and the full Node test suite (validators, PWA checker, static UI audit, cross-agent installer in temp homes, symlink CLI execution). Individual checks:

```bash
node scripts/validate-skill.mjs
node scripts/validate-evals.mjs
npm test
./install.sh --all --dry-run          # preview installation (no writes)
./install.sh --all && node scripts/install.mjs --check --all   # install, then verify installed copy
```

## Use it with an agent

Once installed, just describe the work naturally — the skill description triggers for UI/UX/design requests. Examples:

- “Use Katachi to build my private backup dashboard from this idea — installable on iPhone and Android, with light/dark themes and accessible confirmations.”
- “Audit the settings screen with Katachi: check Safari/Chrome, keyboard/focus, contrast, 320px, and Core Web Vitals.”
- “Fix the mobile overflow and VoiceOver labels on the Reader library using Katachi.”
- “Review this repo's UI for Apple HIG/Material 3 conventions, performance and front-end security.”

Agents that do not auto-load skills can be pointed at the installed `SKILL.md` (`~/.agents/skills/katachi/SKILL.md` or `~/.claude/skills/katachi/SKILL.md`). Katachi finds the target app profile or uses its neutral starter identity, reads the repo tokens/design docs, chooses the right workflow, and records evidence/limits.

## Audit and test any web UI

Use the skill checkout or installed path (`SKILL_DIR="$HOME/.agents/skills/katachi"`, or `~/.claude/skills/katachi` for Claude Code):

```bash
SKILL_DIR="${SKILL_DIR:-$HOME/.agents/skills/katachi}"
node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir>                    # static a11y/responsive/perf/security/token tripwire
node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir> --format json --strict
node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app-dir> --tier shell --json
node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app-dir> --tier full
```

`audit-ui.mjs` is a zero-dependency heuristic scanner (semantic labels/alt/landmarks/headings, target/zoom hints, inline handlers, `javascript:`/unsafe sinks, mixed content, CSP weak meta, remote fonts, image dimensions, raw colors, 100vh/fixed widths, inline script/style blocks, JS/CSS comment/string-aware lexing). `check-pwa.mjs` validates every `.webmanifest` (including `./` relative embedded apps, BOMs, real PNG dimensions/CRC, path traversal), service-worker cache/cleanup/fetch/skipWaiting heuristics, registration discovery and PWA HTML meta. **They are tripwires, not proof of visual/assistive/runtime quality** — pair them with the browser, accessibility, performance, security and PWA checks in the references and the target app's real test suite.

## What Katachi covers

| Area | Reference |
| --- | --- |
| Design workflow, art direction, craft floor, audit rubric, severity | `references/craft.md` |
| Shared design law (tokens, themes, typography, layout, controls, states, motion, privacy) | `references/house-rules.md` |
| UX, flows, IA, forms, feedback, onboarding, permissions, content strategy/microcopy, i18n, usability testing | `references/ux.md` |
| Screen/state recipes (shells, auth, lists, detail/editor/player/recorder, settings, dialogs, tables, PWA surfaces) | `references/screens.md` |
| Accessibility: WCAG 2.2 AA, WAI-ARIA APG, keyboard/focus, contrast/targets, forms/errors, motion, VoiceOver/NVDA/TalkBack protocol | `references/accessibility.md` |
| Multi-device/platform design: Apple HIG (iOS/iPadOS/macOS), Material 3/Android, adaptive window classes, desktop web | `references/platforms.md` |
| Browser compatibility and verification: Safari/WebKit, Chrome/Chromium, Firefox, iOS web caveats | `references/browsers.md` |
| Performance: Core Web Vitals (LCP/INP/CLS), fonts/images/JS/animation/network/measurement | `references/performance.md` |
| Security: XSS/sanitization, CSP/headers, CSRF/OIDC/secrets, uploads, third-party/SRI, service-worker/cache safety | `references/security.md` |
| Testing/verification playbook: layers, matrices, Playwright/axe/Lighthouse recipes, evidence hygiene | `references/testing.md`, `references/verification.md` |
| PWA tiers, manifest/SW/offline/update/security rules | `references/pwa.md` |
| Neutral starter identity/tokens for any generic project | `references/starter-profile.md` |
| Stack recipes: SvelteKit, Go-embedded vanilla, Vue/Tailwind, React/Tailwind/Radix, Hugo/Pagefind | `references/stacks/` |
| House app profiles: Reader, Buzz, Speak, Lab/Ask Lab, Orva, Cairn, firstfinger | `references/apps/` |
| Templates: design profile/DESIGN.md, UI audit report | `assets/` |
| Scripts: installer, skill/eval validators, PWA gate, UI audit | `scripts/` + `install.sh` |

## Layout

```text
SKILL.md                       # standalone agent entrypoint (<400 lines; progressive disclosure)
install.sh                     # one-line cross-agent installer wrapper
references/
  craft.md ux.md screens.md house-rules.md
  accessibility.md platforms.md browsers.md
  performance.md security.md testing.md verification.md pwa.md
  starter-profile.md
  stacks/                      # sveltekit, vanilla-go-embed, vue-tailwind, react-tailwind, hugo
  apps/                        # reader, buzz, speak, lab, orva, cairn, firstfinger
assets/                        # design-profile.template.md, audit-report.template.md
scripts/                       # install.mjs, validate-skill.mjs, validate-evals.mjs, audit-ui.mjs, check-pwa.mjs
tests/                         # Node tests (validators, checker, audit, installer, symlink CLI)
evals/                         # trigger queries + capability cases/graders
docs/                          # research, decisions, evaluation protocol/log, handoff history
contributions/                 # raw historical session review notes (non-runtime)
```

## Design, standards and independence

- Katachi composes with no other design skill and ships no external binary; optional app/browser tools (the repo's test runner, Playwright, axe, Lighthouse) are only used when available for evidence.
- Standards referenced: Apple Human Interface Guidelines/Accessibility, Material Design 3 and Android adaptive/accessibility guidance, W3C WCAG 2.2 / WAI-ARIA APG, MDN/Web Platform Baseline, web.dev Core Web Vitals, OWASP Cheat Sheets/ASVS, Agent Skills specification conventions.
- Validators enforce standalone runtime behavior: runtime files may not mandate the external design skill/other design-skill directives or contain machine-specific absolute paths; all CLI scripts resolve through installed symlinks from any working directory. (Heuristic checks are documented in `docs/EVALUATION_LOG.md`; human review still matters.)

## Boundaries and privacy

- Never store secrets, credentials, real household/personal data, private URLs or private screenshots in the skill, app fixtures, logs or commits; use synthetic fixtures.
- Destructive actions/installer backups are explicit; no silent data loss.
- Browser emulation (desktop WebKit/Chromium) is not physical iPhone/Android acceptance; report untested devices/screen readers/performance limits honestly.
- Local/private repository by default: no remote/push or shared publication unless the owner explicitly configures one.
