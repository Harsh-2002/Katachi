# Accessibility and inclusive design

Accessibility is a functional requirement, not a polish pass. Target **WCAG 2.2 Level AA** for web surfaces; aim AAA where it improves reading without harming the design. Native apps follow platform accessibility APIs and human-interface guidance. This is a practical engineering checklist, not legal advice.

References: W3C WCAG 2.2 (`w3.org/TR/WCAG22/`), WAI-ARIA Authoring Practices Guide (`w3.org/WAI/ARIA/apg/`), MDN accessibility (`developer.mozilla.org/en-US/docs/Web/Accessibility`), Apple Human Interface Guidelines Accessibility (`developer.apple.com/design/human-interface-guidelines/accessibility`), Android accessibility (`developer.android.com/guide/topics/ui/accessibility`).

## 1. Structure and semantics

- One visible `<main>` per page; logical landmarks (`header`, `nav`, `main`, `footer`) and labelled navigation regions when several exist.
- Exactly one meaningful H1; headings describe content and nest without skipping levels for styling. Use real `button` for actions, `a href` for navigation, lists for lists, tables with `<th scope>` for tabular data.
- Set document `lang` and `dir`; mark inline language changes. Per-route `document.title` reflects the view.
- Provide a skip-to-content link for substantial chrome. On a full view/route change, update `document.title` and move focus once to the new H1/`<main>`; do not also announce the same route name through a live region (double speech). Skip focus movement for in-view state changes such as tabs, filters, disclosures or hash anchors.
- Reading order in DOM matches visual order. CSS `order`, absolute positioning and grid placement must not create a different keyboard/screen-reader order.
- Icon-only controls require accessible names; decorative icons/SVG use `aria-hidden="true"` and no focus. Meaningful images have useful `alt`; decorative images `alt=""`. Mark the active destination with `aria-current="page"` (or step/true as appropriate) as well as visual styling.
- Use `aria-*` only when native semantics cannot express the state; prefer native controls and ARIA Authoring Practices patterns for dialogs, comboboxes, menus, tabs, disclosure, tooltips and live regions.

## 2. Keyboard, focus and pointer

