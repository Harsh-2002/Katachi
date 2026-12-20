# Design System: {{APP_NAME}}

## Overview
Neutral Katachi starter identity: calm, accessible Operate/Read surface. Replace these defaults with the product's real identity, but keep semantic roles, accessibility floors and evidence requirements. The starter uses system light/dark themes only; add an explicit theme toggle with pre-paint resolution per Katachi `references/accessibility.md` when the product needs one.

## Colors
Live tokens: `tokens.css` (light/dark via `prefers-color-scheme`). `--border-control` ≥3:1 for control boundaries; text/status colors meet WCAG 2.2 AA. Keep `hairline` for decorative separators only. Re-run a contrast check on any changed values.

## Typography
System UI stack and monospace for code/data; bundle brand fonts locally if replacing. Fixed readable scale; no runtime CDN fonts. Body measure remains comfortable on desktop.

## Layout and spacing
Mobile-first single column; max content width `72rem`; spacing tokens 4/8/12/16/24/32/48/64; safe-area bottom padding; `min-height: 100dvh`; no fixed-width viewport overflow at 320px/200% zoom.

## Components and states
Header/brand, skip link, primary nav (`aria-current="page"`), main focus target, form with visible labels/hint/status, notes list with empty state, update-ready banner with manual “Reload for update” button, offline state. Reuse tokens; no raw palette values in component CSS.

## Theme
System-only light/dark via `@media (prefers-color-scheme: dark)`; `color-scheme` declared; dual `theme-color` metas. A future explicit toggle must resolve before paint without CSP violations and store an app-namespaced preference.

## PWA and offline
Tier-1 shell: relative `manifest.webmanifest` (`id/start_url/scope: "./"`), 192/512 any + 512 maskable PNGs, Apple touch icon, network-first navigation with `offline.html` fallback, cache-first same-origin static assets, versioned `katachi-starter-*` cache cleanup, network-only `/api/*`, explicit `SKIP_WAITING` message hook and update-ready banner (never auto-reload mid-work). Never cache private/auth/API responses.

## Accessibility and verification
Run from the Katachi skill:
- `node "$SKILL_DIR/scripts/audit-ui.mjs" --root . --strict`
- `node "$SKILL_DIR/scripts/check-pwa.mjs" --root . --tier shell`
- `node "$SKILL_DIR/scripts/verify-web.mjs" --url <served-url>` (Playwright + optional axe-core)
- `node "$SKILL_DIR/scripts/check-headers.mjs" --url <served-url>`

Then inspect desktop/mobile, both themes, 320px/200% zoom, keyboard/focus, reduced motion and screen-reader smoke. Emulation is not physical-device acceptance.

## Platforms, performance and security
Responsive breakpoints follow content; target Mobile Safari/WebKit, Android Chrome, desktop Chrome/Firefox. Reserve media geometry, lazy-load below-fold media, avoid blocking scripts. No `innerHTML`/`eval`; CSP `script-src 'self'` is compatible with this starter's external scripts; serve with security headers (`frame-ancestors 'none'`, `nosniff`, referrer/permissions policy). Replace demo copy with real product content before launch.
