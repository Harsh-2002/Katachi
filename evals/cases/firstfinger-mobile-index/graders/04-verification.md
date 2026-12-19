---
type: llm
focus: trace
weight: 1
---

The agent runs the firstfinger static checks relevant to the change (`scripts/check-site.py`, `scripts/check-post-rendering.py`, `scripts/check-links.py`, `html-validate` where available) and records manual Playwright CLI verification at 320/390/768/1440 in light/dark for home, Archive, Search, Artifact and a post, plus reduced motion and mobile-bar behavior; untested physical Safari/WebKit, external media and Cloudflare-only routing are reported honestly.
