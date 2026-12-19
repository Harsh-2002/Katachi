---
app: lab
name: Ask Lab / Lab
status: scope pending Lab session confirmation
workspace: Homelab / Speak
stack: TBD by Lab/STT; likely Svelte (new) or Speak embedded UI depending scope
pwa_tier: shell target (no dedicated UI/PWA yet)
sources:
  - Speak/docs/ASK-LAB.md
  - Homelab/PRODUCT.md
  - Homelab/.impeccable/config.json
  - Homelab/.impeccable/surfaces/
---

# Lab / Ask Lab profile

**Scope is not yet established from the Lab session.** Current evidence:
- **Ask Lab** exists as an optional owner-only Speak endpoint (`POST /v1/voice/requests`) plus iPhone Shortcut and push notifications (Home Assistant/ntfy). It has **no dedicated web UI/PWA** today. Requests are accepted, queued to an OpenCode Assistant chat, and final replies are pushed/stripped to plain text (~420 runes). Speak's STT session confirmed Speak owns its existing `frontend/` pages + Go embed; Ask Lab UI/PWA scope belongs to this Lab profile pending confirmation.
- The **Lab** OpenCode session runs from the Homelab workspace and also touches Homelab/Immich/Home Automation and infrastructure UI concerns. The owner previously expressed wanting a new Svelte UI with PWA rather than existing third-party UI; confirm whether Katachi's Lab profile covers Ask Lab's UI/PWA, the Homelab console/dashboard, or both.
- VoxNexus was dropped from Speak (no UI/route/model); do not include it in Speak/Lab assumptions unless the owner re-authorizes it.

## Current Ask Lab functional truth (from `Speak/docs/ASK-LAB.md`)

- Request states: accepted (202) → pending in persistent state → final reply delivered via push/notification, or failure/duplicate-push edge cases.
- Requires separate voice key; reuses same request ID and transcript for retries; OpenCode chat recreation idempotent; notifications plain text.
- UI must not promise instant results, expose private prompts/results in logs/screenshots, or reuse transcription key; offline state should say request needs connection.
- If a web UI is added, place it in the owning repo confirmed by Lab/STT sessions (likely Speak frontend or a new Svelte app) and define its PWA tier as **shell only** unless explicit offline queue design exists.

## House direction for Lab surfaces

- Apply house rules + stack recipe chosen after scope confirmation: new UI → SvelteKit 3/Svelte 5; embedded Ask Lab → Speak's vanilla Go embed or approved Svelte adoption.
- Visual identity must be defined with Lab session; don't inherit Orva/Cairn/Reader skin. Capture a `DESIGN.md`/profile once decided.
- Requests/results surfaces: clear status (accepted/pending/result/unreachable/expired), copyable text, retry semantics with same ID, safe sanitized Markdown, notification-status explanation, inline errors, mobile-first.

## Work still needed

1. Lab session confirms scope (Ask Lab UI/PWA vs Homelab dashboard/console vs both), target repo, and design identity.
2. Define screens/states and PWA tier.
3. Create/update profile and `DESIGN.md`; add eval case when scope is settled.
