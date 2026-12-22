# Component inventory and behavior

Use with `house-rules.md`, `accessibility.md`, `screens.md`, `design-scales.md`,
`scenarios.md`, the stack recipe and the app profile. This is the minimum
behavior/parameter checklist for common UI components. Prefer native/shared
accessible primitives; build a custom widget only for a real product need and
only with the full keyboard/ARIA/screen-reader/mobile verification.

## 1. Component contract

For every component in an app's inventory, record:

- **Purpose and anatomy:** job, slots (label, value, hint, error, icon, actions),
  DOM semantics and heading/label structure.
- **Variants/sizes:** semantic variants from tokens (primary, secondary, ghost,
  danger; sm/md/lg or density parameters). No ad-hoc variants in one screen.
- **States:** default, hover (fine pointer only), focus-visible, active/pressed,
  selected/expanded, disabled, readonly, loading/busy, error/invalid, success
  (when meaningful), and empty where relevant. State cannot rely on color alone.
- **Content extremes:** zero/one/many items, long labels/identifiers, long
  localized text (30–50% expansion), unit/locale formats, RTL, 200% text zoom,
  320px width, slow network, offline/partial data.
- **Interaction:** pointer/touch/keyboard/screen-reader order, focus entry/exit/
  restore, ARIA pattern, shortcut conflicts and touch targets (≥44px coarse;
  WCAG 24px minimum with exceptions).
- **Responsive behavior:** compact/medium/expanded layout, overflow/scroll
  ownership, safe areas, software keyboard, sticky chrome, reduced motion.
- **Diagrams and data visuals:** SVGs/charts/diagrams must work at 320px without
  page overflow; compact diagrams use `viewBox` + fluid width, dense diagrams or
  tables use a contained horizontal scroller with focusable label, hidden
  scrollbar and visible pan hint, or restack at a mobile breakpoint. Never hide
  core diagrams at narrow widths; verify mobile and desktop widths.
- **Scroll containers and scrollbars:** any scrolling component (shell pane,
  sidebar, menu/listbox, drawer, dialog body, table/code scroller, horizontal
  strip, artifact or site panel) hides scrollbar chrome with
  `scrollbar-width: none; -ms-overflow-style: none;` and
  `::-webkit-scrollbar { display: none; width: 0; height: 0; }`. Keep touch,
  wheel, keyboard and programmatic scrolling working; never substitute
  `overflow: hidden`; contain overscroll where needed; keep scrollability
  discoverable (visible partial next item, edge affordance, hint). Native
  `<select>` popups follow the OS. Verify rendered scrollbar-width/pseudo style
  and actual scrolling in Chromium and WebKit (and Firefox where available).
  Artifacts and standalone sites add the base rule to their own CSS.
- **Acceptance evidence:** tests + rendered checks for its default and edge
  states, not just a happy-path screenshot.

Component state tokens must map to shared scales (`design-scales.md`): focus ring,
disabled vs `aria-disabled`, busy status, error text/icon, selected surfaces,
hairlines/borders, duration/easing. Never invent a new state style per instance.

## 2. Actions and navigation controls

### Button

- **Types/variants:** primary (one main action per view/section), secondary,
  ghost/quiet, danger/destructive, link-style action only when semantically an
  action (not navigation). Provide sizes sm/md/lg (≈32/40/48; touch uses ≥44px
  effective target) and icon-leading/trailing alignment from tokens.
- **States:** default/hover/fine/focus-visible/active/disabled/loading/busy.
  Loading keeps label or accessible `aria-busy` status and click guard; prefer
  `aria-disabled="true"` + guard so focus stays on the button. Disabled controls
  must still be legible and have a reason available nearby if not obvious.
- **Rules:** no nested interactive elements; destructive buttons state the exact
  verb/target (`Delete bucket`, not `OK`) and open the appropriate confirmation;
  icon-only buttons require an accessible name and should not hide ambiguous or
  destructive actions. Never use a button as a link for URL navigation.

### Link

- Use `<a href>` for navigation with meaningful link text (never “click here”);
  distinct from body text by more than color alone (underline by default or
  profile-approved persistent affordance). External links that open a new tab
  announce/indicate destination and use `rel="noopener noreferrer"`; inactive
  pages don't use fake links. Ensure visited/focus/active states remain visible.

### Icon button / toggle / segmented control

