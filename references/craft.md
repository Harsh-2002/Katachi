# Craft, art direction and critique

Katachi owns its own complete design workflow. Do not require another design skill or external engine; use the repo evidence, the app profile, and this contract.

## 1. Establish context before touching UI

Collect only what the task needs:

1. **Product truth:** what the app does, who uses it, the job on this screen, platform/device context, constraints and existing evidence. If the repo has `PRODUCT.md`, a README, or an app profile, read it. Ask only when missing information would change the design.
2. **Visual system & scales:** `DESIGN.md` and the live token source (`tokens.css`, `globals.css`, `style.css`, Tailwind theme, etc.), theme/contrast tests, fonts and assets. Use `design-scales.md` to check typography, spacing/sizing/density, radius/elevation/z-index, motion, icon/asset and data-viz parameters. Live tokens/tests and rendered behavior win over stale docs; record drift.
3. **Surface inventory & scenario:** route/screen, current states, component inventory, shell/navigation, target viewports and input modes (coarse touch, fine pointer, keyboard, iOS/Android/desktop web/native wrapper). Use `scenarios.md` for scenario parameters and `components.md` for component variants/states.
4. **Evidence:** current screenshots or live page, existing tests, console/network errors, performance trace when relevant. If no UI exists, define the thesis and system before inventing components.

State the surface mode so the interface meets the right standard:

- **Operate** — task completion, scanability, predictable controls, fast feedback. Most tools, dashboards, settings and consoles.
- **Read** — comprehension, calm, readable measure and hierarchy; chrome recedes. Documents, notes, libraries, articles.
- **Persuade** — only when explicitly asked for marketing/landing/pricing surfaces.
- **Experience** — expressive portfolios/galleries/media when the content is the spectacle.

Never apply marketing patterns to an Operate surface. Never make a Read surface carry Operate-dashboard chrome.

## 2. Design thesis (short, not ceremonial)

Before building or redesigning a surface, write 3–6 lines in your plan or surface brief:

- **Job + user:** the one job this screen must make easy.
- **Idea:** the single strongest design idea or interaction.
- **World:** palette/contrast posture, type voice, density, radius/elevation, motion character — matched to the app profile or new identity.
- **Hierarchy:** what the eye should hit first, second, third.
- **Constraints:** platform, responsive, accessibility, performance/security budgets, preserved behavior.
- **Done when:** observable criteria (states covered, tests run, viewports checked).

Do not turn the thesis into shipped marketing copy. If the user asks for a new identity, commit to a world rather than mixing unrelated styles; if extending an existing app, preserve its identity.

## 3. Craft floor (read before every UI edit)

- **Hierarchy:** one clear primary action/focus per view; headings, spacing and weight carry hierarchy before borders and color.
- **Layout rhythm:** use the app's spacing/radii scale; 4/8/12/16/24/32/48 rhythm unless the profile differs. Larger space before a new section than after its heading.
- **Typography:** legible body size/line-height/measure (≈45–75ch for prose), fixed scale unless fluid is profile-documented, consistent weight/tracking, no clipped/truncated essential text. Tabular numerals for data.
- **Color/tokens:** consume semantic tokens only; complete light/dark themes designed together; contrast floors from `accessibility.md`. Never use color alone to communicate status. No decorative gradients, gradient text, glass blur, neon glow, colored card stripes or generic AI-SaaS card walls unless the profile specifically defines a functional/art-derived exception.
- **Surfaces/depth:** hairlines/flat surfaces create structure; reserve shadows for floating layers. No nested cards; group with spacing and dividers.
- **Controls:** recognizable buttons/links/fields, consistent state styling (`hover`, `active`, `focus-visible`, `disabled`, `loading`, `error`, `selected`), clear affordances, no dead-looking clickable rows.
- **States:** design default, loading, empty, error, offline, unauth/expired and success where applicable — not just the happy path. Skeleton geometry matches loaded content; refresh preserves content; errors are inline and actionable.
- **Content:** short, natural, sentence-case UI copy; controls name the action; errors say what happened and how to recover; confirmations name the exact target and consequence. No vague `Submit`/`OK`, fake metrics, lorem ipsum in shipped UI or humor in destructive flows.
- **Motion:** purposeful 120–220ms state/opacity/transform feedback; no decorative bouncing or layout-shifting animation. Respect `prefers-reduced-motion`. A shell geometry transition is allowed only if profile-documented, user-triggered and disabled on first load/reduced motion.
- **Accessibility:** keyboard reachable, visible focus, accessible names/labels, semantic structure, effective >=44px touch hit area on coarse pointers (house/Apple; Android 48dp; WCAG 2.2 2.5.8 minimum 24x24 CSS px with spacing/exceptions), correct contrast (4.5:1 text, 3:1 large/non-text), reduced motion/transparency, no keyboard trap or unbounded busy dialog. See `accessibility.md`.
- **Platforms:** touch and pointer affordances, safe areas, dynamic type/zoom, software keyboards, desktop menus/shortcuts, browser back/scroll restoration. See `platforms.md` and `browsers.md`.
- **Scroll surfaces:** hide scrollbar chrome on app-like UI scroll containers and artifact/site scroll panels (`scrollbar-width: none; -ms-overflow-style: none;` plus `::-webkit-scrollbar { display: none; width: 0; height: 0; }`) while preserving wheel, touch, keyboard and programmatic scrolling. Never fake it with `overflow: hidden`; keep overflow ownership scoped to the region and scrollability discoverable (partial next row, edge fade, sticky header). Standalone artifacts and sites include the rule in their own stylesheet.
- **Performance/security:** no accidental layout shift, heavy hero media or blocking scripts; sanitize/escape untrusted content, no secrets/private data in UI/storage/logs. See `performance.md` and `security.md`.
- **Honesty:** never claim perfect fidelity, installability, cross-browser success or accessibility from static inspection or emulation alone. State verified evidence and limits.

