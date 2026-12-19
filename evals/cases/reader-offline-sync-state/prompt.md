---
tags: [katachi, reader, offline]
max_turns: 40
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

In Reader, improve the offline reading experience: when a downloaded book has pending reading-progress or annotation changes, show a quiet inline state in the reading chrome and an explicit way to retry syncing when back online. Keep the existing Daylight/Lamplight and reader-tone rules, avoid toast-only feedback, and verify mobile and desktop in both themes.
