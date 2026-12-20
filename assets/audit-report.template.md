# Katachi UI audit report

**Target:** <app / route / branch or commit>
**Mode:** Operate / Read / Persuade / Experience
**Audited scope:** <routes, components, themes, viewports/states>
**Evidence used:** <screenshots, DOM/tests, `audit-ui.mjs`, `check-pwa.mjs`, Lighthouse/axe, manual keyboard/screen-reader checks>
**Limits:** <browsers/devices/tools not available>

## Scores (0–4)

| Dimension | Score | Evidence |
| --- | --- | --- |
| Responsive & multi-device | 0–4 | |
| Accessibility (WCAG 2.2 AA) | 0–4 | |
| Visual system, scales & tokens | 0–4 | |
| Components & scenario coverage | 0–4 | |
| States & interaction / UX | 0–4 | |
| Performance & stability | 0–4 | |
| Security & privacy | 0–4 | |
| PWA/offline (if applicable) | 0–4 / n/a | |

**Coverage checklist before scoring:**
- Scenario/mode and modifiers chosen (`scenarios.md`); shell/navigation, density, offline tier, device/input and content extremes stated.
- Token/scale parameters recorded (`design-scales.md`): type/measure, spacing/sizing/density, radius/elevation/z-index, motion, icon/asset and data-viz palette; theme parity.
- Component inventory checked (`components.md`): variants/sizes/states, keyboard/ARIA/focus, touch targets, long content/RTL/200% zoom, loading/empty/partial/error/offline/unauth states.

## Findings

| Severity | Area | Location | Evidence | Recommended fix |
| --- | --- | --- | --- | --- |
| P0 | | | | |
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |

### Severity guide

- **P0:** inaccessible core action, keyboard trap/focus loss, private data/secret leak, XSS/unsafe HTML, unconfirmed destructive action, 320px overflow/clipped control, broken cache/offline privacy boundary, unusable in a supported browser/theme.
- **P1:** broken responsive layout, contrast failure, missing required state, major CLS/INP regression, platform navigation/gesture violation, semantic landmark/heading failure.
- **P2:** hierarchy/spacing/state inconsistency, weak error/empty copy, token drift, missing scale/component/scenario parameter, hardening gap.
- **P3:** minor alignment/copy polish.

## Verification performed

- Commands run / results:
- Routes × viewports × themes × states:
- Keyboard/focus/screen-reader smoke:
- Performance/security/PWA evidence:
- Residual risk / untested items:

## Fix plan

1. <P0/P1 blockers with file/token references>
2. <P2 follow-ups>
3. <Re-run checks and confirmation pass>
