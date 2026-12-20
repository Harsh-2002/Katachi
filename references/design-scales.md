# Design scales, tokens and parameters

Use with `house-rules.md`, `starter-profile.md`, `platforms.md`, `components.md`,
`scenarios.md` and the app profile. Values below are **defaults to adapt**, not a
preset to paste everywhere. An app profile wins for its identity and exact
values, but every design system should make these decisions explicitly and record
them in `DESIGN.md` + token files.

## 1. Token architecture

Use three layers so components never depend on raw values:

1. **Primitive tokens:** raw palette steps, spacing numbers, radius numbers,
   font families/weights. Not used directly by components except through aliases.
2. **Semantic tokens:** roles such as `surface`, `surface-raised`, `ink`,
   `ink-soft`, `border-control`, `accent`, `danger`, `focus`, `shadow-float`,
   `duration-fast`, `ease-standard`. Components consume these.
3. **Component tokens (optional):** only where a component needs a local alias
   (for example `--button-primary-bg: var(--accent)`). Keep them thin.

Naming conventions (adapt to the stack, keep semantics obvious):
`--color-*`, `--font-*`, `--text-*`, `--leading-*`, `--space-*`, `--radius-*`,
`--shadow-*`, `--z-*`, `--duration-*`, `--ease-*`, `--size-*`, `--measure-*`,
`--density-*`.

Rules:

- Both light and dark themes define the **same semantic token set**. Add a small
  parity test or build check that parses both blocks and fails on missing keys.
- Honor `prefers-color-scheme` when following system; resolve explicit choices
  before first paint when CSP allows (see `house-rules.md`).
- Keep a readable fallback for `forced-colors: active` and reduced
  transparency; `prefers-contrast` is separate from Windows forced colors.
- Components contain no raw hex/rgb/oklch colors, shadows, radii or spacing
  except data-visualization/asset SVG values documented in the profile.
- Treat stale `DESIGN.md` prose as debt: live tokens/tests/rendered behavior win
  and docs are reconciled in the same follow-up.
- `DESIGN.md`/profile should list the chosen type ratio, spacing base, control
  heights, density modes, breakpoint model, content widths, radius/elevation,
  z-index bands, motion tokens and chart palette.

## 2. Typography scale

Defaults: root 16px; body text 1rem (16px); never drop core UI text below
0.875rem (14px) or any non-decorative text below 0.75rem (12px). Use a fixed rem
scale per profile; dense consoles may use a 1.200 (minor third) ratio, reading
products and marketing may use 1.250 (major third).

| Role | Default size | Line height | Weight | Use |
| --- | --- | --- | --- | --- |
| Display / hero | 2.5–3.5rem (40–56px) | 1.05–1.15 | 600–700 | Rare landing/reading hero; not app chrome |
| H1 / page title | 1.75–2rem (28–32px) | 1.15–1.25 | 600–700 | One meaningful page title per route |
| H2 / section | 1.375–1.5rem (22–24px) | 1.2–1.3 | 600 | Major sections |
| H3 | 1.125–1.25rem (18–20px) | 1.25–1.35 | 600 | Subsections/cards |
| Body | 1rem (16px) | 1.5–1.65 | 400 | Default reading/UI text |
| Body small / meta | 0.875rem (14px) | 1.4–1.5 | 400–500 | Supporting metadata; still contrast-compliant |
| Caption / label | 0.75–0.8125rem (12–13px) | 1.35–1.45 | 500 | Short labels/captions, never long body |
| Mono / code | 0.875–1rem | 1.45–1.6 | 400 | IDs, code, keys, paths, tabular values |

Rules:

- Long-form reading measure: 45–75ch (typically 65–70ch); supporting copy in
  forms/settings ~50–65ch; avoid edge-to-edge paragraphs on wide screens.
- Weights: 400 body, 500 UI emphasis/labels, 600–700 headings. Avoid faux bold
  or loading many weights; 2–3 weights per family is usually enough.
- Tracking: 0 default; slightly negative (`-0.01` to `-0.03em`) only for large
  display type if the profile allows. Uppercase only for short labels/badges,
  never sentences or body copy.
- Use tabular numerals (`font-variant-numeric: tabular-nums`) for counts,
  prices, durations, timers, coordinates and tabular data.
- Wrap by default: avoid fixed heights on text containers; balance short
  headings (`text-wrap: balance`) and keep prose normal; allow long URLs, IDs
  and keys to wrap/scroll (`overflow-wrap: anywhere` or dedicated scroll
  container). Truncate only non-essential text and always provide a
  focusable copy/expand/full-value path.
