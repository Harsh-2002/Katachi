# Neutral starter profile (any project)

Use when the repo has no `references/apps/` profile and no existing design system. Adapt this shape to the user's brand/product; never paste one of the house app skins into a new project. The goal is a calm, accessible, token-driven system that works on phone, tablet and desktop. Choose scenario parameters/modifiers (`scenarios.md`), complete scale/sizing/density/motion/data-viz parameters (`design-scales.md`) and the component inventory/states (`components.md`) alongside this starter; the token snippet below is a baseline, not the full scale. For an app-like PWA that should feel native on mobile and adapt to desktop, follow `pwa-mobile-native.md` for the shell/navigation/install/update pattern.

## 1. Product and design thesis

Before UI code, write 3–6 lines in `PRODUCT.md` or the change plan:

- **User + job:** who uses it, what they are finishing, frequency/urgency.
- **Mode:** Operate (most tools/dashboards/settings), Read, Persuade or Experience.
- **Idea + world:** one dominant design idea; warm/cool palette posture, type voice, density, radius/elevation, motion character.
- **Platforms:** iPhone/iPad Safari/standalone, Android Chrome/PWA, Mac/desktop Chrome/Safari/Firefox, native wrapper if any.
- **Done when:** concrete checks (states, viewports/themes, accessibility, performance/security, PWA tier).

## 2. Starter tokens (adapt values, keep semantic roles)

Define tokens in one CSS file (`src/lib/styles/tokens.css`, `styles/tokens.css`, or equivalent) with light/dark parity and explicit theme storage/resolution. Adjust colors for the brand while preserving contrast.

```css
:root {
  color-scheme: light;
  --surface: #fbfaf8;
  --surface-raised: #ffffff;
  --surface-sunken: #f1efeb;
  --ink: #1b1a18;
  --ink-soft: #5f5b54;
  --hairline: rgb(27 26 24 / 0.14);
  --hairline-strong: rgb(27 26 24 / 0.28); /* decorative separators only */
  --border: var(--hairline);
  --border-control: #767676; /* >=3:1 on surface/raised for control boundaries */
  --accent: #2f5d50;
  --accent-soft: #e4eee9;
  --accent-contrast: #ffffff;
  --success: #1f6b45;
  --success-soft: #e3f2e9;
  --warning: #8a4b08;
  --warning-soft: #fbf0df;
  --danger: #a3332a;
  --danger-soft: #f8e4e1;
  --on-danger: #ffffff;
  --overlay: rgb(12 11 10 / 0.45);
  --focus: #1b1a18; /* high-contrast focus ink; pair with 2px offset/two-tone ring */
  --font-ui: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-display: var(--font-ui);
  --font-mono: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.25rem;
  --text-xl: 1.5rem;
  --text-2xl: 2rem;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;
  --radius-sm: 6px;
  --radius-control: 10px;
  --radius-surface: 16px;
  --radius-pill: 999px;
  --shadow-float: 0 12px 32px rgb(27 26 24 / 0.14);
  --dur-fast: 120ms;
  --dur-base: 180ms;
  --ease: cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --surface: #121110;
    --surface-raised: #1c1a17;
    --surface-sunken: #0c0b0a;
    --ink: #f2ede4;
    --ink-soft: #b7afa2;
    --hairline: rgb(242 237 228 / 0.16);
    --hairline-strong: rgb(242 237 228 / 0.3);
    --border: var(--hairline);
    --border-control: #8c887f;
    --accent: #8fc7b3;
    --accent-soft: #223a31;
    --accent-contrast: #0b1f18;
    --success: #7bd3a4;
    --success-soft: #173326;
    --warning: #f0b35a;
    --warning-soft: #3a2a12;
    --danger: #ff9b91;
    --danger-soft: #3b1d1a;
    --on-danger: #1b0b09;
    --overlay: rgb(0 0 0 / 0.6);
    --focus: #f2ede4;
    --shadow-float: 0 16px 40px rgb(0 0 0 / 0.4);
  }
}

/* Optional explicit toggle mirrors tokens under :root[data-theme="dark"] and [data-theme="light"]. */
```

- Bundle fonts locally (or use a well-chosen system stack); never fetch Google Fonts/other CDN fonts at runtime.
- Keep semantic roles explicit: `primary/on-primary`, `surface/on-surface`, `danger/on-danger`, `success`, `warning`, `border`, `border-control`, `overlay`, `focus`. Statuses need text/icon, not color alone. `border-control` must meet >=3:1 against both surface/raised surfaces in each theme (WCAG 1.4.11); use `hairline`/`hairline-strong` only for decorative layout separators, not control boundaries.
- Focus treatment: `:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }` or a two-tone ring so the indicator contrasts with both the control fill and surrounding surface (house/AAA 2.4.13 target >=2px perimeter/3:1; AA requires visible focus + 3:1 non-text contrast).
- If adopting a theme toggle, resolve explicit preference **before first paint** (inline only if CSP permits; otherwise a tiny external same-origin script), store under an app-namespaced key, and test both themes/system.
- Add a small token/theme contrast test or design lint script in the repo (verify text/non-text pairs in both themes); treat live tokens/tests as authority.

