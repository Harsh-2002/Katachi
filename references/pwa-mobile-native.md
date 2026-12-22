# Mobile-native PWA UI/UX with desktop compatibility

Use with `platforms.md`, `browsers.md`, `pwa.md`, `offline-pwa.md`,
`security-hardening.md`, `native-platforms.md`, `components.md`,
`design-scales.md`, `scenarios.md` and the app profile. This
guide is for **web/PWA surfaces that should feel like a focused native app on
iPhone and Android while remaining a first-class desktop app in the browser or
installed window**. It is not a license to fake iOS/Android/desktop chrome or
to claim native-device behavior from desktop emulation.

## 1. Principles

- **App first, website second.** Inside the app, avoid marketing headers, hero
  sections, giant card grids and website footers. Use only the chrome the task
  needs: top app bar when context/actions require it, bottom tabs or navigation
  rail for top-level destinations, content full-width within a sensible frame.
- **Mobile-native feel comes from behavior, not costume.** Responsive safe
  areas, immediate feedback, platform-appropriate navigation/back/sheets,
  touch-friendly controls, stable scroll/focus, offline awareness and smooth
  state transitions matter more than copying SF Symbols or Material ripples.
- **One product, two postures.** Compact screens use a focused mobile app shell;
  medium/expanded screens adapt to a rail/sidebar and optional list-detail or
  multi-column layout. Never stretch mobile bottom tabs/cards edge-to-edge on
  desktop, and don't hide desktop shortcuts behind an unwieldy phone layout.
- **Keep identity from the app profile.** Neutral starter identity for new
  apps; existing apps keep their tokens/theme. Follow platform conventions where
  users feel them (safe areas, back, pickers, sheets, keyboard) without mixing
  iOS and Android chrome in one surface.
- **Progressive enhancement and honesty.** Feature-detect `beforeinstallprompt`,
  service workers, safe-area env vars, standalone display mode, `visualViewport`
  and view transitions. Report emulator checks vs physical-device/install tests
  separately.

## 2. App shell and navigation

### Phone (compact, ~320–599px)

- **Shell:** content-first app frame with a compact top app bar (title + at most
  1–2 high-value actions/an overflow menu) and a bottom tab bar for 3–5 top-level
  destinations, or a single stack with clear back navigation. No website header
  with marketing nav, no site footer; legal/about/settings live in the app
  navigation or overflow.
- **Bottom tabs:** icon + short label (label always visible), clear active state
  (`aria-current="page"` + token highlight, not color alone), 44px/48dp effective
  targets, `env(safe-area-inset-bottom)` padding, tabular/consistent icons.
  Keep tab order and deep links stable; don't hide primary destinations in a
  hamburger menu when tabs fit.
- **Top bar:** page title (compact; optional collapsible large title only if
  scroll/focus behavior is solid), back control on secondary screens, contextual
  actions via labelled icon buttons/menu. Avoid wrapping long titles into a
  multi-row toolbar or overlapping scroll content; truncate with a full-value
  path where necessary.
