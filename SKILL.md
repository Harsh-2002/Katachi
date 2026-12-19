---
name: katachi
description: "House UI and PWA design system for l3b apps and new projects. Use whenever building, redesigning, styling, or reviewing a screen, component, shell, theme, responsive layout, form, dialog, table, empty/loading/error/offline state, or PWA behavior in Reader, Buzz, Speak/STT, Ask Lab, Orva, Cairn, the firstfinger blog, or any new app that should feel native to the same operator. Covers framework choice (Svelte-first for new work), tokens and light/dark themes, navigation, mobile sheets, accessibility, PWA manifests and service workers, offline/update safety, and desktop/mobile verification. Use even when the user only says 'make this screen look right'. Do not use for backend-only work, API contracts, database migrations, or prose writing."
---

# Katachi

Katachi (`形`, form/shape) is the owner's private house design and PWA system. It makes UI decisions consistent across projects while preserving each app's own identity. It is not a generic component library and not a replacement for the `impeccable` skill — **compose with it**.

## Read first

1. Resolve the target app from the current repository. Load its profile from `references/apps/`.
2. Load `references/house-rules.md`, then the relevant stack recipe in `references/stacks/`.
3. Load the `impeccable` skill and follow its `context` + craft workflow for the target surface before editing UI. Impeccable owns per-surface art direction and craft-floor; Katachi owns house rules, app identity, PWA architecture, and completion evidence.
4. When the task touches install, offline behavior, service workers, caching, or updates, load `references/pwa.md`.
5. Before claiming completion, follow `references/verification.md` and run the scripts below.

If the repository has live token CSS, a `DESIGN.md`, and/or a design sidecar, read them alongside the profile. Live tokens, tests and rendered behavior win when docs are stale (e.g. Cairn/Orva design docs disagree with live CSS); preserve the live app, record drift as debt, and reconcile docs in a follow-up rather than implementing stale prose.

## Operating contract

- Work only in the target app repository. Cross-repo surfaces follow the app profile's ownership split (e.g. Ask Lab backend/frontend in Speak, deployment/Caddy/runbook in Homelab); never edit another app or the Homelab repository from an app task unless the request explicitly includes that repo.
- Provider-native apps (e.g. Home Assistant dashboards, Immich) are out of scope for reskinning: preserve their native UI/theme/configuration; Katachi only applies to owned interfaces or an explicitly commissioned new app.
- Tokens only: colors, spacing, radii, shadows, type and motion come from the live token source / `DESIGN.md`, never ad-hoc values in components. Keep design docs and tokens in parity (token/doc drift is a UI bug, not a license to invent values).
- Never put secrets, credentials, private bucket URLs, household data or personal documents in UI, fixtures, screenshots, or logs. Use synthetic fixtures.
- Preserve existing identity and product behavior. Refinement keeps scope; redesign replaces the visual world only when asked.
- Keep the owner's feedback loop bounded: build the complete slice first, then inspect desktop + mobile and both themes in one batched pass, fix findings in one batch, allow at most one confirmation pass, then stop polishing.
- Do not claim a platform result from emulation. Desktop Chromium/WebKit checks are not physical iPhone/Android acceptance.

## Framework and language choice

Default for **new** apps or standalone UI: **SvelteKit 3 + Svelte 5 + TypeScript strict**, scoped component CSS with shared CSS custom-property tokens, locally bundled fonts. Prefer this unless the user asks otherwise.

| Situation | Use |
| --- | --- |
| New app/site/PWA | SvelteKit 3 + Svelte 5; `adapter-node` as a service or `adapter-static` when embedded in Go/Rust; custom token CSS (no Tailwind by default) |
| Existing SvelteKit app (Reader, Buzz) | Keep app conventions; add token/PWA/house fixes in place |
| Existing Go + embedded vanilla UI (Speak) | Keep vanilla HTML/CSS/JS + Go embed; add build-time PWA manifest/precache recipe |
| Existing Vue 3 + Tailwind v4 (Orva) | Keep Vue/Tailwind CSS-first `@theme` tokens and app conventions |
| Existing React + Tailwind v4 + Radix/shadcn (Cairn) | Keep React/Tailwind/Radix and console component vocabulary |
| New UI embedded in Go/Rust service | SvelteKit `adapter-static` with base-path fallback, or vanilla if the UI is truly one page; embed hashed assets |

Never rewrite an app's framework just to match a preference. If a new project will be embedded in an existing binary, confirm build/deploy packaging before choosing the adapter.

## Modes

### 1. Build a new screen or app

1. State the product purpose, user, device context and screen mode (`Operate`, `Read`, `Persuade`, or `Experience`; homelab apps are mostly Operate/Read).
2. Select an app profile or define a new identity: palette pair (light/dark), accent, semantic colors, font families, radii, spacing, motion.
3. Create or update `DESIGN.md` and a token file before components. Use `assets/design-profile.template.md` and the app's existing pattern.
4. Build the responsive shell first (desktop, tablet, mobile), then content, then states: default, hover/focus, active, disabled, loading, empty, error, offline/unauth where relevant.
5. Add the PWA baseline from `references/pwa.md`: manifest, icons, theme-color, installable shell, offline page, service worker that never caches private/API responses unless the profile defines an explicit offline model.
6. Verify with `references/verification.md`.

### 2. Refine an existing UI

Load the app profile and current `DESIGN.md`/tokens. Run Impeccable `context` for the target route/file. Make the smallest coherent change that satisfies the request and house rules; fix token drift at the token, not in one component. Inspect rendered desktop + mobile + both themes before and after; batch findings once.