- **Icon button:** ≥44px coarse target (compact visual may use bounded hit area),
  accessible label, tooltip only as supplement, danger icon confirmation.
- **Toggle button:** `aria-pressed` or `aria-checked` according to role; label
  remains stable (don't switch label between “Mute”/“Unmute” without state
  semantics). Use for immediate mode changes, not form submission.
- **Segmented control:** 2–5 mutually exclusive options; real radio/tab-like
  semantics per context, arrow-key roving focus, selected state text/icon not
  color-only; wraps or becomes a native select/sheet on narrow screens. Don't
  use for navigation between routes.

### Menu button, dropdown and command palette

- Menus contain commands (not site navigation); trigger has `aria-haspopup`/
  `aria-expanded`, items are keyboard reachable with arrow/Home/End/Escape,
  typeahead if needed, and focus returns to trigger. Items fit the viewport,
  stay legible on one line where possible, and show shortcut hints.
- Context menus are enhancements: duplicate every action in a visible/keyboard
  path. Avoid `role="menu"` on ordinary link lists.
- **Command palette (optional power surface):** opens with a discoverable
  shortcut (often Ctrl/Cmd+K, never hijacking reserved browser/OS shortcuts),
  labelled dialog + combobox/listbox semantics, searchable actions/routes,
  recent/suggested grouping, disabled/no-results states, Escape closes and
  restores focus, results reachable by keyboard and screen reader. If shortcuts
  exist, provide a shortcut-help surface and respect WCAG 2.1.4 (single-key
  shortcuts disableable/remappable/focus-scoped).

### Tabs, breadcrumbs, pagination and steps

- **Tabs:** real `tablist`/`tab`/`tabpanel` associations, arrow/Home/End keys,
  selected state, only active panel rendered/visible; use links for URL-level
  navigation, not tabs. Scrollable tab strips must not hide the active tab or
  lose keyboard access on narrow widths.
- **Breadcrumbs/back:** show location hierarchy for deep routes, truncate middle
  segments with a full-value path, preserve parent context; mobile back follows
  platform/navigation-stack expectations.
- **Pagination / load more:** announce result range/count; preserve query/filter
  state; disable invalid prev/next honestly; loading more keeps existing items
  visible, exposes busy status, and handles end/error without duplicating rows.
  Prefer pagination for huge/random-access datasets; load-more/infinite scroll
  only with an accessible button and scroll-position strategy.
- **Stepper/wizard:** ordered steps with `aria-current="step"`, completed/current/
  upcoming/error states, back preserves entered data, leaving warns only when
  unsaved work would be lost; allow review before destructive/irreversible submit.

## 3. Forms and inputs

### Field wrapper and validation

- **Anatomy:** persistent visible label, optional/required indicator in text,
  control, hint/constraint text, validation message, optional count/help action.
  Associate label/help/error via `id`/`for`/`aria-describedby`; invalid fields
  use `aria-invalid="true"`. Group related controls with `fieldset`/`legend`.
- **Validation:** show constraints before errors; validate on blur/submit (not
  on every keystroke for unrelated fields); focus error summary or first invalid
  field; keep entered values on failure; error text says what is wrong and how
  to fix it; never use placeholder as label. ≥16px computed text on coarse
  pointers; allow paste/password managers/autofill; no fake character rules.
- **Layouts:** labels above controls by default; group related fields in one
  column or clear grid; helper text near its field; submit/actions grouped with
  primary action clear; disabled/busy submits keep focus stable with inline
  status (`house-rules.md`).

### Text input, textarea and search

- Choose `type`, `inputmode`, `enterkeyhint`, `autocomplete`, `autocapitalize`,
  `spellcheck` for the task (`one-time-code` for OTP, URLs/email/phone patterns,
  avoid `type="number"` for codes/IDs/phone). Inputs keep visible label and
  constraints; show units/prefix/suffix accessibly.
- **Textarea:** resizable vertically when allowed, min height from scale, count
  near limit if enforced, preserve newlines; no Enter-submit unless single-line
  intent is explicit.
- **Search:** `<search>`/search landmark or labelled input; clearable button with
  accessible name; debounce preserves typed value; distinguish empty vs no
  results vs loading vs error; Escape clears/closes as appropriate; result count
  announced politely; preserve query on navigation/back where appropriate.

### Select, combobox, autocomplete and multi-select

