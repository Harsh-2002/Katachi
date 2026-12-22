---
app: reader
name: Reader
status: reviewed (Reader maintainer, 2026-12-22; main@68634fe)
workspace: Reader
stack: SvelteKit 3 / Svelte 5 / TypeScript strict / custom CSS tokens
pwa_tier: full
sources:
  - Reader/DESIGN.md
  - Reader/AGENTS.md
  - Reader/docs/ARCHITECTURE.md
  - Reader/src/lib/styles/tokens.css
  - Reader/static/manifest.webmanifest
  - Reader/src/lib/pwa.svelte.ts
---

# Reader profile

Quiet single-owner reading library: **Operate** chrome with a **Read** surface. Daylight light + Lamplight dark share geometry and controls; only palette and type voice change. Book covers, reading text and annotations are the only strong color moments.

## Identity

- Light: paper `#FAF9F6`, surface `#FFFFFF`, ink `#1C1B19`, sage accent `#405E51`, soft accent `#E3EBE6`, danger `#A23E32`.
- Dark: paper `#13110F`, surface `#1F1B17`, ink `#F0E8D9`, amber accent `#D9A066`, soft accent `#3C2C1E`, danger `#E28A7E`; hairlines `#2C2620`.
- Type: Geist Variable UI both themes; titles/display Geist 600 in Daylight, Literata 500 in Lamplight; wordmark Newsreader/Literata; reading serif Newsreader (Paper/Sepia) or Literata (Night); Sans/Mono optional. Fonts bundled locally.
- Radii 6/10/12/16/999; spacing 4/8/12/16/24/32/48/64; motion 120–220ms cubic-bezier(0.2,0,0,1).
- Reading page themes are separate from app appearance: Paper (`#FBFAF8`), Sepia (`#F5EDDC`), Night (`#151311`); reader dialogs inherit tone tokens.
- Tokens: `src/lib/styles/tokens.css` is canonical; `DESIGN.md` frontmatter + rules are authoritative. Never hard-code colors in components.

## Shell and screens

- 13 routes: library, book detail, continue, notes, settings, auth login/setup, reader, offline, errors.
- Desktop collapsible sidebar; tablet top header; mobile four-tab bottom bar (Library, Continue, Notes, Settings) with accent-tinted active pill, 44px touch targets, safe areas, bottom-sheet dialogs.
- No native `<select>`/confirm/alert for app UI; inline feedback, no floating toasts; layout-matched skeletons and preserved content on refresh.
- No gradients, glass, card-dashboard wrappers, hero marketing, emoji chrome, animated flourishes.
- Hide scrollbar chrome across app scroll surfaces (sidebar body, menus, dialog bodies, notes drawer, readers, settings, horizontal scrollers) with `scrollbar-width: none; -ms-overflow-style: none;` and `::-webkit-scrollbar { display: none; width: 0; height: 0; }`; keep scrolling intact and add the same rule inside the EPUB reader stylesheet. Never use `overflow: hidden` as a substitute.
- Read mode is app-like and full-bleed on compact widths and coarse pointers: reader chrome starts hidden; tapping reveals it for PDF/EPUB/HTML/CBZ, while artifacts show a subtle top-center reveal grip and a Hide header control, and hide chrome again without reflowing content.
- Do not show a persistent bottom reading-progress line in read mode; progress lives in the reader chrome/header and saved state. Reader dynamically sets the single `theme-color` meta and root `color-scheme` to the active Paper/Sepia/Night surface (canvas colour for PDF/CBZ, page colour for reflowable/EPUB/artifact) so iOS/Android system bars blend with the reading background, then restores app appearance colour on exit; single meta tag pre-paint is owned by `static/theme.js` and runtime `theme.svelte.ts`.
- Artifacts are authored by agents and must be mobile-responsive at 320px first: `reader-artifacts` skill (with `templates/responsive-diagram.html`) and MCP server instructions enforce viewport meta, fluid wrapping layouts, diagrams that scale with viewBox or pan in a contained hidden-scrollbar scroller, never hiding core visuals on mobile, and checking `scrollWidth <= innerWidth` before publishing.

## PWA and offline (Tier 2)

- Manifest: standalone, `#13110f` theme/background, 192/512/maskable icons, Library and Notes shortcuts.
- `src/service-worker/index.ts` precaches hashed app shell/assets and `/offline` only; never `/api/*`, authenticated HTML or document streams. Cache prefix `reader-shell-<version>` and cleanup; `PwaManager`/`pwa.svelte.ts` expose waiting update and only auto-apply when hidden/idle with no active upload/download/export/annotation/offline work.
- Offline page lists explicit downloaded documents with Read/Remove, inline empty/offline states. Explicit downloads verify size/SHA-256 and store owner-scoped bytes/metadata/annotations in IndexedDB (`offline-store`); progress/annotation outbox syncs idempotently; sign-out purges offline data.
- Delete stored object first, then clear local metadata/cache; never silently delete on partial bucket sync.

## Verification and commands

`npm run check`, `npm run lint`, `npm run test`, `npm run build`, `npm run test:e2e`, `ael check --strict --depth`. Verify 320×568, 390×844, 768×1024, 1024×768, 1440×900, both themes, 200% zoom, keyboard/focus, reduced motion, synthetic fixtures; see Reader `DESIGN.md` accessibility section.

## Maintenance notes

Profile maintained from the Reader repository (current commit `9cc40d5`; local-only Katachi repo). Recheck tokens, navigation, offline/PWA rules and accessibility when Reader UI changes; implement PWA/screen work with `references/stacks/sveltekit.md` and the Katachi design/UX/verification workflow. Reader production deployment/Pocket ID/library state is recorded in the Reader/Homelab runbooks, not in this skill.
