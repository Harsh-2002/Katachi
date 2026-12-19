Read-only contribution; no files were created, edited, deleted, or committed, and no commands were run that mutate the repository.

# Katachi handoff — `firstfinger`

Reviewed against `/home/dev/Katachi` (`SKILL.md`, `house-rules.md`, `pwa.md`, `verification.md`, `stacks/hugo.md`, `apps/firstfinger.md`) and the live `firstfinger` checkout at `31b0568` (`main`). All statements below are from inspecting files read-only; I did not rebuild during this handoff.

## 1. Scope and seeded facts

**Confirmed ownership:** Katachi owns the firstfinger **theme, shell, UI, and PWA behavior only** — `themes/firstfinger/**`, `static/{favicon*,apple-touch-icon.png,site.webmanifest,_headers,_routes.json}`, the gallery UI/renderer, and related structural checks. It does **not** own post drafting, editorial archive changes, or deployment: `main` is production and a push triggers Cloudflare Pages, so any push/merge is the owner's decision. The repo currently has one untracked draft post (see §2); it is unrelated editorial work and must not be staged, quoted, or included in theme/PWA commits.

**Stack corrections / additions to the seed:**
- Stack is as seeded: Hugo Extended `0.161.1` + Pagefind `1.6.0` + local theme + Cloudflare Pages with Pages Functions + R2 binding. `package.json` has only `build` and `build:local`; there is **no unit, Playwright, or test suite in the repo** — verification is Python structural checks, `html-validate`, CI lint, and manual/Playwright CLI browser QA.
- Production build script `scripts/build-with-search.sh` resolves Hugo as `$HUGO_BIN` or `hugo` on PATH, wipes `public/`, runs Hugo `--gc --minify`, then `node_modules/.bin/pagefind`. It refuses to run without `node_modules/.bin/pagefind`.
- `static/site.webmanifest` is incomplete (details §4). `static/_headers` has **no Content-Security-Policy** — only `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS preload, `X-Frame-Options: SAMEORIGIN`.
- Cloudflare Pages project config is now tracked: `wrangler.toml` binds `ARTIFACT_BUCKET` → `firstfinger`; `static/_routes.json` includes **only** `/artifact/media`, so Pages Functions run only on that path.
- Branch protection/backup: `backup` (remote, `dc433d9`) preserves the previous brand/archive. A local-only branch `release-backup/cbe1cc8` also exists at `cbe1cc8`. Stale remote branch `origin/fix/artifact-static-photos` still exists after PR #6 merged.

## 2. Corrections and additions to `references/apps/firstfinger.md`

**Identity / tokens** (`themes/firstfinger/assets/css/main.css`, `monochrome.css`, `syntax.css`; `hugo.toml:53` `monochrome = true`):
- Seed is broadly right. Add: `monochrome.css` is loaded conditionally in `head.html:55-57`; it sets `--shadow: none` and collapses semantic roles (`--success/--warn/--danger` → `var(--ink)`, `*-soft` → `var(--surface-3)`), so callouts/status are monochrome by design. `--code-bg: #0d1117` / `--code-ink: #e6edf3` stay dark in both themes; `syntax.css` is GitHub Dark (violet replaced) in both themes — intentional, not token debt.
- Radii tokens `--radius: 16px`, `--radius-sm: 10px`; many components still use literal px radii/padding (4px gallery tiles, etc.). There is **no `DESIGN.md` or separate tokens file** — `main.css` `:root` + dark media block plus `monochrome.css` override layer are the authority.
- Fonts: `themes/firstfinger/static/fonts/{geist-latin,geist-mono-latin}.woff2`; `main.css` `@font-face` uses root-absolute `/fonts/...`; `head.html` preloads `geist-latin.woff2`.

