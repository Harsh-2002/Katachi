# Lab / Ask Lab contribution — Katachi v0.1 profile review

Evidence read: `SKILL.md`, `house-rules.md`, `pwa.md`, `verification.md`, `apps/lab.md`, `apps/speak.md`, `stacks/sveltekit.md`, `stacks/vanilla-go-embed.md`; `Speak` repository (`docs/ASK-LAB.md`, `AGENTS.md`, `backend/main.go`, `backend/voice.go`, `backend/notification.go`, `backend/voice_session.go`, tests, `frontend/*`, `Makefile`); `Homelab` repository (`infrastructure/asr/README.md`, `infrastructure/l3b/Caddyfile`, `infrastructure/homepage/**`, `infrastructure/homeassistant/**`, `PRODUCT.md`, `.impeccable/**`, `AGENTS.md`). Nothing was edited or executed as a test in this contribution.

## 1. Scope: what the Lab/Katachi profile should own

**Recommendation:** split the profile into two clearly labelled tracks:

1. **Ask Lab UI/PWA — owned in principle, not implemented.**
2. **Future Homelab portal/console — a future idea, not an approved app.**
3. **Home Assistant dashboards and Immich UI — explicitly out of scope for Katachi/Lab redesign.**

| Surface | Current reality | Repo / stack | Katachi ownership |
| --- | --- | --- | --- |
| **Ask Lab request/result UI** | Backend-only today: optional owner-keyed `POST /v1/voice/requests` in Speak, iPhone Shortcut submission, async Assistant processing, phone push delivery. No browser UI, no status/history API, no PWA. | `/home/dev/Speak` — Go backend + embedded vanilla HTML/CSS/JS (`frontend/embed.go`, explicit `contentTypes` and routes in `backend/main.go`). | **Own** as a future UI surface, but only after product/auth/API decisions. If added inside Speak, keep Speak's Go-embedded vanilla stack. If built as a standalone Svelte PWA, create a new repo/app rather than mixing stacks. |
| **Homelab portal / Homepage replacement** | Live private Homepage portal at v2.10.0, configured from `Homelab/infrastructure/homepage/config/` plus custom CSS/JS in `infrastructure/l3b/homepage/`; third-party Next.js app, not Svelte, no Katachi token system. | Existing config lives in `/home/dev/Homelab`; no Svelte app or package exists. A replacement would need a new app repo. | **Future idea only.** The profile may record the likely capability set and design constraints, but must not present it as approved or as current implementation. |
| **Ask Lab + Homelab console combined app** | No spec, auth model, or code exists. | Proposed new repo (e.g. `/home/dev/Lab`, not created), SvelteKit 3 + Svelte 5 + TypeScript strict + `adapter-node` if the owner confirms a standalone private app. | **Future idea only.** Do not start from this assumption. |
| **Home Assistant dashboards** | Live native Home Assistant views stored as YAML in `Homelab/infrastructure/homeassistant/`: Cameras, Nodes, AC Control/Care, Quick, Smart Plugs. Owner explicitly chose native HA cards/theme, no custom CSS/theme/frontend; reviewed views were accepted. | Home Assistant owns the UI; Homelab repo owns YAML/config only. | **Not a Katachi app surface.** Preserve native HA behavior and owner-approved layouts; do not replace or theme with Katachi tokens. |
| **Immich UI** | Upstream Immich web/mobile UI; Homelab handles deployment/upgrades. | Upstream application; no custom UI repo. | **Out of scope.** No evidence of an Immich replacement request; deployment/upgrade work stays Homelab operations. |
| **Other service UIs / architecture diagrams** | Other apps use their own provider UI; architecture SVGs/Excalidraw are documentation, not app UI. | Provider repos / `Homelab/docs/architecture`. | **Out of scope** unless a new owned application is explicitly commissioned. |

**Proposed screens (all future/proposed, not existing):**