- Every action operable by keyboard in logical order; no keyboard trap. Escape closes dialogs/menus/popovers; *never* block dismissal indefinitely while a request is busy. Prefer `aria-disabled` + submit guard, or provide a clear cancel/Escape path that shows “still in progress” and a bounded timeout/error exit; an operation that cannot be cancelled must still explain this and retain a way out (WCAG 2.1.2).
- Visible focus indicator on every focusable element in both themes. WCAG 2.2 AA requires visible focus (2.4.7) with >=3:1 non-text contrast (1.4.11) and that focused controls not be entirely hidden by author content/sticky headers/keyboard (2.4.11). House/AAA 2.4.13 target: a clear >=2px ring/outline with >=3:1 contrast against adjacent colors; do not use `outline: none` without an equally visible replacement. Avoid `outline: none` hacks and verify focus is scrolled into view above sticky bars.
- Focus order follows reading order; focus moves into dialogs/sheets/popovers on open, is trapped there while modal, and returns to the opener on close (or sensible next element if opener disappeared). Busy submits keep focus stable: prefer `aria-disabled="true"` + JS guard and inline status/`aria-busy`; if using native `disabled`, move focus intentionally to announced status and restore/recover on failure instead of dropping focus to `<body>`.
- Ensure skip links and route focus targets are visible on focus (`tabindex="-1"` for programmatic main focus).
- **Target size (WCAG 2.2 AA 2.5.8):** targets are at least **24×24 CSS px** unless an exception applies (inline links, user-agent controls, equivalent alternative, essential presentation, or the spacing exception: a 24px-diameter circle centered on each undersized target does not intersect another target's circle). House coarse-pointer target is **>=44×44px effective hit area** (also WCAG 2.5.5 AAA and Apple 44pt); Android Material is **48×48dp**. Visually compact controls may use a bounded hit area with no neighbour overlap and tests. Never rely on hover alone to expose actions or info.
- Support both click/tap and keyboard activation; avoid double-firing from pointer + keyboard handlers. Touch vs mouse affordances use `@media (pointer: coarse/fine)` and `hover: hover`.
- **Dragging movements (2.5.7)** need a single-pointer, non-drag alternative; **path/multipoint gestures (2.5.1 Pointer Gestures)** also need a simple single-pointer alternative unless essential. **Pointer cancellation (2.5.2):** activate on up-event/let users abort or undo, not on press-down alone.
- **Character key shortcuts (2.1.4):** if a shortcut uses only a letter/punctuation/number, it must be disableable, remappable, or active only when the relevant component has focus; otherwise use a modifier key/command palette.
- **Hover/focus content (1.4.13):** tooltips/popovers revealed by hover/focus must be dismissible (Escape), hoverable (pointer can move onto content), and persistent until dismissed (`title` alone is not sufficient for interactive/required info).
- **Reflow/focus:** respect target spacing, scrollable content and virtual keyboard insets; don't place critical actions under software keyboards or safe-area edges.

## 3. Color, contrast and visual presentation

- Normal text >= **4.5:1** against background; large text (>=24px regular or >=18.66px bold) >= **3:1**. Aim >=7:1 for body/muted text where feasible. Keep placeholder, helper and disabled-adjacent text readable; never alpha-fade muted tokens below floor.
- Non-text UI components, focus indicators and meaningful graphics/marks (borders of inputs, toggles, icons carrying meaning) >= **3:1** against adjacent colors (WCAG 1.4.11). Check both light and dark themes; profile-documented baseline debt is not compliance.
- Never use color alone to indicate status, errors, required fields, links or chart series. Add text, icon, pattern, shape or accessible label.
- Support text spacing overrides (line-height 1.5×, paragraph spacing 2×, letter/word spacing 0.12em/0.16em) without clipping; don't lock critical heights with overflow hidden.
- Reflow at **320 CSS px wide** equivalent to 400% zoom on 1280px (no horizontal page scrolling for normal content; data tables/code/wide media may scroll in their own labelled container). At 200% text zoom/resize, text reflows without loss of content or function.
- Support OS forced-colors/Windows High Contrast via `@media (forced-colors: active)`, system color keywords/`forced-color-adjust`, and visible focus/borders that survive (WCAG 1.4.11). Separately test `prefers-contrast` and platform high-contrast settings where supported — `prefers-contrast` is not the same as Windows forced-colors.
- Support `prefers-reduced-transparency` / Reduce Transparency on Apple platforms where decorative translucency reduces legibility: provide an opaque fallback.
- Sticky headers/footers, chat bars and virtual keyboards must not wholly obscure the focused control (2.4.11); use `scroll-padding`/padding and focus scrolling.

## 4. Forms, errors and authentication

- Every field has a persistent visible label (not placeholder-only), programmatically associated (`label for`/wrapping label or ARIA). Group related controls with `fieldset`/`legend` or ARIA groups. Mark required/optional in text, not just color/asterisk.
- Helper/constraint text is associated with the field; errors identify the field, describe the problem and recovery, and are linked via `aria-describedby`/`aria-invalid`. Move focus to an error summary or first invalid field after submit; keep values intact.
- Use appropriate input types, `inputmode`, `enterkeyhint`, `autocapitalize`, `autocomplete` (including `one-time-code` for OTP) and choose the right mobile keyboard (e.g. avoid `type="number"` for codes/IDs/phone numbers). Never disable paste for passwords (WCAG 1.3.5 input purpose).
- Allow show/hide secret with an accessible labelled toggle; support password managers/paste and passkeys/WebAuthn where possible.
- **Accessible authentication (WCAG 2.2 3.3.8):** every authentication step (login, OTP, recovery, remember-me) must not rely on a cognitive function test (remembering/transcribing/calculating/puzzle) unless an alternative, mechanism, object-recognition or personal-content exception exists. Never block paste/password managers; support email/phone autocomplete and recovery paths.
- Avoid redundant re-entry of information already provided in the same flow (3.3.7), and keep help mechanisms in consistent locations across pages (3.2.6).
- Login supports password managers and OIDC/local fallback; errors are inline and not announced only visually; session timeout warns and allows extension for long forms where feasible.
- Busy submit: prefer `aria-disabled="true"` + JS guard and inline status/`aria-busy` so the button stays focusable; if using native `disabled`, move focus intentionally to an announced status and restore/recover on failure. Don't trap focus on a disabled control.
- Time limits (2.2.1): allow extend/adjust with warning (generally before 20 seconds) unless essential; don't auto-dismiss required security/help content unexpectedly.

## 5. Dynamic content, live regions and widgets

- Use polite `role="status"`/`aria-live="polite"` for confirmation/progress updates (WCAG 4.1.3 Status Messages); assertive `role="alert"` only for urgent errors. Never put rapidly ticking timers in live regions; announce meaningful threshold changes.
- Ensure inline errors are also in DOM/accessible text, not toast-only or visually hidden replacement at narrow widths.
- Skeleton loaders are `aria-hidden`; expose loading text/status (`aria-busy`) and announce completion once without chatter.
- Follow WAI-ARIA APG patterns for dialogs, listboxes/comboboxes, menus/menubar, tabs, disclosure, tooltip, grid/table interactions. APG is **informative, not a normative standard or UI design system**: WCAG/ARIA win, “no ARIA is better than bad ARIA”, and roles such as `menu`/`menubar`/`grid` must not be applied to site navigation or static tables. If a custom widget cannot meet full keyboard/ARIA/screen-reader/mobile semantics, use a native or shared accessible primitive instead.
- Dialog/alertdialog: labelled title, optional description, modal focus trap, Escape/cancel, restore focus, initial focus on a sensible control/heading. Typed confirmations keep Enter gated until match; busy state may avoid accidental backdrop dismissal but must keep an explicit Escape/cancel path or bounded timeout/error exit (no unbounded trap).
- Tabs: real `tablist`/`tab`/`tabpanel` associations, arrow/Home/End keyboard support, only active panel visible; don't use tabs for URL-level navigation (use links).
- Errors/busy states expose `aria-busy`, `aria-disabled` or native disabled with explanatory copy; avoid duplicate announcements.
- Tables: caption/headers/scoped cells, sortable header announces direction, row actions reachable without pointer hover. For responsive tables, prefer preserving the real table in an overflow container; if stacking into cards, render labels in the DOM (visually hidden spans/`aria-label`) — CSS `content: attr(data-label)` is a visual cue, not a dependable accessible name. Test mobile with VoiceOver/TalkBack and desktop NVDA.
- Long/truncated values need a focusable copy/expand/detail affordance or visible full value; `title` alone is not a reliable accessible full-value path (supplementary hover text only).
- Media/video: captions/transcripts/controls where content is prerecorded speech; avoid autoplay audio; provide pause/stop for auto-updating content (WCAG 2.2.2).

## 6. Motion, animation and time

- Respect `prefers-reduced-motion: reduce`: disable/limit parallax, entrance/stagger, large transforms, smooth scrolling and non-essential loops. Audit every animation utility, not just a top-level rule.
- No content flashes more than three times in any one-second period unless below the general/red flash thresholds (WCAG 2.3.1). Avoid sudden large motion.
- Auto-starting moving/blinking/scrolling/auto-updating content lasting >5 seconds alongside other content needs Pause/Stop/Hide controls (2.2.2); time limits must be adjustable/extendable with warning unless an exception applies (2.2.1).
- Motion communicates state/relationship, not decoration; keep durations short (120–220ms typical) and optimize transform/opacity over layout properties.
- Don't rely on animation to reveal required content without a persistent state; `animation-fill-mode`/final state defaults must be accessible.

## 7. Screen readers and assistive technology

Test manually with platform screen readers where possible; emulation cannot certify native VoiceOver/TalkBack:

- **Web (macOS/iOS):** Safari/WebKit + VoiceOver; rotor landmarks/headings/links/forms; test dialog focus, live status, table labels, custom widgets.
- **Windows/Linux:** NVDA or JAWS with Chromium/Firefox; browse vs focus mode for forms/widgets.
- **Android:** Chrome + TalkBack; touch exploration, content descriptions, role/state announcements, focus order after navigation/dialogs.
- **iOS:** Safari or installed PWA + VoiceOver; swipe order, rotor, custom actions, keyboard/escape if supported.
- Check accessible names for all controls; verify images alt/none; confirm errors and status changes announce once; confirm focus is never invisible or lost after async updates/route changes; verify sticky chrome/keyboard doesn't hide focus.
- Use `prefers-reduced-motion`, font scaling (Dynamic Type/Android font scale) and 200% browser zoom; text must remain readable and actions reachable. Note that CSS `rem` alone does not automatically follow iOS Dynamic Type — native semantic text styles do; iOS web content only follows user text-size preference via Apple text-style opt-in (e.g. `-apple-system-body`) or equivalent, so test large accessibility sizes/Android font scale rather than assuming browser zoom covers it.

## 8. Automated and manual verification

Automated tools catch only a subset; use both:

- Run app linters/static checks and an axe-core scan where available on changed routes (including after opening dialogs/menus/error states); triage all serious/critical violations.
- Run `node "$SKILL_DIR/scripts/audit-ui.mjs" --root <app-dir>` (static tripwire for labels/alt/lang/viewport/heading/link/security/token risks) and `check-pwa.mjs` when PWA applies; treat warnings as prompts to inspect, not complete proof.
- Manual protocol: keyboard-only walkthrough, screen-reader smoke, 200% zoom/320px reflow, both themes, reduced motion, high-contrast/forced-colors if supported, form error recovery, dialog focus restore, dynamic status announcements.
- Record routes/states/tools checked and limitations. If you could not test a physical device/screen reader/browser, say so explicitly.