- A properly labelled native `<select>` is the default for short option sets.
  Use custom combobox/listbox only for searchable/large/multi-value needs and
  follow the full WAI-ARIA APG pattern: `role="combobox"`, `aria-expanded`,
  `aria-controls`, `aria-activedescendant`, arrow/Home/End/PageUp/Down, Enter/
  Escape/Tab rules, typeahead, loading/empty/error options and disabled options
  that remain discoverable. Verify with VoiceOver/TalkBack and keyboard.
- On mobile, prefer the native picker/sheet-size component over a cramped desktop
  dropdown; avoid mixing picker models in one app. Multi-select shows selected
  values as removable chips/tags with accessible remove buttons and a clear-all
  path; preserve selection across refresh when expected; summary text explains
  count and overflow.

### Checkbox, radio, switch and choice groups

- Use real inputs with wrapping/associated labels; hit target includes label,
  ≥24px minimum and ≥44px coarse effective area. Checkbox supports indeterminate
  only for partial group state with accessible mixed semantics; radios in a
  `fieldset`/`legend` or ARIA group with arrow-key navigation; switches only for
  immediate on/off settings (not a multi-field form submit), with state
  announced as pressed/on/off. Spacing between adjacent choices prevents
  mis-taps; disable options explain why.

### Slider, range, stepper and number input

- Slider/range needs label, current value exposed as text/accessible value,
  keyboard arrows/Home/End/Page steps, min/max/step hints; don't rely on drag
  only (WCAG 2.5.7). Provide a numeric input or fine controls for precise
  values; avoid huge ranges where a number field is better. Show units and
  error bounds; touch thumb target ≥44px.
- Steppers/quantity controls have labelled decrement/increment buttons, editable
  value or readout, bounds and disabled-at-limit states; no tiny unlabeled ±.

### Date, time and picker controls

- Prefer native `input type="date|time|datetime-local"` or platform picker where
  it fits; if custom calendar, use an accessible grid/dialog with labelled
  month/year navigation, keyboard grid movement, Home/End/Page keys, selected/
  disabled/today states not color-only, min/max constraints and clear button.
- State expected format/locale in the label or hint; respect locale/time zone;
  allow typed entry with validation; date ranges expose start/end labels and
  error rules; mobile opens native picker or accessible sheet; never hide the
  manual alternative.

### File upload, dropzone and import

- Always provide a focusable button/input; drag-and-drop is an enhancement with
  keyboard/single-pointer alternative. State accepted types/size/count limits
  before selection; show per-file name, size, status, progress, cancel/retry/
  remove actions; keep errors inline per file and overall summary; prevent
  double-upload while preserving focus.
- Validate type/extension/magic/size on the server; never trust the picker;
  show previews safely (no active HTML/SVG on app origin); revoke object URLs;
  handle cancelled picker/denied permission gracefully; large/multi-file imports
  report progress and partial failure without implying complete success.

### OTP, password and special inputs

- **OTP/verification:** allow paste of the full code, `autocomplete="one-time-
  code"`, `inputmode="numeric"`, accessible group label, auto-advance without
  breaking paste/backspace, resend cooldown announced politely and recovery
  path; one input with combined label is acceptable if simpler and accessible.
- **Password:** visible label, show/hide toggle with accessible state, allow
  paste/password managers, no fake strength meter; confirmation matches errors
  inline; optional requirements shown before typing.
- **Tags/color/rating (if used):** values exposed as text/accessible names, not
  color/shape alone; remove controls accessible; keyboard and touch equivalents
  for pickers; validate values and persist safely.

## 4. Overlays and feedback

### Dialog and alert dialog

- Prefer native `<dialog>` or shared focus-managed primitive. Explicit
  label/title and optional description, initial focus on the most useful control
  or heading, focus trapped while modal, Escape/close button, restore focus to
  the opener (or sensible fallback), scroll lock preserving position, mobile
  full-screen/bottom sheet with safe-area padding. Avoid modal-first for inline
  reversible tasks.
- Destructive/irreversible confirms name exact target/consequence, use explicit
  verb buttons and cancellation; typed confirmations enable only on exact match,
  reset on target change and keep focus; while busy avoid accidental backdrop
  dismissal but keep an explicit Escape/cancel path or bounded timeout/error
  exit with “still in progress” status — never trap keyboard users indefinitely.
  Use `alertdialog` only for urgent interruption requiring acknowledgement.

### Sheet and drawer

