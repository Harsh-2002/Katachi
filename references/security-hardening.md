# Security hardening guide (auth, storage, cookies, PWA and web defenses)

Use with `security.md` (XSS/CSP/uploads/front-end checks), `offline-pwa.md`
(offline data/sync), `pwa.md`, `accessibility.md` and `verification.md`. This is
a practical engineering checklist and threat model, **not a penetration test**;
high-risk apps (auth, payments, private data, admin consoles) need a dedicated
security review. Treat every client input, URL, file, cookie, storage record,
postMessage payload, third-party script and cached response as untrusted.

**Key rule:** store session/auth tokens in **HttpOnly, Secure, SameSite cookies**
set by the server — **never in `localStorage`, `sessionStorage`, IndexedDB or
other JavaScript-readable storage**. "HttpOnly" is a cookie flag, not a cache;
it prevents JavaScript from reading the cookie, while the browser sends it
automatically with same-origin requests. Use the right protection for each
layer rather than relying on one flag.

## 1. Threat model and priorities

Write the trust boundaries before coding: browser/user, CSP/JS origin, service
worker/cache, IndexedDB/offline data, cookies/session, API server, third-party
origins, file/upload storage, and admin/privileged actions. Primary goals:

1. **Session/token confidentiality:** stop token theft via XSS/JS/logs/URLs.
2. **Request authenticity:** CSRF/origin protection on cookie-authenticated
   state changes, server-side authorization on every object/action.
3. **Injection/XSS prevention:** safe output encoding, sanitization, CSP,
   hardened headers, URL/upload/SSRF defenses.
4. **Private data isolation:** owner-scoped offline data, no private/API/auth
   responses in service-worker Cache Storage, purge on logout/account switch.
5. **Supply chain and configuration:** pinned/minimized third-party code, SRI,
   dependency hygiene, no secrets in client bundles/source maps/repos.
6. **Safe failure/privacy:** generic user-facing errors, redacted logs, honest
   recovery states, rate limits/abuse controls.

## 2. Authentication, session and token handling

### Cookie session baseline (default for same-origin web/PWA)

Use an opaque server-side session id in a cookie set with:

- `HttpOnly` — JavaScript cannot read/copy it; no `document.cookie` token
  handling. XSS can still perform actions in the page, so CSP/XSS defenses
  remain mandatory.
- `Secure` — HTTPS only (localhost exception for dev); no auth cookies on HTTP.
- `SameSite=Lax` or `Strict` — default CSRF mitigation; `SameSite=None` only
  when cross-site embedding genuinely requires it, and always with `Secure`.
  SameSite is defense-in-depth, **not** a replacement for server-side CSRF
  checks on state-changing requests.
- Narrow `Path`/`Domain` (host-only cookie default), explicit `Max-Age`/
  `Expires` (short idle/absolute session lifetime appropriate to risk); use
  `__Host-` prefix where possible (requires `Secure`, `Path=/`, no `Domain`) or
  `__Secure-` for secure cookies. Don't set broad parent-domain cookies.
- Server-side sessions: opaque random IDs stored hashed/with rotation on login,
  privilege/role change, password/email change and logout; invalidate server
  session on sign-out; support session listing/revoke-all where appropriate;
  enforce idle/absolute timeouts and re-auth for high-risk actions.
- `Cache-Control: no-store` (and `Pragma: no-cache` only as legacy) on auth,
  private HTML, API/JSON sensitive responses; `Vary`/CDN cache rules must never
  serve authenticated content to another user. Don't cache auth HTML/API in the
  service worker.
- Logout: server invalidates session + clears cookie with matching attributes
  (expired `Max-Age=0`); use `Clear-Site-Data: "cache", "cookies", "storage"`
  where appropriate as defense-in-depth (with documented browser support/caveat),
  and purge offline data/IndexedDB/owner caches in app state by default.
- SPA/PWA fetch: use `credentials: 'same-origin'` (or `include` only for
  allowlisted cross-origin APIs) intentionally; do not paste cookie/token into
  JS state, logs or IndexedDB. If an API uses bearer tokens for non-browser
  clients, keep browser session exchange server-side; never put refresh tokens
  or client secrets in frontend JS.

