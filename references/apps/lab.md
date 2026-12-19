---
app: lab
name: Lab / Ask Lab
status: reviewed (Lab session, 2026-12-20; Ask Lab UI/PWA future; scope split)
workspace: Speak (Ask Lab backend/embed) + Homelab (config/deploy); future standalone repo TBD
stack: Ask Lab UI not implemented. If added inside Speak → Go-embedded vanilla HTML/CSS/JS. Standalone Lab app (future, unapproved) → default SvelteKit 3 / Svelte 5.
pwa_tier: Tier-1 shell target only if a UI is built; no Ask Lab UI/PWA exists today
sources:
  - Speak/backend/voice.go
  - Speak/backend/voice_session.go
  - Speak/backend/notification.go
  - Speak/backend/main.go
  - Speak/frontend/embed.go
  - Speak/docs/ASK-LAB.md
  - Speak/AGENTS.md
  - Homelab/infrastructure/asr/README.md
  - Homelab/infrastructure/l3b/Caddyfile
  - Homelab/infrastructure/homepage/README.md
  - Homelab/infrastructure/homeassistant/HOMELAB-UI.md
  - Homelab/infrastructure/homeassistant/DESIGN.md
  - Homelab/infrastructure/homeassistant/PRODUCT.md
  - contributions/lab.md
---

# Lab / Ask Lab profile

Reviewed with the Lab session on 2026-12-20 (`contributions/lab.md`). The Lab profile is deliberately split; **no Lab app repository or design identity exists yet**.

## Scope decision

| Surface | Current state | Katachi ownership |
| --- | --- | --- |
| **Ask Lab request/result UI** | Backend-only: optional owner-keyed `POST /v1/voice/requests` in Speak, iPhone Shortcut, async Assistant work, phone push. No web UI/PWA, no read/status API. | **Owned in principle as a future UI surface**, only after owner-auth/read API/product decisions. If placed in Speak, use Speak Go-embed stack; standalone PWA needs a new repo. |
| **Homelab portal / Homepage replacement** | Live third-party Homepage 2.10.0 configured in Homelab (`infrastructure/homepage`, custom CSS/JS). No Svelte app/package exists. | **Future idea only**, not approved/current. Any new standalone app would default to SvelteKit and require explicit owner commission. |
| **Ask Lab + Homelab console combined** | No spec, auth model or code; proposed new repo (not created). | Future idea only; don't assume or start implementation. |
| **Home Assistant dashboards** | Native HA views as YAML/config in Homelab; owner approved native cards/theme, no custom CSS/frontend. | **Excluded**: provider-native UI is a contract; do not skin with Katachi tokens. |
| **Immich UI / other provider UIs** | Upstream app UI; Homelab handles deploy/upgrade. | **Excluded** unless a new owned app is explicitly commissioned. |
| Architecture SVGs/Excalidraw diagrams | Documentation assets in Homelab. | Documentation, not app UI. |

- **No Lab design identity exists.** Do not derive tokens from Speak, Homepage, Home Assistant, Orva, Cairn or Reader. Do not cite `Homelab/PRODUCT.md` or archived design surface briefs as Lab identity — they are AC-dashboard/architecture scoped.
- **Single-repo boundary:** Ask Lab backend lives in Speak while deployment/Caddy/runbook and Homepage/HA config live in Homelab. Split cross-repo work explicitly: a Speak task owns backend/frontend; a Homelab task owns config/deploy/runbook; do not casually edit both from one app task. Future standalone UI gets its own repo.

## Ask Lab product truth (backend, current)

- Endpoint: `POST /v1/voice/requests` in Speak, enabled only when separate voice key (≥32 chars, not transcription key) is configured; exposed by Caddy only as POST + Bearer + body ≤8 KB. JSON strict; `id` matches `^[A-Za-z0-9-]{16,64}$`; text non-empty ≤4000 chars.
- Outcomes: `202 {id,status:"accepted"}` only after durable disk write; same ID + same transcript digest → idempotent 202; same ID + changed transcript → `409`; queue cap 128 → `429`; bad input/key/method `400/401/405`.
- Worker: durable jobs drive OpenCode Assistant prompt with fixed message ID `msg_voice_<request-id>` and `delivery:"queue"`, wait, scan reply; approval-needed notified once; fallback messages for unverified/failed; Markdown stripped to plain text, lists/line breaks kept, trimmed to 420 Unicode runes; full reply stays in OpenCode chat. Notification via Home Assistant mobile service or ntfy, title `Ask Lab`; duplicate push possible on crash after provider accept. Session recreation only on authoritative OpenCode `404 SessionNotFoundError`; submitted/uncertain requests are never replayed. Completed jobs retain metadata + digest ~24 h.
- **There is no browser GET/status/result API and no browser auth model.** Any Ask Lab web UI requires a new owner-authenticated read/status API first; don't fabricate progress percentages/live thinking or leak queue internals. `accepted` ≠ immediate completion; explain async delivery and that the full answer remains in Assistant chat.

