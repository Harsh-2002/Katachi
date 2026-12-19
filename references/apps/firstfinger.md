---
app: firstfinger
name: firstfinger
status: seed (pending firstfinger session review)
workspace: firstfinger
stack: Hugo Extended 0.161.1 + local theme + Pagefind 1.6.0 + Cloudflare Pages/R2/Pages Functions, Node 24 build checks
pwa_tier: partial shell target (manifest exists, no service worker)
sources:
  - firstfinger/AGENTS.md
  - firstfinger/README.md
  - firstfinger/docs/release.md
  - firstfinger/hugo.toml
  - firstfinger/themes/firstfinger/README.md
  - firstfinger/themes/firstfinger/assets/css/main.css
  - firstfinger/themes/firstfinger/assets/css/monochrome.css
  - firstfinger/themes/firstfinger/assets/css/syntax.css
  - firstfinger/themes/firstfinger/assets/js/main.js
  - firstfinger/themes/firstfinger/assets/js/artifact.js
  - firstfinger/themes/firstfinger/layouts/partials/head.html
  - firstfinger/static/site.webmanifest
  - firstfinger/static/_headers
---

# firstfinger profile

Personal technical blog at `https://firstfinger.io/` — **Hugo** static site using the local custom `firstfinger` theme, **Pagefind** search, Cloudflare Pages/R2/Pages Functions. Editorial **Read** surface with an index-led shell; not a SPA framework app. Seed draft awaiting firstfinger session review (note: repo currently has an untracked content post; don't disturb it).

## Identity — current “signal/index” monochrome brand

- Local custom Hugo theme `themes/firstfinger/` (no remote theme/modules). `main.css` defines tokens + layout; `monochrome.css` is enabled via `site.Params.monochrome=true` and overrides the current **warm-paper + charcoal framed-image** brand: light `--surface #faf9f6`, `--ink #000`, `--body #242424`, `--accent/#signal #000`, framed images with `--image-edge #b8b4ac` + 1px top / 3px bottom border, grayscale image filter; dark `--surface #191919`, `--ink #fff`, `--body #dedede`, `--image-edge #545454`. `main.css` base light/dark tokens exist underneath (surface `#fff`/`#111`, etc.) but with monochrome enabled the final brand is the `#faf9f6`/`#191919` monochrome world. **Check actual computed values and current brand intent in session review;** backup branch preserves previous brand.
- Fonts: self-hosted **Geist** and **Geist Mono** woff2 (`themes/firstfinger/static/fonts/`); Inter? no — Geist only. UI sans, mono for labels/code/snippets. Syntax highlighting via Chroma GitHub Dark theme + hard-coded `--code-bg` dark block in both themes (intentional code-block contrast, not full light syntax theme).
- Structure uses hairlines, small radii (16px frame / 10px controls / 4px artifact buttons), minimal shadow, no gradients/glass. Monochrome favors typography/index/whitespace; images framed and grayscale. Outlined triangle favicon (`static/favicon.svg` adaptive less/dark; PNG fallbacks exist: `static/favicon.png`, `apple-touch-icon.png`).
- `head.html` has inline pre-paint script: follows `prefers-color-scheme` only (no user toggle/localStorage today), sets `data-theme=light|dark` + updates `meta[name=theme-color]` (`#faf9f6`/`#191919` when monochrome). Inline script is a drift/CSP consideration; no theme-setting UI currently.
- Reading surface: article column max 700px; full `main-inner` max 1120px; fixed desktop rail 248px with brand/tagline/primary nav (Archive, Topics, About, Artifact)/on-this-page TOC/topics/search `/` shortcut + RSS; rail scrolls internally. At ≤880px rail hides; non-post pages show compact mobile masthead (brand + Search/RSS) + sticky mobile index row (Archive, Topics, About, Artifact) which tucks on sustained downward scroll and returns on upward/flip/focus; posts omit mobile bar and masthead. Search page no autofocus; `/` global shortcut opens search. Reduced motion respected.

## Screens and capabilities

- Homepage (`/`): site intro, featured post, recent posts, archive preview, topic chips.
- Archive `/posts/` + topic pages `/tags/...`: filterable tables with text filter + tag/section filters, keyboard rows, horizontal containment; search `/search/` uses Pagefind UI with filter/hints/clear and focus handling.
- Posts `/slug/`: 700px article, sticky rail TOC from H2/H3 with active-link tracking + scroll sync, code copy buttons, callouts/`details`/tables horizontal scroll/gallery/audio/video/embeds/attachments/bookmarks, prev/next, footer. Retained flat `/<slug>/` URLs and page bundles must stay.
- Artifact `/artifact/`: newest-first photo/video gallery from R2 index + Cloudflare Function (`functions/artifact/media.js`, `cdn.firstfinger.io`), batches of 12, lazy media with metadata width/height to reserve space, visible status/load-more, focus retention on button, original/ excluded.
- About page (includes former Uses), 404, RSS/Atom/sitemap/JSON-LD/OG metadata.

## PWA status (partial; target Tier 1 shell)

- Manifest exists (`static/site.webmanifest`) linked from `head.html` (`?v=3`): name/short_name/icons (`/favicon.png?v=4` 192, `/apple-touch-icon.png?v=4` 180), `theme_color`/`background_color` `#ffffff`, `display: "minimal-ui"`, `start_url: "/"`. **Issues/debt:** no `id`/`scope`/description, no 512×512 any or maskable icons, no adaptive theme-aware manifest colors, no `text/plain`/service worker; manifest icon paths query strings may not exist in build? verify; no service worker, offline page, install/update UX; no PWA at all beyond manifest+icons.
- `static/_headers`: Cloudflare Pages headers incl nosniff, strict-origin-when-cross-origin, Permissions-Policy, HSTS preload, SAMEORIGIN. `_redirects` and `_routes.json` configure Pages/Functions; preserve.
- Target: Tier 1 shell — complete manifest (id/scope/description/512 any+maskable icons, theme colors matching monochrome brand), service worker caching only shell/static/hashed assets/offline fallback, network-only Pagefind/API/Functions/R2 media, no private caches (public blog, but keep functions/admin routes out), update-safe registration, offline page identical brand. Must account for Cloudflare Pages routing (`_redirects`, `_routes.json`) and function routes; don't intercept `/artifact` media index fetch or break search Pagefind chunks; `check-pwa.mjs` static gate only after SW exists.

## Build, verification and release constraints

- Hugo Extended 0.161.1 + Pagefind 1.6.0 + Node 24 for lint/CI; Cloudflare Pages uses Node 20 for production build. `npm ci`; `npm run build` (Hugo then Pagefind; clears public/); never serve intermediate Hugo-only `public/` as release candidate. Local preview `npm run build:local` or `hugo server --buildDrafts` for writing (no Pagefind).
- Gates from `AGENTS.md`/`docs/release.md`:
  ```bash
  npm run build
  python3 scripts/check-site.py public
  python3 scripts/check-post-rendering.py public
  python3 scripts/check-links.py public
  npx html-validate --config .htmlvalidate.json public/
  ```
  plus CI lint (markdownlint/prettier), 104 posts checked at 390/1440 for one H1/content/overflow/JS errors, disclosure states, home/archive/topics/term/search/About/Artifact/404 at 320/390/768/1440 light+dark, mobile bar at ≤880/touch+keyboard/320 fit/focus/reduced motion, skip link focus, search clear/Escape, archive filters. Report untested physical Safari/WebKit, external media, production-only 404 routing as limits.
- **Release rule:** `main` is production and push triggers Cloudflare Pages; do not push/deploy/force-push without explicit owner approval. `backup` branch preserves previous brand/archive; don't rewrite/delete it. Local commit ≠ deployment. Current repo has **untracked post** (`content/posts/why-i-replaced-tailscale-with-wireguard/`) — preserve unrelated work; don't commit/stage it during theme edits.

## Session contributions to merge

Confirm current monochrome/signal brand rules and computed tokens, shell/navigation behavior, PWA intent (finish manifest/SW vs intentionally no PWA), release/test baseline, current untracked post ownership, and contradictions/gaps in Katachi v0.1 (e.g. prose/blog visual rules vs app rules; inline theme script/CSP; profile naming).