### CSRF and request authenticity

- Reject state-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`) without
  server-side CSRF/origin validation: synchronizer token or signed double-submit
  cookie + custom header, check `Origin`/`Referer`/Fetch Metadata
  (`Sec-Fetch-Site`/`Mode`/`Dest`) against an allowlist, and reject simple
  cross-site requests where appropriate. Never use `GET` for state changes or
  logout; don't accept `text/plain`/form-encoded bodies as CSRF bypass.
- Login/CSRF: protect login, signup, password reset, OAuth callback initiation,
  email change, MFA enrollment and account deletion from login CSRF/forced
  logout; rotate session after login/MFA; use POST + CSRF token for logout too
  if it invalidates state.
- CORS: exact allowlisted origins, minimal methods/headers, credentials only
  with explicit trusted origin (never `Access-Control-Allow-Origin: *` with
  credentials); don't reflect arbitrary `Origin`; preflight only where needed;
  avoid wildcard expose credentials; treat subdomains as distinct trust zones.
- `postMessage`: verify `event.origin` and `event.source`; send with explicit
  target origin (never `*` with sensitive data); schema-validate payload; treat
  message data as untrusted; don't create `window.opener` leaks for external
  links (`rel="noopener noreferrer"`).

### OIDC/OAuth, passwords, MFA and abuse controls

- OAuth/OIDC: authorization-code + PKCE for public clients; validate `state`
  and nonce; exact registered redirect URI allowlist (no wildcards/prefixes);
  validate issuer/audience/expiry/signature server-side (JWKS key rotation);
  never implicit flow or tokens in URL fragments for this product; store
  provider tokens/refresh tokens server-side or encrypted server store, never in
  localStorage; OIDC login should be a full-page redirect (not XHR).
- Passwords: server-side slow hashing (Argon2id, scrypt or bcrypt with current
  parameters + unique salt; never MD5/SHA1/plain reversible encryption),
  constant-time verification, minimum-length guidance over arbitrary composition
  rules, allow paste/password managers/passkeys, never log passwords, don't
  email passwords. Password reset/verification tokens: random, single-use,
  hashed server-side, short TTL, invalidate on use/password change, no account
  enumeration in response timing/copy; rate-limit login/reset/OTP with backoff
  and abuse monitoring.
- MFA/OTP: server-side verification with attempt limits/expiry/replay
  prevention; recovery codes/backup path; don't put OTP secrets in localStorage;
  support passkeys/WebAuthn where possible (server challenge/origin/RP ID
  validation, user verification, credential revocation/account recovery).
- Authorization: server-side checks on every resource/action (object-level
  ownership, role checks, tenant isolation) — never trust hidden UI/button
  absence, client-side route guards or IDs in requests. Return 401/403/404
  appropriately without leaking existence of other owners' records.
- Registration/invite/owner setup: closed signup after owner exists; rate-limit/
  protect setup endpoints; unique account identifiers; no race allowing second
  owner; verify email/ownership when needed.

## 3. Client-side storage rules

| Storage | Readable by page JS? | Safe use | Never store |
| --- | --- | --- | --- |
| HttpOnly cookie | No (browser sends automatically) | Server session id with `Secure`, `SameSite`, narrow path, rotation | Readable token access; do not try to mirror it in JS |
| `localStorage` / `sessionStorage` | Yes (XSS can exfiltrate) | Tiny non-sensitive UI preferences (theme, sort, density); app-namespaced keys | Auth/refresh/ID tokens, API keys, passwords, private documents, PII, CSRF secrets |
| IndexedDB / OPFS | Yes | Owner-scoped Tier-2 offline data, outbox/conflict metadata, explicitly downloaded files with checksums | Session tokens, refresh tokens, raw passwords, other users' data |
| Cache Storage (SW) | Yes (via SW/page) | Versioned public app-shell/static assets + offline fallback | API/auth/private HTML, documents, private media, credentials, cross-origin opaque responses |
| Cookie (non-HttpOnly) | Yes (`document.cookie`) | Non-sensitive preferences only, if unavoidable | Session/auth tokens, secrets, private data |

- **Never put auth tokens in localStorage/sessionStorage** to "keep login
  offline". If the server session expires offline, keep the app usable only per
  an explicit offline policy (owner-scoped local data, app/device lock if
  needed), and require re-authentication online; don't invent fake offline
  auth or store long-lived credentials in JS-readable storage.
- Clearing logs/errors must not print cookies, tokens, Authorization headers,
  query strings with codes/tokens or private data. Strip tokens from URLs and
  referrers; don't put secrets in analytics/error trackers/source maps/client
  bundles (`PUBLIC_*`/`VITE_*`/build env leaks) or commit them.
- Client-side encryption keys stored in JS/localStorage/IndexedDB generally do
  not protect against XSS/script compromise; use it only with a credible key
  management design (passkey/OS/keychain-derived key, threat model documented).
  Don't claim data is encrypted at rest if it isn't.
- localStorage/IndexedDB/Cache Storage keys use app/account prefixes; logout/
  account deletion clears private stores; product renames don't silently orphan
  or cross-read accounts. Export/backup and remove/clear controls are explicit.

## 4. Output encoding, XSS, DOM and CSP

- Use framework escaping/text nodes; never inject untrusted strings into
  `innerHTML`, `outerHTML`, `document.write`, `dangerouslySetInnerHTML`, `v-html`
  or Svelte `{@html}`. If rich HTML/Markdown is required, sanitize with a
  maintained allowlist sanitizer at a trusted boundary (and again before
  rendering if trust changes), strip scripts/event handlers/`javascript:` and
  dangerous URLs/iframes/objects/embeds, restrict inline styles/remote images,
  and isolate HTML/SVG/PDF previews. Use safe URL parsing/allowlist
  (`https:`,`mailto:`,`tel:` plus app allowlist); block `javascript:`,
  `data:text/html`, encoded/backslash trick URLs.
- Avoid `eval`, `new Function`, string timers, script gadget URLs and dynamic
  code; keep DOM sinks minimized; guard against DOM clobbering (untrusted `id`/
  `name` attributes), prototype pollution when merging/parsing objects, unsafe
  `postMessage` handlers and template injection in server-rendered HTML.
- **CSP** (enforced in production, not just report-only): `default-src 'self'`;
  `script-src 'self'` (hashes/nonces only when needed, no `unsafe-inline`/
  `unsafe-eval`); `style-src 'self'` with `'unsafe-inline'` only if a framework/
  inline style genuinely requires it and documented; minimal `img-src`/`font-src`/
  `connect-src`/`media-src`/`frame-src`/`worker-src`; `object-src 'none'`;
  `base-uri 'none'`; `form-action 'self'`; `frame-ancestors 'none'` or explicit
  allowlist. Use external same-origin theme pre-paint scripts under strict
  script CSP. Test CSP violations on every changed page/embed/worker; add
  report-only/report-to monitoring as a safety net.
- **Security headers:** `Strict-Transport-Security` on HTTPS (consider preload
  carefully), `X-Content-Type-Options: nosniff`, `Referrer-Policy` strict
  (`strict-origin-when-cross-origin` or stricter), `Permissions-Policy`
  minimizing camera/mic/geolocation/clipboard/payment etc., COOP/COEP/CORP where
  appropriate (test third-party/embed impact), `frame-ancestors` for
  clickjacking (legacy `X-Frame-Options: DENY/SAMEORIGIN` optional compatibility).
  Verify production headers with `check-headers.mjs`/curl/browser devtools.
- Trusted Types where supported: enforce/report-only on DOM sinks; don't weaken
  CSP just to silence framework warnings; document exceptions and test.

## 5. Inputs, uploads, SSRF and injection

- Validate on the server every request (type/shape/length/range/enum/encoding);
  client validation is UX only. Use parameterized queries/ORM/NoSQL safe queries
  and safe command/path handling — never concatenate untrusted input into SQL/
  shell/HTML/JWT/eval/template/path expressions.
- Uploads: validate magic bytes/content sniffing + extension/MIME + size/count
  limits + filename/path sanitization; generate safe storage keys; store outside
  webroot/private bucket; serve with safe `Content-Type` and
  `Content-Disposition: attachment` unless previewed in a sandboxed viewer;
  don't execute user HTML/SVG/JS on app origin; strip or constrain active
  content/metadata when privacy requires; limit dimensions/archive entries
  (ZIP/EPUB/CBZ/DOCX path traversal + zip-bomb timeouts); rate-limit uploads;
  scan/quarantine if untrusted public uploads.
- Object previews/object URLs: revoke on unmount; avoid leaking private files to
  cache/share targets; confirm before external share/download. CSV/spreadsheet
  exports guard formula injection (`=`,`+`,`-`,`@`, leading tab/CR). Markdown/
  rich text sanitized; no HTML from filenames/labels rendered raw.
- **SSRF/proxy safety:** never proxy or fetch arbitrary user-supplied URLs or
  internal/private network addresses from the browser/server; if server-side
  fetching is required, resolve/validate allowlisted hosts/IPs, block
  metadata/link-local/private ranges, revalidate redirects/DNS rebinding, use
  timeouts/size limits and separate network identity; the browser must not be
  given filesystem/private-bucket paths or direct private storage URLs.
- Open redirects: only redirect to relative paths or exact allowlisted
  destinations; reject `//evil`, backslash/encoded variants, `javascript:` and
  untrusted `next`/return URLs. `postMessage` and iframe embeds validate origin/
  source and sandbox untrusted content (`sandbox` least privilege, `allow`,
  `referrerpolicy`, explicit `frame-src`).
