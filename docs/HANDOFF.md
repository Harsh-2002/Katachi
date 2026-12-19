# Session handoffs and merge protocol

> Historical record of the original cross-session profile reviews. Katachi is now a standalone skill (see `docs/DECISIONS.md`); this file is documentation, not a runtime dependency.

## Status

- Foundation repo created and validated locally.
- **Buzz** session handoff completed and merged: `contributions/buzz.md` → `references/apps/buzz.md` + house/PWA/SvelteKit/script corrections.
- **Speak** session handoff completed and merged: `contributions/stt.md` → `references/apps/speak.md` + house/Go-embed/PWA/verification corrections.
- **Lab** session handoff completed and merged: `contributions/lab.md` → `references/apps/lab.md` + provider-native/cross-repo/privacy/async-state rules. Ask Lab UI/PWA remains a future surface pending owner auth/read API; HA/Immich excluded; Homelab portal is a future idea.
- **Orva** session handoff completed and merged: `contributions/orva.md` → `references/apps/orva.md` + Vue/Tailwind/PWA/house/verification corrections (font/contrast debt recorded; `/web/` PWA scope).
- **firstfinger** session handoff completed and merged: `contributions/firstfinger.md` → `references/apps/firstfinger.md` + Hugo/shared rules (system-only theme, CI chrome enforcement, lazy media, partial PWA scope/approval).
- **Cairn** session handoff completed and merged: `contributions/cairn.md` → `references/apps/cairn.md` + React/Tailwind, PWA embed/CSP, write-only OIDC, responsive-table and verification rules (token/touch drift recorded).
- `Reader` profile is maintained and reviewed from the Reader repo (`main@9cc40d5`).
- All seven app profiles have reviewed/merged session contributions or maintained reviews; resolved conflicts are recorded in `docs/DECISIONS.md`.

## Participant map

| Session | Workspace/repo | Profile to review | What to ask for |
| --- | --- | --- | --- |
| Reader (this) | `Reader` | `references/apps/reader.md` | Maintainer/synthesizer; verify own profile after merges |
| Buzz | `Buzz` | `references/apps/buzz.md` | Confirm palette/theme model, player shell, offline/update rules, missing DESIGN.md, tests |
| STT | `Speak` (session runs in `Homelab`) | `references/apps/speak.md` | Confirm tokens/theme, recorder states, Go embed/PWA constraints, any UI changes/VoxNexus |
| Lab | `Homelab` / `Speak` | `references/apps/lab.md` | **State scope** (Ask Lab view vs Homelab UI), desired screens/identity, Ask Lab lifecycle/copy, PWA tier |
| Orva | `Orva` | `references/apps/orva.md` | Confirm theme/token/contrast/responsive contracts, PWA embed constraints, test expectations |
| Cairn | `Cairn` | `references/apps/cairn.md` | Confirm component vocabulary/tokens, destructive patterns, PWA embed/CSP constraints, tests |
| firstfinger | `firstfinger` | `references/apps/firstfinger.md` | Confirm monochrome brand/tokens, shell/navigation, PWA intent (finish manifest/SW?), release/test baseline, untracked post ownership |

## Standard contribution brief

Send one session at a time (existing session, no new session server), ask for **research/reply only**, and state clearly not to modify its app repo or any files. Capture the reply into this repo's `contributions/<session>.md` after review; never include secrets/personal data.