### Refuse or fix these defaults

- Generic dashboard hero-metrics / card grids where a real task surface belongs.
- Gradient text, decorative glassmorphism, animated flourishes, emoji-as-UI chrome, marketing copy inside an app.
- Unlabelled icon buttons, placeholder-only fields, fake toggles, inaccessible custom div-buttons, hover-only actions.
- Broken focus states, clipped text, horizontal page overflow at 320px, unreadable muted/placeholder contrast.
- Unconfirmed destructive actions, irreversible actions without exact target/consequence, error dead ends.
- Hard-coded palette/radius/shadow values in component styles; stale design docs silently contradicted by live CSS.

## 4. Audit and critique method

Audit the **rendered result** plus source evidence. Do not self-grade taste claims without inspecting screenshots/DOM or an independent reviewer.

### Severity

- **P0 blocker:** inaccessible core action, keyboard trap/focus loss, private data/secret leak, unsafe HTML injection, unconfirmed destructive action, horizontal overflow/clipped control at 320px, broken offline/private cache boundary, page unusable in a supported browser/theme.
- **P1 major:** broken layout at a key viewport, failed contrast floor, missing loading/empty/error state, wrong responsive behavior, severe CLS/INP regression, non-semantic heading/landmark structure, platform gesture/navigation violation.
- **P2 minor:** spacing/hierarchy inconsistency, inconsistent state feedback, weak copy, minor token drift, non-critical performance/security hardening.
- **P3 polish:** small visual alignment/copy refinements that do not block use.

### Technical audit dimensions (score 0–4; 4 = strong, 0 = broken)

1. **Responsive & multi-device:** 320–1440+ layout, touch/pointer/keyboard, safe areas, dynamic type/zoom, platform conventions.
2. **Accessibility:** WCAG 2.2 AA fundamentals, semantic structure, keyboard/focus, labels, contrast, target sizes, motion, screen-reader readiness.
3. **Visual system, scales & tokens:** identity, hierarchy, typography/measure, spacing/sizing/density, color/elevation/z-index, motion, icon/asset and data-viz scales, token parity, theme completeness.
4. **Components & scenario coverage:** scenario parameters/fit, component inventory coverage (variants/sizes/states/keyboard/ARIA/responsive/content extremes), empty/loading/partial/error/offline/unauth/destructive states, platform/localization adaptations.
5. **States & interaction / UX:** loading/empty/error/offline/destructive/feedback, copy clarity, focus restoration, error recovery, consistency.
6. **Performance & stability:** Core Web Vitals/layout-shift risks, fonts/images/media, bundle/loading strategy, animation cost, measurement evidence.
7. **Security & privacy:** output encoding/sanitization, CSP/headers, auth/CSRF/session/secrets, third-party/SRI, cache/offline privacy, evidence.
8. **PWA/offline (if applicable):** manifest/icons/theme, service-worker cache/cleanup/update safety, offline fallback and registration; otherwise score `n/a` and explain implementation/evidence limits.

### UX critique heuristics

Review the task path, not just the pixels:

- **Clarity:** can a new user tell what this screen is for and the next action?
- **Cognitive load:** choices, terminology and visual noise kept to what the task needs.
- **Feedback:** every action yields immediate, non-blocking, accessible feedback; errors recover in place.
- **Error prevention:** constraints before errors, safe defaults, explicit confirmation for destructive/irreversible work.
- **Consistency:** same control behaves the same across routes/themes; platform conventions respected.
- **Efficiency:** frequent tasks have short paths, keyboard shortcuts/power affordances where appropriate, no redundant steps.
- **Trust/privacy:** clear data flow, honest status, no surprise permissions, no leaked data.
- **Content:** labels/copy match user vocabulary and platform locale; no empty state dead ends.
- **Coverage:** scenario parameters, design scales, component variants/states and responsive/localization extremes are specified rather than left as happy-path assumptions (`scenarios.md`, `design-scales.md`, `components.md`). Report missing parameters/components/inventory items as findings.

### Report format

For an audit, report findings in a table with `Severity | Area | Location | Evidence | Fix`, followed by:

1. Scores for the technical dimensions (and why).
2. What was verified (commands, routes/viewports/themes/states, tools) and what remains untested.
3. Prioritized fix plan; do not silently redesign while auditing unless the user asked to fix.

Use `assets/audit-report.template.md` for a reusable shape; include missing scale/component/scenario parameters as explicit findings (P1/P2) with concrete fixes.

## 5. Fix workflow

1. Confirm the target surface, scope and preserved behavior.
2. Reproduce/inspect: run the app and audit script, capture desktop + mobile + both themes (if available) in one batched pass.
3. Triage P0/P1/P2, fix at the token/component/shell level rather than one-off overrides.
4. Retest the changed flow and one confirmation pass maximum, then stop polishing and report evidence/limits.
5. Keep changes scoped; do not rewrite the app framework or unrelated screens.

## 6. Originality and provenance

Katachi's workflow is original and standalone. It is inspired in part by common design-skill practices and by the Impeccable skill (Apache-2.0, Paul Bakaus), but does not invoke, bundle or require Impeccable, its engine, or its reference files.
