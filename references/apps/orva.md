---
app: orva
name: Orva
status: seed (pending Orva/session review)
workspace: Orva
stack: Vue 3 / Vite / Tailwind v4 CSS-first / Pinia / Go backend
pwa_tier: shell target (no PWA yet)
sources:
  - Orva/PRODUCT.md
  - Orva/DESIGN.md
  - Orva/AGENTS.md
  - Orva/.impeccable/design.json
  - Orva/frontend/src/style.css
  - Orva/frontend/src/composables/useTheme.js
  - Orva/frontend/test/
---

# Orva profile

Self-hosted Function-as-a-Service operator console: **Operate** mode, single-host clarity, not an AWS clone. Warm dark graphite + violet night and paper day; playful only through details, never noise.

## Identity

- Tailwind v4 CSS-first. Night is default in `@theme` (`--color-background #0E0D09`, surface `#1B1712`, foreground `#F7F6F3`, muted `#B9B2A8`, border `#3F392E`, primary `#553F83`, primary-hover `#684D9E`, links `#8b7bd8`); day is `:root[data-theme='day']` (paper `#F8F7F4`, warm inks, lifted borders). Warm hue ~80 night / ~88 day so toggling doesn't swing hue; never invert mechanically.
- Fonts: Inter (300/400/... body/display) + JetBrains Mono (numbers, identifiers, code, paths, ports, sizes), bundled locally. Root `html { font-size: 95% }` (1rem=15.2px); reason in real pixels. Never introduce 2xl breakpoint; server/status color through semantic tokens + `Badge.vue`.
- Theme contract: `data-theme` always concrete day/night; `data-theme-pref` holds system state; `localStorage['orva:theme']`; pre-paint inline script resolves; `useTheme()` handles OS changes + theme-color. Some editor surfaces intentionally stay dark.
- Contrast law: every color token has both values; no faded muted token with alpha; placeholders/focus/status solid foregrounds tested. `frontend/test/themeContrast.test.js` must stay green.
- Control ladder: Button/IconButton sizes with touch-expand floors to 44px on coarse pointers; native `<select>` styled/controlled; `pointer: coarse` fixes 16px form controls.
- Responsive contract: sm 640 (mobile cards ↔ desktop table), md 768 (chat rail dock), lg 1024 (sidebar inline); `dvh` only; `html, body` overflow-x hidden with every wide container owning `overflow-x-auto`; list pages render BOTH mobile card list and desktop table with action/metadata parity; rows use real focusable controls. Card-on-page `bg-background border`; card-on-deeper `bg-surface border`; no hero-metric template or generic SaaS dashboard.

## Surfaces (33 views)

Dashboard, FunctionsList, Editor, Deployments, InvocationsLog, Traces/TraceDetail, Jobs, Activity, KVStore, CronJobs, Webhooks/InboundWebhooks, Channels, Firewall, IAM policies (+detail/managed), API keys, Docs, TestWorkbench, AI/assistant, Settings, Onboarding, Login, NotFound, diff/permission subviews. See `frontend/src/views/`.

## PWA target

No manifest/service worker found today (comments mention PWA/fullscreen insets; Go embed serves frontend). Target **Tier 1 shell**: manifest/icons/theme-color, Vite-generated shell precache, offline page, network-only API/auth; verify base path/embedded serving and no cached private data. No offline execution/control queue.

## Verification

Frontend `npm test` (Vitest: themeContrast, responsive, touchTargets, rowNav, components, etc.), browser suites, `npm run build`; Go tests if backend touched. Read `DESIGN.md` before UI edits and run Impeccable context; verify day/night, 320/390, tablet/desktop, 200% zoom, reduced motion.

## Session contributions to merge

Confirm current token/theme conventions, recent view changes, contrast/responsive test expectations, PWA embedding constraints, and any exceptions (e.g. Firewall switch/chip targets).
