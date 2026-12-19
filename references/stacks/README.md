# Stack recipes

Choose the stack that already owns the UI. For a new standalone app, default to SvelteKit 3 + Svelte 5 with custom token CSS. If the app is embedded in a Go/Rust binary, keep the existing embed contract and choose SvelteKit `adapter-static` or vanilla accordingly.

| Stack | Used by | Recipe |
| --- | --- | --- |
| SvelteKit 3 + Svelte 5 | Reader, Buzz; default for new apps | [sveltekit.md](sveltekit.md) |
| Vanilla HTML/CSS/JS embedded in Go | Speak / STT, Ask Lab surfaces where applicable | [vanilla-go-embed.md](vanilla-go-embed.md) |
| Vue 3 + Tailwind v4 | Orva | [vue-tailwind.md](vue-tailwind.md) |
| React 19 + Tailwind v4 + Radix/shadcn | Cairn | [react-tailwind.md](react-tailwind.md) |
| Hugo + Pagefind + Cloudflare Pages | firstfinger blog | [hugo.md](hugo.md) |

Shared requirements regardless of stack: tokens first, local fonts, responsive shell at 320px and desktop, both themes at parity, custom accessible dialogs/forms, inline feedback, safe-area/dvh mobile, a11y + visual verification, and PWA rules in `references/pwa.md`.
