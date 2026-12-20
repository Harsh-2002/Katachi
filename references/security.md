# Front-end and UI security

Security is a product quality attribute. Treat all user, network, URL, file, markdown/HTML and third-party data as untrusted. This is a practical checklist, not a penetration test; for high-risk features, get a dedicated security review. For authentication/session cookie storage, CSRF/CORS/OIDC, client storage rules, PWA/offline security and the major/minor hardening checklist, pair this file with `security-hardening.md` and `offline-pwa.md`.

References: OWASP Top 10 (`owasp.org/www-project-top-ten/`), OWASP ASVS, OWASP Cheat Sheet Series (`cheatsheetseries.owasp.org/`), MDN Web Security (`developer.mozilla.org/en-US/docs/Web/Security`), web.dev security, Content Security Policy Level 3 (`w3.org/TR/CSP3/`).

## 1. Output encoding, HTML and XSS

- Never inject untrusted strings into `innerHTML`, `dangerouslySetInnerHTML`, `v-html`, Svelte `{@html}`, template interpolation into HTML or `document.write`. Prefer text nodes/framework escaping.
- Rich text/Markdown/HTML from users/imports must be sanitized server-side **and** constrained client-side with a strict allowlist: no `<script>`, event handlers (`on*`), `javascript:`/`data:` risky URLs, `<iframe>`/`object`/`embed` unless explicitly designed, no inline styles/remote tracking pixels; strip or rewrite links with safe protocols.
- Sanitize HTML again at the final render boundary when content crosses a trust boundary (server -> client). Use a maintained sanitizer (e.g., DOMPurify in browser/appropriate server library) with explicit config, not regex-only sanitization.
- If sanitizing Markdown/HTML/PDF/DOCX/EPUB exports or rendered previews: protect against path traversal/ZIP bombs for archives, size limits, timeouts and isolated workers.
- Avoid `eval`, `new Function`, string timers/`setTimeout("...")`, and HTML compiled from user data. Avoid `href`/`src` attributes from unsanitized URLs; rewrite relative/absolute allowed schemes (`https:`, `mailto:`, `tel:` as appropriate).

## 2. Content Security Policy and browser defenses

- Set a restrictive CSP: `default-src 'self'`; explicit `script-src 'self'` (nonce/hash only if truly needed; avoid `'unsafe-inline'`/`'unsafe-eval'`), `style-src 'self'` plus `'unsafe-inline'` only if required by framework/inline styles and documented; `img-src`, `font-src`, `connect-src`, `frame-src`, `media-src` minimal; `object-src 'none'`; `base-uri 'none'`; `form-action 'self'`; `frame-ancestors 'none'` (or explicit allowlist).
- Theme pre-paint scripts: an inline script requires a nonce/hash/CSP allowance; under `script-src 'self'` use an external same-origin script. Test the real production binary/headers, not only dev.
- Security headers on served pages/API: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` or stricter, `Permissions-Policy` minimising camera/mic/geolocation/clipboard, `Strict-Transport-Security` on HTTPS, `Cross-Origin-Opener-Policy`/`Resource-Policy`/`Embedder-Policy` where appropriate, `frame-ancestors` to stop clickjacking.
- Consider Trusted Types where supported for DOM sinks; do not break legitimate framework rendering—configure/report-only first.
- Verify headers with `curl -I`/browser devtools and test CSP violations in console for every changed page/embed/worker.

## 3. Auth, sessions and secrets

- Prefer server-side HttpOnly, Secure, SameSite cookies for session tokens (narrow path/domain, session rotation/invalidation, `Cache-Control: no-store` on private/auth responses); **never store auth tokens/credentials in `localStorage`/`sessionStorage`/IndexedDB or JS-readable storage** for apps handling private data/PWAs. See `security-hardening.md` for cookie flags, CSRF/CORS/OIDC, logout purge and storage threat rules.
- Verify CSRF protection for cookie-authenticated state-changing requests (SameSite plus CSRF token/origin checks); reject cross-origin state changes. Set fetch `credentials: same-origin/same-site` intentionally; don't enable permissive CORS with credentials.
- OIDC/OAuth: authorization-code + PKCE where applicable; exact redirect URI allowlist, `state`/nonce validation, validate issuer/audience/signature server-side. SSO login should be a full-page redirect, not XHR; callback error copy uses a static allowlisted code map, never raw provider/query text.
- Open redirects: only redirect to relative paths or an allowlisted destination; reject protocol-relative (`//evil`) and `javascript:`/backslash tricks.
- Write-only secret fields (OIDC secrets, tokens, API keys): never prefill/echo/return stored secrets, blank preserves existing secret, explicit replace/clear states, server-side validation and revision/CAS conflict handling; env-managed fields read-only with Save hidden while test actions remain usable. Never log or place secrets in URLs, analytics, error reports or screenshots.
- Password fields: allow paste/password managers, show/hide with accessible label, no strength theater, no secrets in browser console/state snapshots. Rate-limit authentication server-side and show honest retry guidance.
- Sign-out clears local private caches/offline stores by default; app-profile exceptions must be account-scoped and inaccessible to other accounts.

