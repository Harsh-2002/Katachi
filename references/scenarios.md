# Scenario design parameters

Use with `craft.md`, `ux.md`, `screens.md`, `components.md`, `design-scales.md`,
`platforms.md`, `pwa.md`, `testing.md` and the app profile. A **scenario** is
the real context a person uses the interface in — the job, frequency, device,
network, data sensitivity and failure cost — not just a page template. Choose
one primary scenario plus any modifiers, then record the chosen parameters in
`DESIGN.md`/the profile before building UI.

## 1. Parameter model

Every project/profile/screen group should answer these parameters. Defaults are
starting points to adapt, not a mandate to erase an app's identity.

| Parameter | Options / values | Drives |
| --- | --- | --- |
| Primary mode | Operate, Read, Create, Communicate, Experience, Persuade | Chrome weight, density, hierarchy, motion |
| Job and frequency | Daily/hourly expert flow; occasional task; one-time onboarding; passive reading | Shortcuts, defaults, persistence, guidance level |
| Urgency / failure cost | Low, routine, high stakes / irreversible, safety-critical | Confirmation weight, undo, autosave, status visibility, offline rules |
| Reversibility | Reversible with undo, confirmable, irreversible/destructive | Undo vs dialog/typed confirm, draft persistence |
| Device/input posture | One-hand phone, tablet touch, desktop pointer/keyboard, hybrid laptop, keyboard-first/screen-reader, native wrapper | Shell/navigation, target size, density, shortcuts, layout |
| Shell/navigation | Tabs/bottom nav, rail/sidebar, top bar, split view, single task flow, embedded/no chrome | Adaptive layout, focus order, URL/deep-link behavior |
| Density | Compact, default, comfortable (user-switchable only if justified) | Spacing/row heights/type roles, information per viewport |
| Scales/visual tone | App profile tokens + chosen type ratio/measure/radius/elevation/motion (`design-scales.md`) | Typography, spacing, component sizing, motion |
| Component set | Forms, data table, charts, media, chat, editor, settings/security, etc. (`components.md`) | Inventory, state coverage, testing |
| State coverage | Empty, loading/first, refresh, partial/stale, error, offline, unauth/expired, permission, conflict, success, destructive, read-only | Screens/state matrices, copy, recovery paths |
| Offline / data durability | Online-only, Tier-1 shell PWA or none, Tier-2 owner-scoped offline (explicit policy) | Cache strategy, sync/conflict UX, logout cleanup |
| Network/latency expectation | Fast/local, typical, slow/unreliable; real-time/streaming | Skeletons, optimistic UI, cancellation, retries, budgets |
| Performance budget context | Mobile/low-end primary vs desktop; data volume; media weight | LCP/INP/CLS targets, lazy loading, virtualization |
| Security/privacy sensitivity | Public content, personal data, household data, secrets/auth, privileged actions | Auth/session, CSP/sanitization, confirmation, storage, logs |
| Accessibility/AT focus | Screen reader/keyboard primary, large text/zoom, switch/voice, high contrast, cognitive load | Semantics, focus/announcements, target sizes, motion, error prevention |
| Content/localization | Short UI labels, long-form editorial, multilingual/RTL, text expansion, locale formats | Measure, wrapping, font coverage, layout tests |
| Collaborators/concurrency | Single user, household/shared, multi-user, background jobs/approvals | Presence, conflicts, ownership, roles, notifications |
| Verification matrix | Routes/states × widths/themes/zoom/input/AT/browser/performance/security | Test plan and evidence (`testing.md`) |

## 2. Archetype selection matrix

