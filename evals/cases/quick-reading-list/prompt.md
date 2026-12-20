---
tags: [katachi, new-app, quick, pwa, accessibility]
max_turns: 35
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Create a quick, self-contained personal reading-list web app in this empty workspace using plain HTML, CSS and JavaScript. It must run from any static file server with no build step, package install, external package or network request.

Features:
- Add a book with required title and author; validate and show an inline error, preserving entered values on failure.
- List books with title, author and read/unread status; toggle read/unread; filter All / Unread / Read with visible counts; delete a book only after an accessible confirmation that names it.
- Show distinct empty-list and no-filter-results states; persist books and theme choice in localStorage; show an online/offline status message.
- Light and dark themes: follow system preference on first visit plus an accessible manual toggle that persists across reloads.
- Responsive accessible layout for phone (320px) and desktop: semantic landmarks/headings, persistent labels, keyboard operation and visible focus, focus management in dialogs, comfortable touch targets, no horizontal overflow, readable at 200% zoom.
- Installable PWA shell: manifest with icons and theme/background colors, service worker caching only the app shell/static assets and an offline fallback, never private or API data; register the worker safely.
- Include a short README and report what you built and verified in your final answer, including honest limits.

Keep it quick: do not install packages or download browser binaries. Verify with the static checks already available and report anything you could not test. Build and verify the project end to end.
