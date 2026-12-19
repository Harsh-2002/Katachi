# Browser and WebKit/Chromium compatibility

Support the browsers the product claims, with **Safari/WebKit on Apple devices** and **Chromium (Chrome/Edge)** as first-class targets unless the product explicitly narrows support. Firefox support is recommended for general web apps; document exceptions honestly. Late-2026 baseline: modern evergreen Chrome/Edge/Firefox/Safari broadly support container queries, `:has()`, `dvh`/`svh`, `prefers-reduced-motion`, `prefers-contrast`, `<dialog>`, and `font-display`; treat newer features (Cross-document View Transitions, CSS anchor positioning, Trusted Types, Popover in older Safari) as progressive enhancement and test actual target versions.

## 1. Support policy

- Name minimum versions for Safari/iOS Safari, Chrome, Edge, Firefox and embedded webviews/PWAs. Prefer progressive enhancement and feature detection over browser sniffing; test the actual engines (Chromium, WebKit, Gecko) where available.
- On iOS/iPadOS **every shipping browser currently uses WebKit** (EU rules permit alternative engines since iOS 17.4/iPadOS 18, but none were broadly shipping as of late 2026); macOS Chrome/Edge use Blink, Firefox uses Gecko; WKWebView follows WebKit. A Chromium desktop pass does not prove iOS Safari behavior.
- Use `@supports` / `CSS.supports` / JS feature detection for newer CSS/APIs; keep a usable fallback for layout/controls when unsupported. Polyfills only when necessary and measured.
- Test with real content/generated synthetic fixtures, both themes, 320/390/768/1024/1440 viewports, 200% text zoom, keyboard-only, reduced motion, and installed/standalone mode if PWA is claimed.

## 2. Safari / WebKit specifics

- **Viewport/layout:** use `min-height: 100dvh` with `100svh` fallback; avoid `100vh` full-screen shells because mobile browser chrome resizes. Respect safe-area insets (`viewport-fit=cover` + `env(safe-area-inset-*)`), rubber-band overscroll and software keyboard visual viewport.
- **Fonts/inputs:** iOS Safari auto-zooms focused inputs under 16px — use computed >=16px on coarse pointers, not nominal rem under a scaled root. Prefer native labelled `<select>`/controls as the accessible/mobile default; style them with care (`appearance: none` needs visible focus/borders/labels). Avoid custom select hacks that break native accessibility unless implementing the full APG pattern with keyboard/screen-reader/mobile testing.
- **Scrolling/sticky:** `-webkit-overflow-scrolling` is obsolete; use native momentum scrolling. Sticky headers inside transformed/overflow-hidden ancestors break; test scroll locking with `overscroll-behavior` and restore scroll position on close/back.
- **Storage/eviction:** Safari ITP caps script-writable storage (localStorage/IndexedDB/cache) to about **7 days** after no user interaction for non-installed sites; Home Screen web apps are exempt from the 7-day cap. Storage pressure can still evict data. Treat offline data as best-effort unless backed by server/source, show sync/re-download options, and never rely on localStorage for large/private datasets. `navigator.storage.persist()` is heuristic/best-effort, not a guarantee.
- **PWA/standalone:** no `beforeinstallprompt`; users install via Share → Add to Home Screen. Standalone lacks browser chrome/status bar styling control beyond manifest/meta; test safe areas, back gesture, external links opening, and storage behavior. SVG icons are supported in Safari 26+, but keep valid PNG manifest icons (`192`/`512`/maskable) and `apple-touch-icon` 180×180 fallbacks for broader compatibility.
- **Media/forms:** autoplay with sound is blocked; handle `play()` rejection and user-gesture unlock. Date/time inputs, `input[type=file]`/capture, clipboard, share, Web Push (iOS Home Screen web apps only), background sync (absent), wake lock and WebAuthn have version/permission differences — feature-detect and state limits. `scheduler.postTask` is available in modern Chromium/Firefox but not Safari — guard it.
- **Rendering:** modern Safari supports container queries, `:has()`, `dvh`/`svh`, backdrop-filter and scroll timelines broadly; feature-detect newer APIs (view transitions, CSS anchor positioning, Trusted Types, older popover support) and test target versions. Retina assets (`2x`/SVG) matter on MacBook/mobile.
- **WebKit test commands:** when Playwright is available run `npx playwright test --project=webkit` (or equivalent); Safari Technology Preview/real devices are the authority for Safari-only issues. Report emulation vs physical device honestly.

## 3. Chromium (Chrome/Edge) specifics

- Chromium's good standards support can hide Safari/Firefox problems; avoid relying on Chromium-only APIs without fallback (`window.showOpenFilePicker`/File System Access, WebUSB/Serial/Bluetooth, some CSS/scroll features). `scheduler.postTask` works in modern Chrome/Firefox but is missing in Safari as of late 2026 — feature-detect/yield with fallbacks.
- Check DevTools device mode plus real responsive layout; **Lighthouse/Core Web Vitals/axe** runs are useful but device emulation is not a physical mobile performance test.
- Chrome on Android uses system Chromium/webview differences; test intent/back behavior for PWAs and custom tabs if relevant.
- Verify CSP/security behavior in Chromium and Safari; Chrome has more detailed CSP reports; Safari can enforce/ignore directives slightly differently. Test both.

## 4. Firefox (when supported)

- Check date/time inputs, scrollbar styling, privacy/tracking-protection storage partitioning, web-app install limits on desktop, and newer CSS/API support; feature-detect anything newer than the supported baseline.
- Confirm keyboard focus rings and form validation UI remain visible; test on desktop resize and 200% zoom.

## 5. Cross-browser patterns and fallbacks

- Use standard semantic HTML and CSS progressive enhancement first; layers (`@supports`/feature queries) for optional glass/motion/scroll effects.
- Vendor prefixes only where required by target versions; document them in the token/stack layer, not scattered components.
- Avoid UA-sniffing for layout; if needed for a known bug, isolate in one utility with a comment and removal condition.
- Input modality handling: `@media (hover: hover) and (pointer: fine)` for hover effects; keep `:focus-visible` visible in every browser; ensure touch targets >=44px effective on coarse pointers.
- Use `font-display: swap` or `optional` with matched fallback metrics to avoid CLS; bundle fonts locally instead of cross-origin/CDN loads (Safari tracking prevention and privacy policy favor self-hosting).
- Provide `<noscript>`/fallback for JS-dependent navigation where feasible; server-render critical content when relevant.

## 6. Browser verification recipe

1. Run static checks first: `node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir>` and `node "$SKILL_DIR/scripts/check-pwa.mjs" --root <app-dir> --tier <shell|full>` when PWA applies.
2. Build and serve the production build (never judge only dev HMR).
3. Run the app's automated tests in Chromium and WebKit where configured; use Playwright/Playwright CLI or existing suite.
4. Manual/scripted matrix on changed routes/states: 320×568, 390×844, 768×1024, 1024×768, 1440×900; light/dark/system; 200% text zoom; reduced motion; keyboard focus; dialogs/sheets; error/empty/loading/offline; console errors and overflow.
5. For PWA: service worker registration, manifest/theme-color/icons, offline fallback, no private data in Cache Storage, update waiting behavior in installed/standalone-like mode; verify production binary for Go/Rust embeds.
6. Record browser/engine versions checked and untested physical devices. Desktop WebKit emulation does not certify iOS Safari, VoiceOver or background behavior.
