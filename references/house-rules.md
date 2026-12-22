# House design rules

These are the shared floor across all Katachi apps. App profiles may add stronger or different identity rules; the profile wins for tokens, typography, shell geometry and PWA tier. `references/craft.md` defines the complete design workflow, craft floor and audit rubric; `accessibility.md`, `platforms.md`, `browsers.md`, `performance.md`, `security.md` and `testing.md` extend these rules for their areas. For explicit parameters use `design-scales.md` (type/spacing/sizing/density/radius/elevation/z-index/motion/icon/data-viz), `components.md` (component variants/sizes/states/keyboard/ARIA/responsive acceptance) and `scenarios.md` (scenario archetypes, modifiers and verification choices).

## Character

- Quiet, intentional, operator-first interfaces. Every element earns its place through hierarchy, function, or identity — not decoration.
- Precision over noise: one strong idea per screen plus excellent details. Homelab tools should feel calm and trustworthy; reading/media apps may carry warmth and atmosphere through type and palette.
- Distinct per app, consistent in behavior: Reader is Daylight/Lamplight, Buzz is Mono default with opt-in palettes, Speak is minimal Inter/Devanagari, Orva is warm graphite/violet, Cairn is neutral Geist utility, firstfinger is warm-paper/charcoal signal-index. Never paste one app's visual skin into another. For platform conventions (iOS/iPadOS, Android/Material 3, macOS/desktop, WebKit/Chromium/Firefox), follow `platforms.md` and `browsers.md`.
- Prefer the product's own words. Reject generic AI-SaaS templates, marketing copy and invented claims.
- Do not skin a third-party app whose interaction model the owner rejected; replace with an owned app only when commissioned. Conversely, keep provider-native UI that the owner explicitly preserves (Home Assistant, Immich); configuration/deploy work is not permission to restyle them.

## Color and tokens

- Source of truth is the app profile + live semantic tokens/CSS and their tests; `DESIGN.md` is authoritative when in sync. If design docs or design sidecars drift from live tokens/rendered behavior (e.g. Orva, Cairn), live CSS/tests win; record the drift as debt and reconcile docs in the same follow-up. Components consume semantic tokens only; no hard-coded hex/oklch/rgb values, shadows, radii or spacing in component styles (except data visualizations/asset SVG defined in the profile).
- One accent role + semantic danger/warning/success/info. Color carries meaning; do not assign green/red/blue to decoration.
- Both light and dark themes define the same token set. Night/day pairings must be designed together, not inverted mechanically. Add small token/doc parity checks (or update narrative docs alongside token changes) so `DESIGN.md`/sidecar values don't silently drift.
- Contrast floor: text and meaningful text ≥4.5:1 (large text ≥3:1); non-text UI components, focus indicators and meaningful marks ≥3:1 (WCAG 1.4.11). Aim AAA for body/muted text where it does not fight the task. Check placeholder, disabled-adjacent and muted text explicitly. Profiles may record known pre-existing contrast debt (e.g. Orva control borders) — never report it as passing.
- Borders before shadows: 1px hairlines/full borders create structure; reserve shadow for floating layers (dialogs, menus, popovers) unless the app profile defines another system.
- No decorative gradients as structure, gradient text, glass blur, neon glows, colored side-accent stripes >1px on cards, or color-only status coding. Functional/art-derived gradients documented by an app profile (Buzz cover-tone backdrop, progress meters, edge masks; Reader cover/content color) are allowed. Status needs text/icon too.
- Browser surfaces belong to the design: selection, caret, focus ring, hidden scrollbar chrome on app/artifact scroll panels while scrolling remains intact, a single dynamic `theme-color` meta plus root `color-scheme` that blends iOS/Android status bars and browser chrome with the active surface background (including reader/media themes; restore app colour on exit), underlines, numerals.

## Typography