- **Ask Lab inside Speak (if chosen):** a minimal owner-authenticated presentation for accepted request state, pending/processing/approval-needed state, delivered result status, unverifiable/expired state, retry using the same request ID, inline network/error states, and a clear link/instruction to the full result in the Assistant chat. It **cannot** promise live progress or history until a read/status endpoint exists.
- **Standalone Lab PWA (if chosen):** Ask Lab view/status plus, only if combined by owner decision, a Homelab launcher/overview approximating the current portal groups (Overview, Control, Storage, Media, Applications, Network). This is a proposed screen map, not an approved design.
- Existing Speak screens are `/` Voice notes and `/stats`; there is no Ask Lab screen, and `docs/RUNBOOK.md` explicitly states there is no PWA/manifest/service worker.

**Important boundary:** Ask Lab is already usable through the iPhone Shortcut and push notifications. A web UI/PWA is optional product expansion, not a prerequisite for Ask Lab's current function.

## 2. Corrections and additions to `references/apps/lab.md`

### Frontmatter and sources

- Change `status` from "scope pending Lab session confirmation" to something like **"scope reviewed; Ask Lab UI/PWA future, Homelab portal future, HA/Immich excluded"**.
- `workspace` should name **Speak for Ask Lab backend**, and **Homelab for deployment/native HA/Homepage config**; a standalone UI repo is **TBD/new**.
- Do not describe the stack as "likely Svelte" without qualification. Current reality:
  - Speak is **Go + embedded vanilla HTML/CSS/JS**, no Node runtime, no package.json/Svelte/Vite scaffold.
  - Homelab is a configuration/scripts/runbooks repo; it has no Svelte app, no app `package.json`, and no design-token system for a Lab app.
- `Homelab/PRODUCT.md` is explicitly **AC-dashboard-scoped** and says it does not replace requirements for other services/interfaces. It is not a Lab product source.
- `Homelab/.impeccable/config.json` is a detector configuration, and `.impeccable/surfaces/` contains architecture-diagram and AC-dashboard briefs only. They are not Lab identity sources.
- Add actual evidence sources:
  - `Speak/backend/voice.go`, `voice_session.go`, `notification.go`, `voice_test.go`, `voice_session_test.go`, `notification_test.go`, `backend/main.go`, `frontend/embed.go`, `frontend/theme.js`, `docs/ASK-LAB.md`, `AGENTS.md`, `Makefile`.
  - `Homelab/infrastructure/asr/README.md`, `infrastructure/l3b/Caddyfile`, `infrastructure/homepage/README.md`, `infrastructure/homepage/config/*`, `infrastructure/l3b/homepage/custom.css`, `custom.js`, `infrastructure/l3b/dashboard.compose.yaml`, `infrastructure/homeassistant/HOMELAB-UI.md`, `DESIGN.md`, `dashboard-homelab.yaml`, `dashboard-samsung-ac.yaml`, `FRIGATE-AND-NODES.md`, `PRODUCT.md`.
- Keep `pwa_tier: shell target (Tier 1) — not implemented`; clarify that **Ask Lab has no UI/PWA today** and Speak itself has no manifest/service worker.

### Product truth and request lifecycle corrections

Replace the short state summary with the actual backend contract:

- **Submission endpoint:** `POST /v1/voice/requests`, enabled only when the separate voice key is configured; registered in `backend/main.go` (`voiceFromEnv`, `voice.submit`, background `voice.run`).
- **Input/limits:**
  - JSON body only, strict unknown-field rejection; body limit 8192 bytes.
  - `id` matches `^[A-Za-z0-9-]{16,64}$`; transcript non-empty and ≤4000 characters.
  - Authorization is a separate voice key (≥32 characters); not the transcription key.
  - Caddy additionally restricts this path to POST, requires a Bearer header, and caps the body at 8 KB.
- **Immediate outcomes:**
  - `202` with `{id, status:"accepted"}` only after durable disk write (`CreateTemp` + fsync + rename + directory fsync).
  - Same ID + same transcript digest returns idempotent `202`.
  - Same ID with different transcript returns `409`.
  - Queue cap is 128: `429`.
  - Invalid input/key/method maps to `400/401/405`.
