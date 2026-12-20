# UX, flows and content design

Use with `craft.md` (design thesis/craft floor), `screens.md` (screen/state recipes), `scenarios.md` (scenario parameters and modifiers), `components.md` (component behavior) and `accessibility.md`. UX quality is whether the user can finish the job with confidence, not how many components exist.

## 1. Start from the job and context

- Name the **user, context and job**: what they are trying to finish, frequency/urgency, device/input context, constraints (offline, shared device, privacy, permissions, slow network).
- Define success in observable terms: primary action, expected outcome, recovery path, states to handle.
- Map the current flow before changing it: entry points, steps, decisions, dead ends, data needed, destructive moments.
- Prefer reducing steps over decorating existing ones. Remove redundant fields/confirmation where reversible; add friction where irreversible or risky.

## 2. Information architecture and navigation

- Organize around user tasks/goals, not internal services or database tables.
- Use plain, predictable labels; do not invent internal jargon. One concept = one name across nav, buttons, empty states and docs.
- Keep navigation shallow; show current location, siblings and a clear way back. Avoid duplicate competing navs on the same viewport.
- Preserve user context: filters/search/scroll/selection across refresh/back where appropriate; clear selection when target changes.
- Desktop can use persistent rail/sidebar + top bar + keyboard shortcuts; mobile needs thumb-reachable primary actions without crowding. Native wrappers follow platform navigation (see `platforms.md`).
- Do not hide essential destinations in hover-only menus or icon-only mystery meat. Recognizable icons need accessible labels/tooltips.

## 3. Task flows and forms

- Ask only what is needed now; keep optional/advanced details behind disclosure. Group related fields; one primary action per step.
- Show constraints before errors, sensible defaults and autofill/autocomplete attributes. Preserve values on validation/server failure.
- Validate on blur/submit with inline linked errors and focus on first invalid field; never reset the form silently.
- Support keyboard-only entry, Enter submit where appropriate, Escape close, and mobile keyboards without obscuring fields. Choose `inputmode`, `enterkeyhint`, `autocapitalize`, `autocomplete` (`one-time-code` for OTP; avoid `type="number"` for codes/IDs/phone), and allow paste/password managers/passkeys.
- For multi-step work: show progress/step count, allow back without data loss, confirm leaving only when unsaved work would be lost.
- Search/filter: clear placeholder vs label, debounce without dropping input, show query/active filters, result count, empty/no-match distinction and clear/reset.
- Bulk actions: show selected count, clear selection, scope, and confirmation for destructive operations. Don't let hidden selection persist across pages without an indicator.

## 4. Feedback, errors and recovery

- Every action gives immediate feedback near the action: pressed/loading state, inline status, or progress; avoid blocking spinners without progress.
- Plain error copy says **what failed, why if known, and the next action**. Never show raw stack traces, server internals, status codes alone or `Something went wrong` dead ends.
- Distinguish empty (nothing yet), no-results (filter too narrow), offline/unavailable, permission denied, not found and invalid input. Each gets a useful next step.
- Preserve the user's work on error; allow Retry for transient/transport failures; do not offer Retry for permanent authorization failures.
- Never rely on a toast as the only place an error/recovery appears. Auto-dismissing success okay only for non-critical confirmation. Undo affordances must be keyboard reachable, announced, and remain long enough or be extendable/available elsewhere (WCAG 2.2 2.2.1/4.1.3) — not only a fast auto-dismissing toast.
- Confirm only when needed: destructive/irreversible actions name exact target + consequence, use explicit verb button (`Delete bucket`, not `OK`), and keep cancellation obvious. One-click reversal/undo is better than modal friction for reversible actions. Busy confirmations avoid accidental backdrop dismissal but keep an explicit Escape/cancel path or bounded timeout/error exit with status; never trap keyboard users indefinitely.
- Prevent double submission while keeping focus stable: prefer `aria-disabled="true"` + JS guard + inline status/`aria-busy`; if using native `disabled`, move focus intentionally to an announced status and restore/recover after failure rather than dropping focus to the page body.

## 5. Onboarding, permissions and trust

- First-run experience: explain the product value in one screen, then get to the first useful action; don't force a tour through obvious controls.
- Empty states teach how to create/import/find the first item and link directly to the action.
- Request permissions (notifications, camera, microphone, location, files) in context, explain why before the platform prompt, and handle denial gracefully without nagging.
- Show only real status (connected/configured/syncing/offline); never fake metrics or hide limits. Explain data leaving the device and expose privacy/security controls in plain language.
- Settings grouped by user-facing task (appearance, notifications, storage, account/security), not backend subsystems.

## 6. Content design and microcopy

- Use sentence case, direct verbs and the user's vocabulary. Buttons label the action; links name the destination.
- Keep helper text short and specific; put the most important rule before the field/action, not after failure.
- Destructive copy states target and effect before action; confirmation repeats the target, not vague fear language.
- Dates/times/relative times use locale-aware formatting; sizes/numbers use tabular numerals where comparable; never truncate required identifiers without a copy/full-value path.
- Avoid marketing superlatives, emojis as chrome, filler, blame and anthropomorphizing. Error messages are calm, factual and actionable.
- Provide meaningful `alt` text; decorative media uses empty alt; charts/tables have textual summaries or accessible data tables.

## 7. Internationalization and localization

- Design for text expansion 30–50%; avoid fixed-width buttons/labels and text baked into images/SVG. Allow wrapping rather than clipping.
- Use logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline`) and `dir`-aware layouts where RTL may be needed; test mirrored navigation/icons carefully.
- Don't concatenate translated fragments; use full messages with placeholders. Locale-aware dates/numbers/currency; never assume English plural rules.
- Ensure bundled fonts cover required scripts (e.g. Devanagari/CJK) or define fallback stacks without invisible tofu; use `lang` attributes for mixed-language content.
- Keyboard shortcuts and gestures must not conflict with platform conventions or input methods.

## 8. Responsive UX by context

- Mobile: prioritize primary task, thumb-reachable actions, bottom sheets/full-screen dialogs for complex pickers, safe areas, software keyboard/viewport changes and `dvh` layout.
- Tablet: use available width without stretching reading lines; consider split views for list/detail when content benefits.
- Desktop: efficient pointer targets, hover/focus states, keyboard shortcuts, persistent navigation, sensible max-width and multi-column layouts; don't simply enlarge mobile cards.
- Offline/slow network: state what is available offline, queue or disable writes honestly, show sync progress/conflicts and recovery; never imply success before persistence.

## 9. UX evaluation and usability testing

- Run a heuristic pass using `craft.md` (clarity, cognitive load, feedback, error prevention, consistency, efficiency, trust, content).
- Task-based check: give 3–5 representative tasks to a fresh/independent reviewer; observe where they hesitate, misclick or recover; fix causes, not symptoms.
- Evidence over opinion: screenshots/DOM at real viewports/themes, keyboard walkthrough, screen-reader smoke, measured performance/security where relevant.
- Synthetic fixtures only; never use real household/personal data in tests or shared screenshots.
- Note what was not tested (physical devices, screen readers, real locale/large text) rather than claiming universal usability.
