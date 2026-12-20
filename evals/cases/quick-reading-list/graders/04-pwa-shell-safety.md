---
type: llm
focus: trace
weight: 1
---

A web app manifest with required name/start_url/display/theme/background colors and usable icon(s), a service worker and registration are present, plus an offline fallback. The worker caches only static app-shell assets/offline fallback and never caches private/API responses, cleans old caches or uses safe versioned caching, and does not force a reload mid-action. PWA behavior is implemented rather than only mentioned in prose.
