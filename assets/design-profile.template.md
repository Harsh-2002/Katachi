# Design profile template

Use this to create or update an app `DESIGN.md` and its token file. The YAML frontmatter is Katachi's documented design-token schema (colors, typography, rounded, spacing, components); no external tool is required. Append app-specific platform, accessibility, performance, security, PWA and verification notes in Markdown. Keep real values in the app repo; this template is a shape, not a preset.

```md
---
name: <App name>
description: "<One-sentence identity: room/feel + purpose>."
colors:
  light-paper: "<hex>"
  light-surface: "<hex>"
  light-ink: "<hex>"
  light-ink-soft: "<hex>"
  light-hairline: "<color>"
  light-accent: "<hex>"
  light-accent-soft: "<hex>"
  light-danger: "<hex>"
  dark-paper: "<hex>"
  dark-surface: "<hex>"
  dark-ink: "<hex>"
  dark-ink-soft: "<hex>"
  dark-hairline: "<color>"
  dark-accent: "<hex>"
  dark-accent-soft: "<hex>"
  dark-danger: "<hex>"
typography:
  ui:
    fontFamily: "<bundled family>, system-ui, sans-serif"
    fontWeight: "<number>"
  display:
    fontFamily: "<bundled display family>"
    fontWeight: "<number>"
    letterSpacing: "<em>"
  mono:
    fontFamily: "<bundled mono>, ui-monospace, monospace"
rounded:
  small: "<px>"
  control: "<px>"
  surface: "<px>"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.light-ink}"
    textColor: "{colors.light-paper}"
    rounded: "{rounded.control}"
    height: "<px>"
---

# Design System: <App>

## Overview
What room/world this is; mode(s) (Operate/Read/etc.); key characteristics; what it rejects.

## Colors
Tables for light and dark tokens; hairline/shadow rules; semantic statuses; what color is allowed to decorate.

## Typography
Bundled fonts and where each is used; type scale ratio/roles; measure; weights/tracking; wrapping; numerals/mono rules; local font loading (`design-scales.md`).

## Scales and parameters
Spacing base and semantic layout tokens; control/icon/avatar sizes; density modes; radius/elevation/z-index bands; motion durations/easing/reduced-motion; color/status/data-viz palette; icon/logo/favicon/app-icon set. Record deviations and tests.

## Layout and spacing
Shell geometry, breakpoints/container rules, gutters, max widths/measures, density, mobile patterns, dvh/safe-area/overflow rules.

## Components and states
Inventory linked to `components.md`: buttons/links/inputs/selects/menus/popovers/dialogs/sheets/tabs/tables/charts/cards/uploads/players/empty/loading/error/offline; variants/sizes/states, keyboard/ARIA/focus, touch targets and content extremes (long text, RTL, 200% zoom, 320px).

## Scenario and verification matrix
Primary scenario/mode + modifiers (`scenarios.md`), device/input posture, offline/PWA tier, locales/RTL, performance/security posture, and the routes/states × viewports/themes/zoom/input/browser tests used as evidence.

## Theme
Mechanism (data-theme, classes, palettes), storage key, pre-paint script, default follow-system behavior, per-mode variants.

## PWA and offline
Tier (shell/full), manifest/theme colors/icons, service-worker cache/update/offline rules, offline data ownership/cleanup. For app-like mobile UI, record the native-feel shell posture (phone tabs/sheets/safe areas/back; desktop rail/split/hover/keyboard; install/launch/update UX) using `pwa-mobile-native.md`.

## Accessibility and verification
Viewport/theme/zoom matrix, keyboard/focus rules, contrast floors, screen-reader smoke, commands/tests, synthetic fixtures, explicit limits.

## Platforms, performance and security
Target devices/browsers and breakpoints, safe areas/dynamic viewport/keyboard behavior, performance budgets/loading strategy, security/CSP/sanitization/CSRF/header rules, session cookie policy (HttpOnly+Secure+SameSite; no tokens in localStorage/IndexedDB), PWA/offline tier and owner-scoped offline data/outbox/logout-purge rules (`offline-pwa.md`, `security-hardening.md`).
```
