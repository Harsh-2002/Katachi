# Screen and state recipes

Use the app profile for exact styling; these are the behavioral/structural expectations for all screens.

## Screen modes

- **Operate** (most app screens): task completion, scanability, native expectations, predictable state. Restraint and consistency win.
- **Read** (Reader/library/document views, docs): comprehension and calm; reading surface gets the highest craft, chrome recedes.
- **Persuade / Experience** (landing/showcase): only when explicitly asked for a marketing or expressive surface; do not apply these to homelab apps by default.

## App shells and navigation

- Desktop: persistent sidebar/rail on wide screens with clear active marker; content uses a sensible max frame, not stretched edge-to-edge uncontrolled.
- Tablet: header or rail appropriate to app; no confusing duplicate navigation.
- Mobile: bottom tab bar (3–5 items) or top header + sheet; `env(safe-area-inset-bottom/top)` padding; body scroll vs fixed chrome managed deliberately with `dvh`/grid; no hidden horizontal overflow.
- Active destination shares one clear language (accent tint / pill / marker) from tokens; keyboard focus visible. Provide skip-to-content where chrome is substantial.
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
- Media/player: persistent reservations for artwork/player controls (`px`-measured fixed chrome) to prevent reflow; playback controls accessible, queue/now-playing reachable; no update reload mid-playback/download/party.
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

- Forms: labels above fields, constraints shown before error, inline errors after blur/submit, focus first invalid field; preserve values on failure; disable submit with progress text rather than silent.
- Form field font-size minimums must be real computed pixels (mostly 16px on coarse pointers to avoid iOS focus zoom), not nominal rem under a scaled root (e.g. Orva's 95% root makes `text-base` 15.2px; style.css pins 16px on coarse pointers).
- Custom menus/selects: keyboard operable, fit viewport, single-line legible items. Prefer custom accessible controls/forms; native `<select>` allowed only where the app profile documents a tested styled platform-picker exception (e.g. Buzz `.select-pill`), never unstyled. Use one picker model app-wide; don't mix native selects with custom popover/drawer pickers.
- Dialogs: native `<dialog>` or focus-managed implementation per stack/profile; explicit label/description; focus trap/restore; Escape/close; destructive confirm names the target; on mobile use full-screen sheet/bottom sheet with safe-area padding; avoid modal-first for simple inline tasks. Legacy `window.confirm` only as an app-profile exception; inline confirmation preferred for account unlink actions.
- Popovers direction-aware (don't jump off-screen); close on outside/Escape; restore focus.

## Tables, consoles and data

- Neutral hairline structure; data numbers/counts/IDs in mono + tabular numerals; status via badge token variants with text.
- Desktop table ↔ mobile card parity: every action/metadata available on mobile; wide tables scroll inside their own container, never page sideways. When a shared table stacks cells into cards below a breakpoint (Cairn `DataTable`), every metadata cell must carry the mobile label contract (`data-label`); title/actions stay unlabeled. Verify unknown/missing labels at 320–390px.
- Skeleton rows match columns/cards; empty state teaches the next action; errors keep existing rows visible and place alert above.
- Destructive/irreversible operations (delete bucket/key/function, rotate credential) explain effect, require explicit confirmation and show result; avoid “hero metric” template tiles.
- Long values truncate with accessible full value (title/copy/detail), never silently lose data.

## PWA and offline surfaces

- Offline page uses app identity, lists explicitly downloaded items (if tier supports), clear status and reconnect/retry action; no blank white page. Tier-1 embedded SPAs may use a cached shell or static fallback asset instead of a history route (Cairn hash router / rust_embed has no SPA fallback; unknown paths 404).
- Offline indicator/banner appears near affected section; read-only controls explain “Connect to change” rather than silently failing.
- Do not remove offline/privacy/error guidance at narrow widths via `display:none`; keep essential state in the main line/live region (Speak's `status-sub` gap is debt to fix).
- Update waiting: inline control in the profile's documented location (“Reload for update” in Settings/About, or sidebar footer/System card where no Settings/About route exists); auto-apply only when hidden/idle and no active work. Use one centralized `busy` predicate covering every active state rather than ad-hoc checks.
- Install guidance: non-nagging, in Settings/About; iOS share-sheet instructions where applicable; don't fake Android install prompts on unsupported browsers.
- Offline downloads show progress, verify checksum/size, store owner-scoped, allow remove/clear with confirmation; logout clears offline data.

## State matrix (minimum)

For every screen check: default, hover (fine pointer), focus-visible, active/pressed, disabled, loading/first load, loading/refresh, empty, error, offline/unavailable, unauth/expired, success confirmation, dark + light, 320/390 mobile, tablet, desktop, 200% text zoom, reduced motion.