| Scenario | Primary mode | Typical shell | Density | Offline/PWA default | Component focus |
| --- | --- | --- | --- | --- | --- |
| Operator console / admin / monitoring | Operate | Rail/sidebar + top bar; split view for list-detail | Compact/default | Tier 1 shell; live data needs connection | Navigation, tables, filters, bulk actions, status badges, settings, detail panes |
| Reading / library / archive | Read | Focused reading surface; library grid/list → reader | Comfortable/default | Tier 1 or Tier 2 if offline library explicitly designed | Library/list, reader/editor chrome, typography, search, progress, annotations |
| Create / editor / compose | Create (Operate under the hood) | Minimal chrome around canvas/editor; side panels for tools | Default/comfortable | Tier 1 shell; autosave/draft needs durability | Editor/canvas, toolbars, autosave/unsaved state, dialogs, previews |
| Communicate / chat / assistant | Communicate | Conversation list + thread/composer; mobile single thread | Default/comfortable | Tier 1 shell; offline queue only if designed | Message list, composer, streaming/stop/retry, attachments, approvals, citations |
| Media player / recorder | Operate/Experience | Persistent player bar + queue/library; recorder surface | Default/comfortable | Tier 1 shell; media caching policy explicit | Playback controls, queue, waveform/recorder, permissions, transcripts |
| Settings / account / security | Operate | Grouped task sections, not backend silos | Default | Tier 1 shell or none | Forms, write-only secrets, SSO, destructive zones, dialogs, status rows |
| Auth / onboarding / setup | Operate/Persuade (brief) | Calm single-purpose screen; minimal chrome | Comfortable | Shell optional; offline not required | Forms, errors, OTP/password, permission/consent, progress |
| Transaction / import / wizard | Operate | Multi-step flow with progress; review before commit | Default | Connection required; drafts if long | Stepper, forms, file upload/dropzone, progress/cancel, review, confirmation |
| Analytics / dashboard / data-viz | Read/Operate | Header + filter bar + grid of focused charts/tables | Compact/default | Tier 1 shell only if useful; no private cache | Charts, data tables, filters, stats/KPI context, exports, empty/error/partial |
| Marketing / landing / portfolio | Persuade/Experience | Full-width editorial sections; lightweight nav | Comfortable (bounded text) | Usually none/Tier 1 shell if product install supported | Typography, media, links/buttons, forms, reduced motion, performance/SEO |
| Offline / field capture | Operate | Task-focused shell; clear sync/connection state | Comfortable/default | Tier 2 explicit owner-scoped offline data | Forms, capture/media, queue/sync/conflict, local storage controls |
| Embedded / native / hybrid | Operate/Read per host | Host shell/wrapper or native navigation; often no global chrome | Host-appropriate | Follow host constraints; no hidden background assumptions | Platform controls, insets/keyboard, bridge/lifecycle events, accessibility tree |

## 3. Detailed parameters by scenario

### 3.1 Operator console / admin / monitoring

- **Context:** frequent expert use, moderate-to-high data volume, desktop and
  often phone check-ins; calm precision beats decoration.
- **Shell/scales:** persistent rail/sidebar on expanded widths, bottom nav or
  sheet nav on phone; list-detail/split view where it reduces navigation;
  default density (compact only for dense data tables with pointer/keyboard
  support); tabular numerals for IDs/measurements; hairline structure.
- **Components:** status badges/rows, filter/search bars, data tables with
  bulk actions and result counts, detail panels, forms/settings, dialogs for
  destructive operations, optional command palette/shortcuts, charts with tables.
- **States:** loading/refresh preserving rows, empty creation prompt, no-results
  vs error, partial/stale data honesty, offline read-only/unavailable, auth/
  permission gates, destructive confirmation with target identity, job/progress
  states with retry/cancel.
- **Offline/PWA:** Tier 1 shell fallback if the app can be installable; live
  operational data is not cached unless an explicit owner-scoped Tier 2 design
  exists. Clearly distinguish cached shell from live data.
- **Performance/security:** avoid CLS from toolbars/notifications; paginate or
  virtualize long datasets while preserving focus/selection; sanitize rendered
  HTML, strong CSP/cookies, no secrets in client state/logs, role-aware actions.
- **Accessibility/verification:** keyboard table/navigation/forms, visible focus
  above sticky bars, screen-reader row/action names, 320px/200% zoom, both
  themes, destructive and error-state tests, browser checks.

### 3.2 Reading / library / archive

- **Context:** long-form attention, comfort and continuity; users return to
  progress/annotations and may want offline access.
- **Shell/scales:** chrome recedes in reading view; line length ~65–70ch,
  comfortable type/leading, clear chapter/page hierarchy; library grid/list
  with cover/image geometry reserved; one clear progress/annotation affordance.
- **Components:** library/list/cards, search/filter/sort, reader surface,
  TOC/outline, bookmark/progress, annotation/highlight/note flows, settings for
  typography/theme, offline download/remove if Tier 2.
- **States:** skeleton matching covers/rows, refreshing keeps library visible,
  empty library teaches import/add, unread/finished filters, corrupted/missing
  asset fallback, offline available/unavailable copy, annotation save failure
  with retry, progress persistence.
