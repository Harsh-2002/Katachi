# Native platform implementation guide (SwiftUI/UIKit, Jetpack Compose, Windows)

Use with `platforms.md` (design conventions) and `accessibility.md`. Web/PWA targets still own Katachi's core stacks; this file covers native surfaces when a product is a real iOS/iPadOS/macOS, Android or Windows app. For a **web/PWA** that should feel native on phone while working on desktop, use `pwa-mobile-native.md` instead of native APIs/widgets. Verify on actual platform/harness where possible; this is guidance, not a substitute for official API docs.

## Apple — SwiftUI / UIKit (iOS, iPadOS, macOS)

- **Semantics first:** native `Button`/`Toggle`/`Picker`/`NavigationStack`/`TabView`/`List` before custom gestures. Label every icon button (`Label("Settings", systemImage: "gearshape")` or `.accessibilityLabel`); decorative images `.accessibilityHidden(true)`.
- **Dynamic Type:** use semantic text styles (`.body`, `.headline`, `.title`) and allow wrapping/multi-line; avoid fixed heights/truncation on essential labels. Test largest accessibility sizes; use `.dynamicTypeSize(...DynamicTypeSize.accessibility5)` previews if helpful.
- **Layout/adaptation:** use size classes and safe areas (`safeAreaInset`, `ignoresSafeArea` only for backgrounds); support iPad split panes/multitasking and macOS window resizing; `NavigationSplitView`/adaptive layouts rather than stretched phone cards. Use sheets with `presentationDetents` for focused phone tasks; avoid stacked sheets.
- **Motion/transparency:** honor `.accessibilityReduceMotion` (replace large/axis motion with fades) and `.accessibilityReduceTransparency` (opaque material fallback); respect Increase Contrast/Bold Text. Avoid large z-axis/depth motion.
- **VoiceOver:** meaningful labels/traits/values, custom actions for row operations, announcements after async state changes (`AccessibilityNotification.Announcement`), modal focus management; avoid gestures as the only action (provide buttons/custom actions). Test with Accessibility Inspector and VoiceOver (or Simulator).
- **macOS:** provide native menu commands and shortcuts in the app menu, keyboard navigation, window resizing/minimum sizes, toolbar/sidebar patterns, and standard window controls. Don't fake macOS/iOS traffic lights in cross-platform content. Web/PWA on Mac remains subject to `browsers.md`.
- **Media/permissions:** request camera/mic/photos/notifications in context with purpose strings; handle denial with settings guidance; respect silent mode/audio session, closed captions/transcripts for speech, and pause/stop controls for auto-updating content.

## Android — Jetpack Compose / Material 3

- **Theme/tokens:** use `MaterialTheme` with `colorScheme`, `typography`, `shapes`; define light/dark schemes and use semantic color roles (`surface`, `onSurface`, `primary`, `error`, `outline`). Dynamic color is optional and must preserve contrast/status semantics; never rely on color alone. Define shape/type tokens instead of per-screen magic values.
- **Layout/adaptive:** use window size classes/window insets (`WindowInsets.safeDrawing`, `imePadding`), adaptive navigation (`NavigationBar` compact, `NavigationRail`/navigation suite for larger windows), and canonical list-detail/supporting panes when helpful. `enableEdgeToEdge` and pad for system bars/cutouts/keyboard; support rotation/foldables and predictive back.
- **Controls:** Material 3 `Button`/`IconButton`/`FilterChip`/`NavigationBar`/`ModalBottomSheet`/`AlertDialog`; minimum 48×48dp targets (`minimumInteractiveComponentSize` for custom controls). Provide content descriptions on icon buttons; decorative icons `contentDescription = null`. Don't make gestures the sole action.
- **Text/accessibility:** scalable `sp` type, test 200% font scale/display size; semantics (`contentDescription`, `stateDescription`, `role`, `heading`, `liveRegion`, custom actions), focus order after navigation/dialogs, TalkBack/Switch Access/Voice Access smoke. Respect remove animations / reduced motion where available; provide haptics only as supplementary feedback.
- **System integration:** notification channels only for user value, rationale before runtime permissions, handle “don't ask again” with settings path; don't hold wake locks unless required for user-facing work; release media/recording resources on lifecycle pause.
- **Testing:** Compose previews at phone/tablet widths + light/dark, `fontScale` 2.0, UI tests with semantics assertions, Android Studio Layout Inspector/Accessibility Scanner, TalkBack on emulator/device, macrobenchmark/traces for jank/startup when performance-sensitive.

## Windows / Fluent / Linux GTK (brief)

- Use the platform's native theme resources (WinUI/Fluent light/dark/high-contrast; GTK/libadwaita system colors) and system font/scale; don't hard-code Apple/Android chrome.
- Respect DPI/text scaling, resizable windows/minimum sizes, keyboard mnemonics/accelerators, Narrator/NVDA + UI Automation / Orca accessibility trees, high-contrast themes, and reduced transparency/animation system settings.
- Test with Accessibility Insights (Windows), keyboard-only, 200% text/display scale and forced-colors/high-contrast; verify custom canvas/drawn controls expose names/roles/states and alternatives.

## Native evidence checklist

- Record simulator/emulator/device, OS version, screen size/scale, theme, accessibility settings (Dynamic Type/font scale, reduced motion/transparency, high contrast/forced colors) and assistive tech used.
- Inspect screenshots/previews at compact and expanded widths and fix findings in one batch; report untested physical devices/assistive tech honestly.
