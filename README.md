# Katachi

Katachi (`形`) is a standalone UI/UX skill for coding agents. It helps an agent
design a new interface or improve an existing one, then verify the result with
real checks for accessibility, responsiveness, performance, security, browsers
and PWAs.

It works with any Agent Skills-compatible coding agent and has no external
design-skill dependency.

## Quick start

Requires Node.js 20+.

Install for all supported agents:

```bash
curl -fsSL https://raw.githubusercontent.com/Harsh-2002/Katachi/main/install.sh \
  | KATACHI_GIT_URL=https://github.com/Harsh-2002/Katachi.git sh -s -- --all
```

Or from a clone:

```bash
./install.sh --all
```

This creates `~/.agents/skills/katachi` and links the Claude Code, Cursor,
Gemini CLI and Copilot skill directories. Preview with `--dry-run`, check with
`node scripts/install.mjs --check --all`, or remove with
`./install.sh --all --uninstall`.

Once installed, ask your agent for UI work normally. Katachi is discovered when
a task matches UI, UX, design, accessibility or front-end quality; you can also
say “Use Katachi to…” or point an agent at
`~/.agents/skills/katachi/SKILL.md`.

## Use it

**New project** — start from a neutral accessible starter with tokens,
light/dark themes, a responsive shell, states and a basic PWA:

```bash
node scripts/scaffold.mjs --root ./my-app --name "My App"
```

**Existing project** — audit, refine or verify without changing the stack:

```bash
SKILL_DIR="$HOME/.agents/skills/katachi"
node "$SKILL_DIR/scripts/audit-ui.mjs" --root ./project --strict
node "$SKILL_DIR/scripts/check-pwa.mjs" --root ./project --tier shell
node "$SKILL_DIR/scripts/check-headers.mjs" --url https://app.example
node "$SKILL_DIR/scripts/verify-web.mjs" --url http://localhost:4173 --browsers chromium,webkit
```

`audit-ui`, `check-pwa` and `check-headers` are zero-dependency static checks.
`verify-web` needs an existing Playwright installation; axe-core is optional.
These are tripwires, not proof of full visual, assistive or device quality.

Katachi covers UI/UX, design systems and token scales, component behavior,
scenario-specific layouts, mobile-native PWA UI/UX with desktop compatibility,
themes, WCAG 2.2 accessibility, Apple HIG and Material 3 conventions, responsive
layouts, Core Web Vitals, front-end security and security hardening (HttpOnly
cookies, CSRF/CSP, storage rules), offline PWA apps, PWAs and cross-browser
testing.

## Verification

```bash
npm run verify     # skill validator, eval validator and tests
npm run evolve     # capability self-check against the recorded baseline
```

## Documentation

- [Full guide](GUIDE.md) — install options, agent workflows, every script, references and evolution.
- [References](references/) — design rules, accessibility, platforms, browsers, performance, security, PWA, testing, stack recipes and app profiles.
- [Evaluation](docs/EVALUATION.md) · [Evolution](docs/EVOLUTION.md) · [Decisions](docs/DECISIONS.md) · [Changelog](CHANGELOG.md) · [Notice](NOTICE.md)