- Bottom sheet on phone, side drawer on desktop if the profile uses it; labelled,
  focus-managed/restored, scrollable content with sticky actions, safe-area
  padding, keyboard/escape dismissal when safe; drag handle is supplementary.
  Avoid stacking sheets/drawers without a documented need; check 320px and 200%
  zoom.

### Popover, tooltip and hover card

- Popovers: anchored to trigger, viewport-aware flip/clamp, `aria-expanded`/
  `aria-controls`, Escape/outside click closes, focus restore; don't hide
  essential content behind hover. Menus in popovers follow menu keyboard rules.
- Tooltips: reveal on hover + focus, delay ~300–500ms, Escape dismisses,
  pointer can move onto content if interactive, persist until dismissed, connect
  via `aria-describedby`; never the sole path to required info or focusable
  content; `title` is not a replacement. Hover cards (rich) must be hoverable/
  focusable/dismissible and not block adjacent content on touch.

### Toast, banner and inline alerts

- Inline feedback near the affected element is primary; errors/recovery must be
  inline/visible, never toast-only. Toasts/snackbars are supplementary, announced
  via polite live region, not auto-dismissed too fast for reading/action/undo,
  must be keyboard reachable and pause/not disappear on hover/focus where
  actionable; avoid stacking floods.
- Banners/alert strips persist for page/section-level conditions (offline,
  permission, storage, update ready) and include recovery action; urgent alerts
  use assertive `role="alert"` sparingly; severity has text/icon, not color-only;
  dismiss where appropriate and restore focus/space without CLS.
- Undo affordances are real actions, keyboard/AT accessible, remain long enough
  or have a persistent alternative; never claim success before persistence.

### Progress, loading and skeletons

- Determinate progress exposes `role="progressbar"` with label/value/min/max;
  indeterminate spinners used only when geometry is unknown; skeleton loaders
  are `aria-hidden` with `aria-busy`/status text on the region and match final
  layout geometry; refreshing preserves existing content instead of blanking.
- Show inline busy/progress for waits over ~300ms, avoid late spinner flicker;
  long operations offer cancel or background continuation and never fake
  percentages; announce completion once, not chattering live updates.

### Empty, error, offline and permission states

- Distinguish first-use empty, filter no-results, permission denied, not found,
  offline/unavailable, unauthenticated/expired, validation error and server
  failure; each has a specific plain-language title, brief cause, next action
  (primary/secondary), and retry where appropriate. Illustration optional;
  no dead ends or raw exceptions. Offline controls explain read-only limits
  rather than failing silently.

## 5. Data display and content components

### Data table

- **Structure/toolbar:** caption/accessible name, column headers with sort
  state (`aria-sort`), filters/chips with clear/reset, search, result count,
  optional column visibility/density controls, selection/bulk-action bar with
  count + clear + destructive confirmation, pagination/load-more, footer totals
  if needed; empty/loading/error/partial states stay in table context.
- **Behavior:** sort announces direction, filters preserve values and show
  active state, text truncation has focusable full-value path, numeric cells use
  tabular numerals/alignment, row actions reachable without hover and wrap on
  narrow screens; row selection checkbox has label; expandable rows have
  button/aria-expanded; keyboard path through headers/rows/actions works.
- **Responsive:** default is a real semantic table in an overflow container
  (`tabindex="0"` labelled scroll region if needed). If stacking to cards on
  mobile, render column labels in the DOM (visible/visually hidden), never only
  `content: attr(data-label)`, and test VoiceOver/TalkBack + NVDA. Wide tables
  must not cause page horizontal overflow at 320px.
- **Scale/virtualization:** define page size/virtualization threshold; preserve
  focus, selection, scroll position and findability; skeleton rows match column
  geometry; desktop row targets/actions still meet pointer/keyboard rules, touch
  rows use ≥44px effective actions. Verify large datasets and frozen/responsive
  columns don't break stacking order.

### List, cards and key-value descriptions

- Use real `<ul>/<ol>` semantics for lists; list rows with a single primary
  focusable action (card link/button) and separate actions not nested inside
  links; whole-row click must not break keyboard/selection. Hover reveals are
  enhancements; mobile exposes actions persistently.
- Cards represent a repeated object or contained tool, not page sections;
  avoid nested cards; preserve title/body/metadata hierarchy and text wrapping.
- Key-value/description lists use semantic `<dl>` where suitable; long values
  wrap or provide focusable copy/expand; don't hide critical metadata on mobile.

### Status badges, chips and avatars

