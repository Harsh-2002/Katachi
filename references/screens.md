# Screen and state recipes

Use with `craft.md` (design thesis/craft floor), `ux.md` (flows/IA/copy), `accessibility.md`, `platforms.md` and `browsers.md`. Use `scenarios.md` for scenario-specific parameters, `components.md` for component behavior/variants/states, `design-scales.md` for token scales/density and `pwa-mobile-native.md` for app-like mobile PWA shells/navigation/sheets/desktop adaptation. Use the app profile for exact styling; these are the behavioral/structural expectations for all screens.

## Screen modes

- **Operate** (most app screens): task completion, scanability, native expectations, predictable state. Restraint and consistency win.
- **Read** (Reader/library/document views, docs): comprehension and calm; reading surface gets the highest craft, chrome recedes.
- **Persuade / Experience** (landing/showcase): only when explicitly asked for a marketing or expressive surface; do not apply these to homelab apps by default.

## App shells and navigation

- Desktop: persistent sidebar/rail on wide screens with clear active marker; content uses a sensible max frame, not stretched edge-to-edge uncontrolled.
- Tablet: header or rail appropriate to app; no confusing duplicate navigation.
- Mobile: bottom tab bar (3–5 items) or top header + sheet; `env(safe-area-inset-bottom/top)` padding; body scroll vs fixed chrome managed deliberately with `dvh`/grid; no hidden horizontal overflow.
- Active destination shares one clear language (accent tint / pill / marker) from tokens and `aria-current="page"`; keyboard focus visible and never wholly hidden under sticky chrome. Provide skip-to-content where chrome is substantial.
- App-like scroll regions (shell panes, sidebars, menus/listboxes, drawers, reader and code/table scrollers, artifact/site panels) hide scrollbar chrome with `scrollbar-width: none; -ms-overflow-style: none;` and `::-webkit-scrollbar { display: none; width: 0; height: 0; }` while keeping touch/wheel/keyboard scrolling intact; never disguise clipping with `overflow: hidden`.
- Preserve loaded content and scroll position during data refresh; avoid layout shifts when async controls resolve.

## Auth and setup

- Calm single-purpose screen, product wordmark/identity from tokens, concise value line.
- Local break-glass login and OIDC option (e.g. “Sign in with Pocket ID”) clearly separated; inline errors (wrong credentials, unlinked OIDC, setup token); no toast-only errors.
- Setup/first-run: token field, owner credentials, progress/error inline; no ability to create a second owner when one exists.
- Never expose secret/token values in the UI after entry; safe autocomplete attributes; rate-limit feedback says retry shortly.
- Password fields provide show/hide with accessible label; no fake strength theater.

## Library, lists and cards

- Responsive shell: cover/grid or list on mobile, denser rows/grid on desktop; filter/sort/search controls stay reachable.
- Loading uses layout-matched skeletons; refreshing keeps existing items visible; empty state says what this place is and how to add/find the first item; error state says what failed and how to retry.
- Every card/list row has a real focusable action target; whole-row click must not break keyboard or nested controls.
- Actions on a row are reachable on touch; don't hide essential actions behind hover-only reveals.
- Selection/bulk actions have a persistent bar, count, clear, and confirmation for destructive work.

## Detail, reader, editor, player, recorder

- Lazy media must reserve geometry before bytes arrive: use real intrinsic dimensions from metadata (never infer dimensions client-side), eager/high-priority only for first visible item, lazy/async for the rest; network-only media/listing endpoints must show inline error copy.
- Per-page-type chrome contracts (e.g. posts omit mobile bar while non-post/search/404 include it) belong in static checks/CI as well as visual QA.
- Sticky/floating bars use one directional scroll predicate with thresholds, focus-visible guards inside the bar, tuck-while-typing in inputs, and reduced-motion off switch; verify 320px fit and keyboard simultaneously.
- Reading/editor surfaces: readable measure, page/scroll cues, progress saved durably, explicit font/theme controls where app supports; text selection and annotations accessible by keyboard/touch.
- Media/player: reserve intrinsic/aspect-ratio geometry for artwork/media so playback doesn't reflow; text-bearing control bars should use `min-height`/wrap or grow rather than fixed px boxes so 200% zoom, large text and long localization labels aren't clipped. Playback controls accessible, queue/now-playing reachable; no update reload mid-playback/download/party.
- Recorder/voice (Speak): one dominant record action, unmistakable recording/transcribing/error states, offline message says transcription requires connection, transcript copy/save/retry inline; large touch targets and safe areas.
- Ask Lab / async assistant surfaces: make request state legible (accepted/pending/approval-needed/result/unreachable/expired/failed) without pretending background push is instant or inventing progress percentages; the full reply may live in the Assistant chat while push is truncated plain text; result rendering sanitized, retry uses same request id; offline state says a connection is needed unless a new offline queue design exists.
- Provider-native surfaces (Home Assistant, Immich): preserve native cards/theme/configuration; Katachi token/layout rules do not restyle them.

## Settings and account

