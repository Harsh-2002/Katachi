# Hugo static site + Pagefind + Cloudflare Pages recipe (firstfinger)

Used by the firstfinger blog (`themes/firstfinger/` local theme, Hugo Extended 0.161.1 + Pagefind 1.6.0, Cloudflare Pages/R2/Pages Functions). Keep it static, self-contained and index/read-first; no SPA framework unless explicitly commissioned.

## Defaults

- Content = Markdown page bundles `content/posts/<slug>/index.md`, flat `/:slug/` permalinks, tags only; never change retained URLs or editorial archive without owner approval.
- Local theme `themes/firstfinger/` owns CSS/JS/layouts; no remote theme/Hugo Modules. Fonts self-hosted (`themes/firstfinger/static/fonts/` Geist + Geist Mono).
- Tokens in `themes/firstfinger/assets/css/main.css` (+ `monochrome.css` brand layer, `syntax.css` Chroma code). Prefer existing token roles (`--surface`, `--ink`, `--body`, `--muted`, `--line`, `--accent`, `--code-bg`, etc.) and preserve monochrome brand: warm paper `#faf9f6`/charcoal `#191919`, framed grayscale images, hairline structure. No gradients/glass/card-dashboard patterns.
- Theme follows OS `prefers-color-scheme` via inline head script (`data-theme`, `meta[name=theme-color]`); no user toggle today. Inline script is CSP/security consideration; if adding user theme preference, resolve pre-paint, avoid flashes, validate values, and keep `_headers`/CSP assumptions intact.
- Navigation behavior is contract: desktop fixed 248px rail + internal scroll/active TOC; mobile masthead + sticky index bar on non-post pages ≤880px, tucks on sustained downward scroll/returns upward/flip/focus; posts omit mobile bar; reduced-motion respected; skip link focuses `main` (`tabindex="-1"`); keyboard focus rings visible; search does not autofocus.
- Accessibility: single H1, heading levels, semantic landmarks, labelled nav/buttons, alt text, no horizontal page overflow at 320px; wide tables/code scroll inside containers; active press/focus feedback; `prefers-reduced-motion` for scroll-behavior/animations.

## Build & verification

```bash
npm ci
npm run build              # Hugo then Pagefind; never ship Hugo-only output
python3 scripts/check-site.py public
python3 scripts/check-post-rendering.py public
python3 scripts/check-links.py public
npx html-validate --config .htmlvalidate.json public/
```

Release acceptance also includes browser checks at 320/390/768/1440 in light/dark for home/archive/topics/term/search/About/Artifact/404, posts at 390/1440 (one H1/content/overflow/no JS errors), disclosure states, mobile bar touch/keyboard/320/focus/tucked-return/reduced-motion, skip link focus, search clear/Escape, archive filters. Report untested physical Safari/WebKit, external media, and production-only 404 routing as limits.

## PWA baseline (Tier 1 shell)

- firstfinger currently has only `static/site.webmanifest` + icons + manifest link; **no service worker/offline page/update flow**, and manifest lacks id/scope/description/512 any/maskable icons and theme-adaptive colors. Treat as incomplete baseline.
- Complete manifest (`id`, `scope`, description, 192/512 any PNG, 512 maskable, Apple touch icon, theme/background colors aligned with monochrome light/dark) and link it; ensure icon `src` files exist in built output.
- Add a service worker built/served from static root or Pages output: cache only app shell/hashed static assets + offline fallback; navigation network-first/fallback; static assets cache-first; **network-only** for Pagefind dynamic chunks/search API, Cloudflare Functions (`/artifact/*` media index), R2 media, external URLs, non-GET/range. Preserve `_headers`/`_redirects`/`_routes.json` route behavior; don't let SW intercept function/redirect paths.
- Update: install waits, explicit “Reload for update” in About/Settings-ish place, no auto reload mid-search/gallery/edit; versioned cache cleanup only firstfinger caches; Cloudflare Pages cache headers for SW/manifest no-cache if possible.
- Verify production build served (Pagefind included), SW registration/no console errors, offline fallback, Pagefind/art gallery fail cleanly when offline, no function/media responses in Cache Storage, light/dark pre-paint, 320px overflow.

## Release/operating rules

- `main` is production: pushing triggers Cloudflare Pages; do not push/deploy/force-push without explicit owner approval. `backup` branch preserves previous brand/archive; never delete/rewrite it. Local commits are not deployments.
- Cloudflare Pages build uses Node 20; CI/lint uses Node 24; fixed Hugo/Pagefind versions.
- Do not stage unrelated/untracked content (e.g. current untracked post) while editing theme/UI; preserve editorial archive (104 posts) unless release decision says otherwise.