### 3. PWA implement or harden

1. Choose a PWA tier in `references/pwa.md` (shell-only or full offline with explicit downloads/sync).
2. Inspect existing manifest, icons, registration, service worker, update UI and offline routes before changing them.
3. Apply the stack recipe and run `node scripts/check-pwa.mjs --root <app> --tier <shell|full>`.
4. Exercise offline, update waiting, and unavailable-network states in a real browser; confirm no private/API response enters Cache Storage and no update reload interrupts active work.

### 4. Audit / review

Review against the app profile, house rules, accessibility, responsive widths and PWA rules. Report concrete findings with file/route and severity; do not silently redesign while auditing. Use `references/verification.md`.

## Non-negotiable house rules

- No decorative gradients, glassmorphism, marketing hero sections, generic card dashboards, nested cards, gradient text, emoji chrome, or animated flourishes. Profile-documented functional/art-derived gradients (e.g. Buzz cover-tone/progress/masks) are allowed.
- No ad-hoc hard-coded palette values in components. Every color/spacing/radius change goes through tokens; pre-paint inline mirrors are permitted only with a drift test/CSP check defined by the stack profile.
- Both light and dark themes must be complete and verified; respect system preference and explicit choice where offered. Resolve theme before first paint where stack/CSP permits; under `script-src 'self'` use an external same-origin pre-paint script, or record post-mount flash as debt; a system-only theme is valid when profile-documented.
- Every interactive control is keyboard reachable, has visible focus, a real label (or `aria-label` for icon-only), and an effective ≥44px touch hit area on coarse pointers (boxes may be visually compact with bounded tested hit areas per profile).
- Dialogs/sheets/menus/popovers have accessible labels, focus trap/restore and Escape/close. Prefer custom controls; native `<dialog>` is allowed when accessible, and a styled native `<select>` or legacy `confirm()` only where the app profile documents a tested exception. Never use native `alert()` in app UI.
- No horizontal page overflow at 320px; use dynamic viewport units (`dvh`/`svh`), safe-area insets, and real scroll containers for wide content.
- Skeleton/placeholder geometry matches loaded content; preserve loaded content on refresh; inline errors name the problem and recovery; no layout-shifting spinners.
- Motion is short (120–220ms), purposeful (state/opacity/transform; avoid animating content layout). Profile-documented shell geometry transitions (e.g. Buzz sidebar collapse 180ms, disabled on first load/reduced motion) are allowed.
- PWA service workers cache only the app shell/hashed public assets. Never cache `/api/*`, auth/session pages, document streams, credentials, or private responses; explicit offline downloads are owner-scoped. Default logout clears user data; an app profile may explicitly retain namespaced downloads with account isolation and a remove control.
- Use real content and synthetic fixtures in screenshots; never expose household data.

## App profiles

| App | Profile | Workspace | Identity |
| --- | --- | --- | --- |
| Reader | `references/apps/reader.md` | `Reader` | Daylight/Lamplight, Geist + Literata/Newsreader, sage/amber; reading library + full offline PWA |
| Buzz | `references/apps/buzz.md` | `Buzz` | Mono default + Classic/Ocean/Lilac day/night palettes; music shell/player + full PWA |
| Speak | `references/apps/speak.md` | `Speak` | Voice notes + stats, Inter + Noto Devanagari, warm off-white/near-black; Go-embedded vanilla UI, shell PWA target (reviewed) |
| Lab / Ask Lab | `references/apps/lab.md` | `Speak` / `Homelab` / new repo TBD | Reviewed: Ask Lab UI/PWA future (no UI yet, needs auth/read API), Homelab portal future idea; HA/Immich excluded |
| Orva | `references/apps/orva.md` | `Orva` | Warm graphite/violet night + paper day, Inter/JetBrains Mono; operator console, shell PWA target (reviewed; font/contrast debt) |
| Cairn | `references/apps/cairn.md` | `Cairn` | Plain-Spoken Utility: neutral Geist, hairline borders, neutral primary + neutral focus ring; React/rust_embed console, shell PWA target (reviewed; token/touch drift recorded) |
| firstfinger | `references/apps/firstfinger.md` | `firstfinger` | Hugo local theme, Geist/Geist Mono, warm-paper/charcoal monochrome signal/index brand; reading blog + archive/artifact/search, partial PWA (reviewed) |

For an app not listed, use `references/stacks/sveltekit.md` and create a profile before implementation.

## Scripts and checks

```bash
# Validate this skill package (structure, frontmatter, references, forbidden patterns)
node scripts/validate-skill.mjs

# Static PWA audit for an app (manifest/icons/service-worker cache safety)
node scripts/check-pwa.mjs --root <app-dir> --tier shell
node scripts/check-pwa.mjs --root <app-dir> --tier full
```

Run the target app's own checks too (`npm run check`, `npm run lint`, tests/build, Go/Rust tests). The scripts are gates and tripwires, not proof of design quality — inspect rendered output.

## Definition of done

A UI task is complete only when:

1. The target app's build/type/lint/tests pass (or the relevant non-UI service tests remain green).
2. Desktop + mobile at the app's reference sizes, both themes, and 320px/200% text zoom have been inspected with no overflow or clipped content.
3. Keyboard order, focus visibility/restoration, labels, contrast, reduced motion, and effective touch hit areas pass.
4. PWA requirements for the tier are met and verified when the task touches install/offline/service-worker behavior.
5. The result uses app tokens/profile identity, not generic defaults or another app's theme.
6. Evidence is recorded as commands run, routes checked and any remaining limitations. No claim beyond what was verified.
