---
app: firstfinger
name: firstfinger
status: reviewed (firstfinger session, 2026-12-20; main@31b0568)
workspace: firstfinger
stack: Hugo Extended 0.161.1 + local theme + Pagefind 1.6.0 + Cloudflare Pages/R2/Pages Functions, Node 24 checks
pwa_tier: partial shell target (manifest exists, no service worker)
sources:
  - firstfinger/AGENTS.md
  - firstfinger/README.md
  - firstfinger/docs/release.md
  - firstfinger/hugo.toml
  - firstfinger/wrangler.toml
  - firstfinger/static/site.webmanifest
  - firstfinger/static/_headers
  - firstfinger/static/_routes.json
  - firstfinger/static/_redirects
  - firstfinger/themes/firstfinger/assets/css/main.css
  - firstfinger/themes/firstfinger/assets/css/monochrome.css
  - firstfinger/themes/firstfinger/assets/css/syntax.css
  - firstfinger/themes/firstfinger/assets/js/main.js
  - firstfinger/themes/firstfinger/assets/js/artifact.js
  - firstfinger/themes/firstfinger/layouts/partials/head.html
  - firstfinger/themes/firstfinger/layouts/partials/rail.html
  - firstfinger/themes/firstfinger/layouts/partials/mobile-header.html
  - firstfinger/functions/artifact/media.js
  - firstfinger/scripts/check-site.py
  - firstfinger/scripts/check-post-rendering.py
  - firstfinger/scripts/check-links.py
  - firstfinger/scripts/preview-artifact.py
  - firstfinger/.github/workflows/lint.yml
  - contributions/firstfinger.md
---

# firstfinger profile

Personal technical blog at `https://firstfinger.io/`: Hugo static site with custom local theme `themes/firstfinger`, Pagefind search, Cloudflare Pages + R2 + Pages Functions. Editorial **Read** surface with an index-led shell. Reviewed with the firstfinger session on 2026-12-20 (`contributions/firstfinger.md`).

**Scope:** Katachi owns theme/shell/UI/PWA behavior only (`themes/firstfinger/**`, `static/*`, gallery UI, structural checks). It does **not** own post drafting, editorial archive changes, or deployment: `main` is production and a push triggers Cloudflare Pages, so push/merge/deploy requires explicit owner approval. Never stage/commit the currently untracked draft post `content/posts/why-i-replaced-tailscale-with-wireguard/` (leave it untouched).

## Identity and source of truth

- No `DESIGN.md` or separate token file today; **`themes/firstfinger/assets/css/main.css` (:root + dark media block) + `monochrome.css` (enabled via `hugo.toml` `monochrome=true`) + `syntax.css` are the token authority.** Capture a DESIGN.md only as a separate docs task; don't invent one or treat generic prose as truth.
- Current signal/index monochrome brand: `monochrome.css` loads conditionally in `head.html`; warm paper light (`--surface #faf9f6`, ink `#000`, body `#242424`, framed image edge `#b8b4ac`), charcoal dark (`#191919`, ink `#fff`, body `#dedede`, edge `#545454`), grayscale image filter, framed images (1px top/3px bottom border). It sets `--shadow: none`, collapses semantic roles (`success/warn/danger → ink`, soft → `surface-3`) so callouts/status are monochrome by design. `--code-bg #0d1117`/`--code-ink #e6edf3` and Chroma GitHub Dark syntax stay dark in both themes (intentional code contrast).
- Radii tokens `--radius:16px`, `--radius-sm:10px`; many components use literal px radii/padding (4px tiles etc.) and literal colors in `.pagefind-ui` overrides/copy/Mermaid/`syntax.css`. Treat literal values as existing theme implementation/debt; do not copy them into new generic components without tokens. **Intentional profile exceptions:** uppercase `rail-label`/mobile index items, `clamp()` for page titles/mobile labels, inline pre-paint theme script (no CSP header currently).
- Fonts self-hosted Geist + Geist Mono (`themes/firstfinger/static/fonts/*.woff2`), `@font-face` root-absolute `/fonts/...`, Geist preloaded; mono for labels/code. No CDN fonts.
- **Theme model is system-only:** CSS switches via `@media (prefers-color-scheme: dark)` in `main.css`/`monochrome.css`; inline head script follows `matchMedia` and updates `data-theme=dark|light` + `<meta name=theme-color>` (`#faf9f6`/`#191919` monochrome) with change listener. `data-theme` is read for Mermaid init, **not CSS theming**; no user toggle/localStorage. A future explicit toggle needs `[data-theme]` CSS selectors, persistence, pre-paint resolution, and CSP review (inline script + JSON-LD + Mermaid currently unconstrained because `_headers` has no CSP).

## Shell, navigation and screens

