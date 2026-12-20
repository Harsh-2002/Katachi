# Building offline PWA apps

Use with `pwa.md` (tiers/manifest/SW/update rules), `pwa-mobile-native.md`
(native-feel phone shell + desktop adaptation), `security-hardening.md` (auth,
cookies, storage and PWA security), `components.md`, `design-scales.md`,
`scenarios.md` and `verification.md`. This file covers **Tier-2 offline app
architecture**: private data, explicit downloads, offline reads/writes, sync,
conflicts, storage lifecycle and verification. Tier-1 shell-only PWAs should
stay shell-only (`pwa.md`) and never cache user data.

## 1. Decide the offline contract first

Before coding, write down the offline contract in `PRODUCT.md`/`DESIGN.md`:

- **Tier/scope:** Tier-1 shell only vs Tier-2 explicit offline data. If Tier-2,
  which datasets (documents, notes, audio, media, drafts) are available offline,
  read-only or read/write, and for which owner/account?
- **Entry/ownership:** multiple accounts on one browser, shared devices, browser
  profile loss/eviction, logout/account switch, app updates and schema
  migrations. Offline records must be namespaced to the authenticated owner; no
  cross-account visibility.
- **Conflict policy:** server authoritative vs last-write/merge/user choice; how
  deletions/tombstones, concurrent edits, revision/ETag/CAS and unsynced drafts
  are handled. Never silently overwrite newer server state.
- **Storage/retention:** quota expectations, persistent storage request,
  download/remove/clear controls, retention after logout (default: clear;
  profile-documented owner-scoped exception only with explicit user control),
  export/backup options, browser eviction honesty.
- **Security/privacy:** no auth tokens in JS-readable storage; offline data is
  protected primarily by origin isolation + CSP/XSS defense + owner scoping +
  device/app lock where appropriate; don't claim client-side encryption is
  XSS-proof (see `security-hardening.md`).
- **Network/availability UX:** online/offline/weak-network states, pending/
  syncing/synced/conflict/error/expired states, retry/cancel/pause, last-updated
  and server freshness; `navigator.onLine` is only a hint — verify with the
  actual fetch/API result.

## 2. Storage architecture

Use the right browser storage for each job:

| Layer | Store | Use | Never store |
| --- | --- | --- | --- |
| Public app shell/static assets | Cache Storage via service worker | Versioned shell precache + offline fallback; static hashed assets | Private documents/media, API/auth/HTML responses, tokens, third-party opaque responses |
| App metadata, private offline records, outbox | IndexedDB (or OPFS for large binary files where supported) | Owner-scoped offline documents/notes/queue/conflict metadata/checksums | Auth tokens/passwords/secrets; server session material |
| Tiny non-sensitive UI preferences | `localStorage` (with care) | Theme choice, density/sort preference, last view | Tokens, credentials, private documents, API responses, PII |
| Session/auth state | HttpOnly + Secure + SameSite cookie (server-managed) | Automatically sent with same-origin requests; JS cannot read or copy it | Not readable/writable by JS; do not mirror into localStorage/IndexedDB |

Rules:

- **Service worker = public static shell only.** Precache app shell/hashed public
  assets + offline fallback; navigation network-first with fallback; APIs/data
  network-only. Never put private data or tokens in Cache Storage. Check cache
  keys/scope in tests and on logout.
- **IndexedDB = structured offline data + outbox.** Use a versioned schema
  (`onupgradeneeded` with migrations), explicit object stores/indexes, atomic
  readwrite transactions for multi-record updates, and owner/account id in keys
  or record values. Store data as structured records, not opaque HTML blobs.
- **Large binary media:** prefer IndexedDB/OPFS with size/checksum metadata and
  explicit quotas; if using Cache Storage for public media only, never private/
  authenticated streams. Revoke object URLs; release large buffers after decode/
  playback.
- **Schema migrations:** version DB (`version` integer), migrate in place or
  copy to new store then swap; never delete unreadable user data silently. Keep
  migration idempotent and tested from previous schema versions.
- **Storage durability:** request persistent storage only after user intent
  (`navigator.storage.persist()`), show estimated usage via
  `navigator.storage.estimate()`, handle `QuotaExceededError`/eviction with
  clear copy and retry/remove/export options. Never promise data survives
  browser clearing, private windows or iOS eviction.