- Status badge = short text + optional icon; token pairs for status colors; never
  color-only, never invented live metrics/telemetry. Chips/tags have clear
  selected/removable states; remove button accessible; overflow count/summary.
- Avatars have stable fallback initials/image alt; online/status dots need
  text/accessible label; sizes from scale; don't use avatar as the only
  actionable control without a labelled button.

### Stats/KPI blocks and dashboards

- A stat block shows label, current value, unit, timeframe/context and trend/
  comparison in text+icon (not color-only), with source/updated time when live.
  Avoid marketing “hero metric” grids and invented numbers; use tabular numerals
  and sensible precision; missing/stale/error states are explicit. Small
  sparkline/trend charts follow data-viz rules below.

### Code, markdown and rich text

- Sanitize rendered Markdown/HTML server-side with a strict allowlist; strip
  scripts/event handlers/iframes/remote tracking; safe URL schemes; external
  links rel/noopener as appropriate. Code blocks wrap or scroll inside their
  container, preserve copy button with accessible name and brief inline
  confirmation, syntax colors maintain contrast, no horizontal page overflow.
  Markdown tables/lists/toggles follow semantic HTML and focus rules.

### Charts and data visualization

- Choose the simplest accurate chart: bars for comparing categories (zero
  baseline), line for trends over time, scatter for correlation, area only for
  cumulative/part-to-whole trends, pie/donut only for a few clearly labelled
  parts (prefer bars otherwise), heatmap for matrix intensity with sequential
  ramp + legend. Don't use 3D, gradient-faked magnitude or dual axes without a
  documented reason.
- Include title/context, units, axis labels and readable ticks (no collisions at
  320px), legend/direct labels, honest baselines/truncation notes; interactive
  points have keyboard focus, descriptive accessible text and touch behavior
  (not hover-only). Provide a text summary and/or accessible data table
  alternative; never rely on color alone (patterns, shape, direct labels;
  colorblind/grayscale check).
- States: loading skeleton with chart geometry, empty, partial/error, stale
  data marker; interactive tooltip/popover accessible; animation brief and
  reduced-motion aware; disable expensive animation on large datasets.
- Performance/security: lazy-load chart libraries below fold, virtualize large
  series/heatmaps, avoid untrusted labels in HTML/tooltips, sanitize values;
  exports/CSV guard formula injection; synthetic data in demos/tests.

### Timeline, calendar and tree/list navigators

- **Timeline/activity feed:** chronological semantic list, clear timestamps/
  timezone, grouping headers, unread/new markers not color-only, stable scroll
  anchoring when live updates arrive, load-more accessible; don't bury errors.
- **Calendar/agenda:** labelled grid or list, keyboard grid navigation (arrows/
  Home/End/Page), event details accessible by focus/touch, all-day vs timed
  layout, timezone/locale, compact agenda alternative on mobile; avoid tiny
  unlabeled event dots.
- **Tree view/transfer list:** follow APG tree pattern (roles, expanded/selected
  states, arrow/Home/End, typeahead, multi-select modifiers), visible expand/
  collapse buttons, keyboard skip/alternative; use flat list/checkbox groups if
  hierarchy is shallow or mobile cramped.
- **Carousel:** avoid auto-advance; if used for non-essential media, provide
  Previous/Next labeled buttons, slide picker/status, keyboard focus, pause/stop
  for auto-play, reduced-motion instant switch, and no essential content hidden
  on inaccessible slides.

## 6. Media and conversational components

### Image, gallery and lightbox

- Reserve aspect ratio/dimensions to prevent CLS; `alt` meaningful or empty for
  decorative; responsive `srcset`/formats; eager/high-priority only for first
  visible/hero image, lazy for rest. Gallery/lightbox has accessible names,
  Previous/Next/Close labelled controls, focus trap/restore, Escape, arrow keys,
  caption/description, touch swipe with button alternative, zoom accessible.
  Never hide required data/exif/actions behind hover-only.

### Avatar, upload and crop

- Upload accepts image types/size limits, shows preview, replace/remove,
  progress/error and privacy note; crop tool keyboard-accessible with numeric
  orientation/zoom or simple bounded crop; stored asset has alt text field and
  fallback. Avoid uploading private images to third-party services without
  disclosure; validate server-side and strip metadata if privacy requires.

### Audio and video player