- Fixed desktop rail 248px (wordmark home, Archive, Topics, About, Artifact, contextual topics or on-page TOC with IntersectionObserver sync, Search `/` shortcut + `<kbd>/</kbd>`, RSS; rail internally scrolls). Primary links are exactly Archive/Topics/About/Artifact (Writing removed; About absorbed `/uses/`; `/uses/` alias → `/about/`).
- At ≤880px rail hides; non-post pages show compact masthead (brand + Search/RSS icon links with 44×44 target) + sticky `.mobile-index` row (Archive/Topics/About/Artifact). Posts omit both (enforced by `scripts/check-site.py`); `baseof.html` adds `has-mobile-index`; `html:has(.has-mobile-index)` scroll-padding with safe-area.
- `main.js`: compact breakpoint 880px; tucks after ≥24px cumulative downward travel past masthead height, returns after ≥16px upward travel, ignores small deltas, stays shown while focus in mobile index, tucks when focus in search/filter inputs; reduced motion kills transitions. `/` shortcut skips while typing in inputs/editable/on page with `#search`.
- Focus: `:focus-visible` 2px outline offset 3px; `:active` press outline 140ms animation disabled under reduced motion; skip link `.skip` to `main#main[tabindex="-1"]`.
- Homepage: intro, featured post, recent posts, archive preview, topic chips. Archive `/posts/` + topic pages: filter bar (All + top 10 tags as `aria-pressed`, text filter, empty state), table hides topic/time ≤700px. Search `/search/`: Pagefind UI/CSS loaded only on search layout, no autofocus, clear/Escape/focus helpers. About, 404, RSS/Atom/sitemap/JSON-LD/OG.
- Artifact `/artifact/`: gallery loads `/artifact/media` (Cloudflare Pages Function `functions/artifact/media.js` using R2 binding `ARTIFACT_BUCKET=firstfinger` from `wrangler.toml`; `_routes.json` routes only `/artifact/media`). Batches of 12, newest-first descending keys; first image eager/high priority, others lazy/async; videos controls/playsInline/preload none; width/height set only when R2 custom metadata has positive ints; status `Showing N of M`, load-more `aria-disabled` + "All media loaded"; error copy "The gallery couldn’t load. Refresh the page to try again."; photos are plain `<figure><img>` (non-clickable). Function returns `{key,width,height}` no-store, excludes `artifact/original/` prefix; **unlisted ≠ private**: original objects remain publicly readable by direct URL. Preview needs operator R2 env (`scripts/preview-artifact.py`, never embed credentials).

## PWA status (partial; Tier-1 target if owner approves)

- `static/site.webmanifest` linked from `head.html` (`?v=3`, icons `?v=4`): name/short_name, `start_url:"/"`, `display:"minimal-ui"`, theme/background `#ffffff`, icons `/favicon.png` 192, `/apple-touch-icon.png` 180. **Missing:** `id`, `scope`, `description`, 512 any PNG, 512 maskable PNG, brand-aligned theme/background (`#faf9f6` light; runtime dark meta swaps `#191919`); no service worker/registration/offline page/update UX. No SW headers in `_headers`; no CSP header.
- Safe Tier-1 model: complete manifest (`id/scope "/"`, description, standalone or justify minimal-ui, 192/512 any + 512 maskable + Apple 180 from outlined triangle, root-absolute icon paths resolve, root theme_color `#faf9f6`, bump `?v` consistently) and link. Add static/build-generated `sw.js` with version/hash changed every deploy; cache `firstfinger-shell-*`, activate deletes only own old caches. Precache shell only: offline page (noindex, excluded sitemap/RSS/Pagefind, token-consistent), hashed main/monochrome/syntax CSS+JS, fonts, icons. Never precache article HTML or `pagefind/`; never intercept `/artifact/media`, `/pagefind/*`, `cdn.firstfinger.io`, non-GET, range, cross-origin. Navigation network-first → branded `/offline/` fallback; `/artifact/media` failure keeps inline error copy. Update waits; explicit "Reload for update" in About (keep footer minimal); `SKIP_WAITING` only via user/idle intent/controllerchange, never while typing search/filter/scroll; activate cleans only firstfinger caches. Cloudflare `_headers` add minimal `Cache-Control: no-cache` for `/sw.js` & `/site.webmanifest`; `_routes.json` stays `/artifact/media`; redirects still edge-handled. PWA requires separate owner approval; `check-pwa.mjs --tier shell` fails today by design.

## Verification

```bash
npm ci
npm run build                       # bash scripts/build-with-search.sh: wipes public/, Hugo --gc --minify, then Pagefind
python3 scripts/check-site.py public
python3 scripts/check-post-rendering.py public
python3 scripts/check-links.py public
npx html-validate --config .htmlvalidate.json public/
```

- No unit/Playwright test suite in repo; CI `.github/workflows/lint.yml` adds TOML/JSON/YAML parse, prettier, editorconfig, markdownlint, shellcheck build script, `_headers` syntax, robots/sitemap/feeds/manifest/XML/atom assertions.
- Baseline expected: `check-site.py` → “Checked metadata, sitemap, and RSS for 104 articles” (excludes untracked draft; enforces mobile bar on non-post pages/search/404 and forbids on posts); post rendering 104 posts/0 findings; links passes; html-validate 0. `hugo` may not be on PATH — use `HUGO_BIN=<hugo-0.161.1>`/direct; Node 24 for checks/CI, Cloudflare Pages uses Node 20; never publish Hugo-only `public/` (Pagefind required). Manual Playwright CLI checks: 320/390/768/1440 light+dark home/archive/topics/term/search/About/Artifact/404; posts 390/1440 one H1/no overflow/no JS errors; mobile bar touch/keyboard/focus/tuck-return/reduced motion; skip link; search clear/Escape; archive filters; disclosure states. Physical Safari/WebKit, external embeds/media, Cloudflare-only 404/redirects untested locally.

## Release constraints

`main` is production (push triggers Cloudflare Pages; do not push/deploy/force-push without owner approval; local commit ≠ deploy). `backup` remote branch (`dc433d9`) preserves previous brand/archive; local `release-backup/cbe1cc8` also exists; merged remote branch `origin/fix/artifact-static-photos` is stale; never delete/rewrite backup. Untracked draft post must remain untouched/preserved. PWA/service-worker work requires explicit owner decision.

## Open follow-ups

Optional DESIGN.md extraction; align manifest/link versions and complete PWA if approved; decide/keep system-only theme vs explicit toggle; add CSP when inline scripts verified/hashable; resolve literal token debt only if redesigning theme; stale remote merged branch cleanup separately. Keep contribution notes in sync after owner-approved changes.