- **Logout/lock/account switch:** by default sign-out clears private offline
  records, outbox, metadata and owner-scoped caches; invalidate server session/
  cookies too. Profile-documented retention exceptions must be owner-scoped,
  inaccessible to other accounts and clearly removable. Clear on storage
  corruption/permission loss; don't leave orphaned data.
- **Cross-tab coordination:** use `BroadcastChannel`/`storage` events or a Web
  Lock/lease to avoid two tabs downloading/syncing the same outbox or purging
  while another tab writes. Keep one sync owner where possible.

## 3. Explicit downloads ("Keep offline")

- Downloads are user-initiated (`Keep offline`/download button), not ambient
  crawling of all private data. Show item size/status and available space when
  useful.
- Verify network response `ok`, expected content type/size/checksum (SHA-256 or
  server version/ETag) before committing. Use a staging record/transaction:
  download to temp/staging → verify → atomically commit metadata + bytes →
  mark available offline. On failure/partial/cancel, clean staging and leave
  previous good copy intact.
- Support resume/retry/cancel for large files when feasible; show per-item
  progress/error inline; never claim offline available before verification.
- Store server version/updated-at/ETag/revision with the offline record; on
  reconnect, refresh metadata and mark stale/updated/conflict rather than
  silently replacing local edits. Remove/clear action requires confirmation and
  removes bytes + metadata + pending references cleanly.
- Offline page/library shows only records owned by the signed-in account, lists
  explicit downloaded/available items, explains empty/unavailable/expired cases
  and has reconnect/retry guidance. No leaking owner data after sign-out.

## 4. Offline reads, writes and outbox sync

### Local reads

- Load from IndexedDB first for offline-capable screens, show last-updated/fresh
  inline and revalidate when online; preserve scroll/focus/reader position.
- Rendering cached content must still sanitize Markdown/HTML (never trust stored
  HTML as safe), escape identifiers and respect CSP. Use synthetic fixtures in
  tests; never cache private data into public assets.
- Show unavailable/stale/expired clearly when an item was removed on server or
  local copy failed; don't display a dead blank screen.

### Offline writes and outbox

- Prefer explicit offline **drafts/queue** or optimistic updates only when safe
  and reversible. Every queued mutation gets a client-generated idempotency key
  (UUID) and entity id/base revision/version; server must deduplicate by key.
- Store outbox operations as durable IndexedDB records with state (`pending`,
  `sending`, `synced`, `failed`, `conflict`), attempts, last error, created/
  updated timestamps and next-retry time. Order operations per entity; don't
  reorder dependent edits.
- Sync only while online/authenticated and when the app is active (foreground
  focus/visibility + manual retry); optionally use Background Sync only as a
  progressive enhancement on supported browsers — always provide foreground
  fallback (Safari/Firefox/iOS support is limited). On wake/focus/online events,
  one worker drains queue with a single-flight lock.
- Retry idempotent reads/queued writes with bounded exponential backoff + jitter
  and a max/stop path; respect `Retry-After`; never storm retries on every
  keystroke. Pause/cancel/remove queued or pending ops where safe; never retry
  permanent auth/validation errors blindly — surface them.
- **Conflicts:** send base revision/ETag/CAS; server returns conflict (409/412)
  with current version. Never silently overwrite newer server state. Surface a
  conflict state/UI (keep local draft, show server version/fields, choose
  keep local/replace/merge or reload) with accessible controls; preserve local
  draft until resolved. Deletions become tombstones/soft-delete until server
  confirms; reconcile duplicates/tombstones on sync.
- **Auth expiry mid-sync:** 401/403 means stop syncing, preserve outbox
  locally (owner-scoped) and prompt re-authentication; do not discard queued
  work or copy cookie/credentials into IndexedDB. After re-auth, confirm the
  same owner before resuming; clear on account switch by default.
- **Logout while unsynced:** warn if pending writes/downloads exist; either
  block/queue outcome is explained and owner data cleared only with explicit
  user awareness. On logout, cancel/clear sync workers and timers. On update
  waiting, don't reload while an upload/download/sync/dirty editor is active.

### Sync UX states

- Global + per-item state: offline/unavailable, pending/queued, syncing (with
  real progress, not fake %), synced/updated time, stale, conflict, failed with
  retry, auth-required, storage-full. Keep errors inline near item/section and
  announce meaningful transitions politely; no toast-only recovery.