```text
Katachi is the private house UI + PWA design skill at /home/dev/Katachi. This is a research/handoff contribution request — do not edit your app repository or any other files; reply with your contribution only.

Read SKILL.md, references/house-rules.md, references/pwa.md, references/verification.md, and references/apps/<your-app>.md. Inspect your app's current design docs, tokens/CSS, route/screen inventory, tests, and PWA implementation.

Reply in Markdown with:
1. Scope: confirm the workspace/app(s) and screens this profile should own (Lab: state the Ask Lab/Homelab UI scope explicitly).
2. Corrections/additions to the seeded profile (facts, tokens, typography, shell/navigation, states, anti-patterns), with file paths and commit references.
3. 3–6 hard-won UI/PWA lessons or edge cases that should be shared house rules or stack notes.
4. Current PWA tier/gaps and the safe offline/update model for this app (never cache private/API data unless explicitly designed).
5. Verification commands and pass criteria that actually run in your repo.
6. Anything in Katachi v0.1 that conflicts with your app or is missing.
Use synthetic examples only; never include credentials, personal data, or private URLs. Note uncertainty rather than guessing.
```

## Merge protocol

1. Receive the contribution; save verbatim (redacting any accidental sensitive detail) under `contributions/<session>.md` outside the installed skill root.
2. Review against the app repository at its current commit; live code/`DESIGN.md` wins over stale prose or session memory.
3. Update the app profile's identity/rules/PWA/verification sections; change `status` to `reviewed (YYYY-MM-DD, <session>)`; record source paths/commit in provenance.
4. Move durable shared lessons into `house-rules.md`/`screens.md`/`pwa.md`/stack file; keep app-specific values in the app profile. Do not copy volatile token tables if the repo's `DESIGN.md`/tokens are authoritative.
5. If a contributor raises a conflict (e.g. ID names, offline guarantees, framework preference), document the decision in `docs/DECISIONS.md`/commit message; do not silently flatten identity.
6. Run validators/tests; commit per logical merge; maintain attribution without claiming unverified contributions.
7. After all profiles are merged, run the capability and trigger evaluations in `docs/EVALUATION.md`; only then install/publish (symlink is local install; OpenViking shared publication needs explicit approval).

## Handoff dispatch log

Track actual sends and responses here:

| Session | Sent at | Session/run reference | Reply saved | Reviewed/merged |
| --- | --- | --- | --- | --- |
| Reader (maintainer) | n/a | this session (Reader repo, `main@9cc40d5`) | n/a | seeded; reviewed 2026-12-20 |
| Buzz | 2026-12-20 | existing session `Buzz` (`opencode run --session`); background shell `sh_2902becc8001V6RDdPm6b5pqal` | `contributions/buzz.md` | 2026-12-20: profile reviewed; house/PWA/SvelteKit rules and `check-pwa` multi-manifest support updated |
| STT | 2026-12-20 | existing session `STT` (`opencode run --session`); background shell `sh_290314c19001a0xx5ogfm5uSK4` | `contributions/stt.md` | 2026-12-20: Speak profile reviewed; house/Go-embed/PWA/verification rules updated |
| Lab | 2026-12-20 | existing session `Lab` (`opencode run --session`); background shell `sh_29037a29200177GiL1775d7vad` | `contributions/lab.md` | 2026-12-20: scope split resolved (Ask Lab future, Homelab portal future idea, HA/Immich excluded); profile + shared rules updated |
| Orva | 2026-12-20 | existing session `Orva` (`opencode run --session`); background shell `sh_2903cfb12001hI4TySFPZey3w0` | `contributions/orva.md` | 2026-12-20: profile reviewed; Vue/Tailwind, PWA base-path, control-ladder, font/contrast and verification rules updated |
| firstfinger | 2026-12-20 | existing session `firstfinger` (`opencode run --session`); background shell `sh_290466798001a9CCZt3bHH1T6N` | `contributions/firstfinger.md` | 2026-12-20: profile reviewed; Hugo/shared rules updated; Cairn remains |
| Cairn | 2026-12-20 | existing session `Cairn` (`opencode run --session`); background shell `sh_2904a967a001HKYO0gOyq1sQgn` | `contributions/cairn.md` | 2026-12-20: profile reviewed; React/Tailwind, PWA embed/CSP, OIDC, table and verification rules updated |

Dispatch sequentially; record the real run reference/outcome for each session. Any temporary/test sessions created during later evaluations must be deleted when finished.