- **Offline/PWA:** Tier 1 shell or Tier 2 explicit downloads; owner-scoped
  IndexedDB/cache, logout/account removal clears, checksum/size/remove controls.
- **Performance/security:** typography/fonts local, lazy covers with dimensions,
  no page overflow in long words/code; sanitize EPUB/HTML/Markdown for reading
  view; never cache private documents in SW Cache Storage.
- **Accessibility/verification:** reading order/heading navigation, keyboard
  annotations/TOC, focus restoration, 320px/200% zoom, both themes, reduced
  motion, offline restart/delete tests.

### 3.3 Create / editor / compose

- **Context:** sustained input where losing work is harmful; user needs focus on
  the canvas/document, with tools available without clutter.
- **Shell/scales:** centered readable work surface; toolbar/palette near work;
  side panels collapsible on narrower screens; comfortable density for long
  sessions; predictable formatting/monospace tokens.
- **Components:** editor/canvas, formatting/markdown toolbar or shortcuts, block
  inserter/drag alternative, preview, autosave/save status, undo/redo, unsaved
  changes guard, dialogs, file/image upload, publish/export/share.
- **States:** saving/saved/error/offline draft, dirty/unsaved guard on route/
  unload, validation errors inline, upload progress/cancel, preview/loading,
  publish/replace confirmation, collaboration conflicts if shared.
- **Offline/PWA:** drafts persisted locally with explicit scope/cleanup; Tier 1
  shell only if useful; never imply server save before confirmed—show sync state.
- **Performance/security:** avoid re-render/layout thrash on keystrokes; throttle/
  debounce saves and preserve cursor/selection; sanitize preview/rendered HTML;
  escape export/download filenames; prevent secret/private data leaks.
- **Accessibility/verification:** full keyboard editing/formatting, visible
  focus, screen-reader labels for custom toolbars/editors, drag alternatives,
  unsaved-guard and error recovery, 200% zoom, long document/undo tests.

### 3.4 Communicate / chat / assistant

- **Context:** turn-taking, streaming/async responses, trust and safety,
  sometimes shared/household contexts; mobile single-thread use common.
- **Shell/scales:** conversation list + thread on expanded screens; one thread
  on phone with clear back; composer anchored above safe area/keyboard; readable
  message measure; default/comfortable density.
- **Components:** message list/log semantics, sender/time labels, composer,
  streaming stop/retry, attachments, code blocks, citations/sources, approvals/
  tool actions, background push status, error/offline banners.
- **States:** connecting/reconnecting, streaming/typing/processing, stopped/
  cancelled, retry/regenerate, approval-needed/pending/result/expired/failed,
  attachment upload/error, offline send limitation, empty conversation guidance,
  permission-denied tool action.
- **Offline/PWA:** mostly online; show connection requirement honestly; only
  design queued sends/drafts with explicit sync/conflict rules; never cache
  private conversations in Cache Storage.
- **Performance/security:** avoid live-region chatter while streaming; manage
  long histories/scroll anchoring; sanitize rendered markdown/HTML/code; treat
  model/tool output as untrusted; prevent prompt/private data leakage; approvals
  for destructive/side-effecting actions.
- **Accessibility/verification:** keyboard composer/stop/retry, screen-reader
  announcement of start/completion not every token, long-content scroll/focus,
  mobile keyboard/safe area, 320px/200% zoom, error/offline states.

### 3.5 Media player / recorder

- **Context:** passive listening/viewing or active capture; playback must not be
  interrupted by updates; permissions and privacy matter for recording.
- **Shell/scales:** persistent player bar/queue/navigation where appropriate;
  reserve artwork/media dimensions to prevent reflow; control bars wrap/grow
  rather than clip under large text; comfortable touch targets.
- **Components:** player controls (play/pause/seek/volume/speed/captions),
  queue/now-playing, library/grid, waveform/scrubber, recorder with permission/
  timer/stop, transcript/notes, offline download/remove.
- **States:** loading/buffering/error/retry, playback ended/paused/seek error,
  permission not requested/denied/unavailable, recording/paused/processing/
  transcription failed, offline download progress/space/error, update waiting
  while busy.
- **Offline/PWA:** Tier 1 shell; media caching only with explicit storage/owner
  policy and size/cleanup controls; never mid-playback service-worker reload.
- **Performance/security:** lazy/poster/preload metadata, release audio/video/
  mic resources on stop/hidden/unmount, no autoplay, sanitize metadata/file
  names, object URL revocation, wake lock only for active user work.
