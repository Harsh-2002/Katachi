# Multi-device and platform design

Design for the real context: phone in one hand, tablet with split view, MacBook/desktop with keyboard and pointer, or the browser chrome around an installed PWA. Keep the app's identity, but follow platform expectations where users feel them. For app-like PWAs that should feel native on iPhone/Android while adapting cleanly to desktop, use `pwa-mobile-native.md` together with this file.

References: Apple Human Interface Guidelines (`developer.apple.com/design/human-interface-guidelines/`), Apple Accessibility (`developer.apple.com/design/human-interface-guidelines/accessibility`), Material Design 3 (`m3.material.io/`), Android adaptive layouts (`developer.android.com/develop/ui/compose/layouts/adaptive`), Android accessibility (`developer.android.com/guide/topics/ui/accessibility`), WCAG 2.2 (`w3.org/TR/WCAG22/`).

## 1. Cross-platform floors

- **Input modes:** design for coarse touch, fine pointer + keyboard, and hybrid touchscreen laptops. Use `@media (pointer: coarse)`, `(hover: hover)` and focus-visible intentionally; never rely on hover for essential actions. Match platform gestures but always provide a visible or keyboard/screen-reader alternative.
- **Targets:** web coarse pointers >= **44×44 CSS px** effective hit area as house/Apple floor; iOS >=44pt; Android/Material >=48dp. Desktop compact controls may be smaller if clearly spaced and accessible. WCAG 2.2 AA 2.5.8 minimum is **24×24 CSS px** unless an exception applies (inline/UA/equivalent/essential, or 24px-diameter spacing circles do not intersect other targets).
- **Safe areas:** respect notches, rounded corners, home indicators and system bars via `env(safe-area-inset-*)`, edge-to-edge insets, and bottom/top padding. Set `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` when using safe-area insets; never disable user zoom (`user-scalable=no`, `maximum-scale=1`) except a documented native-only reason.
- **Text scaling:** use relative units/rem/dynamic type tokens; support 200% browser zoom and OS Dynamic Type/font scale. Native apps use semantic text styles; `rem` alone does not automatically follow iOS Dynamic Type in web content — opt into Apple text styles (e.g. `-apple-system-body`) or an equivalent tested mechanism, and verify large accessibility sizes/Android font scale rather than assuming browser zoom suffices. Avoid clipped fixed-height text containers and truncation of essential labels.
- **Themes and system preferences:** light/dark parity; follow system preference when no explicit choice, resolve explicit choice pre-paint where CSP allows; support reduced motion, reduced transparency (opaque fallback), `forced-colors` (Windows High Contrast/system colors) separately from `prefers-contrast`/platform high-contrast settings. Keep a single dynamic `<meta name="theme-color">` and root `color-scheme` synchronized with the active surface background (including reader/media/immersive surfaces with their own Paper/Sepia/Night palette) so iOS Safari/standalone and Android Chrome system bars blend with the page; restore app chrome colour on exit and verify both light and dark surfaces.
- **Typography/assets:** bundle fonts locally (no runtime CDN), use platform-appropriate fallbacks and font-display strategy; provide crisp raster/retina assets (`2x`/SVG) and intrinsic dimensions.
- **Localization:** locale-aware dates/numbers/currency, RTL-safe logical CSS properties, text expansion tolerance, `lang`/`dir`; don't bake text into images or SVGs.
- **Performance/battery:** respect device constraints — lazy-load below-fold media, avoid heavy always-on animation/audio, release resources when hidden; see `performance.md`.

## 2. Apple platforms (iOS, iPadOS, macOS)

### iOS / iPadOS