- Responsive type: use the profile's fixed rem scale. Fluid `clamp(min, ..., max)`
  is allowed only when the profile permits it; always bound both ends, compute
  from rem/calc (not pure `vw`), and test 320px/200% zoom and text spacing
  overrides. Native apps use Dynamic Type/`sp` semantic styles.
- Fonts: self-host WOFF2/variable fonts, subset scripts, `font-display: swap` or
  `optional`, metric-compatible fallbacks, preload only the primary face; no
  runtime Google Fonts/CDN links.
- Every scale change needs contrast/zoom checks and a note in `DESIGN.md`; do
  not introduce one-off font sizes in components.

## 3. Spacing, sizing and layout scale

Base rhythm: **4px**, preferring 4/8/12/16/24/32/48 for most layouts. Use
semantic aliases so spacing intent is clear.

| Token | Value | Typical use |
| --- | --- | --- |
| `space-0` | 0 | Reset/no gap |
| `space-1` | 4px | Tight icon/label gap, dense metadata |
| `space-2` | 8px | Inline controls, compact stack |
| `space-3` | 12px | Form field internal grouping, dense panels |
| `space-4` | 16px | Default gap/padding, mobile page inset |
| `space-5` | 24px | Section gap, tablet gutter |
| `space-6` | 32px | Large section separation, desktop gutter |
| `space-7` | 48px | Page-level separation, hero rhythm |
| `space-8` | 64px | Expansive landing sections only |
| `space-9` | 80px | Rare marketing/editorial spacing |
| `space-10` | 96px | Rare; never inside dense app chrome |

Sizing and control parameters (adapt to profile/density):

| Parameter | Default | Notes |
| --- | --- | --- |
| Control height sm | 32px | Fine pointer/dense desktop only; still ≥24px target and spacing exception |
| Control height md | 40px | Default desktop/web |
| Control height lg | 48px | Touch/primary mobile control |
| Coarse-pointer target | ≥44×44px effective | Android Material ≥48×48dp; can use bounded hit area without overlap |
| Inline icon | 16/20px | Align with text cap/measure; consistent stroke |
| Standalone icon | 20/24px | 24px in toolbars/buttons; icon-only needs accessible name |
| Avatar sizes | 24/32/40/48px | Fallback initials/alt; status marker not color-only |
| Badge/chip height | 20–28px | Readable text; removable chips need ≥24px target |
| Form field font | ≥16px computed on coarse pointers | Prevents iOS focus zoom; rem root scaling can shrink nominal sizes |
| Text measure | 50–70ch | 45–75ch absolute reading range |
| Form column width | 480–640px | Longer fields like textareas can grow; labels/hints wrap |
| Dialog width | sm 400 / md 560 / lg 720px | Max `calc(100vw - safe-area/padding)`; mobile becomes sheet/full-screen |
| Sidebar/rail width | rail 64–88px; sidebar 240–320px | Remembered state only if app owns it; collapse safely |
| Page max frame | 1200–1440px | Wide data tables may scroll within the frame; text stays bounded |
| Touch spacing | 8px minimum between adjacent targets | Prevent mis-taps; verify 24px spacing circles for undersized targets |

Grid and layout:

- Use a 4/8/12-column grid or intrinsic CSS Grid/Flex; gutters 16/24/32px at
  compact/medium/expanded widths; page insets 16/24/32–48px. Prefer container
  queries for reusable cards/panels; use window breakpoints from `platforms.md`.
- Use `minmax(0, 1fr)`/`min-width: 0` for flex/grid text children; avoid fixed
  pixel widths for critical controls; let tables/code own horizontal scroll.
- Respect safe areas and `dvh`/`svh`; keep focus visible above sticky chrome.
- Density modes are explicit and consistent per screen:

| Density | Row/control rhythm | Best for |
| --- | --- | --- |
| Compact | 28–36px rows, 4–8px gaps, 12–14px UI metadata | Expert consoles with pointer/keyboard; never shrink below target/contrast floors |
| Default | 40–44px controls/rows, 8–12px gaps | Most apps/settings/lists |
| Comfortable | 48–56px rows, 12–16px gaps | Touch-first, reading, onboarding, low-frequency tasks |

Do not mix density modes in one view without a clear grouping reason; verify
density with 200% zoom, localization expansion and coarse pointers.

## 4. Radius, borders, elevation and z-index

Radius defaults (choose one coherent family per profile):

| Role | Default | Notes |
| --- | --- | --- |
| None | 0 | Tables, code, editorial rules |
| Small | 4–6px | Inputs, tags, dense controls |
| Control | 8–10px | Buttons, selects, fields |
| Surface | 12–16px | Cards, panels, menus |
| Large | 20–24px | Sheets/hero surfaces only; avoid pill-everything |
| Pill | 999px | Status pills, avatars, segmented/toggle groups where appropriate |