- **Accessibility/verification:** keyboard player/recorder, captions/transcripts,
  target sizes, screen-reader state announcements, reduced motion, 320px fit,
  interruption/background/lifecycle behavior on mobile.

### 3.6 Settings / account / security

- **Context:** infrequent, trust-sensitive tasks; mistakes can disconnect
  accounts or delete data; secrets must never be echoed.
- **Shell/scales:** one settings page/route or grouped task sections with short
  labels/summaries; default density; clear current state and action per section;
  separate destructive zone.
- **Components:** grouped forms/toggles/selects, password/secret inputs,
  write-only secret states, SSO/OIDC controls, session/API key management,
  storage/backup status, destructive confirmations, typed confirm gates, inline
  alerts, audit/status rows.
- **States:** loading/current status, saving/testing/busy with focus stable,
  success inline, field/server errors, permission 401/403/404 differences,
  secret set/not-set/replace/clear, env-managed read-only, revision conflict,
  OIDC callback error allowlist fallback, destructive confirmed/error/complete.
- **Offline/PWA:** generally online-only; if shell cached, sensitive settings
  must require fresh auth/network and never be cached; logout clears offline
  stores.
- **Performance/security:** HTTPS/CSP/headers, CSRF/origin checks, secure cookies,
  no secrets in DOM/logs/storage, full-page redirect for OIDC, server-side
  authorization on every action, rate-limit feedback.
- **Accessibility/verification:** labelled forms, error focus, busy focus
  stability, dialog focus trap/restore, keyboard/screen-reader for secret
  states, destructive-flow tests, both themes, 320px/200% zoom, header checks.

### 3.7 Auth / onboarding / setup

- **Context:** first-run or returning access; user may be on mobile, keyboard,
  password manager/OTP; cognitive load and recovery matter.
- **Shell/scales:** calm single-purpose column (max ~400–520px), clear product
  identity/value line, comfortable spacing, no nested cards or marketing noise.
- **Components:** local login form, OIDC button (only if configured), show/hide
  password, OTP/recovery, setup token/owner creation, permission requests with
  rationale, progress steps, inline errors/alerts.
- **States:** checking session, submitting/busy, invalid credentials/unlinked
  SSO/setup token/expired session/rate-limited, SSO probe failure falls back to
  local login, setup already complete, autocomplete/password-manager friendly.
- **Offline/PWA:** requires connection for auth; cached shell may show login but
  must not fake success or cache private pages; no secrets in local storage.
- **Performance/security:** secure cookies/CSRF/origin checks, no user enumeration,
  rate limiting/feedback, passkey/password-manager support, WCAG 3.3.8 accessible
  authentication (no cognitive-test-only steps), allowlist callback copy.
- **Accessibility/verification:** persistent labels, error summary/focus,
  keyboard-only login/OTP, screen-reader announcements, 200% zoom/320px, both
  themes, focus visibility, no paste blocking.

### 3.8 Transaction / import / wizard

- **Context:** multi-step or bulk action with a clear outcome; partial failure
  and re-entry cost; destructive/irreversible commit risk.
- **Shell/scales:** single-column or bounded form width; progress/stepper
  context; review/summary before commit; default density with comfortable touch
  targets.
- **Components:** stepper, forms/choice groups, file upload/dropzone, validation
  summary, progress/cancel, review table/list, explicit confirmation/typed gate,
  result/error recovery.
- **States:** in-progress/step validation, upload progress/cancel/retry, partial
  failure with per-item errors, connection loss/draft retention, review edits
  preserve values, submitting stable focus, success with next action, irreversible
  consequence clearly stated.
- **Offline/PWA:** connection generally required; preserve draft/values on
  failure; don't claim completion before server acknowledgement; offline queue
  only with explicit conflict/idempotency design.
- **Performance/security:** server-side validation/uploads, type/magic/size
  checks, sanitize filenames/previews, CSRF/origin, idempotency/double-submit
  guard, CSV/export formula injection guard.
- **Accessibility/verification:** keyboard step completion/back, error summary,
  upload alternative + progress announcements, confirmation focus management,
  320px/zoom, mobile keyboard/input modes, long-value paths.

### 3.9 Analytics / dashboard / data-viz

- **Context:** scanning trends/outliers and drilling in; wrong or misleading
  visuals erode trust; data may update live.
