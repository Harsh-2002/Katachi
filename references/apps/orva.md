---
app: orva
name: Orva
status: reviewed (Orva session, 2026-12-20; main@548352b2 / v2026.12.18)
workspace: Orva
stack: Vue 3 / Vite / Tailwind v4 CSS-first / Pinia / Go embedded SPA at /web/
pwa_tier: shell target (not implemented)
sources:
  - Orva/DESIGN.md
  - Orva/PRODUCT.md
  - Orva/frontend/AGENTS.md
  - Orva/frontend/src/style.css
  - Orva/frontend/src/composables/useTheme.js
  - Orva/frontend/src/components/common/FilterSelect.vue
  - Orva/frontend/src/components/common/StatusBadge.vue
  - Orva/frontend/src/components/common/Badge.vue
  - Orva/frontend/src/components/settings/OIDCSettingsCard.vue
  - Orva/frontend/src/router.js
  - Orva/frontend/test/
  - Orva/test/browser/
  - Orva/docs/TESTING.md
  - Orva/backend/internal/server/ui.go
  - contributions/orva.md
---

# Orva profile

Self-hosted Function-as-a-Service operator console: **Operate** mode, single-host clarity, not an AWS clone. Warm dark graphite/violet night and paper day; calm operational surfaces, personality in details. Profile reviewed with the Orva session on 2026-12-20 (full details/commit refs in `contributions/orva.md`).

## Identity and source-of-truth warning

- **Live authority:** `frontend/src/style.css`, theme/contrast source tests, `frontend/AGENTS.md`, and rendered behavior. `DESIGN.md` §2/§5 has stale claims (old cool graphite palette, secondary colors `#282E36`/`#353D47` vs live `#322D24`/`#423B30`, “no dialog focus trap” while Modal/ConfirmDialog/Drawer/CommandPalette use `useFocusTrap` + `inert`, old Input geometry, `Badge`-only status wording). When editing, treat code/tests as truth and update `DESIGN.md`/profile in the same follow-up rather than copying stale prose.
- Night `@theme` tokens in `style.css`: background `#0E0D09`, surface `#1B1712`, hover `#2B261F`, border `#3F392E`, foreground `#F7F6F3`, muted `#B9B2A8`, secondary `#322D24`/hover `#423B30`, primary `#553F83`/hover `#684D9E`, link `#8b7bd8`. Day `:root[data-theme='day']`: paper `#F8F7F4`, surface `#EFEDE8`, hover `#E2DED6`, border `#B9B6AF`, foreground `#191713`, muted `#5D5B57`, link `#684D9E`; status/source/runtime foregrounds re-authored for AA, not mechanically inverted. Both themes warm (night hue ~80, day ~88).
- Distinguish `foreground-strong` (max contrast vs canvas, flips) from text on saturated fills (`primary-foreground`, `status-foreground`) and filled danger (`danger-solid #c62828`, not `danger #ef4444`). Never alpha-fade muted tokens or placeholders; both bans tested in `responsive.test.js`. Solid status labels use `status-foreground`; semantic trios `-tint/-fg/-ring`; operational status uses `StatusBadge.vue` (icon+word+token), metadata pills use `Badge.vue` — not one badge for everything.
- **Fonts are not bundled today:** `frontend/index.html` loads Inter (300–600) and JetBrains Mono (400/500) from Google Fonts via preconnect/stylesheet; `DESIGN.md` documents this. This violates Katachi local-font rule — known debt to remediate with self-hosted fonts. Don't claim compliance.
- `html { font-size: 95% }` (1rem=15.2px); reason in real px. Display/body Inter, mono JetBrains Mono for numbers/IDs/paths/code; `measure`/`measure-long` copy conventions. Existing resting shadows exist on buttons/cards/floating bars despite flat-by-default prose — record as open visual cleanup decision, not flat fact.
- Theme contract: pre-paint inline script resolves `data-theme` concrete `day|night`, `data-theme-pref` tri-state, `localStorage['orva:theme']`, media-scoped two `theme-color` metas (`#F8F7F4` light, `#0E0D09` dark); `useTheme()` handles OS changes and swaps to one unscoped meta on explicit choice. Code editor/diff remain dark in both themes. Favicon `#7C3AED` is stale vs brand primary `#553F83`.
- Contrast: text ≥4.5:1, large ≥3, focus/non-text UI marks ≥3:1. Known baseline debt: control borders measure ~1.70:1 night / 1.89:1 day (<3:1 WCAG 1.4.11), and browser contrast walk does not measure non-text contrast. Record/fix rather than claiming full compliance.
- Shadows/geometry: hairline borders + step shifts for structure; avoid nested cards, gradients, glass, hero-metric tiles, generic dashboard patterns. Some existing shadows are deliberate/current; don't invent a blanket rule without checking live CSS.