- Fonts are bundled locally (`@fontsource*` or `@font-face` from app `static/`); never fetch fonts from a CDN. Any existing CDN font usage (e.g. Orva's current Google Fonts link) is recorded debt to remediate, not compliance.
- Use the app's display/body/mono families. Mono is for code, IDs, paths, keys, sizes and tabular measurements — not costume.
- Fixed, readable type scale per app. Do not introduce fluid `clamp()` into Cairn or other profiles that forbid it; respect app-specific scale and root size.
- Keep body measure comfortable (≈65–75ch) and headings balanced; no all-caps labels except short statuses where the profile already does it.
- Tabular numerals for counts, progress, sizes, durations and identifiers.
- No tiny unreadable labels or placeholder text below contrast floor.

## Layout, spacing and depth

- Use the app's spacing/radii tokens. Default base rhythm is 4/8/12/16/24/32/48; larger separation before sections than after headings.
- Mobile-first: no horizontal page overflow at 320px; use `100dvh` (or `100svh`) for full-height shells, `env(safe-area-inset-*)` for physical edges, and dedicated scroll areas for wide tables/code.
- Breakpoints are app-specific (Reader/Buzz 600/1024 shell logic; Orva/Cairn Tailwind defaults); never invent one-off breakpoints casually.
- Tables/cards: every desktop action and identifier must remain reachable on mobile (stacked cards or equivalent). No misleading truncation of required actions.
- Avoid nested cards and cards-inside-cards. Use grouping, whitespace and hairlines; use cards only when they represent a real repeated object or contained tool.
- Flex children holding text need `min-width: 0`; long identifiers wrap or scroll in their own container.
- **Diagrams, charts and data visuals are responsive content, not desktop screenshots:** at 320/390px the page must not overflow sideways and core visuals must stay visible. Use mobile-first grids (`repeat(auto-fit, minmax(min(100%, 220px), 1fr))` or one column then breakpoints), fluid `clamp()` type, and viewBox SVGs with `width: 100%; height: auto` for compact diagrams. Dense wide diagrams/tables belong in a contained horizontal scroller (`overflow-x: auto; max-width: 100%; overscroll-behavior-x: contain`) with a focusable accessible label, hidden scrollbar chrome, and a visible mobile pan hint; never `display: none` the core diagram on mobile and never let fixed px widths create page-level horizontal scroll. Test 320, 390, 768 and desktop widths in light/dark (and check `scrollWidth <= innerWidth`).
- Hide scrollbar chrome on app-like scroll containers and artifact/site UI scroll panels (shell panes, sidebars, menus/listboxes, drawers, dialogs, tables, code blocks, horizontal scrollers): `scrollbar-width: none; -ms-overflow-style: none;` plus `::-webkit-scrollbar { display: none; width: 0; height: 0; }`. Preserve wheel/touch/keyboard/programmatic scrolling; never substitute `overflow: hidden`; keep scrollable content discoverable (partial next row, edge fade, sticky header) and verify scrolling still works. Standalone artifacts/sites include the same base rule in their own stylesheet because they do not inherit app CSS.

## Components and states

- Buttons/controls follow the app's control ladder; one primary action per screen where practical. Icon-only buttons require accessible names and icon stroke consistency.
- Inputs/selects: visible label, hint, inline error linked to field, good focus state, 16px minimum computed font on coarse pointers to avoid iOS focus zoom. **Prefer native HTML controls** — a properly labelled native `<select>` is the accessible/mobile default; custom combobox/listbox controls require a real product need, the full WAI-ARIA APG pattern, full keyboard/focus/typeahead and VoiceOver/TalkBack testing (and mobile behavior verification). Native `<dialog>` is allowed with labels/focus management; styled native picker exceptions (e.g. Buzz `.select-pill`) are profile-documented. Keep one picker interaction model per app where practical, without forcing a custom desktop-style picker onto mobile when the native picker is better.
- Dialogs/sheets: labelled heading, focus trapped and restored, Escape/close, mobile bottom/full sheet, destructive actions state the exact target and require confirmation (typed confirmation where the app uses it, inline confirmation preferred for account linking; legacy `window.confirm` only as an app-profile exception). For typed/high-gravity confirms: enable only on exact target match, reset the gate on open/target change, close only after completion, and avoid accidental backdrop dismissal while busy **without creating an unbounded keyboard trap** — keep an explicit Escape/cancel path or bounded timeout/error exit plus clear “still in progress” state. Never use native `alert()`.
- Busy submissions keep focus stable: prefer `aria-disabled="true"` plus a JS submit guard and inline status/`aria-busy` so the focused button does not vanish from the tab order; if using native `disabled`, move focus intentionally to an announced status and restore/recover after failure. Never drop focus to `<body>` silently.
- Write-only/secret surfaces (OIDC client secrets etc.): never prefill, echo, or return a stored secret; blank preserves it, explicit replace/clear states are shown (`Secret set`, `No secret stored`), env-managed settings are read-only with Save hidden while Test stays usable, revision conflict reloads explicitly, actions disable while saving/testing, and full-page redirects (not XHR) handle SSO login/callback with static allowlisted error copy. A failing auth-status probe must degrade to local break-glass login, never block it. Never render raw provider/query text; keep focus on inline error/status.
- Menus/popovers: fit viewport, legible single-line items, keyboard navigation, no clipped labels.
- Tables/lists: real semantic tables or lists; row navigation via focusable control; sticky headers where useful; loading skeletons match final geometry; empty and error states stay inside the section/card.
- Feedback is inline and near the affected element. Toasts are only for brief non-blocking confirmation if the app already uses them; never the only place an error or recovery appears.
- Forms preserve input on failure, disable actions with progress text, and avoid layout shifts.
- Loading: skeleton geometry matches content; preserve loaded content during background refresh; do not replace the page with a spinner on refresh.
- Error/empty/offline: copy states what happened and the next action; never show raw exception/stack text or a dead end.

## Interaction, motion, accessibility

- Every action keyboard accessible in logical order; visible focus ring; skip link where chrome is complex; dialogs restore focus to opener.
- Live announcements: use separate polite/status/alert regions for state transitions; never put ticking timers inside aria-live. Keep error recovery visible inline (not only sr-only).
- Touch **effective hit area** ≥44×44px on coarse pointers as the house/Apple floor; the visible control may be smaller (e.g. Orva compact 32/36/40px boxes with a centered bounded `::after` target extending ≤6px, tested for no neighbour overlap; stacked rows real 44px; 20×20 checkboxes get target from wrapping label). Never use unbounded/huge hit areas; don't inflate every control into heavy slabs. Hover effects only on fine pointers. WCAG 2.2 AA 2.5.8 floor is **24×24 CSS px** unless an exception applies (inline/UA/equivalent/essential, or the spacing exception: a 24px-diameter circle centered on each undersized target does not intersect another target/circle); WCAG 2.5.5 AAA/Apple iOS target is 44×44, Android Material is 48×48dp (`platforms.md`).
- Never hide essential offline/error/privacy copy with responsive `display:none`; move it into the main label/live region or provide an accessible equivalent at narrow widths.
- Motion 120–220ms with app easing, state/opacity/transform; never animate content layout width/height/padding. A deliberate shell-geometry transition (e.g. desktop sidebar collapse) is allowed only if profile-documented, user-triggered and disabled on first load/reduced motion. Respect `prefers-reduced-motion`; audit that the reduced-motion block covers every animation utility actually used (spin/sidebar transitions often escape it).
- Theme pre-paint resolution depends on stack/CSP: where CSP is `script-src 'self'`, use an external same-origin pre-paint script (not inline); if theme is applied post-mount, record the flash gap as debt and test both themes/system.
- Parameterized views (bucket/user/bucket-key routes) must be keyed by route param so dialogs, selections, uploads and pending confirmations reset across targets; capture exact target identity and guard async completions after unmount/change.
- Respect `prefers-color-scheme` when the app follows system; resolve explicit preference before first paint and avoid theme flash.
- Semantic structure: one `main` landmark, labelled nav/dialogs, correct headings/buttons vs links, ARIA tabs only with real tabpanels.
- Theme parity belongs in scoped source tests, not prose: tests should parse day/night token blocks separately (require paired values or reasoned shared list), test solid-fill labels separately from canvas text, and ban alpha-faded muted/placeholder tokens. Code/tokens/tests/current rendered behavior override stale DESIGN prose; fix DESIGN in the same follow-up commit.
- Verify at 200% text zoom; text must reflow, not clip or overlap controls.

## Copy

- Short, natural, sentence-case English. Controls name the action; avoid vague “Submit/OK”.
- Errors name the problem and the recovery, inline. No blame, no “Something went wrong” dead ends.
- Do not use marketing claims, invented status or fake telemetry. State actual state (offline, pending, unavailable).
- Keep confirmation copy explicit about irreversible targets and consequences.

## Privacy and safety

- Never commit or share real household data, personal documents, tokens, credentials, private bucket URLs or internal secrets in repositories, shared fixtures or shared screenshots. Shared/committed examples use synthetic fixtures; owner-only local verification on live private surfaces is allowed only when kept in protected/ignored local paths and never shared/committed.
- Use synthetic fixtures/tests; screenshots in shared artifacts must not contain private data.
- Never put credentials or private data in persistent storage. Product/route renames must not silently rename or wipe storage keys; inventory localStorage/IndexedDB/cache keys and migrate or keep backward reads (`asr-*` in Speak, legacy `music-theme` in Buzz).
- Offline stores are owner-scoped and verified; default logout/account removal clears them. Retained downloads require explicit profile policy, strict account namespacing, inaccessibility to other accounts, and a remove/clear control (Buzz exception).
- Never cache authenticated/private/API responses in Cache Storage; never expose filesystem paths or direct private object-store URLs in the browser.
- Destructive actions confirm the target and delete the source-of-truth object first where applicable; never imply success before it happens.

## Verification

- Build the whole slice first; then inspect desktop + mobile and both themes together, fix all findings in one batch, one confirmation pass maximum.
- Follow `references/testing.md` and `references/verification.md`: the actual rendered result is evidence; a passing unit test alone is not UI proof. Verify accessibility, multi-device/browser behavior, performance, security and PWA rules where they apply, and state untested platforms/tools honestly.