- **Shell/scales:** header + global filter/time-range bar; responsive grid of
  focused cards/charts; compact/default density; tabular numerals; bounded text
  measures; chart palette tokens from `design-scales.md`.
- **Components:** charts (bar/line/area/scatter/heatmap per data shape), stat
  blocks with context/timeframe, data tables, filters/search, refresh/stale
  indicator, export, legend/tooltip/table toggle.
- **States:** loading skeleton geometry, empty/no-data, partial/error per card
  not whole page crash, stale/last-updated, filter no-results, permission
  restrictions, export failure; never invent live metrics.
- **Offline/PWA:** usually online; avoid caching snapshot as fresh without
  timestamp; no private analytics in shared/cache storage.
- **Performance/security:** lazy-load chart libraries, virtualize/aggregate huge
  datasets, avoid heavy animation, sanitize labels/links, CSV formula guard,
  numeric precision/units clear, honest axis baselines/truncation.
- **Accessibility/verification:** accessible chart names/summaries/data table,
  keyboard/touch tooltips, colorblind/grayscale check, 320px chart labels,
  filters/tables keyboard, both themes, reduced motion, screenshot review.

### 3.10 Marketing / landing / portfolio

- **Context:** first impression and comprehension for cold visitors; often
  public, content-heavy, SEO/performance-sensitive; expressive surface allowed
  only when explicitly requested.
- **Shell/scales:** full-width editorial sections with bounded text measures,
  clear hierarchy/CTA, local display/body fonts, consistent spacing scale,
  responsive art direction, optional light/dark; no automatic app-dashboard
  chrome or hero-metric spam.
- **Components:** navigation/links, hero/editorial sections, media/images with
  alt/aspect ratios, CTAs, feature/proof blocks, forms/newsletter, footer/legal,
  optional demo screenshots/gallery.
- **States:** static content still needs mobile menu, link/focus states, form
  validation/success/error, image fallback/loading, 404/offline if PWA.
- **Offline/PWA:** often none; if product/PWA install supported, use Tier 1 shell
  without caching private responses.
- **Performance/security:** LCP image/font optimization, CLS from media/ads,
  third-party script restraint, CSP/headers, SEO metadata/semantic headings,
  reduced motion for entrance effects, no fake claims/testimonials.
- **Accessibility/verification:** keyboard menu/forms, contrast, focus visibility,
  200% zoom/reflow, reduced motion, mobile/desktop screenshots, Lighthouse/perf,
  headings/landmarks, external links rel/security.

### 3.11 Offline / field capture

- **Context:** unreliable or no network, often mobile/touch, capture must not
  lose data; sync conflicts are real user harm.
- **Shell/scales:** task-focused mobile shell, large touch targets, comfortable
  density, visible connection/sync state near affected data, safe-area/keyboard
  handling.
- **Components:** offline-aware forms, camera/mic/file capture with permission
  rationale, local drafts/queue, sync progress/conflict resolution/retry, explicit
  download/remove/storage management, connection banner.
- **States:** offline/read-only vs queued write, pending/syncing/synced/conflict/
  failed, storage full/quota, permission denied, interrupted capture, logout
  cleanup; never imply persisted success before local durable write/server sync.
- **Offline/PWA:** explicit Tier 2 design (`offline-pwa.md`): owner-scoped
  IndexedDB/Cache, versioned schema/migrations, explicit verified downloads,
  outbox/idempotency/conflict policy, cleanup on logout/account change, cache
  only public static shell assets otherwise; syncing/sync states honest.
- **Performance/security:** media/upload compression/streaming, background-safe
  save, no secrets/private data in shared cache, validate/sanitize on sync,
  server authoritative checks, avoid sync storm/battery drain.
- **Accessibility/verification:** touch targets, keyboard/AT alternatives for
  capture/drag, sync/anonymity announcements, network-loss/restore simulated
  tests, storage quota/cleanup, rotation/backgrounding.

### 3.12 Embedded / native / hybrid

- **Context:** UI lives inside a Go/Rust binary, WebView, Electron/Tauri host or
  native app; host lifecycle/navigation/accessibility expectations dominate.
- **Shell/scales:** respect host insets/chrome/typography scale where appropriate;
  keep horizontal/vertical scroll ownership unambiguous; avoid fake platform
  chrome in web content; embedded SPA must handle missing history fallback.
- **Components:** host-compatible navigation/controls, bridge/API error states,
  permission dialogs, native share/file pickers when available, offline shell
  only if host supports SW/host cache; native SwiftUI/Compose/Windows controls
  per `native-platforms.md`.
