# SvelteKit 3 + Svelte 5 recipe

## Defaults

- Use SvelteKit 3, Svelte 5 runes, TypeScript strict, npm lockfile.
- Prefer scoped component styles + shared CSS custom properties in a token file (`src/lib/styles/tokens.css` or app's existing token location). Do not add Tailwind or a UI kit to a new app unless requested or already established.
- Bundle fonts locally (`@fontsource-variable/*` or `@font-face` in `static/`); no CDN.
- Keep app-specific route groups, shell, and aliases (`#lib` in Reader; Buzz's `$lib` convention) intact.

## New app baseline

1. Scaffold app with TypeScript strict; set adapter:
   - separate web service: `@sveltejs/adapter-node`; bind `0.0.0.0`, `PORT` env; set `ORIGIN` explicitly.
   - embedded in Go/Rust: `@sveltejs/adapter-static` with base-path fallback page; build output copied/embedded by host service.
2. Create `src/lib/styles/tokens.css` from `assets/design-profile.template.md` (two complete palettes + type/spacing/radius/motion/layer tokens). Add `theme.js`/pre-paint logic in `app.html` to apply saved/system theme before CSS paint.
3. Build the shell first: skip link, desktop sidebar/rail, mobile navigation/sheet, one `<main>`; use `dvh` + safe-area insets.
4. Dialog/menu primitives use native `<dialog>`/popover or a focus-managed Svelte component; no native `<select>`/`alert`/`confirm`.
5. PWA:
   - `static/manifest.webmanifest` + icons + theme-color meta.
   - Service worker: see `references/pwa.md`. Reader uses SvelteKit `$service-worker` + `$app/manifest`/`$app/env` to precache build assets and `$app/paths` resolve; Buzz uses `adapter-static` + `scripts/build-precache.mjs` to embed a precache manifest into `sw.js` (release builds; dev no cache).
   - Register only in production/browser; hold updates in waiting state; apply via message after idle check; expose Settings → About update control.
6. Quality scripts: `svelte-kit sync`, `svelte-check`, ESLint + Prettier, Vitest, Playwright (Chromium + WebKit where available), production build.

## Existing patterns to read before changing

- Reader tokens: `Reader/src/lib/styles/tokens.css`; shell and dialogs in `Reader/src/lib/components`; PWA in `Reader/src/lib/pwa.svelte.ts` + `Reader/src/service-worker/index.ts`; verification in `Reader/tests`.
- Buzz tokens/palettes: `Buzz/frontend/src/lib/styles/global.css`, `theme-palettes.ts`, `theme.svelte.ts`; shell/player routes; `Buzz/frontend/static/sw.js`, `scripts/build-precache.mjs`, `src/lib/state/pwa.svelte.ts`; Playwright UI/PWA tests.

## Don't

- Don't introduce a second global styling system or hard-coded palette values.
- Don't cache navigations/API/private data in the service worker; don't auto-reload during uploads/playback/annotation edits.
- Don't replace native form semantics with divs; use labels, fieldsets, real buttons/links.
- Don't put sensitive data in `localStorage` or IndexedDB except explicit owner-scoped offline downloads per Reader profile.