- **Navigation model:** use a navigation stack with back/swipe-back affordance for drill-down; use the right number of tabs for the content (don't assume a fixed 3–5 count — Apple guidance is task-appropriate tabs, and iPadOS tab bars can adapt to a sidebar/top presentation), or a clear owned header/navigation pattern for web/PWA. Keep titles/toolbars predictable; don't bury primary destinations behind an unlabeled icon.
- **Sheets and dialogs:** bottom sheets/page sheets for focused tasks on phone; full-screen/split presentation for complex flows; confirmations use concise verbs and preserve safe areas. Avoid stacking sheets on sheets; provide a clear close/cancel path and handle swipe-to-dismiss only when no unsaved/destructive work prevents it.
- **Controls and content:** use standard switch/segmented/stepper patterns; grouped inset lists with hairlines; context menus/long-press menus and swipe actions are enhancements only — duplicate them in visible/accessible actions. Use SF Symbols when in a native iOS context; web apps keep their own icon system and consistent accessible labels.
- **Edge-to-edge layout:** account for status bar, notch/Dynamic Island, home indicator, rounded corners and software keyboard (`visualViewport`/scroll-into-view); avoid fixed bottom bars hidden under the keyboard/home indicator. Update `theme-color` to the visible page/surface background (iOS Home Screen apps screen the status-bar strip with the document `theme-color` when present) and keep safe-area padding on full-bleed read/media surfaces so system chrome blends rather than showing a mismatched black/white band.
- **Dynamic Type & VoiceOver:** semantic text styles/relative sizing, legible line lengths, hit targets >=44pt; for web content remember CSS `rem` does not automatically follow iOS Dynamic Type — use Apple text-style opt-in where appropriate and test large accessibility sizes. VoiceOver labels/hints/traits, rotor/landmark navigation, custom actions, announcements after state changes; test in iOS Safari and standalone PWA if claimed installable.
- **System preferences:** **Reduce Motion** (disable large parallax/entrance/auto-animation), **Reduce Transparency** (opaque/material fallback), **Increase Contrast**, dark mode, bold text, Smart Invert where relevant. Don't override system accessibility contrast with low-contrast brand tokens; distinguish Windows `forced-colors` from `prefers-contrast`.
- **Gestures/haptics:** no essential action solely on shake/tilt/3-finger/myriad gestures; light haptics only for meaningful native feedback if available, never as the sole signal. Respect silent mode/media playback rules.
- **PWA/iOS web caveats:** Add to Home Screen uses manifest/icons/theme-color, standalone has no browser chrome, no install prompt API; safe areas require `viewport-fit=cover`; storage can be evicted under pressure (do not promise durable offline without backup/export); background sync/audio/video are limited — state limits honestly.

### macOS / desktop Apple

- **Native macOS apps:** support standard shortcuts (`Cmd+,` settings where appropriate, `Cmd+W`, `Cmd+Z`, Escape, arrow navigation), logical tab order and full keyboard access; don't hijack `Cmd+Q`/`Cmd+W`/system shortcuts. Provide menus/command palette with visible labels/shortcuts. **Web/PWA content on macOS:** browser/OS shortcuts (`Cmd+W/Q/T/N/L`, etc.) generally belong to the browser/system — don't intercept them unless there is a narrow documented installed-app justification; use non-reserved shortcuts/`Ctrl`-style alternatives where necessary and make them discoverable/disableable if single-key (WCAG 2.1.4).
- **Windows/panes:** resizable layouts, sensible minimum window size, remembered window/sidebar state when app owns it, no clipped controls at compact widths. Use sidebars/toolbars/titlebar patterns appropriate to the app; avoid fake traffic-light buttons in web content.
- **Pointer + trackpad:** hover feedback is fine on fine pointers but never the only affordance; right-click/context menu is an enhancement; support text selection/copy where useful, drag/drop with keyboard alternative, and visible focus ring. Use native-feeling scrollbars and avoid hijacking scroll direction/momentum/zoom.
- **Visual fit:** retina-crisp assets, system-aware light/dark, legible type at 100–200% UI scaling, restrained translucency (vibrancy only if native and legible; web uses opaque fallbacks). Don't imitate iOS switches/tab bars on Mac; use platform-appropriate controls.

## 3. Android / Material 3

Material 3 is a flexible design system, not a mandate to discard the app's identity. Use its layout, interaction, accessibility and state conventions where they fit the Android experience.

- **Color and theming:** semantic roles (primary/on-primary, surface/on-surface, surface-container levels, secondary/tertiary, error, outline) in light/dark; if supporting dynamic color, apply it as a user-selected theme while preserving brand legibility and contrast—never let dynamic color break status/error semantics. Use tonal surfaces/outlines and elevation thoughtfully instead of random shadows. Keep `theme-color` meta in sync with the active surface/reader background so Chrome Android's status bar and toolbar blend with the page in both themes.
- **Typography and shape:** Material type scale with readable sizes/line heights; respect user font scale. Use shape/radius consistently; avoid overly rounded pill-everything if it breaks the app identity. Motion is functional (state change/container transform) and respects reduced motion/talkback preferences.
- **Navigation and layout:** compact = bottom navigation bar (3–5 destinations) or top app bar; medium = navigation rail (3–7 destinations); expanded/large/extra-large = expanded navigation rail + multi-pane layouts (current Material 3 guidance favours rails over a permanent navigation drawer; preserve an existing drawer only as a deliberate profile choice/legacy). Use adaptive layouts/canonical panes for list-detail on tablets/foldables rather than stretched phone layouts. Keep system bars edge-to-edge with insets; handle cutouts, gesture nav and predictive back.
- **Controls:** 48dp minimum touch targets; buttons/FABs/chips/segmented buttons/date pickers/sheets per M3 semantics; ripple/state layers for press/focus; disable scroll traps inside sheets; compose bottom sheets with drag handles and accessible labels.
- **Back and system:** support Android back/predictive back (close sheet/dialog first, then navigate up/back; never exit from a nested state unexpectedly); preserve state across configuration changes/rotation; don't hijack volume/back/home.
- **TalkBack & accessibility:** content descriptions/roles/state, heading traversal, live region announcements, focus order after navigation/state changes; test font scale/large display, display size, color correction, reduced motion, high contrast. Decorative icons unlabeled; toggles/switch states announced.
- **Permissions/notifications:** request in context with rationale; handle denial/“don't ask again” with a settings path; notification channels only for real user value, never as app chrome. Respect Do Not Disturb/battery constraints; don't keep wake locks unless user-facing work requires it.

## 4. Desktop web on MacBook / Chrome / Safari / Firefox

- **Safari (WebKit) is a first-class target on Apple devices:** test it, not only Chromium. Modern features such as container queries, `:has()`, `dvh`/`svh`, backdrop-filter and date/time inputs are broadly supported in a late-2026 baseline; focus on real remaining gaps: Safari lacks the install prompt APIs (`beforeinstallprompt`), Background Sync and Chromium file-system pickers; ITP caps script-writable storage (~7 days without interaction for non-installed sites; Home Screen web apps are exempt); SVG icons are supported in newer Safari (26+) while PNG/maskable fallbacks remain required; video/audio autoplay needs a gesture. Feature-detect newer APIs (popover, view transitions, anchor positioning, Trusted Types) and test target versions.
- **Chromium (Chrome/Edge):** validate despite good support; test on both macOS and Windows/Linux where relevant; Lighthouse/DevTools/axe available; watch for Chromium-only APIs (File System Access pickers, WebUSB/Serial/Bluetooth) and layout assumptions. `scheduler.postTask` is cross-browser in modern Chrome/Firefox but still missing in Safari; feature-detect it.
- **Firefox:** test if it is a supported browser for the product (or document unsupported); verify privacy/storage partitioning, date inputs, scrollbars, and web-app install limits; feature-detect newer CSS/APIs.
- **Engines:** current iOS/iPadOS browsers all use WebKit (EU rules allow alternative engines as of iOS 17.4/iPadOS 18, but none are broadly shipping as of late 2026); macOS Chrome/Edge/Firefox use Blink/Gecko; WKWebView on macOS follows WebKit. Don't assume parity across Apple devices without testing.
- **Browser chrome:** don't lock page scroll; hide scrollbar chrome only per `house-rules.md` while preserving scroll and accessible controls; keep sticky headers/footers from covering focus/content (WCAG 2.4.11); `dvh`/`svh` handle address-bar resize; prefer `min-height: 100dvh` with `100svh` fallback over raw `100vh` for full-height apps; use a single dynamic `theme-color` meta for status-bar/toolbar blending (browser in-app toolbars remain host-controlled).
- **Input/Focus:** keyboard focus visible, logical tab order, shortcuts don't collide with browser/OS defaults (avoid stealing Cmd+L/R/T/N/W/Q unless a narrow native/installed context justifies it and docs say so); Escape closes; restore focus after dialogs/popovers/routes.
- **Capability detection:** use `@supports`, `CSS.supports`, feature detection and graceful fallbacks rather than UA sniffing; document minimum supported browser versions and test the feature matrix. Polyfills only when needed and budgeted.
- **Zoom/DPI:** verify at 100%, 125%, 150%, 200% text zoom and Retina scaling; fixed px widths and `vw`-only fonts break zoom/reflow. Don't disable browser zoom.
- **Fonts/printing/downloads:** self-host fonts with `font-display: swap/optional` and clear fallback; print styles only if printing is a real workflow; don't auto-download or hijack clipboard without user gesture.

## 5. Adaptive breakpoints and layout

Use content-driven breakpoints aligned with the Material 3 window size classes (px for web, dp for Android) or the app profile's values. Material 3 defines **five** classes: compact `<600`, medium `600–839`, expanded `840–1199`, large `1200–1599`, extra-large `>=1600` (plus height classes compact `<480`, medium `480–899`, expanded `>=900`):

| Class | Typical width | Layout posture |
| --- | --- | --- |
| Compact / phone | 320–599px | single column, bottom/sheet nav, thumb actions, bottom-safe padding |
| Medium / tablet | 600–839px | 2-column or navigation rail, wider margins, avoid empty stretch |
| Expanded / small desktop | 840–1199px | persistent rail/sidebar, list-detail when useful |
| Large desktop | 1200–1599px | max content measure, optional multi-pane; never stretch text edge-to-edge |
| Extra-large | >=1600px | offer optional extra pane/frame, keep text measure bounded; no giant stretched controls |

- Inspect 320×568, 390×844, 768×1024, 1024×768, 1440×900 (and 1920/ultrawide if supported) with both themes and 200% zoom.
- Prefer CSS Grid/Flexbox intrinsic sizing, `min-width: 0`, logical properties, container queries where useful; avoid fixed pixel widths and absolute positioning for critical controls.
- Test orientation change, split view, software keyboard, long localized text and large fonts; ensure no horizontal overflow at 320px and scrollable regions own their overflow.

## 6. Platform choice checklist

- Is this native iOS/Android/macOS, a browser web app, or an installed PWA/wrapper? Apply the matching navigation/gesture/system-integration rules; don't fake platform chrome in the wrong context.
- Does the design adapt by content priority (not just shrinking)? Are primary actions reachable with thumb, mouse, keyboard and switch/voice control?
- Are platform-specific affordances (back, context menu, shortcuts, sheets, permissions) discoverable and safe for international/RTL/accessibility settings?
- Did you verify on the actual target browser/platform or state the emulation limitation?