- **Worker lifecycle (internal, not a browser API):**
  - Job files are stored in the voice state directory; pending jobs contain the text. Completed jobs are cleared to metadata + transcript digest and removed after roughly 24 hours.
  - The relay submits to the configured OpenCode Assistant chat via `/api/session/{session}/prompt` with fixed message ID `msg_voice_<request-id>` and `delivery: "queue"`; waits on the experimental session wait endpoint; then scans messages for the matching turn.
  - Approval state is notified once while submitted: `Approval needed. Open the Assistant chat to review the request.`
  - Fixed fallback result messages include `Assistant finished. Open the chat for details.`, `Assistant did not finish the request. Open the chat for details.`, and `Could not verify completion. Check the Assistant chat before repeating this request.`
  - Notification body is Markdown-stripped to plain text, preserving line breaks/lists, then trimmed to **420 Unicode runes** after conversion; the full reply remains only in the OpenCode chat.
  - Notification channels are Home Assistant mobile notification or ntfy; title is `Ask Lab`; duplicate push is possible if Speak crashes after the push provider accepts delivery.
  - Session recreation is only allowed on authoritative OpenCode `404` with `SessionNotFoundError`; a submitted or outcome-uncertain request is never replayed to a replacement chat. The deleted-session outcome reports that completion could not be verified.
  - There is **no GET/list/status/result endpoint** and no browser-facing Ask Lab API. The `jobs()` reader is an internal queue mechanism only.

- **UI implication:** a future Ask Lab screen needs a new authenticated read/status API and an owner-auth model first. Displaying `accepted` must not imply immediate completion; show "accepted" plus delivery expectations, and never fabricate progress percentages or a live “thinking” state.

### Design identity and shell