## Controls, responsive and shell contracts

- **No native `<select>` in views/components** except `FilterSelect.vue` itself is custom (Popover/teleported menu desktop; Drawer bottom sheet below `sm`; type-ahead above 8 options). `responsive.test.js` bans `<select>` elsewhere; stale CSS select rules remain. `SegmentedControl` is a keyboard radiogroup with roving tabindex. Use one picker model; native select only if a profile documents/test it.
- **Touch target = effective hit area, not uniform 44px boxes.** Coarse compact controls keep real heights 32/36/40px and buy a centered 44px `::after` target extending ≤6px, with overlap checks in `touchTargets.test.js`; stacked rows are real `min-height:44px` (`touch-expand-row`); 20×20 checkboxes/radios get target from wrapping label. Named exceptions: Firewall switch track, DNS-chip remove x via bounded geometry; `KVStore` inline “Load more” prose exemption. `DESIGN.md` “don't size under 44px” wording is outdated; `style.css`/frontend AGENTS/tests win. Don't inflate every control into heavy 44px slabs.
- Breakpoints: `sm` 640 (mobile cards ↔ desktop table), `md` 768 (chat rail docks), `lg` 1024 (sidebar inline); `xl` only extra columns/Dashboard grid, never `2xl`. `dvh` only; `html, body` overflow-x hidden with every wide container owning `overflow-x-auto` (`.scrollable`/`.swipe-x`); list pages render BOTH mobile cards and desktop table with action/metadata parity; `rowNav.js` whole-row behavior alongside real focusable controls.
- Heading exceptions: most list/detail pages use standard `text-xl` H1; Login/NotFound/Docs use intentional display/custom headings; Editor/AI use visually hidden semantic H1.
- Settings sections: Build info, Appearance (System/Day/Night radiogroup), AI assistant, Storage, SSO/OIDC card, account/sessions/connected apps. OIDC card: write-only secret never rendered; explicit `A client secret is stored`/`No client secret is stored yet` states, inline `role=alert`/`status`, disabled actions during save/test, revision-conflict reload, copyable callback URL. Login: SSO link when enabled, password fallback, safe redirect preservation, mapped `oidc_error` alert.
- 33 `.vue` files under `views/` but not all are active routes (`frontend/src/router.js` truth); active views include Dashboard, FunctionsList, Editor, Deployments, InvocationsLog, Traces/TraceDetail, Jobs, Activity, KVStore, CronJobs, Webhooks/Inbound, Channels, Firewall, IAM policies (+detail/managed), API keys, Docs, TestWorkbench, AI, Settings, Onboarding, Login, NotFound, diff/permission subviews. Staged/legacy view files may exist; don't claim every file is routed.

## PWA status and Tier-1 model