- **Stack navigation:** forward navigation pushes a view; back pops it. Respect
  browser history and Android hardware/predictive back (close sheets/dialogs
  first, then back/up; don't trap users or exit from nested state unexpectedly).
  Provide a visible in-app back/close action where platform back is not
  discoverable (especially iOS standalone).
- **Sheets/modals:** phone tasks use bottom sheets/page sheets (full-screen for
  complex flows) with labelled headings, safe-area padding, scrollable body,
  sticky action footer, focus trap/restore and a clear close/cancel path. Avoid
  stacking sheets. Dialogs are for short confirms; native `<dialog>`/bottom sheet
  patterns should be keyboard and screen-reader operable.
- **Scroll and focus:** one vertical scroll owner; preserve scroll/focus position
  on back/refresh; focus moved intentionally on route change/dialog open and
  restored on close. No horizontal page scroll at 320px; wide tables/media scroll
  in their own container.
- **Viewport/safe areas:** `viewport-fit=cover`, `min-height: 100dvh` with
  `svh` fallbacks, `env(safe-area-inset-*)` on fixed/sticky bars and bottom
  sheets, and avoid hiding actions under the home indicator, notch/Dynamic
  Island, status bar or software keyboard.

### Tablet/medium (~600–839px)

- Replace bottom tabs with a navigation rail/sidebar or compact top navigation
  with no duplicate navigation. Use two-column/list-detail when content benefits;
  keep readable line lengths and generous touch targets. Sheets may remain
  side/centered panels if width supports; avoid stretching phone content lines
  across the full tablet.

### Desktop/expanded (~840px+ browser or installed PWA)

- Use a persistent navigation rail/sidebar (roughly 64–88px rail or 240–320px
  sidebar, collapsible/remembered when safe) plus top bar/content frame, or
  list-detail/split view for scanning tasks. Bottom tabs belong on compact
  layouts; don't render a wide floating phone dock at the bottom of desktop.
- Center dialogs/popovers with max widths (don't make a phone bottom sheet a
  1440px-wide strip); use hover, pointer and keyboard affordances as
  enhancements; show visible focus rings and keep content bounded (~65–75ch
  text measure, 1200–1440px frame; data tables may scroll within the frame).
- Preserve direct URLs/deep links and browser history; desktop back/forward,
  refresh, open-in-new-tab and installed-window reload all need a valid route
  (SPA fallback or hash route per host).
- Support window resizing and sensible minimum widths; remember sidebar/collapse
  state only if app-owned and safe; don't clip controls at compact windows.

## 3. Mobile-native interactions and controls

- **Targets:** ≥44×44 CSS px effective hit area on coarse pointers (Apple 44pt;
  Android Material 48×48dp; WCAG 2.5.8 minimum 24×24 with exceptions). Bounded
  invisible hit expansion is fine when neighbours don't overlap; avoid tiny
  unlabeled icon buttons or huge slabs everywhere.
- **Native controls first:** labelled native `<button>`, `<input>`, `<select>`,
  `<input type="date|time">`, checkboxes/radios/switches; custom sheets/pickers
  only for a real need with full WAI-ARIA APG keyboard/focus/screen-reader/touch
  behavior. On phones prefer native pickers or sheet pickers over cramped
  desktop-style dropdowns.
- **Keyboard and input modes:** correct `type`, `inputmode`, `enterkeyhint`,
  `autocomplete`, `autocapitalize`; ≥16px computed input font on coarse pointers
  (avoids iOS focus zoom); never block paste/password managers. Handle software
  keyboard with `dvh`/`visualViewport`, scroll focused fields into view and keep
  sticky bottom actions above the keyboard/safe area. Never disable user zoom.
- **Sheets and pickers:** swipe-to-dismiss is an enhancement only; keep an
  explicit close/cancel path and don't dismiss while unsaved/destructive work is
  pending. Focus trap/restore, Escape/back, scroll lock with preserved position.
- **Swipe actions, long-press and context menus:** every swipe/long-press action
  must have a visible or keyboard/menu alternative (WCAG 2.5.7 dragging
  alternative). Swipe actions should reveal named buttons with sufficient target,
  not be the only way to delete/archive. Context menus supplement visible
  controls; don't hijack text selection/scroll.
- **Pull-to-refresh:** avoid intercepting normal scroll/pull unless refreshing is
  a core behavior; if implemented, show progress/status, respect reduced motion,
  provide an explicit Refresh button/menu fallback and don't trigger destructive
  or surprising work silently.
- **Haptics/sound:** optional supplementary feedback (`navigator.vibrate` only
  where supported; iOS Safari lacks web vibration APIs) — never the sole signal;
  respect silent mode and user preference.
- **Gestures/back:** support platform back gestures and browser back; don't
  require edge swipes/shakes/tilts for core tasks. Provide visible back/close
  buttons where needed. Don't trap horizontal scroll or steal system gestures.
- **Feedback and busy states:** pressed/loading states near the action, inline
  errors, stable focus during busy submits (`aria-disabled` + guard preferred),
  no full-page spinner replacement on refresh; optimistic UI only when safely
  reversible. Snackbars/toasts above safe-area/bottom nav, supplementary only,
  never the sole error path.
- **Selection/copy/share:** preserve text selection where users expect it
  (transcripts, docs, IDs), expose accessible copy actions with confirmation,
  and use Web Share/file pickers only as enhancements with fallbacks.

## 4. Visual system and motion for app feel

- Use `design-scales.md` for type roles, 4/8/12/16/24/32 rhythm, control heights,
  touch targets, radius/elevation/z-index bands and light/dark semantic tokens.
  App shells usually need fewer decorative surfaces: hairline separators,
  opaque/raised surfaces, clear focus/selection states.
- **Theme and status chrome:** declare `color-scheme`; dual `theme-color` metas
  for light/dark where supported; resolve explicit theme preference before first
  paint (external script where CSP forbids inline); ensure standalone status bar
  and Android window chrome remain legible in both themes.
- **Motion:** 120–220ms for state/opacity/transform feedback; ~180–260ms for
  sheet/dialog/route transitions with directional enter/exit, no layout-shifting
  width/height animations, no blocking entrance delays. Respect
  `prefers-reduced-motion`, Reduce Motion, reduced transparency and pause/stop
  requirements for autoplaying media. Don't fake native spring/bounce effects
  with heavy JS.
- **Loading/layout:** skeleton geometry matches final content, app shell renders
  immediately, refresh keeps content visible, async controls reserve space to
  avoid CLS, and safe-area/keyboard changes don't jump scroll unexpectedly.
- **Chrome avoidance:** if a screen needs no top bar (full-bleed reader/media/
  canvas), let content own the screen with an accessible way to reveal chrome;
  don't keep website header/footer bars consuming phone viewport height.

## 5. PWA platform behavior

### Manifest and installable shell

- Provide `manifest.webmanifest` with `name`/`short_name`, `id`, `start_url`,
  `scope` (usually `./`), `display: "standalone"` (optional `display_override`
  fallback order), `theme_color`, `background_color`, and PNG icons 192/512
  (`purpose: "any"` and a separate centered-safe `maskable` icon, plus 180px
  Apple touch icon). Add manifest `shortcuts` only for real deep links; optional
  `screenshots` for richer install UI. Don't lock `orientation` unless the
  product truly requires one orientation (desktop/hybrid compatibility suffers).
- **Status bar / toolbar blend:** keep one non-media `<meta name="theme-color">`
  (do not leave competing media-specific tags) and update it dynamically with root
  `color-scheme` to match the visible surface background — app theme normally, and
  the active reader/media/immersive background (Paper/Sepia/Night, canvas vs page)
  while in read mode. Restore the app colour on exit. On iOS 18+ installed web apps
  the document `theme-color` colours the strip behind status icons; Safari and
  Chrome Android tint browser chrome the same way. Keep `viewport-fit=cover` and
  `env(safe-area-inset-*)` padding on full-bleed surfaces, and remember in-app
  browsers (e.g. host app webviews) still own their own toolbar.
- Detect standalone display with `@media (display-mode: standalone)` and/or
  `matchMedia`/`navigator.standalone` to hide install prompts and adjust web-only
  controls — never hide required navigation/help.
- **Install UX:** non-nagging entry in Settings/About or menu. Chromium supports
  `beforeinstallprompt` (call prompt from user gesture, handle dismissal);
  Safari/iOS has no install prompt API — show concise Share → Add to Home Screen
  guidance only on iOS browsers (hide when already standalone). Never fake
  install prompts or block use behind install.
- **Offline/update:** Tier-1 shell caches only public static shell assets and an
  offline fallback; never cache `/api/*`, auth HTML, private documents/media.
  Show offline/online status near affected data, explain read-only/queued work,
  and expose an explicit inline update-ready banner/button (`SKIP_WAITING` on
  user action, reload only after `controllerchange`/user intent; never reload
  mid-upload/recording/dirty form). For Tier-2 offline records/downloads/outbox/
  conflicts follow `offline-pwa.md`, for session/storage security follow
  `security-hardening.md`, and run `check-pwa.mjs`.
- **Launch/splash:** Android/Chromium derives splash from manifest
  background/icon; iOS uses home-screen icon and optional static
  `apple-touch-startup-image` links (one per device dimensions/DPR/orientation)
  if the profile explicitly supports launch art. Generate/cache assets locally,
  verify PNG dimensions and media queries; desktop emulation cannot prove
  installed-device launch behavior — state that limit.
- **Permissions/notifications:** request camera/mic/location/notifications in
  context with rationale; handle denial/settings paths; don't prompt on first
  paint. Don't rely on Push/Background Sync being available everywhere; show
  honest in-app state and fallback polling/refresh.
- **Storage/deep links:** scope localStorage/IndexedDB/cache keys; logout/account
  change clears private/offline data; handle URL/deep-link startup (including
  cold start from home-screen shortcut) and invalid routes gracefully.

## 6. Desktop compatibility requirements

- **Breakpoint posture:** design mobile compact first, then intentionally adapt
  at medium/expanded/large. Don't simply center a narrow phone column on desktop
  if tasks benefit from list-detail/multi-column; don't widen mobile bottom nav.
- **Navigation:** tabs on phone → rail/sidebar or top nav on desktop; active
  destination clear; sidebar collapse/remember; preserve section/route when
  resizing across breakpoints.
- **Input modes:** hover/pressed states on fine pointers, visible focus rings,
  hover tooltips only as supplement, pointer cursors on actionable rows/cards;
  keyboard shortcuts and optional command palette with discoverable shortcut
  help; avoid single-key shortcut conflicts (WCAG 2.1.4). Context menus and
  drag/drop are enhancements with visible/keyboard alternatives.
- **Layout:** max content frame/content measure; responsive grids; sticky
  headers/toolbars don't cover focus; tables scroll inside their container or
  convert to accessible list rows; desktop dialogs centered and sized from
  scales; bottom sheets become side/centered panels where appropriate.
- **Window/desktop PWA:** handle resize/orientation/zoom 100–200%, remembered
  pane state, titlebar/standalone mode, native scrollbars, print/export only if
  a real workflow; avoid browser-API assumptions that differ in installed PWA
  windows (File System Access, notifications, SW lifecycle).
- **Hybrid/touch laptops:** don't assume desktop = mouse; test coarse pointer
  media queries, touch targets, on-screen keyboard and both hover/focus states.
- **Platform browser coverage:** verify Chromium/Chrome/Edge and Safari/WebKit
  (plus Firefox if supported); feature-detect container queries, `:has()`,
  `dvh`, popover, view transitions, anchor positioning, Web Share, install
  prompt/Background Sync; never UA-sniff where feature detection works.

## 7. Platform-specific notes

- **iOS/iPadOS Safari PWA:** standalone has no browser chrome/install prompt;
  use safe areas/viewport-fit cover, home-screen icon, status bar contrast,
  swipe-back/scroll behavior; storage may be evicted under pressure; background
  sync/audio/video and web push are limited. Dynamic Type is not automatic for
  web `rem`; test large accessibility text/zoom. iPad uses adaptive split/rail
  layouts and multitasking sizes.
- **Android Chrome/Material 3:** supports `beforeinstallprompt`, maskable icons,
  WebAPK install, notification permissions; edge-to-edge/safe areas and
  predictive back need handling; compact bottom navigation vs medium rail vs
  expanded rail/multi-pane; use Material semantics/feedback patterns without
  mixing iOS controls.
- **Desktop Chrome/Edge/Safari/Firefox:** installed PWA opens as a window on
  Chromium; Safari has Add to Dock/Home Screen on macOS; Firefox PWA/install
  support is limited — detect and keep normal browser use first-class. Desktop
  window controls/keyboard/context menu/print/zoom differ from mobile; test at
  100/125/150/200% and Retina.
- **Native wrappers/TWA/WebView:** if packaged natively, follow host navigation,
  insets, lifecycle, status bar and accessibility tree; don't assume SW/install
  APIs exist in every WebView; use `native-platforms.md` and real device/harness
  verification.

## 8. Component and screen pattern mapping

| Mobile-native pattern | Desktop-compatible adaptation | Guardrails |
| --- | --- | --- |
| Bottom tab bar (3–5 destinations) | Navigation rail/sidebar or top nav | Labels always visible, aria-current, safe-area bottom, no stretched dock on desktop |
| Top app bar / large title | Top bar/title in content frame | Long titles wrap/truncate with full-value path; avoid multi-row clutter |
| Bottom/full-screen sheet | Centered dialog or side panel/drawer | Focus trap/restore, Escape/back close, scroll lock, explicit cancel; no nested stacks |
| List rows with chevrons | Denser table/list-detail/split view | Single accessible row action, no nested links, full-row tap doesn't break keyboard |
| Swipe actions / long-press menu | Hover/context menu + visible buttons | Always a visible/keyboard alternative; no sole gesture path |
| Native picker/date sheet | Native/select/popover/calendar | Labels, constraints, error recovery, keyboard/screen-reader support |
| Pull-to-refresh | Refresh button/menu + progress status | Don't hijack normal scroll; reduced-motion aware |
| Snackbar/toast | Inline status/banner/snackbar | Never sole error/undo path; safe-area/bottom-nav offset; announced politely |
| Full-bleed media/reader | Bounded frame or multi-pane | Chrome reveal accessible; no website footer bars |
| Install prompt/update banner | Same, placed in Settings/About or footer bar | Non-nagging, standalone-aware, manual reload/update safety |

Use `components.md` for complete form/overlay/table/media/chat acceptance rules.

## 9. Verification matrix

Unless the app profile defines stricter cases, inspect:

- **Phone:** 320×568 and 390×844 (touch/coarse pointer), both themes, 200% text
  zoom/reflow, software-keyboard/safe-area simulation where available, back/close
  handling, bottom sheets/dialogs, empty/loading/offline/error states.
- **Tablet:** 768×1024, portrait/landscape, rail/split adaptations.
- **Desktop:** 1024×768, 1440×900 and wider, pointer/keyboard, hover/focus,
  dialogs/popovers/menus, resize/collapse, content max widths, 200% zoom.
- **Installed/standalone manual checks:** Add to Home Screen/install on real
  iOS Safari and Android Chrome (or honest emulator/harness) — verify icon/splash,
  theme/status bar, safe areas, offline reload, update banner + no reload while
  busy, deep links/shortcuts, storage/logout cleanup. Browser emulation cannot
  prove OS install/launch/native safe-area behavior; say what was not tested.
- **Scripts:** `audit-ui --strict`, `check-pwa --tier shell|full`,
  `check-headers`, `verify-web` (Chromium/WebKit viewports/themes), app
  build/typecheck/lint/tests. Add screenshots for review; no private data.
- **Accessibility:** keyboard-only and screen-reader smoke, focus restoration,
  touch target sizing, reduced motion/transparency, forced-colors/high contrast,
  long localized strings/RTL, no hidden actions behind gestures/hover.

## 10. Anti-patterns

- Website hero/marketing header, huge site footer, nested cards or dashboard
  tile walls inside an app shell.
- Phone bottom navigation stretched across desktop; desktop-only tiny controls
  on touch; hover-only actions; hidden menus as the only navigation.
- Fake iOS/Android chrome, copied platform glyphs without accessible labels, or
  mixing native control metaphors on one screen.
- Fixed heights/`100vh` that break with mobile keyboards/address bars; safe-area
  content hidden under home indicators/notches.
- Blocking zoom, gesture-only delete/archive, custom widgets without APG
  keyboard/screen-reader/touch support, or modal-first flows for simple tasks.
- Promising native install/push/background-sync/launch behavior without
  feature-detecting and testing; reloading mid-upload/recording/dirty form;
  caching private responses in the shell.
- Ignoring desktop adaptation until launch; relying on one breakpoint or
  stretching mobile content edge-to-edge on large screens.