- **Ask Lab identity is unset.** `lab.md` correctly says not to inherit Orva/Cairn/Reader, and this review confirms there is no Lab `DESIGN.md` or token source. Do not derive Lab tokens from Speak's tokens, Homepage's neutral custom palette, or Home Assistant's theme.
- **Speak shell facts** (if Ask Lab is embedded there): Go-embedded static UI, public origin, existing pages `/` and `/stats`, max-width ~780 px, mobile-first full-height shell, custom tokens in `frontend/app.css` with duplicated tokens in `stats.css`, native `<dialog>` settings sheet, CSP `'self'` with no inline scripts/styles. Existing debt must not be copied into Lab rules: several controls are below 44 px, `.status-sub` hides offline/privacy copy at narrow widths, `stats.js` lacks theme/OS listeners, and the busy guard omits `finalizing`.
- **Homepage shell facts** (if future portal is considered): single private Tinyauth-gated portal page with configured groups and local icons; custom CSS hard-codes neutral light/dark values over third-party classes; custom JS follows OS theme; no PWA. Anything beyond this is unapproved.
- **Home Assistant shell facts:** native HA sidebar/dashboard surfaces; no local visual tokens defined by Homelab (`infrastructure/homeassistant/DESIGN.md` explicitly inherits HA's active theme); owner asked to preserve native cards and avoid explanatory helper cards on reviewed views.

### Offline/PWA tier

- Keep **Tier 1 shell-only target** for any future Ask Lab UI.
- State current status explicitly: **no manifest, no service worker, no offline page, no install prompt** in Speak today (`docs/RUNBOOK.md` confirms; `frontend/embed.go` globs do not include `.webmanifest`, and `backend/main.go` `contentTypes` has no `.webmanifest` entry).
- Do not commit to offline queuing of Ask Lab requests. The current contract is online submission with durable server-side idempotent state; an offline UI should clearly say the request needs a connection unless a new queue design is approved.
- If added inside Speak, it shares Speak's origin and CSP, so PWA assets must be added to **both** `frontend/embed.go` patterns and `backend/main.go` extension/contentType maps/routes, with external registration JS (no inline scripts) and Go/build-stage versioned precache generation—no Node runtime.

### File and commit references

- Ask Lab backend and docs: Speak commits `44715c8` (optional Ask Lab voice requests), `03167a3` (route to Assistant and mobile results), `873696d` (harden notifications/session recreation); current HEAD `9cf8d12`.
- Homelab integration: commit `9a2fbba` (Caddy Ask Lab route, runbook, inventory), `2e14fe3` (Speak runbook pointer).
- Homelab Homepage: `infrastructure/homepage/README.md`, `infrastructure/l3b/dashboard.compose.yaml`, `infrastructure/l3b/homepage/*`.
- Home Assistant native dashboards: `infrastructure/homeassistant/HOMELAB-UI.md`, `DESIGN.md`, `PRODUCT.md`, `dashboard-homelab.yaml`, `dashboard-samsung-ac.yaml`.
- Third-party UI rejection precedent: Homelab commit `3257008` removed the BookOrbit deployment after UI rejection; commit `8ea62bb` deployed the owned Reader app. Use as context, not as proof of an approved Homelab console spec.

## 3. Hard-won UI/PWA lessons for house/stack notes

1. **Do not skin a third-party app when the owner rejects its interaction model.** BookOrbit was removed completely after the owner rejected its UI, and Reader was built as an owned Svelte app instead. Evaluate the product fit and interaction model before investing in auth/data integration; once rejected, remove the deployment/clients rather than papering over it with CSS. Conversely, do not replace provider-native UI that the owner explicitly wants preserved (Home Assistant).
2. **Home Assistant native UI is a contract, not a design starting point.** The owner accepted native HA cards/theme, rejected explanatory helper cards, and `Homelab/PRODUCT.md`/`DESIGN.md` explicitly forbid custom CSS, themes, third-party cards, or a separate frontend to imitate another app. Katachi should mark native-provider surfaces as excluded rather than applying token/palette rules to them.
3. **Async voice relays need honest state copy, not live-progress fiction.** Ask Lab is `202 accepted` → durable server queue → async Assistant work → phone push; there is no client-visible progress stream. A UI must distinguish accepted, waiting, approval-needed, notified, unverifiable/expired, and failed/refused states, explain that the full answer stays in the Assistant chat, warn that push is truncated/plain text, and expose idempotent retry with the same request ID. Duplicate pushes and unverifiable outcomes are documented edge cases, not errors a UI can silently hide.
4. **Write-only backends block UI work.** Ask Lab exposes only `POST /v1/voice/requests`; there is no read/status/result endpoint and no browser session model. Adding screens before an authenticated API contract exists would force mock state or leak queue internals. Do not start UI implementation before defining the read/auth API and retention/redaction behavior.
5. **Never move owner-only secrets or private request content into the browser/PWA.** The voice submission key is held by the iPhone Shortcut/private transfer; it must never be bundled into public Speak frontend assets, `localStorage`, IndexedDB, or service-worker caches. A browser Ask Lab screen on the public Speak origin would need a separate owner-authenticated/private boundary; otherwise it must not exist. Keep private prompts/results out of logs, screenshots, fixtures, and offline caches; lock-screen preview privacy matters because pushes can contain private replies.
6. **Reused shells carry existing debt, and old verifiers drift.** The current Speak shell has sub-44 px controls, hidden essential `.status-sub` copy on narrow screens, and a busy predicate that misses `finalizing`; reusing it for Ask Lab would inherit these unless fixed. Homelab's `verify-homepage.py` is historical and expects a retired container; verify rendered UI with the current Playwright CLI and production build, never by citing an obsolete script. There is also no maintained synthetic-fixture screenshot workflow for live Home Assistant/Homepage surfaces; private live captures are currently local-only and Git-excluded.

## 4. Safe PWA / offline / update / secret model

- **Tier:** Tier 1 shell-only for any future Ask Lab UI; no Tier 2 document/offline dataset. Current Speak has no PWA at all.
- **Same-origin/embed rules for Speak:** if UI/PWA is added in Speak:
  - Extend `frontend/embed.go` and `backend/main.go` (`contentTypes`, explicit routes, no-cache for service worker/manifest) together; today `.webmanifest` and generated icon assets are not covered.
  - Keep CSP `'self'` without inline scripts/styles; register the service worker from an external JS file only in production.
  - Cache only the public app shell, hashed static assets, icons, and offline fallback. **Never cache** `/api/*`, `/v1/*` (especially `/v1/voice/requests`), `/api/health`, `/api/stats`, audio blobs/recordings/transcripts, IndexedDB entries, Ask Lab request/result content, authenticated pages, or cross-origin/range responses.
  - Offline navigation returns a static offline page explaining Ask Lab needs a connection; do not queue requests unless a new idempotent offline design is explicitly approved.
  - Update install waits; show inline “Reload for update” in Settings/About; centralized busy predicate covers Speak recording/paused/uploading/transcribing/queued/**finalizing**, plus Ask Lab pending/unsent form state; first install is not an update. Do not auto-reload during active work.
  - Version cache as `speak-shell-<version>`; activate deletes only Speak's old caches.
- **Standalone private Lab app (if ever approved):** private owner-authenticated origin (server-side session cookie); server-side proxy/API for Ask Lab; never expose a shared voice key or OpenCode upstream credentials to JavaScript. Same Tier 1 SW rules; no private data in cache; no private internal URLs in the shell/manifest/offline page; logout clears owner preferences; synthetic fixtures only.
- **Homelab portal consideration:** if Homepage is ever replaced, put it behind owner auth, treat service names/status/config and widget data as private, keep widget credentials server-side, and make all data requests network-only with no SW caching. Never proxy or embed Home Assistant long-lived tokens in browser code; Home Assistant and Immich keep their own native clients/PWAs. Existing Homepage custom CSS should not be copied into a token system without a new owner-approved design.
- **Physical-device limit:** browser emulation can verify shell/offline/update behavior only; Speak microphone/wake-lock/recording and HA push/camera behavior remain physical-device checks and must be reported as untested when not performed.

## 5. Exact verification commands and pass criteria

None of these were run in this research-only pass.

### Speak (`/home/dev/Speak`)

```bash
cd /home/dev/Speak
go test ./...
go vet ./...
node --check frontend/app.js
node --check frontend/stats.js
node --check frontend/theme.js
bash -n single/run.sh
git diff --check
```

- **Pass:** all commands exit 0; `go test ./...` includes the voice, notification, and session lifecycle tests (`voice_test.go`, `notification_test.go`, `voice_session_test.go`). Do not rely on `make test`: it omits `stats.js`/`theme.js`, and `Makefile` still has `VERSION ?= 1.7.4` while Dockerfile/compose use `1.7.8`.
- **If UI/backend/image changed:** build the production image with `docker build --network host -t speak:1.7.8 .` (requires the local CrispASR base image), run it against pinned read-only models, and smoke `/`, `/stats`, `/api/health`, `/api/stats`, keyed transcription modes, and Ask Lab boundaries. Ask Lab integration checks must use isolated temporary state/sessions and delete only sessions they create; verify durable 202 acceptance, idempotent same ID+text, 409 on changed text, 401/405/429 behavior, notification plain-text truncation, no replay after uncertain submission, and session replacement only on authoritative `SessionNotFoundError`.
- **PWA gate after implementing PWA:** `node /home/dev/Katachi/scripts/check-pwa.mjs --root /home/dev/Speak --tier shell` should exit 0. It currently fails by design because no manifest/service worker exist; it does not verify Go embed lists, route exposure, MIME types, CSP, or auth gating, so combine it with production smoke and browser checks.
- **Browser QA:** Playwright CLI at 320×568, 390×844, 768×1024, 1024×768, 1440×900; light/dark and system pre-paint; 200% zoom; no horizontal overflow, no console errors, visible focus/labels, ≥44px coarse targets, reduced motion; offline page and update-waiting behavior; no private/API responses in Cache Storage.

### Homelab (`/home/dev/Homelab`)

```bash
cd /home/dev/Homelab
scripts/stack config dashboard       # Compose validation for Homepage stack
scripts/stack ps dashboard           # container Up; note dashboard Compose has no healthcheck
git diff --check
```

- For Homepage UI, use current Playwright CLI against the authenticated private origin (desktop + phone, light/dark): all configured service groups/tiles render, `/icons/` assets load, no widget/API error text, no console errors, no overflow. **Do not use `infrastructure/l3b/verify-homepage.py` as a gate**: its own header says the browser section expects the retired `playwright` container.
- For Home Assistant dashboard/read-only checks, the documented command is:

```bash
/tmp/samsung-ac-investigation-venv/bin/python infrastructure/homeassistant/verify-homelab.py
python3 infrastructure/agents/check-integrations.py
```

  This requires the local read-only HA check environment and protected runtime config; it must never print credentials or URLs. Caveat: `verify-homelab.py` still asserts the legacy 27 `px10/px20/px30` sensors and two Homelab views, so it may be stale after the single-node Nodes rewrite—verify before treating failures as regressions. The script sends no camera recording/detection or appliance control commands on the success path.
- If Lab work changes Homelab inventory/architecture docs:

```bash
node docs/architecture/build.mjs
node docs/architecture/excalidraw-build.mjs
node docs/architecture/check.mjs
node docs/architecture/check-topology.mjs
```

  These regenerate files and should only be run as part of the scoped change, then `git diff --check` must pass.

### Future standalone Lab app (no repo exists today)

Use the house SvelteKit checks (`npm run check`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`) plus `node /home/dev/Katachi/scripts/check-pwa.mjs --root <new-app> --tier shell` (exit 0) and the same Playwright CLI matrix. Do not claim these exist until the app is created.

## 6. Conflicts or gaps in Katachi v0.1 for Lab/Homelab

1. **Single-repo operating rule conflicts with Lab's cross-repo reality.** `SKILL.md` says “work only in the target app repository; never edit another app or the Homelab repository from an app task,” but Ask Lab backend lives in `Speak` while deployment/Caddy/runbook and any Homepage/HA changes live in `Homelab`. The Lab profile needs an explicit cross-repo boundary or split into Speak-owned vs Homelab-owned tasks.
2. **`lab.md` cites mis-scoped Homelab evidence.** `Homelab/PRODUCT.md` is AC-dashboard-only; `.impeccable/config.json` is detector configuration; `.impeccable/surfaces/` contains architecture and AC briefs only. There is no Lab design identity, token file, or Svelte app in either repo. Replace these references with actual Ask Lab/Homepage/HA sources and mark identity as unset.
3. **No native-provider carve-out.** Katachi's token/theme/verification rules conflict with the owner-approved Home Assistant contract (native HA UI owns theme/tokens; no custom CSS/theme/frontend) and with Immich/provider-native UIs. Add a “provider-native, configuration-only” category or explicitly exclude HA/Immich from Katachi app profiles.
4. **Privacy rule conflicts with existing live-surface verification practice.** `SKILL.md`/house rules say never put household data in screenshots; Homelab's accepted HA review used live private captures kept locally and Git-excluded. Define a clear exception or rule: synthetic fixtures for shared/committed artifacts, owner-only local verification allowed only under protected/ignored paths, never committed or shared.
5. **PWA tier assigned before a surface exists.** The PWA table lists Lab/Ask Lab as Tier 1 shell target, but Ask Lab has no UI and Speak itself has no manifest/SW. State “target if a UI is built” and decide ownership if Ask Lab is added to Speak (Speak profile owns the Go-embed PWA; Lab profile owns Ask Lab content; avoid duplicate rules).
6. **Ask Lab browser auth and read API are unspecified.** The profile lacks guidance for an owner-only web surface on a public origin: no current browser auth, no read/status endpoint, and the voice key must stay out of the browser. Add a prerequisite/decision gate for any Ask Lab UI.
7. **Static PWA checker gaps for Go-embedded apps.** `check-pwa.mjs` searches candidate paths, but does not verify `frontend/embed.go` globs, `backend/main.go` `contentTypes`/routes, no-cache headers for SW/manifest, CSP no-inline compatibility, or manifest links in `stats.html`. Add these manual checks/stack notes for Speak.
8. **Verification doc drift and stale Homelab checks.** `verification.md`'s Speak command list omits `stats.js`/`theme.js` checks that exist in the repo/stack recipe; `Makefile` is stale; `verify-homepage.py` depends on a retired container; no maintained Homepage browser verifier exists. Document actual commands and mark stale scripts explicitly.
9. **Missing design/identity and eval coverage for Lab.** `lab.md` still ends with “work still needed” for scope, screens, DESIGN/profile, and eval; no Lab identity proposal or owner-confirmed screen list exists yet, and no eval case exists for Ask Lab/Lab triggers.