- **No PWA artifacts today:** no manifest/link, SW registration, Vite PWA plugin/Workbox, PNG/maskable icons, Apple touch icon, offline page, or `viewport-fit=cover`; only `favicon.svg` (hardcoded `#7C3AED`). Existing pre-paint theme-color/pre-paint theme logic is reusable.
- Target Tier 1 shell-only with Go embed base `/web/`:
  - `frontend/public/manifest.webmanifest` served at `/web/manifest.webmanifest`; name/short_name/description/id/start_url/scope under `/web/` (`"/web/"`), `display: standalone`, default theme/background matching night `#0E0D09` (document runtime meta theme-color swaps day/night); icons 192 any, 512 any, 512 maskable, Apple touch 180 + favicon, using **relative icon paths** (so `/web/` scope works & checker resolves); derive from real `f(x)` brand mark `#553F83`/white with maskable padding, not stale favicon violet.
  - Add `viewport-fit=cover`, manifest/apple links, retain pre-paint script/meta behavior; static `offline.html` token-consistent with retry link, no credentials/user/API content.
  - `vite.config.js` uses `base:'/web/'`; `make embed` copies `frontend/dist` → `backend/internal/server/ui_dist` embedded via Go (`//go:embed all:ui_dist`). Go `uiHandler` serves `/web/assets/...`, existing `/web/...`, otherwise SPA `index.html` 200 — **missing SW/manifest/icon paths can return HTML 200**; always verify embedded production binary, MIME types, scope, cache headers.
  - Build: generate version/hash-derived precache manifest at Vite build; emit `/web/sw.js` whose content/version changes every build; register in production only with scope `/web/`. Cache `orva-shell-<build>`; activate deletes only old `orva-shell-*`.
  - Worker: same-origin GET within `/web/`; bypass `/api/*`, `/api/v1/auth/*`, `/auth/*`, `/login`, `/onboarding`, cross-origin, range/partial. Hashed static assets cache-first; navigation network-first → `/web/offline.html`. Precache public shell assets/offline fallback; be careful caching shared route HTML: do not cache auth/login/setup HTML; if generic public `index.html` is precached as shell, cache only when no private/auth content and add explicit offline states.
  - Updates: install waits; no auto reload during dirty Editor, streaming AI, deployments/uploads/jobs/unsaved work; inline “Reload for update” in Settings near Build info/Appearance; `SKIP_WAITING` only explicit user/idle busy predicate; first install is not update.
  - `node scripts/check-pwa.mjs --root frontend --tier shell` (or explicit paths) is static only; combine with production embedded smoke. Check-pwa doesn't verify Go embed/base path/headers/fallback.

## Verification

```bash
cd Orva/frontend
npm ci && npm audit --audit-level=moderate
npm test && npm run lint && npm run build
cd ..
make embed && make lint && make test
# optional binary: make build-all
```

- Browser suites live at repo-root **`Orva/test/browser/`** (not `frontend/test/browser/`), use `playwright-core` against a live/scratch Orva instance. **Never run against production; harness logs in/onboards a harness account; use disposable fixture instance and synthetic data; `--destructive` only on fresh scratch.**
  ```bash
  cd test/browser
  node run.mjs --url <scratch-origin> --api-key <synthetic-admin-key>
  node run.mjs --url <scratch-origin> --api-key <synthetic-admin-key> --full --shots <protected-synthetic-dir>
  node --test test/browser/touch-targets.test.mjs   # from repo root
  ```
  Core viewports 375×812 coarse, 768×1024 coarse, 1280×800 fine; `--full` adds 390×844, 430×932, 820×1180, 1920×1080; both themes by default.
- Manual/automation gaps: 320×568, 1024×768, 1440×900, 200% text zoom, System-preference pre-paint/live OS switch, reduced motion, placeholder/non-text contrast, physical devices. Known baseline: control borders <3:1; Google Fonts CDN. `make lint`/`make test` do not refresh `ui_dist`; `make embed` required after frontend changes before serving binary.

## Open follow-ups

Localize fonts; reconcile `DESIGN.md` drift (palette, secondary, focus trap, Input, StatusBadge wording); fix control-border non-text contrast; implement Tier-1 PWA with build-versioned SW and verify embedded binary; decide resting-shadow cleanup; keep session contributions updated.