- Controls: play/pause, seek with keyboard and accessible value, volume/mute,
  playback speed if useful, captions/subtitles toggle, transcript where speech,
  fullscreen; labels and state exposed, targets large enough, focus order
  logical, shortcuts discoverable/disableable, no autoplay audio, pause when
  hidden/offscreen, poster/placeholder, buffering/error/retry states, no reload
  mid-playback. Respect reduced motion (avoid animated visualizer if not needed).

### Recorder, waveform and transcript

- Consent/permission rationale before microphone access; clear inaccessible/
  denied states with settings path; one dominant record/stop/cancel control with
  unmistakable recording state (timer announced at meaningful intervals, not
  ticking live region), pause/resume if supported, release media streams on
  stop/unmount/hidden, handle interruption/backgrounding.
- After capture: processing/transcribing/error states, playback, waveform/
  scrubber keyboard accessible, transcript with timestamps/copy/save/retry/
  delete confirmation; show offline limitation explicitly if transcription needs
  connection; privacy/storage policy visible; synthetic fixtures in tests.

### Chat, assistant and streaming surfaces

- Message list uses semantic log/list with sender/author labels (not only
  avatars/colors), timestamps, grouped consecutive turns, code blocks with copy,
  attachments with names/sizes/remove, citations/sources distinguishable and
  safe links; markdown sanitized. Composer is labelled, multiline autosize with
  max, Enter vs Shift+Enter documented, send disabled/busy with stable focus,
  stop/cancel available during streaming, error/retry without duplicating the
  user turn.
- Streaming updates are not noisy live-region spam: announce start/completion
  status and keep final content readable; scroll anchoring only when user is at
  bottom, with a “new messages” jump control; long history loads accessibly;
  pending approval/action states (accepted/pending/approval/result/expired/
  error) are explicit and never pretend background push is instant. Offline
  states say a connection is required unless an offline queue is designed.
- Assistant actions that mutate data require the same confirm/preview/permission
  rules as manual actions; render tool/action results honestly with errors;
  protect private data in prompts/logs and avoid auto-executing untrusted output.

## 7. Layout primitives and responsive patterns

- **Page/section header:** title, optional description/eyebrow, primary/secondary
  actions (wrap on mobile, don't hide behind hover), breadcrumb/back where deep;
  heading hierarchy preserved, actions remain reachable at 320px/200% zoom.
- **Stack/cluster/grid:** use token gaps and wrap rules; aligned baselines and
  consistent density; avoid fixed widths that overflow; `min-width: 0` on text
  flex children.
- **Split view/resizable panes:** desktop list-detail/split with keyboard/pointer
  separator (aria-valuenow/min/max, arrow keys, reset), min widths, collapse to
  list→detail navigation on compact screens, remember state only if app owns
  it and it's safe; no focus lost when panes resize/collapse.
- **Sticky chrome and scroll regions:** one owner for scrolling; scroll-padding
  for anchor/focus; focus never wholly obscured by sticky headers/footers;
  sticky toolbars don't cover dialogs/sheets; tables/code own horizontal overflow.
- **Overlay vs page:** modal for short focused reversible tasks with clear
  cancel; page/route for deep, shareable, multi-step or data-heavy content;
  sheet on mobile for pickers/filters that are too large for popovers.

## 8. Component acceptance checklist

- Inventory and chosen variants/sizes/states recorded in `DESIGN.md`/profile.
- Tokens cover every state (hover/focus/selected/disabled/error/busy) in light
  and dark; contrast and forced-colors/reduced-transparency checked.
- Keyboard-only path complete: logical order, visible focus, Escape/close,
  arrow/Home/End where the pattern requires, focus restoration after overlays/
  route/async updates; no traps or hidden focus under sticky chrome.
- Screen-reader semantics verified or documented as untested: names/roles/states/
  descriptions, live announcements once, table/grid labels, custom widget APG.
- Touch/pointer: ≥44px coarse targets (24px WCAG floor with exceptions), hover
  is enhancement only, drag has non-drag alternative, safe areas/software
  keyboard respected.
- Responsive/content extremes: 320/390/768/1024/1440 widths, 200% zoom, long
  labels/identifiers, RTL/localization, empty/one/many/loading/error/offline/
  partial/unauth states, reduced motion.
- Security/privacy: sanitize untrusted content, no secrets/private data in DOM/
  storage/logs/cache, safe links/uploads/CSV/exports, permissions explained.
- Tests and evidence recorded; limitations reported honestly.
