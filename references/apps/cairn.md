---
app: cairn
name: Cairn Console
status: seed (pending Cairn/session review)
workspace: Cairn
stack: React 19 / TypeScript / Vite / Tailwind v4 / Radix + shadcn/ui / Rust-embedded web
pwa_tier: shell target (no PWA yet)
sources:
  - Cairn/docs/design.md
  - Cairn/AGENTS.md
  - Cairn/.impeccable/design.json
  - Cairn/web/src/globals.css
  - Cairn/web/src/components/
  - Cairn/web/src/views/
---

# Cairn Console profile

"**The Plain-Spoken Utility**": admin console for a self-hosted S3-compatible object store. **Operate** mode, neutral Vercel/Geist restraint, clear operator language. Trustworthy and calm, not consumer-cute or MinIO-dense.

## Identity

- Pure-neutral surfaces + hairline borders; depth from 1px borders, not stacked shadows (shadow only floating layers: popover/dialog/menu/toast). Blue only for links + focus ring; green/amber/red only as semantic statuses. Primary button neutral: near-black on white light, near-white on near-black dark.
- Tokens in `web/src/globals.css` (Tailwind v4, OKLCH CSS vars: background, foreground, card, popover, primary, secondary, muted, accent, destructive, border, input, ring, link, warning, success, chart, sidebar variants). Keep light/dark contrast notes; muted/secondary ≥7:1 AAA on primary background; focus visible 2px ring.
- Typography: Geist Sans everywhere UI, Geist Mono + tabular numerals for identifiers/keys/sizes/ids/addresses/counts. Fixed rem scale 12/14/16/20/24 (plus 13px mono); **no fluid `clamp()`**; body 0.875rem/1.5; headings 1.25rem/600.
- Components: shared vocabulary `Page`/`PageHeader`, `Card`, `DataTable`/`SkeletonRows`, `StatCard`, `StatusBadge`, `TextLink`, `FieldError`, `ConfirmDialog`, `TypedConfirmDialog`, `EmptyState`, `ErrorAlert`, `RefreshButton`, `CopyField`, `JsonEditor`, Radix dialogs/popovers/sheets. Use before inventing variants.
- Interaction rules: preserve one visible `main`, unique nav landmarks; ARIA tabs only with real tabpanels; URL sections are links, filters buttons; dialogs trap/restore focus; 44px icon-button targets; mobile cards ↔ desktop table parity; no gradients/glass/gradient text/hero metrics/emoji console/mascots/bouncy motion/colored side stripes >1px/nested cards or modal-first for simple tasks.
- Operator copy: plain language, state irreversible effects before actions, confirm exact target, no IAM jargon where presets/visual builder work (PermissionBuilder is signature pattern).

## Surfaces (18 views)

activity, authentication, bucket-browser, bucket-detail, bucket-settings, buckets, credentials, imports, login, metrics/metrics-route, multipart-uploads, network-access, overview, replication, tags, user-detail, users. Embedded from Rust via `web/` build.

## PWA target

No manifest/service worker found today. Target **Tier 1 shell**: manifest/icons/theme-color, Vite build-time shell precache, offline page, network-unavailable states; never cache `/api/*`, auth/login pages, object previews/streams or credentials. Verify CSP/embedded base path and production build; don't conflict with inline pre-paint theme script.

## Verification

`web/package.json` scripts: `npm run lint` (eslint + browser path regression + tests), `npm run build`; `scripts/console-e2e.mjs` (includes service-worker refusal/share safety, axe-related checks) and performance scripts when relevant. Read `docs/design.md` + Impeccable context before changes; verify light/dark, 320/390 mobile, desktop, 200% zoom, reduced motion, keyboard.

## Session contributions to merge

Confirm current component vocabulary/tokens, recent OIDC/auth UI changes, table/mobile conventions, PWA embedding constraints, and tests/gotchas.
