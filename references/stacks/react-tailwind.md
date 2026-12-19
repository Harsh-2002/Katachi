# React 19 + Tailwind v4 + Radix/shadcn recipe (Cairn)

## Defaults

- React 19 + TypeScript strict; Tailwind v4 (`@import "tailwindcss"` + `@theme inline`) and shadcn/Radix primitives. `web/src/globals.css` is token source; use shadcn semantic variables (`--background`, `--foreground`, `--primary`, `--border`, `--ring`, `--sidebar-*`, etc.) and `--link`/status tokens. Do not add raw palette classes or arbitrary colors.
- Theme direction: "Plain-Spoken Utility" — pure neutral light (`#fff`/`#0a0a0a`), hairline 1px borders, near-black/white neutral primary button, blue only for links/focus. Shadows only on floating layers (popover/dialog/menu/toast). No `clamp()` fluid type; fixed type scale 12/13 mono/14/16/20/24. Geist Sans/Mono local bundled, tabular numerals for data.
- Keep `globals.css` contrast comments/values: foreground pairings ≥4.5:1, muted/secondary ~7:1 AAA on background; verify both themes. Never fade muted tokens with alpha to 2–3:1.
- Component vocabulary: `Page`/`PageHeader`, `Card`, `DataTable`/`SkeletonRows`, `StatCard`, `StatusBadge`, `TextLink`, `FieldError`, `ConfirmDialog`, `TypedConfirmDialog`, `EmptyState`, `ErrorAlert`, `RefreshButton`, etc. Use/reuse these before adding a variant.
- Forms/dialogs: Radix/shadcn primitives with labels, inline validation, focus trap/restore; confirm irreversible actions with exact target/consequence (typed confirm where existing pattern uses it). Use native disclosure for progressive detail, don't default to modal for simple tasks.
- Responsive: mobile lists/cards ↔ desktop tables must have action/metadata parity; wide content scrolls inside its container; touch targets 44px where icon-only/actions; one visible `main`; ARIA tabs only with tabpanels; avoid `<div>`/`<li>` click handlers.
- Copy: plain operator language; state what an action will do before irreversible steps; no humor/mascots/emoji-as-console; no fake status metrics.

## Existing sources

`Cairn/docs/design.md` (source of truth), `Cairn/AGENTS.md`, `Cairn/.impeccable/design.json`, `Cairn/web/src/globals.css`, `web/src/components/*`, `web/src/views/*`, `web/scripts/console-e2e.mjs` and lint/a11y scripts. Read these before changing tokens/components.

## PWA target (Tier 1 shell)

No PWA exists today. Add manifest/icons/theme-color, Vite build-time shell precache, offline page, and service worker that never caches `/api/*`, auth/login pages or bucket object previews/streams. Keep console usable offline only as a shell with clear network-unavailable states. Verify CSP/embedded Rust asset paths and service-worker scope at the served base path; test production build.

## Checks

`npm run lint` (includes browser path/regression/console suites), `npm run build`, `npm run e2e`/console-e2e/performance checks affected, and verification matrix in `references/verification.md`.
