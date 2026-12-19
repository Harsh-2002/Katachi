---
app: buzz
name: Buzz
status: seed (pending Buzz/session review)
workspace: Buzz
stack: SvelteKit 3 / Svelte 5 / TypeScript / CSS custom properties / adapter-static
pwa_tier: full
sources:
  - Buzz/docs/research/design-rationale.md
  - Buzz/docs/research/frontend.md
  - Buzz/docs/research/offline.md
  - Buzz/frontend/src/lib/styles/global.css
  - Buzz/frontend/src/lib/state/theme-palettes.ts
  - Buzz/frontend/src/lib/state/theme.svelte.ts
  - Buzz/frontend/src/lib/state/pwa.svelte.ts
  - Buzz/frontend/static/sw.js
---

# Buzz profile

Self-hosted music library/player PWA built around Liked Songs and instant similarity, not a generic library browser. **Operate** app with a persistent media shell. Native feel comes from reserved geometry and stable controls, not animation.

## Identity

- Default palettes: **Mono** day/night (neutral grey; `#f4f4f4/#191919` day, `#141414/#f5f5f5` night). Opt-in palettes: **Classic** (sage), **Ocean** (blue), **Lilac** (violet); each has day/night roles: bg, ink, muted, faint, surface, surface-hover, surface-raised, accent, accent-hover, accent-ink.
- Tokens live in `frontend/src/lib/styles/global.css`; palette roles/tables in `theme-palettes.ts`. Lines are ink-mix derived; never hard-code palette colors in components.
- System font stack (no webfont dependency); type scale h1 1.75rem / h2 1.25rem / body 1rem / meta .8125rem / caption .75rem.
- Spacing 4/8/12/16/24/32/48; radii 8/12/16/pill; control min height 44px; fixed chrome measured in px (`--tabs` 60, `--mini-player` 64, `--rail` 72, `--sidebar` 232) so 200% text zoom cannot consume viewport.
- Breakpoints 600px and 1024px; gutter steps 430/1280/1440; content frame max 1920px. Avoid one-off spacing values.
- Flight/depth from black/ink-tinted shadows and border/hover washes; no gradients or glass decoration. Theme pre-JS defaults are Mono night; palette applied inline before paint to avoid flash. Appearance mode+palettes stored per account with local cache (`music-theme` legacy migration); signed-out defaults System+Mono.

## Shell and screens

- ~32 route files: home/library, albums, artists, genres, songs, liked, playlists, downloads, album/artist/genre/playlist detail, search, queue, now-playing (panels/backdrop/related tabs), party (room/guest/transport), radio, settings, setup, errors.
- Desktop sidebar/rail + mobile bottom tabs; persistent mini/full player with fixed geometry; native `<dialog>`/sheet patterns and safe-area handling.
- Offline/error/empty states use inline messaging, no layout shift from player; long lists virtualized or windowed where needed.
- No DESIGN.md today: `docs/research/design-rationale.md` and `frontend.md` are the design evidence; consider capturing a formal `DESIGN.md` with the Buzz session during handoff.

## PWA and offline (Tier 2)

- Multi-palette manifests in `frontend/static/manifests/*.webmanifest`; `app.html` swaps manifest links by palette/slot. Release build embeds precache manifest in `sw.js` via `build-precache.mjs`; fallback JSON fetch for old/custom builds.
- `static/sw.js`: caches only shell/precache assets, supports fallback shell/200.html, cache versioning active/pending caches; never caches API/private data. `pwa.svelte.ts` registers in production, tracks waiting updates, applies only when idle and not playing/downloading/in a Party room; Settings has manual update.
- Offline downloads model: ordered album manifests over shared verified track renditions; catalog/artwork caches; explicit downloads, no half-finished files; offline heart is read-only ("Connect to change"). See `docs/research/offline.md`.
- Audio/party operations must never be interrupted by updates or SW reloads.

## Verification and commands

`frontend/package.json`: `npm run check`, `npm run build`, Playwright tests (`npm test`, UI consistency/theme/PWA/preview-release suites); use 320px narrow reference, 600/1024 shell edges, both day/night palettes, safe areas, reduced motion, keyboard/focus. Physical iPhone standalone/background audio is separate hardware verification.

## Session contributions to merge

Confirm palette/theme model, player/shell geometry, offline download rules, PWA update gating, screen inventory, missing `DESIGN.md`, and latest Buzz-specific patterns/tests.
