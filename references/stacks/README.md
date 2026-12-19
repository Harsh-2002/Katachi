# Stack recipes

Choose the stack that already owns the UI. For a **new** standalone app, default to SvelteKit 3 + Svelte 5 with custom token CSS unless the user chooses another stack. If the app is embedded in a Go/Rust binary, keep the existing embed contract and use `adapter-static`/vanilla/embedded assets per the recipe. Katachi is standalone and works with any framework; for a stack without a recipe, apply `house-rules.md`, `craft.md`, `accessibility.md`, `platforms.md`, `browsers.md`, `performance.md`, `security.md`, `pwa.md` and `testing.md` with the framework's idiomatic patterns.

| Stack | Used by | Recipe |
| --- | --- | --- |
| SvelteKit 3 + Svelte 5 | Reader, Buzz; default for new web apps | [sveltekit.md](sveltekit.md) |
| Vanilla HTML/CSS/JS embedded in Go | Speak / STT, future Ask Lab surfaces where applicable | [vanilla-go-embed.md](vanilla-go-embed.md) |
| Vue 3 + Tailwind v4 | Orva | [vue-tailwind.md](vue-tailwind.md) |
| React 19 + Tailwind v4 + Radix/shadcn | Cairn | [react-tailwind.md](react-tailwind.md) |
| Hugo + Pagefind + Cloudflare Pages | firstfinger blog | [hugo.md](hugo.md) |

Shared requirements regardless of stack: tokens first, local fonts, adaptive shell at 320px/tablet/desktop, both themes at parity, custom accessible dialogs/forms, inline feedback, safe-area/dvh mobile, WCAG 2.2 AA/ARIA semantics, platform/browser conventions, performance/security budgets, PWA rules in `references/pwa.md`, and evidence per `references/testing.md`/`verification.md`. Skill scripts live under the Katachi skill directory (`$SKILL_DIR/scripts/...`), not the target app repo.
