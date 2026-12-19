# Vue 3 + Tailwind v4 recipe (Orva)

## Defaults

- Vue 3 SFCs + Pinia/router; Tailwind v4 CSS-first. `frontend/src/style.css` is the token source (`@theme` night defaults + `:root[data-theme='day']` overrides + semantic tint/fg/ring tokens). No raw palette colors/`bg-emerald-500`/arbitrary hex in views; use named tokens/utilities and shared components.
- `data-theme` is always concrete (`day` or `night`); `data-theme-pref` stores tri-state; preference key `orva:theme`; resolve in inline script before paint. `useTheme()` owns preference/OS changes/theme-color.
- Fonts: Inter (body/display) + JetBrains Mono (numbers/identifiers/code), bundled locally. Fixed rem scale with `html { font-size: 95% }` — respect real pixel sizes.
- Theme parity: every color token has both values; no alpha-faded muted tokens/placeholders; maintain `frontend/test/themeContrast.test.js` green. Check danger/status solid foregrounds separately from canvas foreground.
- Responsive contract: Tailwind breakpoints sm 640 (table→cards), md 768 (AI rail), lg 1024 (sidebar inline); `xl` column progress only, never 2xl. `dvh` for viewport height; `html, body { overflow-x: hidden }` only because every wide container has its own `overflow-x-auto` wrapper.
- List-page contract: render both mobile card list and desktop table in one bordered card; actions/metadata parity; row navigation uses real focusable controls (not click on bare `<li>/<tr>`).
- Control ladder: use shared Button/IconButton components; touch-expand floors to 44px on coarse pointers; keep native `<select>` styled/controlled as app pattern (do not add custom select behavior unless necessary).
- Motion: respect reduced motion; transitions short, no layout animation.

## Existing sources to read

`Orva/DESIGN.md` (source of truth), `Orva/PRODUCT.md`, `Orva/frontend/src/style.css`, `Orva/frontend/src/composables/useTheme.js`, `Orva/frontend/src/components/common/`, `Orva/frontend/test/{themeContrast,responsive,touchTargets,rowNav,components}.test.js`, browser suites under `frontend/test/browser/`.

## PWA target (Tier 1 shell)

No PWA exists today. Add manifest/icons/theme-color, build-time precache list through Vite, service worker that caches only static shell/built assets, offline page; keep all API/auth/private requests network-only. If embedding in Go binary, verify built Vite assets and SW scope under the served base path; test `vite build` output.

## Checks

Frontend tests (contrast, responsive, touch targets, component tests), `npm run build`, and any browser suites affected. Follow `references/verification.md`.