Nested surfaces: inner radius should not exceed outer radius minus padding; do
not nest cards inside cards without a real containment reason.

Borders and elevation:

- Structure comes from 1px hairline/strong borders and whitespace; shadows are
  for floating layers, not decoration.
- Elevation tokens: `elevation-0` flat/base; `elevation-1` subtle raised
  card/inset if profile uses it; `elevation-2` dropdown/menu/popover;
  `elevation-3` dialog/sheet; `elevation-4` toast/urgent floating layer.
  Pair shadows with an opaque-sufficient background and border; dark themes
  usually need higher-opacity shadows/surfaces, not lighter glows.
- Focus ring: ≥2px visible ring/outline with 3:1 contrast plus 2px offset (or a
  two-tone ring); use one consistent focus token across controls and both themes.
- Backdrop/scrim: one token for modal scrim; ensure content behind still meets
  contrast if visible and focus is trapped/restored correctly.

Reserve centralized z-index bands (never sprinkle `9999`):

| Band | Typical range | Layers |
| --- | --- | --- |
| Base | 0–9 | Page content, cards, tables |
| Sticky chrome | 10–19 | Sticky headers/footers/toolbars |
| Dropdown/popover | 20–29 | Menus, select popovers, tooltips |
| Navigation/rail overlays | 30–39 | Mobile nav drawer, skip link if not topmost |
| Modal backdrop | 40–49 | Scrims |
| Dialog/sheet | 50–59 | Modal surfaces; nested overlay only with a real need |
| Toast/notification | 60–69 | Supplementary transient feedback only |
| Top emergency/update bar | 70–79 | Persistent critical banner if needed |

Verify stacking contexts (transforms, filters, `position`, containers), focus
visibility under sticky chrome, and that toasts never block controls. Keep one
`--z-*` token set shared by web/embedded surfaces.

## 5. Color roles, contrast and data-visualization palettes

Semantic color roles every theme should cover:

- Surfaces: `surface`, `surface-raised`, `surface-sunken`, `overlay/scrim`;
  `surface-inverse` if needed.
- Text: `ink`, `ink-soft`, `ink-inverse`, `link`; avoid alpha-faded text tokens.
- Accent/brand: `accent`, `accent-soft`, `accent-contrast` (text/icon on accent).
- Status: `success`, `warning`, `danger`, `info` plus soft/background and
  on-status contrast pairs; always pair with text/icon/pattern, never color-only.
- Lines/controls: `hairline`, `hairline-strong`, `border-control` (≥3:1 for
  control boundaries), `focus`, `selection`, `caret`.
- Controls/states: `disabled-bg`, `disabled-ink`, `placeholder`, `readonly-bg`;
  disabled text still needs to be readable even where contrast rules exempt it.
- Data: `chart-1`…`chart-8` categorical, `seq-1`…`seq-5` sequential,
  `div-*` diverging, plus `chart-grid`, `chart-axis`, `chart-label`,
  `chart-band`, `chart-tooltip` tokens. Provide light/dark variants and test in
  grayscale/color-vision-deficiency simulation.

Rules:

- Primitive ramps (for example neutral/accent/status 50–950) may exist, but
  components use semantic roles; keep status hues reserved for status.
- Text ≥4.5:1 (large ≥3:1); non-text UI, focus and meaningful marks ≥3:1;
  check placeholder, disabled-adjacent, borders, chart labels and dark theme
  separately. Forced-colors fallback uses system colors and preserves focus.
- Data-viz palette: ≤6–8 categorical hues, distinguishable by hue/lightness
  and ideally shape/pattern/direct labels; never red/green alone; sequential
  ramps single-hue/multi-hue with monotonic lightness; diverging has a neutral
  midpoint; bar charts start at zero; truncated axes must be labelled honestly.
- Charts need accessible names + textual summary or data table, keyboard/focus
  accessible data points/tooltips where interactive, touch alternatives to
  hover, empty/loading/error/partial states, and consistent units/locale.
- Data-viz gradients are functional (heatmaps, progress) and profile-documented;
  decorative gradients/glass/neon remain prohibited.

## 6. Motion scale

Duration/easing tokens (defaults; adapt per profile and prefers-reduced-motion):

