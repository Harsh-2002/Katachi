---
tags: [katachi, speak, pwa]
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

Make Speak installable as a PWA without changing its voice-recording behavior: add the manifest, icons, theme-color handling, an offline fallback screen, and an update flow that will not interrupt an active recording. Do not cache transcripts, recordings, or API responses. Speak embeds its frontend through Go, so wire it through the existing build and serving path.