## 3. Shell and adaptive defaults

- **Compact (<600px):** single-column content, top app bar + bottom navigation bar for 3–5 destinations (Material 3 guidance; Apple adapts tab bars to task/number and iPad sidebar/rail) or a clear menu/sheet; primary actions thumb-reachable; bottom sheets for focused tasks; `padding-bottom: calc(16px + env(safe-area-inset-bottom))`; `min-height: 100dvh` with `100svh` fallback.
- **Medium (600–839px):** 2-column/list-detail or navigation rail (Material 3 rail 3–7 destinations); constrain reading measure; avoid stretched mobile cards.
- **Expanded (840–1199px):** persistent navigation rail/sidebar + content max-width; optional list-detail.
- **Large (1200–1599px):** comfortable max-width for text; multi-pane only if it helps the task; keyboard shortcuts + native-feeling focus/hover; no phone-only patterns scaled up.
- **Extra-large (>=1600px):** optional extra pane or wider frame while keeping text measure bounded; never stretch controls/text edge-to-edge.
- Use CSS Grid/Flexbox with `min-width: 0`, logical properties, container queries where supported (`@supports` fallback), and `clamp()` only for display type if the identity allows it.
- One visible `main`, skip link for substantial chrome, document `lang`, route/title updates, safe-area coverage, no horizontal overflow at 320px.

## 4. Components and states

- Shared primitives: `Button` (primary/secondary/ghost/danger), `IconButton` (accessible name), `Field` with label/hint/error, native `<select>`/accessible picker, `Dialog`/`ConfirmDialog`/`Sheet`, `Card`/`ListRow`, `Table`/mobile card stacking (DOM labels, not CSS-only generated content), `Badge`/`StatusBadge` (text+icon), `Alert`, `EmptyState`, `Skeleton`, `Toast` (only supplementary). Extend with the scenario-relevant inventory, variants/sizes/states and keyboard/ARIA/responsive acceptance rules in `components.md`; add any extra `design-scales.md` tokens (density, z-index, motion, icon/asset, data-viz) to the live token source and `DESIGN.md`.
- Every interactive element: default, hover (fine pointer), focus-visible, active, disabled, loading/busy, error; no hover-only actions. Active navigation uses `aria-current="page"`.
- Forms: visible labels, constraints before errors, inline errors linked/aria-describedby, focus first invalid field, preserve values on error, and keep focus stable while busy — prefer `aria-disabled="true"` + JS guard + inline status/`aria-busy`; if using native `disabled`, move focus to an announced status and restore/recover on failure. No double submit.
- Dialogs/sheets: labelled, focus trap/restore, Escape/close, scroll lock with preserved position, mobile-safe layout; destructive confirm names exact target/consequence; avoid accidental backdrop dismissal while busy while keeping an explicit Escape/cancel path or bounded timeout/error exit (no unbounded keyboard trap).
- Empty/loading/error/offline/unauth states are designed, not afterthoughts; skeletons match loaded geometry; refresh preserves content; copy is direct and actionable.

## 5. Accessibility, platform, performance and security baseline

- WCAG 2.2 AA: keyboard/focus, semantics/landmarks/headings, labels/names, 4.5:1 text/3:1 large & non-text, 24×24 CSS px minimum target with spacing exceptions (44×44 house coarse/Apple target; 48dp Material), 320px reflow/200% zoom, reduced motion/transparency, forms/errors, live status announcements. See `accessibility.md`.
- Platform/browser: test Safari/WebKit + Chromium; honor iOS/Android safe areas, dynamic type/font scale, back behavior, pointer/hover/keyboard shortcuts (`platforms.md`, `browsers.md`).
- Performance: reserve media dimensions, lazy-load below-fold images, self-host/subset fonts, split/lazy-load heavy components, measure LCP/INP/CLS (`performance.md`).
- Security: escape untrusted text, sanitize rich HTML with allowlist, CSP `script-src 'self'`/nonce (no inline script unless hash/nonce), secure cookies/CSRF/origin, no tokens in storage, safe SW scope/caching, no secrets in client bundles (`security.md`).

## 6. PWA default and verification

- Default to **Tier 1 shell** (`pwa.md`) unless the product explicitly needs owner-scoped offline data (Tier 2). No PWA claim without manifest/icons/SW/offline fallback tested on production build.
- Minimum verification: static checks (`audit-ui.mjs`, `check-pwa.mjs`), app tests, batched browser pass at 320/390/768/1024/1440, light/dark, 200% zoom, keyboard/focus, reduced motion, console/overflow; report unavailable browsers/devices honestly. See `testing.md`/`verification.md`.