- File links/reports: `rel="noopener noreferrer"` on external new-tab links, no
  sensitive query params/referrer leakage; safe download filenames; don't use
  `window.open` without noopener; register `beforeinstallprompt`/share/clipboard
  only on user gestures.

## 6. PWA, service-worker and offline security

- Same-origin, HTTPS, least-privilege service worker scope; feature-detect and
  register only public static assets/offline fallback; never cache `/api/*`,
  auth/OIDC HTML/callbacks, private documents/streams, authenticated responses,
  range/partial responses or opaque cross-origin responses. Never cache
  responses with `Set-Cookie`/auth headers unless explicitly validated public
  static scope.
- Validate cache writes/updates: don't let a compromised/poisoned cache supply
  HTML/JS; version caches + precache manifest generated at build; integrity/
  build hash changes per release; `skipWaiting` only via explicit/idle-safe
  update flow; no mid-upload/recording/dirty-form reload. Check Cache Storage
  keys/contents in tests; clear private data on logout/account switch.
- Offline data: IndexedDB/OPFS owner-scoped, schema migrated, quota/eviction
  handled; no tokens/passwords/private keys; sanitize cached Markdown/HTML on
  render; don't trust offline data blindly; cross-tab single sync lock; queue
  idempotency/base revisions/conflict handling per `offline-pwa.md`.