| Token | Value | Use |
| --- | --- | --- |
| `duration-instant` | 0–80ms | Color/opacity press feedback, immediate state |
| `duration-fast` | 120ms | Hover/press/state changes, small popovers |
| `duration-base` | 180–220ms | Standard enter/exit, disclosure, dialog fade/slide |
| `duration-slow` | 300–400ms | Larger sheets/panes/route transitions; never routine hover |
| `ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | General movement |
| `ease-enter` | `cubic-bezier(0, 0, 0.2, 1)` | Decelerate into view |
| `ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Accelerate out |
| `ease-linear` | `linear` | Progress bars/spinners only |

Rules:

- Animate state/opacity/transform; never animate layout `width/height/top/left/
  margin/padding` on large surfaces. Avoid layout shifts; keep content stable.
- Choreography: stagger at most 3–5 related items by 20–40ms; total sequence
  under ~400ms; no blocking entrance animation that delays reading or input.
- Reduced motion: `prefers-reduced-motion: reduce` must disable/limit parallax,
  entrance/stagger, large transforms, smooth scrolling and non-essential loops
  for every animation utility (including spinners where possible / reduced), and
  respect Apple Reduce Motion and Android remove-animations settings.
- Loading motion: skeleton shimmer is subtle and stops/reduces under reduced
  motion; spinners only when there is no layout geometry; avoid flashing >3
  times/second; auto-playing motion >5s needs pause/stop.
- View transitions/page transitions are optional; feature-detect them, avoid
  trapping focus or delaying navigation, and always provide a reduced-motion path.
- Haptics/audio feedback are supplementary only, never the sole signal; respect
  silent mode and user preferences.

## 7. Iconography, brand marks and assets

- Icon grid: 16/20/24px standard sizes (32/48px for empty states/illustrations),
  consistent stroke/fill style, optical alignment and `currentColor` theming.
  Do not mix filled/outlined families within one surface unless intentional.
- Decorative icons are `aria-hidden="true"`; meaningful icon-only controls need
  an accessible name (and visible tooltip/label where ambiguity exists). Avoid
  icon-only for destructive/ambiguous actions; wrap compact icons in a bounded
  ≥44px coarse target where needed.
- Brand/logo: provide clear space (often the height of one mark element), minimum
  size, allowed color/monochrome variants and a favicon/app icon set. Do not
  recolor the mark outside token palette or stretch it.
- App assets: favicon 32px, Apple touch icon 180px, PWA 192/512px plus maskable
  icon with safe padding; manifest theme/background colors match tokens. Use
  SVG or 2x raster where crisp; provide fallbacks for formats not universally
  supported.
- Images: always set intrinsic dimensions/aspect ratio; provide `alt` text or
  empty alt for decorative images; use `srcset`/AVIF/WebP with fallbacks; avoid
  baking essential text into images; empty-state illustrations are optional and
  must not add remote requests or heavy payloads.
- Avatars: fixed size tokens (24/32/40/48), stable fallback initials/placeholder,
  alt/name semantics; status/online markers need text/accessible state too.
- Code/media blocks: syntax colors meet contrast, horizontal scroll stays inside
  the block, copy buttons have accessible names and visible confirmation.

## 8. Density, breakpoints and parameter checklist

Breakpoints come from `platforms.md` (compact/medium/expanded/large/extra-large
and height classes) or the app profile. Choose content-driven breakpoints, keep
them centralized, and test at 320, 390, 768, 1024, 1440 and 1920/ultrawide where
supported. Use container queries for reusable components; do not create
one-off pixel breakpoints per component.

For every new project or profile, decide and record:

- scenario/archetype (`scenarios.md`) and primary mode;
- density mode(s) and whether users can switch;
- type scale ratio, base size, measure and font loading;
- spacing base and semantic layout tokens;
- control/height/icon/avatar sizes and touch targets;
- radius/elevation/z-index bands;
- color/theme roles, status pairs and data-viz palette;
- motion duration/easing/reduced-motion policy;
- content widths, breakpoints/container rules and safe areas;
- PWA/offline tier (`pwa.md`), i18n/text expansion and platform targets;
- component inventory and scenario state matrix (`components.md`).

## 9. Verification checks for scales

- Automated: token parity light/dark, no raw palette values in components,
  contrast tests for text/non-text/status/focus, z-index token usage, scale/
  component tests, reduced-motion CSS coverage, PWA manifest icon colors.
- Browser/manual: 320px reflow + 200% text zoom + text spacing overrides,
  coarse pointer targets, forced-colors/high-contrast smoke, reduced motion and
  transparency, grayscale/colorblind chart check, RTL/long localized labels,
  font fallback/no CDN requests, and screenshots at desktop/mobile both themes.
- Record actual tokens/scales and deviations in `DESIGN.md`; reconcile drift in
  the same change instead of leaving hidden one-off values.