**Pre-paint theme script** (`themes/firstfinger/layouts/partials/head.html:16-44`):
- Inline script follows `matchMedia("(prefers-color-scheme: dark)")` only; sets `<html data-theme="dark|light">` and updates `<meta name="theme-color">` between `#faf9f6` and `#191919` (monochrome) with a change listener. `data-theme` is **not** used by CSS theming — CSS switches via `@media (prefers-color-scheme: dark)` (`main.css:57`, `monochrome.css:25`). `data-theme` is only read for Mermaid init (`baseof.html`). No toggle, no `localStorage`/cookies anywhere in theme JS today.
- The inline script is unconstrained today because there is no CSP header; adding a CSP later must allow/hash this script and the JSON-LD/Mermaid inline scripts.

**Navigation** (`layouts/partials/rail.html`, `mobile-header.html`, `assets/js/main.js`, `assets/css/main.css`):
- Current primary nav is exactly **Archive, Topics, About, Artifact** — `Writing` was removed and the wordmark (`rail-brand`) is the home link (landed in `4c1b9cd`). `About` absorbed the former `/uses/` content (`/uses/` is an alias → `/about/`; `content/uses/index.md` deleted), and the old "I use" mobile item became `Artifact`.
- Mobile masthead (≤880px, non-post pages only) = brand link + `.mobile-head-actions` with Search and RSS icon links (44×44 target; Search carries `aria-current="page"` on `/search/`).
- Sticky `.mobile-index` row = Archive, Topics, About, Artifact. `baseof.html` adds `has-mobile-index` on `<body>` for non-post pages; `check-site.py:86-91` enforces mobile header + nav on indexed non-post pages, search, and 404, and forbids them on posts.
- `main.js` behavior: only at `max-width: 880px`; tucks after ≥24px cumulative downward travel once past masthead height; returns after ≥16px upward travel; ignores small deltas; stays visible while focus is inside `.mobile-index`; tucks when focus is in `#search input, [data-filter-text]`; reduced-motion kills transitions in CSS. `html:has(.has-mobile-index)` gets `scroll-padding-top` with `env(safe-area-inset-top)`.
- Global `/` shortcut goes to `/search/` unless typing in input/textarea/select/contenteditable or already on a page with `#search`.
- Interaction feedback: `:focus-visible` 2px outline offset 3px; `:active` press outline with `press-outline 140ms` animation (disabled for reduced motion). Skip link `.skip` focuses `main#main[tabindex="-1"]`.

