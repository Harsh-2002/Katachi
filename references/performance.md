# Performance and front-end efficiency

Performance is part of UX: slow feedback, input lag, layout shifts and blocked controls feel broken. Use measured evidence (field/lab) and keep budgets in the app profile when real data exists.

References: web.dev Core Web Vitals (`web.dev/articles/vitals`), Web Vitals thresholds, MDN performance guides, Lighthouse (`developer.chrome.com/docs/lighthouse`), Chrome DevTools performance/network panels.

## 1. Targets and budgets

- **Core Web Vitals (75th percentile, mobile + desktop where measured):** LCP <= **2.5s**, INP <= **200ms**, CLS <= **0.1** ("good"). TTFB <= **0.8s** is a useful diagnostic. Define targets per app if field data differs.
- **Per-PR guardrails:** no new blocking client JS on initial view without justification; keep initial JS/CSS lean for the route, lazy-load below-fold/heavy editors/charts/media, and record bundle-size changes for large additions.
- **Perceived speed:** show shell/first meaningful content quickly; skeleton geometry matched; optimistic UI only when reversible/safe; inline busy/progress for waits > ~300ms (avoid spinners/late flicker for instant actions).
- **Memory/battery:** release media streams, observers, timers, WebSockets/SSE and animation loops on unmount/hidden; avoid continuous polling when events/backoff suffice. Test media/recording/upload flows on mobile if supported.

## 2. Loading strategy

- Server-render or pre-render critical page chrome/content where the stack supports it; avoid a blank client-only shell for content that can be delivered in HTML.
- Use route-level code splitting; lazy-load heavy/rare components (charts, editors, galleries, modals, maps, markdown/PDF engines) with Suspense/fallback, loading placeholders and error boundaries. Don't lazy-load the primary action/above-fold content into a blank screen.
- Preload only truly critical local fonts/hero assets; avoid preloading everything; `modulepreload`/preconnect only for real same-origin/CDN dependencies (prefer self-hosting).
- Cache immutable hashed assets aggressively; keep HTML/API private/no-store or appropriate cache headers; ensure service worker updates change versioned assets.
- Third-party scripts: require a product/security reason, load async/defer after critical content, audit size/privacy/CSP, avoid blocking analytics/font/icon CDNs.

## 3. Fonts and images

- **Fonts:** self-host WOFF2 variable fonts where possible; subset scripts; `font-display: swap` (or `optional` for zero layout shift) with metric-compatible fallback; preload only primary font; limit families/weights; avoid invisible text flashes (FOIT) and late layout shift. Don't load fonts from Google Fonts/other CDNs at runtime.
- **Images:** always provide intrinsic `width`/`height` or aspect-ratio to prevent CLS; use responsive `srcset`/`sizes`, AVIF/WebP with fallbacks, compression and appropriate resolution for Retina; lazy-load below-fold images (`loading="lazy"` + `decoding="async"`), eager/high-priority only the LCP image; use `fetchpriority="high"` deliberately; decorative images CSS/SVG where appropriate.
- **Video/audio:** `preload="none"`/metadata unless essential, poster/placeholder, controls with captions/transcript, pause when offscreen/hidden; avoid autoplay; lazy-mount heavy media players/modals.
- **Icons/illustrations:** SVG sprite/inline icons with aria-hidden decorative; avoid shipping multi-MB icon font/JS packs for a few icons.

## 4. JavaScript/CSS execution and rendering

- Keep per-interaction work under one frame where possible; break up long tasks (>50ms), yield to main thread, use `requestIdleCallback`/scheduler where available for non-urgent work; debounce/throttle input/search/resize and cancel stale fetches (`AbortController`).
- Virtualize very long lists/tables/grids or paginate; avoid re-rendering entire views on each keystroke; memoize expensive derived data and avoid layout thrash (batch DOM reads/writes, `requestAnimationFrame`).
- Animate `transform` and `opacity` (GPU friendly), avoid animating width/height/top/left/box-shadow/filter on large surfaces; `content-visibility: auto`/`contain` for long offscreen sections where safe; respect reduced motion (skip non-essential animation).
- Reserve space for async content/ads/embeds/skeletons to prevent CLS; avoid inserting banners/bars above existing content without layout space; use scrollbar-gutter/fixed geometry for chrome that hides/reveals.
- Prefer CSS for hover/focus/media responsiveness; avoid JS scroll listeners when IntersectionObserver/`scrollend`/`position: sticky` suffice; passive listeners where appropriate.
- Use `will-change` sparingly and remove after animation; avoid memory leaks from listeners/intervals/object URLs.

## 5. Network and data fetching

- Cache/sync deliberately: deduplicate in-flight requests, set timeouts/AbortController, retry idempotent reads with backoff only where safe, never retry mutating actions blindly.
- Fetch only what the screen needs; paginate/infinite scroll with accessible load-more status; prefetch only on clear intent/idle and budget it.
- Stream/large-file handling: use Range/streams/download progress, avoid loading multi-MB files into JS memory for previews/thumbnails; create thumbnails server-side where possible.
- Offline/PWA: precache app shell/hashed static assets only; serve cache-first for immutable assets and network-first/fallback for navigation per `pwa.md`; version caches and clean old ones; don't cache API/private data unless explicit owner-scoped design exists.
- Error/timeout states keep layout and recovery actions; no endless spinner.

## 6. Measurement and verification

- Lab: Chrome DevTools performance/network, Lighthouse (mobile + desktop, production build served), WebPageTest or equivalent if available; inspect LCP element, INP long tasks/interaction latency, CLS sources, TBT/bundle size, memory/heap growth and network waterfall.
- Real rendering tests: Playwright traces/console/network and PerformanceObserver where possible; verify lazy images have dimensions, fonts don't shift layout, skeleton-to-content swaps don't jump, dialogs/sheets don't trigger layout thrash.
- Record baseline vs after for changes that affect loading/rendering; report environment/device/emulation limits. Don't claim field INP/LCP from a single desktop run.
- Treat regressions as P1 when they exceed an agreed budget or create visible jank/CLS; fix root cause (asset size/layout/font/render loop) rather than hiding it with `overflow: hidden` or delayed spinners.