- Group by user-facing task, not by internal subsystem. Short labels/summaries; disclosure for advanced details when appropriate.
- Theme/appearance: system/light/dark (plus app palettes) immediately previews and persists; no flash; labels show active choice.
- Write-only/auth-gated panels: never display a saved secret; show explicit set/not-set/replace/clear states, env-managed read-only banners with Save hidden, permission-gated sections hidden on 401/403/404 (not misleading retry), inline status/errors with focus. SSO/OIDC login is a full-page redirect, not XHR; callback errors use static allowlisted copy, and a failed SSO status probe hides SSO without blocking local fallback.
- Destructive zone is isolated with exact consequence copy and confirmation. Never mix destructive controls casually among neutral settings.
- Storage/backup/auth statuses show real state (enabled/configured/storage up/down) and recovery action; errors inline in the relevant section.

## Forms and dialogs

- Forms: labels above fields, constraints shown before error, inline errors after blur/submit, focus first invalid field; preserve values on failure; keep focus stable while busy — prefer `aria-disabled="true"` + JS guard + inline status/`aria-busy`; if using native `disabled`, move focus intentionally to announced status and restore/recover on failure. Preserve prior entries in multi-step flows and keep help locations consistent.
- Mobile form keyboards: choose `inputmode`/`type`/`enterkeyhint`/`autocapitalize`/`autocomplete` appropriately (`one-time-code` for OTP; avoid `type=number` for codes/IDs/phone; allow paste/password managers/passkeys).
- Form field font-size minimums must be real computed pixels (mostly 16px on coarse pointers to avoid iOS focus zoom), not nominal rem under a scaled root (e.g. Orva's 95% root makes `text-base` 15.2px; style.css pins 16px on coarse pointers).
- Custom menus/selects: native HTML `<select>` with a real label is the accessible/mobile default; use it unless there is a product requirement for a custom control. Custom combobox/listbox/popover controls need the full WAI-ARIA APG pattern, keyboard/typeahead/focus management, and screen-reader + mobile verification (APG is informative, not a UI kit; don't apply `menu` roles to site navigation). Avoid native `<select>` only where the profile documents a tested styled platform-picker exception (e.g. Buzz `.select-pill`); never mix competing custom picker models casually, and prefer platform-native pickers on mobile.
- Dialogs: native `<dialog>` or focus-managed implementation per stack/profile; explicit label/description; focus trap/restore; Escape/close; destructive confirm names the target; on mobile use full-screen sheet/bottom sheet with safe-area padding; avoid modal-first for simple inline tasks. Busy confirmations may ignore accidental backdrop clicks but must keep an explicit Escape/cancel path or bounded timeout/error exit and explain “still in progress” — no unbounded keyboard trap. Legacy `window.confirm` only as an app-profile exception; inline confirmation preferred for account unlink actions.
- Popovers direction-aware (don't jump off-screen); close on outside/Escape; restore focus.

## Tables, consoles and data

- Neutral hairline structure; data numbers/counts/IDs in mono + tabular numerals; status via badge token variants with text.
- Diagrams/charts: keep the core visual visible at 320px—compact SVGs scale with viewBox + fluid width, dense maps/tables pan inside a contained horizontal scroller with a focusable label, hidden scrollbar and visible hint, and wide layouts restack at a mobile breakpoint. Never hide the diagram on mobile (`display:none`) or let fixed desktop widths overflow the page.
- Desktop table ↔ mobile card parity: every action/metadata available on mobile; wide tables scroll inside their own container, never page sideways. When stacking cells into cards below a breakpoint (e.g. Cairn `DataTable`), labels must exist in the DOM (visible/visually hidden spans or accessible names) — CSS `content: attr(data-label)` is a visual cue, not a guaranteed accessible name; test VoiceOver/TalkBack and desktop NVDA. Prefer keeping the real table scrollable if stacking weakens semantics.
- Skeleton rows match columns/cards; empty state teaches the next action; errors keep existing rows visible and place alert above.
- Destructive/irreversible operations (delete bucket/key/function, rotate credential) explain effect, require explicit confirmation and show result; avoid “hero metric” template tiles.
- Long values truncate with a visible/focusable full-value path (copy/detail/expand with accessible name); `title` is optional supplementary hover text only and is not a reliable sole path for keyboard/touch/screen-reader users.

## PWA and offline surfaces

- Offline page uses app identity, lists explicitly downloaded items (if tier supports), clear status and reconnect/retry action; no blank white page. Tier-1 embedded SPAs may use a cached shell or static fallback asset instead of a history route (Cairn hash router / rust_embed has no SPA fallback; unknown paths 404).
- Offline indicator/banner appears near affected section; read-only controls explain “Connect to change” rather than silently failing.
- Do not remove offline/privacy/error guidance at narrow widths via `display:none`; keep essential state in the main line/live region (Speak's `status-sub` gap is debt to fix).
- Update waiting: inline control in the profile's documented location (“Reload for update” in Settings/About, or sidebar footer/System card where no Settings/About route exists); auto-apply only when hidden/idle and no active work. Use one centralized `busy` predicate covering every active state rather than ad-hoc checks.
- Install guidance: non-nagging, in Settings/About; iOS share-sheet instructions where applicable; don't fake Android install prompts on unsupported browsers.
- Offline downloads show progress, verify checksum/size, store owner-scoped, allow remove/clear with confirmation; logout clears offline data.

## State matrix (minimum)

For every screen check: default, hover (fine pointer), focus-visible, active/pressed, disabled/read-only, loading/first load, loading/refresh, partial/stale, empty/no-results, error, offline/unavailable, unauth/expired, permission/conflict, success confirmation, dark + light, 320/390 mobile, tablet, desktop, 200% text zoom, reduced motion.