**Screens / states:**
- Archive/topic pages (`layouts/posts/list.html`, `partials/archive-table.html`): filter bar has `All` + first 10 tags by count as `aria-pressed` buttons, text input `data-filter-text`, empty state `[data-filter-empty]`; ≤700px hides topic/time columns.
- Search (`layouts/_default/search.html`): Pagefind UI CSS/JS loaded only on `Layout == "search"`; no autofocus; results load client-side from `public/pagefind/`.
- Artifact (`layouts/artifact/list.html`, `assets/js/artifact.js`, `functions/artifact/media.js`, `wrangler.toml`, `static/_routes.json`, `assets/css/main.css`, `scripts/preview-artifact.py`): batches of 12; first image eager + `fetchPriority=high`, rest `loading=lazy` + `decoding=async`; videos `controls playsInline preload=none`; intrinsic `width/height` set only when R2 `customMetadata` has positive integers; sort is descending by key (numeric collation); button `aria-disabled` + "All media loaded" at end; status line "Showing N of M"; error copy "The gallery couldn’t load. Refresh the page to try again."; **photos are now plain `<figure><img>` with no anchor** (non-clickable; `c8915e3` / merged `31b0568`). Function returns `{key,width,height}` with `Cache-Control: no-store`, excludes `artifact/original/` prefix, 503 JSON without binding. Listing hides `artifact/original/`, but objects there are still publicly readable by direct URL — treat as "not listed", not private.
- `scripts/preview-artifact.py` is the dev-preview static server that serves `/artifact/media` live from R2 (needs `R2_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` env from the operator's credential store — never bake into files).

**PWA status:** unchanged from seed's "partial": manifest + linked icons exist; **no service worker, no offline page, no registration, no update UX**. Manifest details corrected in §4.

**Release/branch/untracked:** `main` is production. `content/posts/why-i-replaced-tailscale-with-wireguard/` remains untracked (a draft; `draft: true`) — leave it alone. Local `release-backup/cbe1cc8` exists; remote `origin/fix/artifact-static-photos` is merged-but-not-deleted.

## 3. Lessons worth promoting to house rules / Hugo stack notes

1. **Enforce per-page-type chrome in CI, not just visually.** firstfinger's contract "posts have no mobile masthead/bar" is encoded in `scripts/check-site.py` (`header.mobile-head` / `nav[aria-label=Mobile]` presence rules). Adding an offline page later must be checked against that same gate — decide explicitly whether it gets the mobile bar (likely yes, as a non-post page) and whether it must stay out of sitemap/RSS.
2. **Sticky/floating bars need one scroll predicate with focus guards and a compact breakpoint.** Accumulate travel in one direction, ignore sub-threshold deltas, stay shown while focus is inside the bar, yield while typing in search/filter inputs, and disable transitions under `prefers-reduced-motion`. Always verify keyboard focus and 320px fit at the same time, not only touch scrolling.
3. **Lazy media must reserve geometry from real metadata before bytes arrive.** Without intrinsic width/height in the listing, masonry columns shift on scroll; the fix is server-provided `customMetadata` dimensions + client `width`/`height`, with eager/high-priority only for the first visible item and `preload=none` for video. Never infer dimensions in the client.
4. **Dynamic listings stay network-only and fresh; media stays cached at its own origin.** Pages Function listing is `Cache-Control: no-store` via a server-side R2 binding, routed only for `/artifact/media` through `_routes.json`; keep credentials out of the browser. A future service worker must bypass `/artifact/media`, `/pagefind/*`, and cross-origin CDN media.
5. **"Lossless smaller" must be proven per file.** Lossless WebP is often larger than JPEG; pixel-verify the encoded output, keep the original format when WebP is bigger, and preserve exact original bytes (with `IfMatch`/`IfNoneMatch` conditions) before deleting or replacing an object. Metadata-only updates must preserve object bytes and unrelated headers/metadata.
6. **Pre-paint metadata ≠ CSS theming.** `data-theme` + runtime `theme-color` keeps browser chrome aligned with OS preference while CSS uses media queries; any future explicit theme choice needs new `[data-theme]` selectors, persistence, and CSP review for the inline script. Also keep static manifest colors in sync with the real brand tints (they currently are not).

## 4. PWA status/gaps and a safe Tier-1 model for firstfinger

**Today:** `static/site.webmanifest` has `name`, `short_name`, `start_url: "/"`, `display: "minimal-ui"`, `theme_color`/`background_color: "#ffffff"`, and two icons (`/favicon.png?v=4` 192, `/apple-touch-icon.png?v=4` 180), linked as `/site.webmanifest?v=3` from `head.html:15`. Missing: `id`, `scope`, `description`, 512×512 `any` PNG, 512×512 `maskable` PNG, and brand-aligned theme/background colors (`#faf9f6` light; runtime dark handled by the meta script). No service worker file, registration script, offline route, or update UI exists. `nginx`-style default has no SW headers in `_headers`.

**Safe Tier-1 shell model:**
- **Manifest:** add `id: "/"`, `scope: "/"`, `description`, `display: "standalone"` (justify keeping `minimal-ui` if preferred), 192/512 `any` + 512 `maskable` PNGs generated from the outlined-triangle mark, keep 180 Apple touch icon; set static `theme_color`/`background_color` to `#faf9f6` (and document the runtime dark `#191919` swap via `meta[name=theme-color]`); bump icon/manifest `?v=` so installed clients refresh consistently. Icon paths must resolve for `/` root scope (they do as root-absolute URLs).
- **Service worker:** static file served by Pages (`static/sw.js`, or build-generated so its version/hash changes every deploy so browsers detect updates). Scope `/`; `install` precaches only the shell: offline page, hashed `main`/`monochrome`/`syntax` CSS and JS, the two woff2 fonts, favicon/apple-touch PNGs. Do **not** precache article HTML or `pagefind/`. Never intercept `/artifact/media` (Pages Function, `_routes.json`), `/pagefind/*`, `cdn.firstfinger.io`, non-GET, range requests, or cross-origin requests; only handle same-origin GET within scope.
- **Navigation:** network-first; on fetch failure fall back to a branded `/offline/` page (Hugo page with `noindex`, excluded from sitemap/RSS/Pagefind, matching monochrome shell). `/artifact/media` fetch failure should keep Artifact's existing inline error copy rather than the offline page.
- **Updates:** install waits; explicit "Reload for update" control placed in About (footer must stay minimal per owner preference); `postMessage({type:'SKIP_WAITING'})`, reload only on user action/controllerchange after intent — never mid-search-input or mid-gallery scroll. Activate deletes only `firstfinger-shell-*` older caches; never touch other caches.
- **Cloudflare Pages:** `_headers` additions should be minimal — `Cache-Control: no-cache` for `/sw.js` and `/site.webmanifest` (currently neither is set); no CSP changes required for a static SW, but if CSP is added later it must hash/allow the existing inline pre-paint script, JSON-LD, and Mermaid init. `_redirects` Cloudflare 301s (legacy `/tag/*`, old homelab slug) remain edge handling; let SW navigation fall through to network so redirects resolve. `_routes.json` stays `/artifact/media` only; the SW is a static asset, not a Function.
- **Reality check:** Tier 1 should be a separately approved change; until then Katachi should treat firstfinger as "partial, no SW". `node scripts/check-pwa.mjs --root <firstfinger> --tier shell` will fail today by design (missing SW/manifest fields).

## 5. Verification commands, pass criteria, caveats

Actually runnable in firstfinger (`AGENTS.md`, `docs/release.md`, `README.md`, `.github/workflows/lint.yml`):

```bash
npm ci                                   # Node 24 for lint/CI; Cloudflare Pages builds use Node 20
npm run build                            # = bash scripts/build-with-search.sh; needs HUGO_BIN or `hugo` on PATH; wipes public/, Hugo --gc --minify, then Pagefind
python3 scripts/check-site.py public     # metadata, sitemap, RSS, single H1, focusable main, mobile bar contract
python3 scripts/check-post-rendering.py public
python3 scripts/check-links.py public
npx html-validate --config .htmlvalidate.json public/
```

**Pass criteria observed:**
- `check-site.py` → `Checked metadata, sitemap, and RSS for 104 articles` (104 published posts at this commit; the untracked draft is excluded). It also enforces: no `/categories/` or `/tags/games/`, single H1 on indexed pages, `main#main[tabindex="-1"]`, mobile header/nav on indexed non-post pages + search + 404, no mobile header/nav on posts, OG/JSON-LD/RSS consistency, BlogPosting URL/canonical equality, RSS lists each article exactly once.
- `check-post-rendering.py` → `Scanned 104 rendered posts; 0 markup findings`.
- `check-links.py` → `Checked <N> internal links and their section targets` (N varies with content; currently ~7.4k).
- `html-validate` exits 0 on `public/`.
- CI `lint.yml` also runs: TOML/JSON/YAML parse checks, `prettier --check static/site.webmanifest 'content/tags/**/*.md' .htmlvalidate.json .editorconfig-checker.json`, editorconfig-checker, markdownlint (lenient all / strict branch-authored), `shellcheck scripts/build-with-search.sh`, `_headers` indentation syntax awk, sanity presence of robots/sitemap/feeds/`_headers`/`pagefind`, XML well-formedness for all `public/**/*.xml`, atom entry count > 0, `robots.txt` Sitemap directive, manifest JSON valid, `_headers` copied to `public/`.

**Browser QA (manual, from `docs/release.md`):** Playwright CLI at 320/390/768/1440 in light+dark for home/archive/topics/term/search/About/Artifact/404; posts at 390/1440 (one H1, no overflow, no JS errors); disclosures at 390; mobile bar touch/keyboard/focus/reduced-motion checks; skip link; search clear/Escape; archive filters.

**Baseline caveats:** `hugo` is not on PATH in this environment by default (`command -v hugo` empty); use `HUGO_BIN=<hugo-0.161.1> npm run build` or invoke Hugo directly. `npm run build:local` sets `BASE_URL=http://127.0.0.1:3000/`. Never serve Hugo-only `public/` as a release candidate. An Artifact listing preview needs `scripts/preview-artifact.py` plus operator-supplied R2 env vars; production is verified via `https://firstfinger.io/artifact/media`. Not covered by local checks: physical Safari/WebKit, external embeds/YouTube iframes (can log network errors in restricted environments), Cloudflare Pages-only 404 and `_redirects` 301 behavior, and the stale manifest theme color. Screenshot/visual claims require actually inspecting rendered pages; static gates are not proof.

## 6. Conflicts with Katachi v0.1 or missing pieces

- **No `DESIGN.md`/token file:** Katachi's "source of truth is the app's `DESIGN.md` + token file" has no firstfinger file to point at; tokens live in `main.css` + `monochrome.css`. Impeccable's `context` returns `NO_PRODUCT_MD` for this repo. Profile should explicitly designate those CSS files as the token source (or schedule a docs-only extraction); otherwise Katachi token rules are ambiguous.
- **Explicit theme choice:** house rules say both themes must follow system **and explicit choice**, resolved pre-paint. firstfinger has system-only preference; `data-theme` drives only `meta[theme-color]`/Mermaid, CSS uses media queries. Profile should state system-only as the current identity contract until a toggle is commissioned.
- **All-caps labels / fluid type:** house rules prohibit all-caps labels except profile-documented cases; firstfinger uses `text-transform: uppercase` on `rail-label` and mobile index items. House rules also discourage fluid `clamp()` in profiles that forbid it; firstfinger uses `clamp()` for page titles/mobile labels. Record these as intentional exceptions rather than changing the theme.
- **Hard-coded values:** `main.css`/`syntax.css` contain literal colors (`.pagefind-ui` overrides, copy buttons, Mermaid, GitHub Dark syntax, `press-outline`), and many literal px sizes. Profile should mark intentional code/syntax tokens vs debt; otherwise a strict Katachi pass would ask for tokenization the app never had.
- **PWA gate:** `pwa.md` suggests baseline PWA for new work; firstfinger is not a Tier-1 app yet. `check-pwa.mjs --tier shell` will fail (no SW, incomplete manifest, static `theme_color #ffffff` vs brand). The profile should keep "partial; SW work needs owner approval" and the stack note should say `check-pwa.mjs` is not a current gate for firstfinger.
- **`verification.md` app gates table:** no `firstfinger` row. Add its build/check commands, CI lint steps, and browser QA limitations (physical Safari, external media, production-only redirects/404).
- **Manifest/link version skew:** `head.html` links `/site.webmanifest?v=3` while manifest icons use `?v=4`; harmless but worth aligning when the manifest is completed.
- **Minor seed edits:** profile `status: seed (pending firstfinger session review)` should become reviewed; add `functions/artifact/media.js`, `wrangler.toml`, `static/_routes.json`, `static/_redirects`, `scripts/preview-artifact.py`, `scripts/check-site.py`, `themes/firstfinger/layouts/artifact/list.html`, `layouts/partials/rail.html`, `partials/mobile-header.html`, and `.github/workflows/lint.yml` to sources; note the untracked draft path and the merged-but-undeleted remote branch `origin/fix/artifact-static-photos`; note `artifact/original/` is unlisted, not private.
- **Stack vs house-rule text:** `stacks/hugo.md` says theme follows `prefers-color-scheme` "via inline head script (`data-theme`, `meta[name=theme-color]`)" — make explicit that CSS theming is the media query, not `[data-theme]`, so a future toggle must add selectors. Also `hugo.md` line about "no PWA at all beyond manifest+icons" is accurate; keep the Tier-1 model above.