## 4. Input, uploads and files

- Validate on the server (never trust client validation): type/extension semantics, magic bytes/content sniffing, size limits, filename/path sanitization, allowed characters/length. Handle ZIP-based formats (EPUB/CBZ/DOCX) with path traversal and zip-bomb protection in a sandbox/worker with timeouts.
- Serve user uploads with safe `Content-Type` + `Content-Disposition: attachment` unless previewed in a constrained viewer; avoid executing active HTML/SVG/JS from user uploads on the app origin (use separate origin/sandbox or sanitize).
- Object URLs/previews: revoke on unmount; don't leak private files into cache/share targets. CSV/spreadsheet exports: guard against formula injection (`=`, `+`, `-`, `@`) where relevant.
- File pickers accept types but verify server-side; handle cancelled/rejected pickers gracefully; show progress/cancel for long uploads.

## 5. Third-party code, iframes and links

- Minimize third-party scripts/CSS/fonts/iframes; self-host fonts/assets where possible. If a CDN/third-party is necessary, pin versions, use SRI (`integrity` + `crossorigin`) for static assets that support it, document privacy/CSP impact, and monitor supply chain.
- Don't embed untrusted pages; if iframe needed, `sandbox` least privileges, `allow` feature policy, `referrerpolicy`, explicit CSP `frame-src`; embed provider-native content respecting origin boundaries.
- External links: `rel="noopener noreferrer"` with `target="_blank"` (modern browsers imply noopener but be explicit), never pass sensitive data in query strings/referrer; render URLs safely and indicate destination when needed.
- `postMessage`: validate `event.origin` and `event.source`; use explicit target origin on send, never `*` with sensitive data; schema-validate message payloads.
- Service workers: scope least privilege; only cache public shell/hashed assets; never cache `/api/*`, auth HTML, private responses, range/stream requests or cross-origin responses; verify cache keys and cleanup don't leak across accounts; serve SW/script from same origin and update safely. Do not install untrusted workers; check CSP `worker-src`.
- Keep dependencies patched: run `npm audit`/ecosystem equivalent; review lockfile changes; avoid unmaintained packages for auth/sanitization/crypto/rendering.

## 6. Privacy, errors and logs

- Never display raw stack traces, database errors, filesystem paths, internal hostnames or secrets; map server errors to safe user-facing messages and log details server-side with request IDs.
- Collect/retain only necessary telemetry; redact tokens/emails/private queries; don't send private document/audio/file contents to analytics/error trackers. Disclose external requests/permissions in plain language.
- Synthetic fixtures only in tests/demos/screenshots; never commit real household/personal data, credentials, private URLs, auth stores or production database dumps. Use `.env*` ignored patterns and secret scanning.
- Clipboard/share/download: require user gesture; don't auto-copy secrets; show clear preview/confirmation for sharing private data.
- Security review evidence: list headers/CSP tested, auth/CSRF checks, upload/sanitization paths, cache/offline contents inspected, dependency audit results and residual risks. When a security review is requested, do not silently change unrelated UX while auditing.