### Future Ask Lab screens (not implemented)

- Minimal owner-authenticated view: accepted, pending/processing, approval-needed, notified/result status, unverifiable/expired, failed, with copy action? (only if read API returns result), idempotent retry with same ID, offline-needs-connection, links/instructions to full Assistant chat.
- Never expose voice key or OpenCode upstream credentials to browser/storage/service worker; owner-auth cookie/server proxy only. Keep prompts/results out of logs/screenshots/fixtures/offline caches; lock-screen push privacy considered.

## Design identity and shells

- **Identity unset** for any Lab UI. Capture DESIGN.md/tokens after product/owner decisions; standalone default SvelteKit 3/Svelte 5 + `#lib` + tokens.
- If Ask Lab is embedded inside Speak, it inherits Speak's Go-embed/vanilla shell/tokens (max-width ~780px, CSS vars, native `<dialog>` settings; CSP `'self'` no inline; embed/contentTypes allowlists in `frontend/embed.go` + `backend/main.go`). Don't copy Speak's existing debt (sub-44px controls, hidden `.status-sub`, missing finalizing in busy guard, stats gaps).
- Existing Homepage portal: private Tinyauth-gated single page with local icons/custom CSS/JS; custom CSS hard-codes neutral values; no PWA. Future replacement would need owner approval and its own app/tokens; don't copy third-party CSS into tokens.
- **Provider-native carve-out:** Home Assistant/Immich and similar provider apps keep their native UI/theme/config. Katachi doesn't reskin them; only deployment/config verification applies.

## PWA and privacy model (if a UI is built)

- Tier 1 shell-only; current status is **no manifest, no service worker, no offline page, no PWA** in Speak/Lab.
- If added to Speak: extend `frontend/embed.go` globs + `backend/main.go` `contentTypes`/routes for `.webmanifest`/icons, external registration JS only, Go/build-stage precache versioning (no Node runtime); cache name `speak-shell-<version>` cleaned on activate; cache only public shell/hashed assets/offline fallback.
- **Never cache** `/api/*`, `/v1/*` (esp. `/v1/voice/requests`), `/api/health`, `/api/stats`, recordings/transcripts, IndexedDB, Ask Lab request/result content, authenticated pages, cross-origin/range responses. Offline page says Ask Lab needs a connection; do not queue requests offline without a new idempotent design.
- Update waits; inline “Reload for update”; centralized busy predicate covers active recording/paused/uploading/transcribing/queued/finalizing + pending/unsent form state; never auto-reload mid-work; first install is not update.
- Standalone private Lab app: owner-authenticated server-side session; server-side API proxy; no shared voice key/OpenCode credentials in browser; Tier-1 SW rules; logout clears owner preferences; no private internal URLs in manifest/offline shell.
- Physical microphone/wake-lock/HA push/camera checks remain hardware-only.

## Verification

- Speak checks (if Ask Lab embedded): `go test ./...`, `go vet ./...`, `node --check frontend/app.js`, `node --check frontend/stats.js`, `node --check frontend/theme.js`, `bash -n single/run.sh`, `git diff --check`; production image smoke `/`, `/stats`, `/api/health`, `/api/stats`, keyed endpoints and Ask Lab boundary tests using isolated temporary state/sessions (delete created test sessions). Don't rely on stale `Makefile VERSION`/missing checks.
- Homelab config checks: `scripts/stack config dashboard`, `scripts/stack ps dashboard`, `git diff --check`; architecture rebuild checks if inventory/docs changed. Homepage UI requires real browser checks via Playwright CLI against private authenticated origin; `infrastructure/l3b/verify-homepage.py` is stale (expects retired container) — don't use as gate. HA verification requires protected runtime config and `verify-homelab.py` has stale sensor caveats; never print credentials.
- Future standalone app: SvelteKit checks + `npm run test:e2e` + `node scripts/check-pwa.mjs --root <app> --tier shell`; do not claim these exist.
- PWA static checker does not verify Go embed allowlists/routes/headers/CSP — pair with manual/smoke checks.

## Decisions still required before Ask Lab UI implementation

1. Owner-approved UI scope: Ask Lab inside Speak vs standalone app (default SvelteKit) vs Homelab portal; screens and auth boundary.
2. Read/status/result API and retention/redaction rules; browser session owner auth.
3. Design identity/DESIGN.md/tokens.
4. PWA tier/offline semantics; notification/answer privacy.
5. Eval case for Lab content (draft `lab-ask-status` remains provisional until API/auth exist).