- Permissions/install/share: request camera/mic/location/notifications in
  context with rationale and denial paths; don't expose raw prompts on load;
  validate deep-link/shortcut/query params; avoid storing callback codes/tokens
  in history/URL logs; respect standalone/privacy mode limits; `Clear-Site-Data`
  on logout where supported plus server-side session invalidation.
- Service worker/registration/offline security must be covered by tests and
  `check-pwa.mjs`; static gate is a tripwire, not proof of runtime/device
  security.

## 7. Third-party code, dependencies and supply chain

- Minimize third-party scripts/CSS/fonts/iframes; self-host fonts/assets; if a
  CDN is unavoidable pin versions + SRI (`integrity` + `crossorigin`) for static
  assets, restrict CSP, document privacy/availability risk and monitor.
- Keep dependencies patched; lockfile committed, `npm audit`/ecosystem
  equivalent reviewed, avoid unmaintained auth/sanitization/crypto/rendering
  packages; review lockfile/package lifecycle scripts before trust; use
  least-privilege package tokens; no secrets in client env/source maps/build
  output. Prefer maintaining your own thin auth/session flow over opaque
  packages for high-risk crypto/auth.
- Keep error/log/analytics data minimal and redacted (no tokens, cookies,
  passwords, full private queries/documents/audio, internal hostnames/paths or
  stack traces to browser); use server-side request IDs for support; synthetic
  fixtures only in tests/demos/screenshots; secret scanning + `.env*` ignored.

