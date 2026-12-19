# Vue 3 + Tailwind v4 recipe (Orva)

## Defaults (reviewed with Orva session 2026-12-20, main@548352b2)

- Vue 3 SFCs + Pinia/router; Tailwind v4 CSS-first. `frontend/src/style.css` is the live token source (`@theme` night defaults + `:root[data-theme='day']` overrides + semantic tint/fg/ring tokens) and `frontend/test/themeContrast.test.js` is part of the contract. **Live code/tokens/tests/frontend AGENTS override stale `DESIGN.md` prose** (old cool palette, secondary colors, focus-trap and Input wording); update DESIGN/recipe with fixes rather than copying stale sections.
- `data-theme` is always concrete (`day`/`night`); `data-theme-pref` stores tri-state; preference key `orva:theme`; pre-paint inline script resolves before first paint. `useTheme()` handles OS changes and swaps two media-scoped `theme-color` metas to one unscoped meta on explicit choice. Code editor/diff remain dark in both themes.
- Identity: night graphite/violet (`#0E0D09` canvas, `#1B1712` surface, `#553F83` primary, `#F7F6F3` fg); day warm paper (`#F8F7F4`, surface `#EFEDE8`, fg `#191713`, link `#684D9E`). Both themes warm hue; status/source/runtime foreground tokens re-authored for AA. Distinguish `foreground-strong` (flips vs canvas) from `primary-foreground`/`status-foreground` on saturated fills; filled danger uses `danger-solid #c62828`, not `danger #ef4444`. Never alpha-fade muted tokens/placeholders. `StatusBadge.vue` = operational status (icon+word+semantic trio), `Badge.vue` = metadata pills.
- **Fonts are NOT bundled today:** `frontend/index.html` loads Inter + JetBrains Mono from Google Fonts. This violates Katachi's local-font rule — record as debt/remediate with self-hosted fonts; never claim bundled compliance. `html { font-size: 95% }` (1rem=15.2px); reason in real px; `measure`/`measure-long` copy convention; existing resting shadows on buttons/cards/bars are a separate cleanup decision (not flat-by-default fact). Favicon `#7C3AED` is stale vs brand `#553F83`.
- Responsive: sm 640 (table→cards), md 768 (AI rail docks), lg 1024 (sidebar inline); xl only extra columns/Dashboard grid, never 2xl. `dvh` only; `html, body { overflow-x: hidden }` requires every wide container to own overflow (`.scrollable`/`.swipe-x`). Dual mobile-card/desktop-table branches with action/metadata parity; `rowNav.js` click behavior alongside real focusable controls. Heading exceptions (standard list/detail H1, custom Login/NotFound/Docs, visually hidden Editor/AI H1) are profile-level.
- **Picker model:** no native `<select>` in views/components (`responsive.test.js` bans it); `FilterSelect.vue` uses Popover menu on desktop, Drawer bottom sheet below `sm`, type-ahead when options >8. Stale select CSS remains but should not be copied. `SegmentedControl` is a keyboard radiogroup/roving tabindex. One interaction model per app; don't mix native selects and custom sheets.
- **Control/touch model:** shared Button/IconButton/Input components. Coarse compact controls keep real 32/36/40px heights and get a centered 44px `::after` target with ≤6px outward extension and overlap tests (`touchTargets.test.js`); stacked rows real `min-height:44px`; checkboxes/radios 20×20 with wrapping-label target. Known named exceptions (firewall switch track, DNS chip remove, KV inline load-more). Don't inflate every control to 44px boxes; verify geometry in browser.
- Motion: short transitions, reduced-motion respected.
- Settings sections: Build info, Appearance (System/Day/Night radiogroup), AI assistant, Storage, SSO/OIDC card, account/sessions/connected apps. OIDC card must keep secret write-only (`secret stored`/`no secret yet`, inline role alert/status, disabled actions during save/test, revision conflict reload, copyable callback URL). Login supports SSO link when enabled, password fallback, safe redirect preservation, mapped `oidc_error` alert.

## Existing sources to read

`Orva/frontend/AGENTS.md`, `frontend/src/style.css`, `frontend/src/composables/useTheme.js`, `frontend/src/components/common/`, `frontend/src/components/settings/OIDCSettingsCard.vue`, `frontend/src/router.js`, `frontend/test/{themeContrast,responsive,touchTargets,rowNav,components}.test.js`. Browser suites are at **repo-root `test/browser/`** (not `frontend/test/browser/`), use `playwright-core` against a live Orva instance and log in/onboard a harness account: run only against a disposable scratch instance with synthetic data (`--destructive` only on fresh scratch). Core viewports 375×812 coarse, 768×1024 coarse, 1280×800 fine; `--full` adds others. `Orva/docs/TESTING.md` logs known baseline gaps (control borders <3:1, browser contrast walk excludes non-text contrast, no 320/1024/1440/200% zoom/reduced-motion/System pre-paint coverage). Never run browser harness against production.

## PWA target (Tier 1 shell — not implemented)

No manifest/service worker/PWA plugin/icons/offline page; `viewport-fit=cover` missing; existing pre-paint theme-color metas reusable. Vite `base:'/web/'`; `make embed` copies `frontend/dist` to `backend/internal/server/ui_dist` embedded in Go; `uiHandler` serves `/web/assets`, existing `/web/...`, else SPA `index.html` 200 — missing PWA paths can return HTML 200. Target:
- manifest under `/web/manifest.webmanifest` with id/start_url/scope `/web/`, standalone, night/tokens colors, relative icon paths (192/512 any, 512 maskable, Apple 180, favicon derived from brand mark); add manifest link/Apple icon/`viewport-fit=cover`.
- static `/web/offline.html` token-consistent, no private data; register SW only in production with scope `/web/`.
- generate build-versioned precache list + `/web/sw.js` from Vite/Rollup outputs so each build changes SW; cache `orva-shell-<build>` and clean old only; bypass `/api/*`, `/api/v1/auth/*`, `/auth/*`, `/login`, `/onboarding`, cross-origin/range; assets cache-first; navigation network-first/offline fallback; don't cache auth/route-specific HTML; precache generic shell only if it has no private/auth content and offline states exist.
- verify embedded production binary (MIME/headers/SW scope/real files), not Vite dev; no auto-reload during dirty Editor/streaming AI/deploy/jobs; inline “Reload for update” in Settings.

## Checks

```bash
cd Orva/frontend && npm ci && npm audit --audit-level=moderate && npm test && npm run lint && npm run build
cd .. && make embed && make lint && make test
# browser suites: cd test/browser && node run.mjs --url <scratch-origin> --api-key <synthetic-admin-key> [--full --shots ...]
```

`make lint`/`make test` do not refresh `ui_dist`; `make embed` is required after frontend edits. Follow `references/verification.md`.