- `navigator.onLine` events update status hint but verify with an actual small
  request/sync result; display "Offline — changes saved on this device" vs
  "Online — syncing" honestly. Don't claim sync succeeded before server ack.

## 5. Service worker and app update interactions

- Keep app-shell cache versioned; update worker version/hash on every build.
  `install` precaches public shell only; `activate` cleans only this app's old
  shells; never delete offline data/outbox/indexedDB on SW activation.
- Navigation fallback must not serve cached authenticated HTML as public shell;
  if generic `index.html` shell is precached, it must contain no private/auth
  content and app must render explicit signed-out/offline states.
- Skip/waiting updates: wait for explicit user action or a complete centralized
  idle/busy predicate (no active upload/download/sync/dirty form/media/recording/
  annotation); keep a manual "Reload for update" path. Don't reload during sync
  or drop queued writes.
- SW must be same-origin, narrow scope, HTTPS (localhost exception), and never
  intercept `/api/*`, auth/OIDC callbacks, private file streams or cross-origin
  requests. Feature-detect SW; app remains usable if registration fails.

## 6. Offline PWA testing and verification

Automated/controlled checks (use synthetic data, temp/scratch origins):

- **Shell/PWA static:** `check-pwa --tier full`; verify manifest/icons/scope,
  cache names/cleanup, fetch handler excludes API/auth/private/cross-origin and
  method/range restrictions, update hook exists.
- **Service worker offline flows (Playwright/Chromium):** load online, wait for
  SW ready, go offline (`context.setOffline(true)`/route abort), reload/cold
  navigate → offline fallback/shell works; assert required app shell renders,
  API requests fail cleanly online-only, private responses never appear in
  Cache Storage keys, and offline page shows only synthetic fixture data.
- **Offline data/outbox tests:** IndexedDB schema open/upgrade from previous
  version; download verify/checksum/atomic commit/cancel/quota error; offline
  write persists across reload; reconnect flushes idempotently (duplicate retry
  sends once); conflict/409 keeps local draft and displays resolution; delete
  tombstone; multi-tab lock prevents duplicate sync; logout/account switch
  purges owner data; 401 mid-sync preserves queue and re-auth resumes.
- **Update interactions:** waiting update banner appears; reload doesn't happen
  automatically during active sync/download/dirty form; after user action,
  queue/data survives update and resumes cleanly.
- **Storage-limit/eviction behavior:** simulate quota exceeded/failure paths;
  verify clear copy, no corrupt metadata, and recovery/export path.
- **Security:** inspect Cache Storage/IndexedDB/localStorage/cookies after flows;
  no tokens/secrets in JS-readable storage, no private data in SW caches, no
  cross-account leakage; cookies HttpOnly/Secure/SameSite and CSRF checks apply
  (`security-hardening.md`).
- **Manual/device:** real iOS Safari standalone/Android Chrome install/offline/
  storage eviction/backgrounding checks where possible; desktop emulation is
  not proof of iOS storage behavior, background audio, push or launch. Report
  untested devices/tools explicitly.

## 7. Offline PWA checklist

- Tier-2 contract written: scope, owner, conflict policy, retention, security,
  storage limits and UX states.
- Service worker caches only public shell + offline fallback; API/auth/private/
  cross-origin never cached; versioned cleanup; safe update flow.
- Auth session in HttpOnly/Secure/SameSite cookie; no tokens/passwords/private
  data in localStorage/sessionStorage/IndexedDB/Cache Storage.
- Owner-scoped IndexedDB schema versioned/migrated/transactions tested; data
  namespaced by account; logout/account switch purges by default.
- Explicit verified downloads; progress/cancel/retry; atomic commits/checksums;
  remove/clear/export/backup path; quota errors handled.
- Outbox idempotency keys/base revisions/order/backoff/single-flight; conflicts
  never silently overwrite; queue preserved across auth expiry and reload; sync
  states honest and accessible.
- Offline/update/page lifecycle interactions tested; no auto reload mid-work;
  Cache Storage/IndexedDB audited; physical-device limits reported.
- See `security-hardening.md` for cookies/session/CSRF/XSS/storage threat rules
  and `pwa.md` for manifest/update/static gate requirements.