## 8. Major vs minor security checklist

**Major (P0/P1 — fix before release/deploy):**
- Auth/session token in localStorage/sessionStorage/IndexedDB/JS-readable cache
  or URL; missing HttpOnly/Secure/SameSite cookie flags; session not rotated/
  invalidated on login/logout/password change; no server-side authorization/IDOR
  on object actions; missing CSRF/origin protection on cookie-authenticated
  state-changing endpoints; secrets/API keys in client bundle/repo/logs.
- XSS sinks (`innerHTML`/unsafe HTML/eval/unsafe URL schemes) or unsanitized
  rich text/uploads; missing/weak CSP or headers; HTTP production; permissive
  CORS with credentials; open redirect/OAuth flaws (missing PKCE/state/nonce,
  wildcard redirect, weak token validation); account enumeration/brute-force
  login without rate limits.
- Upload active HTML/SVG/JS on origin, path traversal/zip bomb, CSV injection;
  SSRF/proxy to private/metadata/arbitrary URLs; destructive action without
  server-side auth/confirmation.
- Service worker caching auth/API/private/cross-origin responses; private data
  in public cache; cross-account offline leakage; SW update installing poisoned
  or untrusted code; logout leaving private offline stores; CSP bypass via
  inline theme script under strict policy without nonce/hash.

**Hardening/minor (P2/P3 — fix or record with reason):**
- Cookie `__Host-`/scope/path/lifetime tuning, `Clear-Site-Data`, idle/absolute
  timeout, session list/revoke-all; `Cache-Control: no-store`/Vary on private
  responses; CSRF Fetch Metadata defense-in-depth; passkeys/MFA/password-manager
  affordances; login/reset rate-limit copy; account data export/delete path.
- HSTS preload evaluation, Referrer-Policy/Permissions-Policy/COOP/CORP tuning,
  Trusted Types report-only, CSP reporting, SRI/pinned dependencies/dependency
  audit cadence, source-map exposure check, `security.txt`, security headers on
  error pages; log redaction/telemetry minimization; optional local app lock
  for offline private data; cache/outbox audit tests; accessibility of security
  errors (inline, no secret echo).
- Don't hide a major finding as minor because exploitation needs XSS/another bug:
  auth token storage, CSRF, authorization, cache privacy and CSP failures are
  release blockers unless a documented compensating control is verified.

## 9. Verification and evidence

- Cookie/auth inspection: verify `Set-Cookie`/`document.cookie` behavior
  (HttpOnly not visible to JS), Secure/SameSite/Path/Domain/Max-Age, rotation/
  logout invalidation, CSRF negative tests (missing/wrong token/origin/GET state
  change rejected), open-redirect/redirect_uri negative tests, rate-limit/lockout
  checks, session fixation test, password reset/OTP reuse tests.
- Headers/CSP: `node "$SKILL_DIR/scripts/check-headers.mjs" --url <served-url>
  --strict`; inspect production response headers, CSP violations in browser
  console, no inline script/eval under strict CSP; test third-party/iframe
  embeds and `frame-ancestors`.
- Storage/PWA audit: inspect localStorage/sessionStorage/IndexedDB/Cache
  Storage/cookies after login, offline use, sync, logout, account switch and
  service-worker update; assert no tokens/private data in JS-readable stores or
  public caches; grep cache keys; test offline reload/privacy boundaries per
  `offline-pwa.md`.
- Input/upload/SSRF: negative tests for bad types/magic/size/path/zip bombs/
  CSV formula; preview isolation; URL fetch allowlist/redirect/private IP
  blocking; authorization tests for cross-owner object IDs and privileged
  actions.
- Dependency/infra: lockfile audit, secret scan, client bundle/source-map grep
  for secrets/private URLs, production headers/TLS check. Record tools run,
  findings, fixes and residual risk; don't equate a green static script with
  security proof. High-risk surfaces need an independent security review.
