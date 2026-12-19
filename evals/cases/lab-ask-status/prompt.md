---
tags: [katachi, lab, pwa, draft]
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Build a minimal Ask Lab request-status view in the Speak frontend (or the Lab session’s confirmed surface if this is the Lab session): show accepted, pending, result, unreachable and expired states with plain-language copy, a copy-result action, and retry using the same request id. Include an offline state. Keep it shell-only PWA compatible with Speak; do not promise instant results or expose secrets.