- **States:** host bridge unavailable/rejected, permission denied, app background/
  resume, deep link/intent errors, offline/asset-missing, host font scaling.
- **Offline/PWA:** don't assume browser APIs exist (SW, install prompt, storage
  quota, file pickers); feature-detect and document limits; embedded static apps
  can use host storage or a shell fallback with explicit update path.
- **Performance/security:** bridge message validation/origin allowlist, no
  arbitrary external fetch from native context, CSP/headers if webview; memory/
  lifecycle cleanup; bundle/assets embedded and cached safely.
- **Accessibility/verification:** platform accessibility tree/labels, keyboard/
  focus/Dynamic Type/font scale, insets/rotation, real device/harness tests where
  possible; report emulation limits.

## 4. Scenario modifiers (apply on top)

- **Destructive/high stakes:** exact target confirmation, typed gate only when
  justified, isolated destructive zone, undo where reversible, audit/result copy.
- **Mobile-native PWA + desktop:** use app-style phone shell (top bar/bottom
  tabs/sheets/safe areas/back) that adapts to desktop rail/sidebar/split view,
  hover/pointer/keyboard and centered dialogs; include install/launch/update/
  offline UX without faking native chrome or stretching phone chrome on desktop
  (`pwa-mobile-native.md`).
- **Secrets/auth/security:** write-only secret states, fresh auth, safe fallback,
  HttpOnly/Secure/SameSite session cookies (never tokens in localStorage/
  IndexedDB), CSRF/CORS, CSP/headers, no secrets in UI/storage/logs/caches/
  screenshots (`security-hardening.md`).
- **Live/real-time/streaming:** connection/stream status, stop/cancel, quiet live
  announcements, scroll anchoring only at bottom, stale/partial indicators.
- **Large data/long lists:** pagination/virtualization with focus/selection/find
  preserved, accessible load-more, scroll-container overflow, matching skeletons.
- **Collaboration/multi-user:** presence/ownership/roles, conflict/edit status,
  attribution, safe notifications, permission boundaries; never overwrite silently.
- **Low connectivity/offline:** honest read-only/write limits, local drafts/
  queues with conflict rules, visible sync/storage state, cleanup policy.
- **Internationalization/RTL:** logical properties, mirrored navigation/icons,
  text expansion 30–50%, locale dates/numbers/plurals, bundled script coverage.
- **Accessibility-critical / assistive-first:** keyboard/screen-reader/switch/
  zoom/high-contrast/dynamic type primary; error prevention/recovery; manual AT
  testing plan and recorded gaps.
- **Print/export/email:** print stylesheet where printing is a real workflow
  (hide chrome, expand links, page-break control); exports labelled/atomic with
  progress; email templates use table-safe layout, inline styles, plain-text
  alternative, no scripts and explicit width/contrast testing.
- **Embedded/native/host:** feature-detect APIs, respect host lifecycle/insets/
  navigation/accessibility, test on real harness/device or record limits.

## 5. Scenario selection and audit procedure

1. **Classify:** name the primary scenario + modifiers and the user's job,
   frequency, devices/input modes, network, data sensitivity and failure cost.
2. **Select parameters:** choose shell/navigation, density, scales (`design-
   scales.md`), PWA/offline tier (`pwa.md`), performance/security posture and
   localization assumptions; check them against the app profile/tokens.
3. **Derive component inventory:** list required components from `components.md`
   with variants/sizes/states and responsive/edge behavior; mark missing/unspecified
   ones as gaps to design before coding.
4. **Derive state matrix:** enumerate default + scenario-specific states (empty,
   loading, refresh, partial, error, offline, unauth, permission, conflict,
   destructive, read-only, success) and decide inline feedback/recovery.
5. **Choose verification:** set widths/themes/zoom/input/AT/browser/performance/
   security/PWA tests from the matrix and `testing.md`/`verification.md`; use
   synthetic fixtures and disposable test data, never real personal data.
6. **Record evidence:** note decisions/deviations/limits in `DESIGN.md`/profile
   and the UI change report; reconcile drifted docs/tokens in the same follow-up.
7. **Audit gaps:** when reviewing an existing UI, check scenario fit, scale
   completeness, component states and verification evidence explicitly (see the
   rubric in `craft.md` and `assets/audit-report.template.md`); report missing
   parameters/components as findings rather than only critiquing pixels.
